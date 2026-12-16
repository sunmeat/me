import * as T from "three";
import {CAMERA_Z, PLANET_RADIUS, MoonState, ORBITS, findOrbitalImpact, orbitPosition, trackballPoint, zoomDistance} from "./dotnet-planet-model.js";
import {ATLAS, loadAtlas,promoteSurfaceAtlas} from "./dotnet-planet-texture.js";
import {atmosphereFragment, auroraFragment, cloudFragment, moonFragment, moonGroundFragment, moonGroundVertex, planetFragment, shellVertex, sphereVertex, terrainVertex} from "./dotnet-planet-shaders.js";
import {createBloom, createDebris, createSpace, createVolcano} from "./dotnet-planet-effects.js";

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

// Place the camera above the spherical surface and aim near the local tangent.
export function configureLandingView(center,up,radius,destination,aim){
 destination.copy(center).addScaledVector(up,radius*1.045);
 aim.copy(center).negate().normalize();
 aim.addScaledVector(up,-aim.dot(up)).normalize();
 aim.addScaledVector(up,-.12).normalize();
}

const stormCenters=[[.48,.29],[.16,.59],[.93,.32],[.58,.67],[.73,.63]];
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

export async function createPlanetRenderer(canvas, products, mobile, invalidate) {
 const pool=createResourcePool(), own=pool.own;
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"high-performance"});
 try {
  const textures=await loadAtlas(renderer,mobile);
  textures.forEach(own);
  return createScene(renderer,canvas,products,mobile,textures,pool,invalidate);
 } catch(error) {
  pool.dispose();
  renderer.dispose();
  throw error;
 }
}

function createScene(renderer,canvas,products,mobile,[surfaceMap,reliefMap,weatherMap,nebulaMap],pool,invalidate) {
 const {own}=pool;
 renderer.setClearColor(0x000000,0);
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.17;
 const scene=new T.Scene();
 const overviewFov=43, landingFov=48;
 const camera=new T.PerspectiveCamera(overviewFov,1,.002,112);
 camera.position.z=CAMERA_Z;
 let targetDistance=CAMERA_Z, overviewDistance=CAMERA_Z, viewFov=landingFov,targetViewFov=landingFov;
 let tracked=null, travel=1, departureRadius=CAMERA_Z, departureFov=overviewFov;
 const departure=new T.Quaternion(), arrival=new T.Quaternion();
 const departurePosition=new T.Vector3(0,0,CAMERA_Z), destination=new T.Vector3();
 const departureDirection=new T.Vector3(), destinationDirection=new T.Vector3();
 const pathRotation=new T.Quaternion(), pathStep=new T.Quaternion();
 const landingCenter=new T.Vector3(), landingUp=new T.Vector3(), landingAim=new T.Vector3();
 const shakeOffset=new T.Vector3();
 const overviewAim=new T.Quaternion(), overviewOrientation=new T.Quaternion();
 let lastZoomPoint=null;
 const polar=new T.Vector3();
 const cameraAim=new T.Matrix4(), systemCenter=new T.Vector3();
 const screenRight=new T.Vector3(), worldUp=new T.Vector3(), towardCamera=new T.Vector3();
 const orbitalUp=new T.Vector3();
 const toScreen=new T.Quaternion(), worldRotation=new T.Quaternion();
 camera.updateMatrixWorld();
 const sun=new T.Vector3(-.68,.50,.54).normalize();
 const ambient=new T.HemisphereLight(0x9bb5dd,0x271d38,.9);
 const sunlight=new T.DirectionalLight(0xffedd8,2.1);
 sunlight.position.copy(sun);
 scene.add(ambient,sunlight);
 const sphere=own(new T.SphereGeometry(1,mobile?56:96,mobile?36:56));
 const terrain=own(new T.SphereGeometry(1,mobile?80:120,mobile?52:72));
 const detailedTerrain=own(new T.SphereGeometry(1,mobile?128:192,mobile?80:120));
 const satellite=own(new T.SphereGeometry(1,mobile?34:56,mobile?24:36));
 const distant=own(new T.SphereGeometry(1,32,22));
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
 const planet=mesh(terrain,material(planetFragment,{
  surfaceMap:{value:surfaceMap},reliefMap:{value:reliefMap},weatherMap:{value:weatherMap},
  cloudOffset:{value:0},surfaceDetail:{value:0},
 },{vertexShader:terrainVertex}),PLANET_RADIUS,globe);
 const stormUniforms=stormCenters.map(([u,v])=>new T.Vector3(u,1-v,0));
 const clouds=mesh(sphere,material(cloudFragment,{
  weatherMap:{value:weatherMap},density:{value:1},storms:{value:stormUniforms},surfaceDetail:{value:0},cloudSteps:{value:7},
 },{vertexShader:shellVertex,transparent:true,depthWrite:false}),PLANET_RADIUS*1.047,globe);
 const atmosphere=mesh(sphere,material(atmosphereFragment,{strength:{value:1.35}},additive),PLANET_RADIUS*1.063,axis);
 const aurora=mesh(sphere,material(auroraFragment,{time:{value:0}},{...additive,vertexShader:shellVertex}),PLANET_RADIUS*1.113,axis);
 planet.renderOrder=1;clouds.renderOrder=2;aurora.renderOrder=3;atmosphere.renderOrder=4;
 const volcano=createVolcano(globe,own,mobile);
 const angular=(id,mesh,yaw=0,pitch=0)=>({id,mesh,yaw,pitch,vx:0,vy:0,ramp:1});
 world.rotation.set(-.17,-1.30,0,"YXZ");
 // Start with the first major collision on the near side of the globe.
 orbiters.quaternion.copy(world.quaternion).invert();
 orbiters.rotateY(2.35);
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
 const ground=mesh(own(new T.SphereGeometry(1,mobile?156:256,mobile?104:176)),
  material(moonGroundFragment,{stoneTint:{value:new T.Color()}},{vertexShader:moonGroundVertex}),1,scene);
 ground.visible=false;
 const groundHit=new T.Vector3(), groundBounds=new T.Sphere();
 const bodies=moons.map(moon=>moon.mesh);
 const globeBounds=new T.Sphere(systemCenter,PLANET_RADIUS*1.012), globeHit=new T.Vector3();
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
 let time=0,worldSpin=0,quality=.76,pixelRatio=1;
 let accumulated=0,samples=0,qualityWindow=0,seenFirstFrame=false,reducedLast=false,disposed=false;
 let framebufferWidth=0, framebufferHeight=0, detailRequested=false, framingShift=0;
 const anchor=canvas.parentElement;
 let stageWidth=1, stageHeight=1, offsetX=0, offsetY=0, anchorWidth=1, anchorHeight=1;
 const geography=ATLAS.map(([name,u,v,kind])=>{
  const latitude=v*Math.PI, longitude=u*Math.PI*2;
  const local=new T.Vector3(-Math.cos(longitude)*Math.sin(latitude),Math.cos(latitude),Math.sin(longitude)*Math.sin(latitude));
  return {name,kind,local,x:0,y:0,visible:false};
 });
 const geoOrder=[...geography], activeGeography=[];
 const labelPosition=new T.Vector3(), labelNormal=new T.Vector3(), labelDirection=new T.Vector3();
 const screen=(v)=>{
  v.x=(1+v.x)*stageWidth/2+offsetX;
  v.y=(1-v.y)*stageHeight/2+offsetY;
  return v;
 };
 function resize() {
  const preferredDpr=Math.min(devicePixelRatio||1,mobile?1.2:1.5);
  const rect=canvas.getBoundingClientRect(), box=anchor.getBoundingClientRect();
  stageWidth=Math.max(1,rect.width);stageHeight=Math.max(1,rect.height);
  anchorWidth=Math.max(1,box.width);anchorHeight=Math.max(1,box.height);
  offsetX=rect.left-box.left;offsetY=rect.top-box.top;
  updateFraming();
  pixelRatio=Math.min(preferredDpr*(.48+.52*quality),Math.sqrt((mobile?480000:1050000)/(stageWidth*stageHeight)));
  const width=Math.round(stageWidth*pixelRatio), height=Math.round(stageHeight*pixelRatio);
  if(width===framebufferWidth&&height===framebufferHeight)return;
  framebufferWidth=width;framebufferHeight=height;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(stageWidth,stageHeight,false);
  space.setQuality(quality,pixelRatio);
 }
 function updateFraming(){
  // One pixel scale in both axes; center the optical axis in landing mode.
  // Off-axis wide-angle projection made the globe look elliptical.
  const x=T.MathUtils.lerp((anchorHeight-anchorWidth)*.5+offsetX,(anchorHeight-stageWidth)*.5,framingShift);
  const y=T.MathUtils.lerp(offsetY,(anchorHeight-stageHeight)*.5,framingShift);
  camera.setViewOffset(anchorHeight,anchorHeight,x,y,stageWidth,stageHeight);
 }
 function adapt(seconds) {
  if(!seconds)return;
  accumulated+=seconds; samples++;
  if(accumulated<1.4)return;
  const frame=accumulated/samples;
  const target=mobile?.022:.0175;
  qualityWindow+=accumulated;
  if(frame>target*1.09&&quality>.41){
   quality=Math.max(.41,quality-.13);
   qualityWindow=0;resize();
  }else if(frame<target*.98&&qualityWindow>9&&quality<1){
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
  const radius=anchorHeight/2*PLANET_RADIUS/
   (Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.sqrt(camera.position.lengthSq()-PLANET_RADIUS**2));
  const startX=x===undefined?0:(x-dx-centerX)/radius;
  const startY=y===undefined?0:(centerY-y+dy)/radius;
  trackballPoint(startX,startY,dragFrom);
  trackballPoint(startX+dx/radius,startY-dy/radius,dragTo);
  rotation.setFromUnitVectors(dragFrom,dragTo);
  toScreen.copy(camera.quaternion).invert();
  worldRotation.copy(camera.quaternion).multiply(rotation).multiply(toScreen);
  world.quaternion.premultiply(worldRotation).normalize();
  rotationAxis.set(worldRotation.x,worldRotation.y,worldRotation.z);
  const tilt=rotationAxis.length();
  globeVelocity.copy(rotationAxis).normalize()
   .multiplyScalar(reduced?0:Math.min(5,2*Math.atan2(tilt,worldRotation.w)/seconds));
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
 function pointRay(clientX,clientY,rect){
  cursor.set((clientX-rect.left)*2/rect.width-1,1-(clientY-rect.top)*2/rect.height);
  raycaster.setFromCamera(cursor,camera);
 }
 function pick(clientX,clientY) {
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return null;
  pointRay(clientX,clientY,rect);
  intersect.length=0;
  raycaster.intersectObjects(bodies,false,intersect);
  const hit=intersect.find(({object})=>object.visible&&object.userData.bodyId!==tracked);
  if(ground.visible&&raycaster.ray.intersectSphere(groundBounds,groundHit)
   &&(!hit||groundHit.distanceToSquared(camera.position)<hit.distance**2)){
   if(!raycaster.ray.intersectSphere(globeBounds,globeHit)||groundHit.distanceToSquared(camera.position)<globeHit.distanceToSquared(camera.position))return null;
  }
  if(raycaster.ray.intersectSphere(globeBounds,globeHit)
   &&(!hit||globeHit.distanceToSquared(camera.position)<hit.distance**2))return -1;
  if(hit)return hit.object.userData.bodyId;
  if(!mobile)return null;
  // Give small moons a little touch slop without overriding an actual globe hit.
  let nearest=null, distance=14;
  for(let i=0;i<layout.length;i++){
   const p=layout[i];
   if(!p.visible)continue;
   const candidate=Math.hypot(clientX-rect.left+offsetX-p.x*anchorWidth/100,clientY-rect.top+offsetY-p.y*anchorHeight/100);
   if(candidate<distance){nearest=i;distance=candidate;}
  }
  return nearest;
 }
 function isBehindGlobe(center){
  rayDirection.copy(center).sub(camera.position);
  const t=-camera.position.dot(rayDirection)/rayDirection.lengthSq();
  return t>0&&t<1&&direction.copy(camera.position).addScaledVector(rayDirection,t).lengthSq()<PLANET_RADIUS**2;
 }
 function aimZoom(point){
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const x=point?.x??rect.left-offsetX+anchorWidth*.61;
  const y=point?.y??rect.top-offsetY+anchorHeight*.47;
  const at=point?.at??performance.now();
  const last=lastZoomPoint;
  lastZoomPoint={x,y,at};
  if(last&&at-last.at<380&&Math.hypot(x-last.x,y-last.y)<14)return;
  pointRay(x,y,rect);
  if(!raycaster.ray.intersectSphere(globeBounds,globeHit))return;
  worldUp.set(0,1,0).applyQuaternion(camera.quaternion);
  cameraAim.lookAt(globeHit,systemCenter,worldUp);
  overviewAim.setFromRotationMatrix(cameraAim);
 }
 function zoom(amount,reset=false,point){
  if(tracked!==null){
   const next=reset?landingFov:T.MathUtils.clamp(targetViewFov*Math.exp(amount),30,60);
   if(next===targetViewFov)return false;
   targetViewFov=next;
   return true;
  }
  const next=reset?CAMERA_Z:zoomDistance(targetDistance,amount);
  if(next===targetDistance)return false;
  if(reset)lastZoomPoint=null;
  if(next<targetDistance)aimZoom(point);
  targetDistance=next;
  return true;
 }
 function toggleMoonView(id){
  if(id!==tracked&&!moons[id]?.mesh.visible)return tracked;
  tracked=id===tracked?null:id;
  if(tracked!==null){
   viewFov=targetViewFov=landingFov;
   const {tilt,node}=ORBITS[tracked];
   orbitalUp.set(Math.sin(node)*Math.sin(tilt),-Math.cos(node)*Math.sin(tilt),Math.cos(tilt));
   worldUp.copy(orbitalUp).applyQuaternion(orbiters.quaternion).applyQuaternion(world.quaternion);
   if(worldUp.dot(screenRight.set(0,1,0).applyQuaternion(camera.quaternion))<0)orbitalUp.negate();
  }else{targetDistance=CAMERA_Z;lastZoomPoint=null;}
  departure.copy(camera.quaternion);
  departureRadius=camera.position.length();
  departurePosition.copy(camera.position);
  departureFov=camera.fov;
  travel=0;
  return tracked;
 }
 function positionCamera(dt,reduced){
  travel=reduced?1:Math.min(1,travel+dt/2.05);
  const t=travel*travel*(3-2*travel);
  const moon=moons[tracked];
  let fov=overviewFov;
  const zoom=T.MathUtils.smoothstep(CAMERA_Z-overviewDistance,0,4.2);
  arrival.identity().slerp(overviewAim,zoom);
  overviewOrientation.slerp(arrival,reduced?1:1-Math.exp(-dt*6.8));
  arrival.copy(overviewOrientation);
  destination.set(0,0,overviewDistance).applyQuaternion(arrival);
  ground.visible=!!moon;
  if(moon){
   landingCenter.copy(moon.mesh.position).applyQuaternion(orbiters.quaternion).applyQuaternion(world.quaternion);
   polar.copy(landingCenter).normalize();
   worldUp.copy(orbitalUp).applyQuaternion(orbiters.quaternion).applyQuaternion(world.quaternion);
   worldUp.addScaledVector(polar,-worldUp.dot(polar)).normalize();
   landingUp.copy(worldUp).multiplyScalar(.754).addScaledVector(polar,-.657).normalize();
   configureLandingView(landingCenter,landingUp,moon.mesh.scale.x,destination,landingAim);
   cameraAim.lookAt(destination,labelPosition.copy(destination).add(landingAim),landingUp);
   arrival.setFromRotationMatrix(cameraAim);
   ground.position.copy(landingCenter);
   ground.scale.setScalar(moon.mesh.scale.x);
   ground.quaternion.copy(arrival);
   ground.material.uniforms.stoneTint.value.copy(moon.color);
   groundBounds.center.copy(landingCenter);
   groundBounds.radius=moon.mesh.scale.x;
   viewFov=reduced?targetViewFov:T.MathUtils.lerp(viewFov,targetViewFov,1-Math.exp(-dt*13));
   fov=viewFov;
  }
  camera.quaternion.copy(departure).slerp(arrival,t);
  departureDirection.copy(departurePosition).normalize();
  destinationDirection.copy(destination).normalize();
  pathRotation.setFromUnitVectors(departureDirection,destinationDirection);
  pathStep.identity().slerp(pathRotation,t);
  camera.position.copy(departureDirection).applyQuaternion(pathStep)
   .multiplyScalar(T.MathUtils.lerp(departureRadius,destination.length(),t));
  if(moon){
   // Approach the landing point from above its local horizon.
   camera.position.addScaledVector(landingUp,Math.sin(Math.PI*t)*.48);
  }
  const nextShift=reduced?Number(!!moon):T.MathUtils.lerp(framingShift,Number(!!moon),1-Math.exp(-dt*3.9));
  const nextFov=T.MathUtils.lerp(departureFov,fov,t);
  if(Math.abs(nextShift-framingShift)>.0001||nextFov!==camera.fov){
   framingShift=nextShift;
   camera.fov=nextFov;
   updateFraming();
  }
  camera.updateMatrixWorld();
 }
 function foregroundBlocks(point){
  if(!ground.visible)return false;
  labelDirection.copy(point).sub(camera.position);
  const fraction=labelNormal.copy(ground.position).sub(camera.position).dot(labelDirection)/labelDirection.lengthSq();
  if(fraction<=0||fraction>=1)return false;
  return labelDirection.multiplyScalar(fraction).add(camera.position).distanceToSquared(ground.position)<groundBounds.radius**2;
 }
 function placeGeography(close){
  const limit=tracked!==null?10:Math.round(T.MathUtils.lerp(6,14,close));
  for(const entry of geography){
   const point=labelPosition.copy(entry.local).multiplyScalar(PLANET_RADIUS);
   globe.localToWorld(point);
   labelNormal.copy(point).normalize();
   entry.facing=labelNormal.dot(labelDirection.copy(camera.position).sub(point).normalize());
   entry.visible=false;
   if(entry.facing<.47||foregroundBlocks(point))continue;
   screen(point.project(camera));
   if(point.z<-1||point.z>1||point.x<31||point.x>anchorWidth-31||point.y<16||point.y>anchorHeight-18)continue;
   entry.x=point.x;entry.y=point.y;
   entry.ready=true;
  }
  geoOrder.sort((a,b)=>((a.kind===1?1:0)-(b.kind===1?1:0))*2+b.facing-a.facing);
  activeGeography.length=0;
  for(const entry of geoOrder){
   if(!entry.ready)continue;
   entry.ready=false;
   if(activeGeography.length>=limit)continue;
   const width=entry.name.length*(entry.kind===0?8:6.7)+16;
   if(activeGeography.some(label=>Math.abs(entry.y-label.y)<27&&Math.abs(entry.x-label.x)<(width+label.width)*.5))continue;
   entry.width=width;entry.visible=true;
   activeGeography.push(entry);
  }
 }
 function draw(seconds,{grabbed,selected,mouse,scroll,reduced}) {
  const dt=reduced?0:Math.min(seconds,1);
  if(seenFirstFrame&&!reduced)adapt(seconds);
  seenFirstFrame=true;
  const previousTime=time;
  time+=dt;
  overviewDistance=reduced?targetDistance:T.MathUtils.lerp(overviewDistance,targetDistance,1-Math.exp(-dt*13));
  advanceGlobe(dt,grabbed,reduced);
  globe.rotation.y=worldSpin;
  for(const moon of moons){
   orbitPosition(ORBITS[moon.id],time,moon.mesh.position);
   const uniforms=moon.mesh.material.uniforms;
   uniforms.time.value=time;
   advance(moon,dt,grabbed,reduced);
  }
  if(reduced&&!reducedLast)debris.finish(time);
  reducedLast=reduced;
  let shake=0;
  if(!reduced){
   // Active events only remove their own bodies from orbital contact detection.
   let impact;
   while((impact=findOrbitalImpact(moons,previousTime,time)))debris.impact(impact);
   shake=debris.update(time,quality,pixelRatio,camera.position,orbiters.matrixWorld);
  }
  if(tracked!==null&&!moons[tracked].mesh.visible)toggleMoonView(tracked);
  positionCamera(dt,reduced);
  if(shake>0){
   const travelShake=tracked===null?shake:.0011*shake;
   shakeOffset.set(Math.sin(time*91)*travelShake,Math.sin(time*73+.5)*travelShake*.69,0).applyQuaternion(camera.quaternion);
   camera.position.add(shakeOffset);
   camera.rotateZ(Math.sin(time*49)*shake*.15);
   camera.rotateX(Math.sin(time*67)*shake*.19);
   camera.updateMatrixWorld();
  }
  const close=T.MathUtils.smoothstep(CAMERA_Z-camera.position.length(),.6,5.5);
  if(!detailRequested&&close>.38){
   detailRequested=true;
   promoteSurfaceAtlas(renderer,surfaceMap,reliefMap,()=>!disposed)
    .then(promoted=>{if(promoted)invalidate?.();}).catch(()=>{});
  }
  planet.geometry=close>.34&&quality>.82?detailedTerrain:terrain;
  planet.material.uniforms.surfaceDetail.value=T.MathUtils.lerp(.16,quality,close);
  clouds.rotation.y=time*.021;
  planet.material.uniforms.cloudOffset.value=-clouds.rotation.y/(Math.PI*2);
  const weather=clouds.material.uniforms;
  weather.surfaceDetail.value=planet.material.uniforms.surfaceDetail.value;
  weather.cloudSteps.value=quality>.82?7:quality>.60?5:3;
  weather.density.value=.98+Math.sin(time*.071)*.08;
  for(let i=0;i<stormUniforms.length;i++){
   const period=[3.9,5.3,4.5,6.2,5.6][i];
   const age=(time+.93+i*1.43)%period;
   const pulse=(start,width)=>Math.exp(-Math.pow((age-start)/width,2));
   stormUniforms[i].z=reduced?0:pulse(.14,.058)*1.55+pulse(.31,.072)*1.05+pulse(.52,.12)*.68+pulse(.73,.085)*.77;
  }
  aurora.material.uniforms.time.value=time;
  for(const moon of moons){
   moon.mesh.material.uniforms.energy.value=moon.impactHeat??0;
   moonCenter.copy(moon.mesh.position).applyQuaternion(orbiters.quaternion).applyQuaternion(world.quaternion);
   moon.mesh.geometry=quality<.68||moonCenter.distanceTo(camera.position)>8.5?distant:satellite;
   if(!moon.bloom)continue;
   moon.bloom.visible=moon.mesh.visible;
   moon.bloom.position.copy(moon.mesh.position);
   moon.bloom.scale.setScalar(moon.mesh.scale.x*2.15);
   moon.bloom.material.uniforms.opacity.value=.21;
  }

  if(ground.visible){
   moons[tracked].mesh.visible=false;
   if(moons[tracked].bloom)moons[tracked].bloom.visible=false;
  }
  const focused=tracked===null?(moons[grabbed]??moons[selected]):null;
  moonGlow.visible=false;
  beam.visible=!!focused?.mesh.visible;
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
  space.update(time,motion,scroll,reduced,quality,camera);
  volcano.update(time,quality,pixelRatio,reduced);
  renderer.render(scene,camera);
  if(ground.visible)moons[tracked].mesh.visible=true;
  placeGeography(close);
  screenRight.set(1,0,0).applyQuaternion(camera.quaternion);
  for(const moon of moons){
   const center=moonCenter.setFromMatrixPosition(moon.mesh.matrixWorld);
   screen(projected.copy(center).project(camera));
   screen(projectedEdge.copy(center).addScaledVector(screenRight,moon.mesh.scale.x).project(camera));
   const p=layout[moon.id];
   p.x=projected.x*100/anchorWidth;p.y=projected.y*100/anchorHeight;
   p.w=Math.abs(projected.x-projectedEdge.x)*200/anchorWidth;
   p.z=CAMERA_Z+towardCamera.copy(center).applyMatrix4(camera.matrixWorldInverse).z;
   p.intact=moon.mesh.visible;
   p.visible=p.intact&&moon.id!==tracked&&projected.z>=-1&&projected.z<=1&&projected.x-offsetX>7&&projected.x-offsetX<stageWidth-7&&projected.y-offsetY>8
    &&projected.y-offsetY<stageHeight-14&&!isBehindGlobe(center)&&!foregroundBlocks(center);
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
 return {geography,draw,pick,drag,zoom,resize,dispose,toggleMoonView,moonView:()=>tracked};
}
