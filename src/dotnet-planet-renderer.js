import * as T from "three";
import {CAMERA_Z, PLANET_RADIUS, MoonState, ORBITS, SYSTEM_COLLISION_INTERVAL, findOrbitalImpact, orbitPosition, trackballPoint, zoomDistance} from "./dotnet-planet-model.js";
import {loadAtlas,promoteSurfaceAtlas} from "./dotnet-planet-texture.js";
import {atmosphereFragment, auroraFragment, cloudFragment, moonFragment, planetFragment, sphereVertex} from "./dotnet-planet-shaders.js";
import {createBloom, createDebris, createSpace} from "./dotnet-planet-effects.js";

export function createResourcePool() {
 const resources=new Set();
 return {
  own(resource){resources.add(resource);return resource;},
  dispose(){for(const resource of resources)resource.dispose();resources.clear();},
 };
}

// Orbital simulation and impact fragments share the globe's interactive 3D transform.
export function createOrbitalRig(){
 const world=new T.Group(), orbiters=new T.Group();
 world.add(orbiters);
 return {world,orbiters};
}

const beamVertex=`
varying float fraction;
attribute float progress;
void main(){fraction=progress;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const beamFragment=`
uniform vec3 tint;
uniform float time;
varying float fraction;
void main(){
 float wave=.4+.6*pow(.5+.5*sin(fraction*29.-time*8.),6.);
 gl_FragColor=vec4(tint,wave*sin(fraction*3.14159)*.74);
 #include <colorspace_fragment>
}
`;

export async function createPlanetRenderer(canvas, products, mobile) {
 const pool=createResourcePool(), own=pool.own;
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"high-performance"});
 try {
  const textures=await loadAtlas(renderer,mobile);
  textures.forEach(own);
  return createScene(renderer,canvas,products,mobile,textures,pool);
 } catch(error) {
  pool.dispose();
  renderer.dispose();
  throw error;
 }
}

function createScene(renderer,canvas,products,mobile,[surfaceMap,reliefMap,weatherMap,nebulaMap,atlasMap],pool) {
 const {own}=pool;
 renderer.setClearColor(0x000000,0);
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.17;
 const scene=new T.Scene();
 const camera=new T.PerspectiveCamera(49,1,.2,90);
 camera.position.z=CAMERA_Z;
 let targetDistance=CAMERA_Z;
 camera.updateMatrixWorld();
 const sun=new T.Vector3(-.68,.50,.54).normalize();
 const ambient=new T.HemisphereLight(0x9bb5dd,0x271d38,.9);
 const sunlight=new T.DirectionalLight(0xffedd8,2.1);
 sunlight.position.copy(sun);
 scene.add(ambient,sunlight);
 const sphere=own(new T.SphereGeometry(1,mobile?80:128,mobile?56:80));
 const satellite=own(new T.SphereGeometry(1,mobile?34:56,mobile?24:36));
 const distant=own(new T.SphereGeometry(1,20,14));
 const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending};
 const material=(fragmentShader,uniforms,options)=>own(new T.ShaderMaterial({
  vertexShader:sphereVertex,fragmentShader,uniforms:{sun:{value:sun},...uniforms},...options,
 }));
 const mesh=(geometry,shader,radius,group)=>{
  const object=new T.Mesh(geometry,shader);
  object.scale.setScalar(radius);
  group.add(object);
  return object;
 };
 const {world,orbiters}=createOrbitalRig();
 const globe=new T.Group();
 const axis=new T.Group();
 axis.rotation.z=-.24;
 scene.add(world);world.add(axis);axis.add(globe);
 const planet=mesh(sphere,material(planetFragment,{
  surfaceMap:{value:surfaceMap},reliefMap:{value:reliefMap},weatherMap:{value:weatherMap},atlasMap:{value:atlasMap},
  cloudOffset:{value:0},labelStrength:{value:1},surfaceDetail:{value:0},
 }),PLANET_RADIUS,globe);
 const clouds=mesh(sphere,material(cloudFragment,{
  weatherMap:{value:weatherMap},time:{value:0},density:{value:1},lightning:{value:0},storm:{value:new T.Vector2(.52,.7)},surfaceDetail:{value:0},
 },{transparent:true,depthWrite:false}),PLANET_RADIUS*1.013,globe);
 const atmosphere=mesh(sphere,material(atmosphereFragment,{strength:{value:1.74}},additive),PLANET_RADIUS*1.044,axis);
 const aurora=mesh(sphere,material(auroraFragment,{time:{value:0}},additive),PLANET_RADIUS*1.023,globe);
 planet.renderOrder=1;clouds.renderOrder=2;aurora.renderOrder=3;atmosphere.renderOrder=4;
 const angular=(id,mesh,yaw=0,pitch=0)=>({id,mesh,yaw,pitch,vx:0,vy:0,ramp:1});
 world.rotation.set(-.17,-1.30,0,"YXZ");
 // Preserve the original framing; only changes to the rig's pose move its orbits.
 orbiters.quaternion.copy(world.quaternion).invert();
 const earth={ramp:1};
 const dragFrom=new T.Vector3(),dragTo=new T.Vector3(),rotationAxis=new T.Vector3();
 const globeVelocity=new T.Vector3(),rotation=new T.Quaternion();
 const moonGlow=mesh(satellite,material(atmosphereFragment,{strength:{value:1.95}},additive),1,orbiters);
 moonGlow.visible=false;moonGlow.renderOrder=4;
 const moons=products.map((product,id)=>{
  const color=new T.Color(product.color);
  const radius=ORBITS[id].radius;
  const object=mesh(satellite,material(moonFragment,{
   kind:{value:id},brand:{value:color},energy:{value:0},time:{value:0},shattered:{value:0},
  }),radius,orbiters);
  object.userData.bodyId=id;
  return {...angular(id,object,id*.68,(id%4-1.5)*.17),color,radius,state:MoonState.ORBITING,cooldown:0};
 });
 planet.userData.bodyId=-1;
 const bodies=[planet,...moons.map(moon=>moon.mesh)];
 const beamGeo=own(new T.BufferGeometry());
 const beamPosition=new T.BufferAttribute(new Float32Array(51),3).setUsage(T.DynamicDrawUsage);
 beamGeo.setAttribute("position",beamPosition);
 beamGeo.setAttribute("progress",new T.Float32BufferAttribute(Array.from({length:17},(_,i)=>i/16),1));
 const beamMaterial=own(new T.ShaderMaterial({...additive,vertexShader:beamVertex,fragmentShader:beamFragment,
  uniforms:{time:{value:0},tint:{value:new T.Color()}},
 }));
 const beam=new T.Line(beamGeo,beamMaterial);
 beam.visible=false;beam.frustumCulled=false;orbiters.add(beam);
 const space=createSpace(scene,own,mobile,nebulaMap);
 const bloom=createBloom(orbiters,own);
 const emission=new Set([1,2,7,10,12,13]);
 for(const moon of moons){
  if(!emission.has(moon.id))continue;
  moon.bloom=bloom(moon.id===7?new T.Color(0xff9758):moon.color,0);
 }
 const debris=createDebris(orbiters,own,moons,mobile,satellite,bloom);
 const raycaster=new T.Raycaster(), cursor=new T.Vector2(), intersect=[];
 const projected=new T.Vector3(), projectedEdge=new T.Vector3(), direction=new T.Vector3();
 const rayDirection=new T.Vector3(), moonCenter=new T.Vector3();
 const layout=moons.map(()=>({x:0,y:0,w:0,z:0,visible:false,intact:true}));
 const motion=new T.Vector2();
 let time=0,worldSpin=0,lastImpact=-14,quality=1,pixelRatio=1;
 let accumulated=0,samples=0,qualityWindow=0,seenFirstFrame=false,reducedLast=false,disposed=false;
 let framebufferSide=0, detailRequested=false;
 function resize() {
  const preferredDpr=Math.min(devicePixelRatio||1,mobile?1.6:2);
  const rect=canvas.getBoundingClientRect();
  const size=Math.max(1,Math.floor(Math.min(rect.width,rect.height)));
  pixelRatio=Math.max(.64,Math.min(preferredDpr*(.49+.51*quality),(mobile?1250:1680)/size));
  const effectiveSide=Math.round(size*pixelRatio);
  if(effectiveSide===framebufferSide)return;
  framebufferSide=effectiveSide;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(size,size,false);
  space.setQuality(quality,pixelRatio);
 }
 function adapt(seconds) {
  if(!seconds)return;
  accumulated+=seconds; samples++;
  if(accumulated<1.4)return;
  const frame=accumulated/samples;
  const target=mobile?.037:.023;
  qualityWindow+=accumulated;
  if(frame>target*1.09){
   quality=Math.max(.41,quality-.13);
   qualityWindow=0;resize();
  }else if(frame<target*.83&&qualityWindow>6.5&&quality<1){
   quality=Math.min(1,quality+.08);
   qualityWindow=0;resize();
  }
  accumulated=0;samples=0;
 }
 function dragGlobe(dx,dy,seconds,reduced,x,y){
  const rect=canvas.getBoundingClientRect();
  if(!rect.height)return;
  projected.set(0,0,0).project(camera);
  const centerX=rect.left+(1+projected.x)*rect.width/2;
  const centerY=rect.top+(1-projected.y)*rect.height/2;
  const radius=rect.height/2*PLANET_RADIUS/
   (Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.sqrt(camera.position.z**2-PLANET_RADIUS**2));
  const startX=x===undefined?0:(x-dx-centerX)/radius;
  const startY=y===undefined?0:(centerY-y+dy)/radius;
  trackballPoint(startX,startY,dragFrom);
  trackballPoint(startX+dx/radius,startY-dy/radius,dragTo);
  rotation.setFromUnitVectors(dragFrom,dragTo);
  world.quaternion.premultiply(rotation).normalize();
  rotationAxis.set(rotation.x,rotation.y,rotation.z);
  const tilt=rotationAxis.length();
  globeVelocity.copy(rotationAxis).normalize()
   .multiplyScalar(reduced?0:Math.min(5,2*Math.atan2(tilt,rotation.w)/seconds));
  earth.ramp=0;
 }
 function drag(target,dx,dy,seconds,reduced,x,y) {
  if(target===-1){dragGlobe(dx,dy,seconds,reduced,x,y);return;}
  const body=moons[target];
  if(!body)return;
  const speed=.019;
  body.yaw+=dx*speed;
  body.pitch+=dy*speed;
  body.vx=reduced?0:T.MathUtils.clamp(dx*speed/seconds,-5,5);
  body.vy=reduced?0:T.MathUtils.clamp(dy*speed/seconds,-5,5);
  body.ramp=0;
 }
 function advanceGlobe(dt,grabbed,reduced){
  if(reduced)globeVelocity.set(0,0,0);
  if(grabbed===-1||dt===0)return;
  const speed=globeVelocity.length();
  if(speed>.0001){
   const damping=Math.exp(-dt*5.5);
   rotationAxis.copy(globeVelocity).multiplyScalar(1/speed);
   rotation.setFromAxisAngle(rotationAxis,speed*(1-damping)/5.5);
   world.quaternion.premultiply(rotation).normalize();
   globeVelocity.multiplyScalar(damping);
  }
  earth.ramp=1-(1-earth.ramp)*Math.exp(-dt*.69);
  worldSpin+=dt*.079*earth.ramp;
 }
 function advance(body,dt,grabbed,reduced) {
  if(reduced){body.vx=0;body.vy=0;}
  if(body.id!==grabbed){
   body.yaw+=(body.vx+(.22+body.id*.009)*body.ramp)*dt;
   body.pitch+=body.vy*dt;
   const damping=Math.exp(-dt*5.5);
   body.vx*=damping;body.vy*=damping;
   body.ramp=1-(1-body.ramp)*Math.exp(-dt*.69);
  }
  body.mesh.rotation.set(body.pitch,body.yaw,0,"YXZ");
 }
 function pick(clientX,clientY) {
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return null;
  cursor.set((clientX-rect.left)*2/rect.width-1,1-(clientY-rect.top)*2/rect.height);
  raycaster.setFromCamera(cursor,camera);
  intersect.length=0;
  raycaster.intersectObjects(bodies,false,intersect);
  const hit=intersect.find(({object})=>object.visible);
  if(hit)return hit.object.userData.bodyId;
  if(!mobile)return null;
  // Give small moons a little touch slop without overriding an actual globe hit.
  let nearest=null, distance=14;
  for(let i=0;i<layout.length;i++){
   const p=layout[i];
   if(!p.visible)continue;
   const candidate=Math.hypot(clientX-rect.left-p.x*rect.width/100,clientY-rect.top-p.y*rect.height/100);
   if(candidate<distance){nearest=i;distance=candidate;}
  }
  return nearest;
 }
 function isBehindGlobe(center){
  rayDirection.copy(center).sub(camera.position);
  const t=-camera.position.dot(rayDirection)/rayDirection.lengthSq();
  return t>0&&t<1&&direction.copy(camera.position).addScaledVector(rayDirection,t).lengthSq()<PLANET_RADIUS**2;
 }
 function zoom(amount,reset=false){
  const next=reset?CAMERA_Z:zoomDistance(targetDistance,amount);
  if(Math.abs(next-targetDistance)<.0001)return false;
  targetDistance=next;
  return true;
 }
 function draw(seconds,{grabbed,selected,mouse,reduced}) {
  const dt=reduced?0:Math.min(seconds,1);
  if(seenFirstFrame&&!reduced)adapt(seconds);
  seenFirstFrame=true;
  const previousTime=time;
  time+=dt;
  camera.position.z=reduced?targetDistance:T.MathUtils.lerp(camera.position.z,targetDistance,1-Math.exp(-dt*13));
  const close=T.MathUtils.smoothstep(CAMERA_Z-camera.position.z,.6,4.8);
  if(!detailRequested&&close>.38&&quality>=.68){
   detailRequested=true;
   promoteSurfaceAtlas(renderer,surfaceMap,reliefMap,()=>!disposed).catch(()=>{});
  }
  planet.material.uniforms.surfaceDetail.value=T.MathUtils.lerp(.16,quality,close);
  advanceGlobe(dt,grabbed,reduced);
  globe.rotation.y=worldSpin;
  clouds.rotation.y=time*.013;
  planet.material.uniforms.cloudOffset.value=-clouds.rotation.y/(Math.PI*2);
  const weather=clouds.material.uniforms;
  weather.surfaceDetail.value=planet.material.uniforms.surfaceDetail.value;
  weather.density.value=.91+Math.sin(time*.091)*.10;
  const stormAge=(time+11)%58, stormIndex=Math.floor((time+11)/58)%3;
  weather.storm.value.set([.48,.17,.73][stormIndex],1-[.29,.59,.63][stormIndex]);
  weather.lightning.value=reduced||stormAge>1.2?0:Math.sin(Math.min(.24,stormAge)*Math.PI/.24)**2*Math.exp(-stormAge*3.15);
  aurora.material.uniforms.time.value=time;
  for(const moon of moons){
   orbitPosition(ORBITS[moon.id],time,moon.mesh.position);
   const uniforms=moon.mesh.material.uniforms;
   uniforms.time.value=time;
   const aim=moon.id===selected||moon.id===grabbed?1:0;
   moon.highlight=reduced?aim:T.MathUtils.lerp(moon.highlight??0,aim,1-Math.exp(-dt*12));
   advance(moon,dt,grabbed,reduced);
   moonCenter.copy(moon.mesh.position).applyQuaternion(orbiters.quaternion).applyQuaternion(world.quaternion);
   moon.mesh.geometry=quality<.68||moonCenter.z<-.8?distant:satellite;
  }
  if(reduced&&!reducedLast)debris.finish(time);
  reducedLast=reduced;
  if(!reduced&&time-lastImpact>SYSTEM_COLLISION_INTERVAL){
   const impact=findOrbitalImpact(moons,Math.max(previousTime,lastImpact+SYSTEM_COLLISION_INTERVAL),time,moons[grabbed]);
   if(impact){debris.impact(impact);lastImpact=impact.at;}
  }
  const impulse=debris.update(time,reduced,quality,pixelRatio);
  for(const moon of moons){
   moon.mesh.material.uniforms.energy.value=moon.highlight+(moon.impactHeat??0);
   if(!moon.bloom)continue;
   moon.bloom.visible=moon.mesh.visible;
   moon.bloom.position.copy(moon.mesh.position);
   moon.bloom.scale.setScalar(moon.mesh.scale.x*2.15);
   moon.bloom.material.uniforms.opacity.value=.21+moon.highlight*.22;
  }
  camera.position.x=impulse;
  camera.position.y=impulse*.5;
  camera.updateMatrixWorld();
  const focused=moons[grabbed]??moons[selected];
  moonGlow.visible=beam.visible=!!focused?.mesh.visible;
  if(focused?.mesh.visible){
   moonGlow.position.copy(focused.mesh.position);moonGlow.scale.setScalar(focused.radius*1.10);
   beamMaterial.uniforms.tint.value.copy(focused.color);
   beamMaterial.uniforms.time.value=time;
   const end=focused.mesh.position;
   direction.copy(end).normalize();
   for(let i=0;i<17;i++){
    const t=i/16;
    const distance=T.MathUtils.lerp(PLANET_RADIUS,end.length()-focused.radius*.43,t);
    beamPosition.setXYZ(i,direction.x*distance,direction.y*distance+Math.sin(Math.PI*t)*.15,direction.z*distance+.05);
   }
   beamPosition.needsUpdate=true;
  }
  motion.set(mouse.x,mouse.y);
  space.update(time,motion,reduced,quality);
  renderer.render(scene,camera);
  for(const moon of moons){
   const center=moonCenter.setFromMatrixPosition(moon.mesh.matrixWorld);
   projected.copy(center).project(camera);
   projectedEdge.copy(center);projectedEdge.x+=moon.mesh.scale.x;projectedEdge.project(camera);
   const p=layout[moon.id];
   p.x=(1+projected.x)*50; p.y=(1-projected.y)*50;
   p.w=Math.abs(projected.x-projectedEdge.x)*100;
   p.z=center.z;
   p.intact=moon.mesh.visible;
   p.visible=p.intact&&center.z<camera.position.z-.24&&p.x>3&&p.x<97&&p.y>3&&p.y<94&&!isBehindGlobe(center);
  }
  return layout;
 }
 function dispose(){
  if(disposed)return;
  disposed=true;
  for(const moon of moons)moon.debris.mesh.dispose();
  scene.clear();
  pool.dispose();
  renderer.dispose();
 }
 return {draw,pick,drag,zoom,resize,dispose};
}
