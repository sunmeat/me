import * as T from "three";
import {COLLISION_COOLDOWN, IMPACT_END, PLANET_RADIUS, MoonState, RECOVERY_TIME, moonStateAt, randomGenerator, reconstructionWeight} from "./dotnet-planet-model.js";
import {moonFragment} from "./dotnet-planet-shaders.js";

const additive = {transparent:true, depthWrite:false, blending:T.AdditiveBlending};
const pointVertex = `
attribute vec3 tint;
attribute float phase, size;
uniform float time, pixelRatio, opacity, twinkle;
varying vec4 vTint;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(size*pixelRatio*24./max(2.,-p.z),1.,12.);
 float pulse=1.-twinkle*(.18+.18*sin(phase+time*(.62+phase*.18)));
 vTint=vec4(tint,opacity*pulse);
}
`;
const pointFragment = `
varying vec4 vTint;
void main(){
 float r=length(gl_PointCoord-.5)*2.;
 gl_FragColor=vec4(vTint.rgb,(exp(-r*r*5.)-.0067)*(1.-smoothstep(.79,1.,r))*vTint.a);
 #include <colorspace_fragment>
}
`;

// Screen-facing halos add bloom only around emissive bodies and impacts.
export function createBloom(scene, resources){
 const geometry=resources(new T.PlaneGeometry(2,2));
 return (color,opacity)=>{
  const material=resources(new T.ShaderMaterial({...additive,
   uniforms:{tint:{value:color},opacity:{value:opacity}},
   vertexShader:`
    varying vec2 offset;
    void main(){
     offset=position.xy;
     vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
     vec2 scale=vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz));
     center.xy+=offset*scale;
     gl_Position=projectionMatrix*center;
    }`,
   fragmentShader:`
    varying vec2 offset;
    uniform vec3 tint;
    uniform float opacity;
    void main(){
     float radius=dot(offset,offset);
     float alpha=exp(-radius*7.)*(1.-smoothstep(.56,1.,radius))*opacity;
     gl_FragColor=vec4(tint,alpha);
     #include <colorspace_fragment>
    }`,
  }));
  const glow=new T.Mesh(geometry,material);
  glow.renderOrder=5;
  scene.add(glow);
  return glow;
 };
}

function makePoints(resources,count,random,twinkle) {
 const geometry = resources(new T.BufferGeometry());
 const data = {position:new Float32Array(count*3),tint:new Float32Array(count*3),
  phase:new Float32Array(count),size:new Float32Array(count)};
 for (let i=0;i<count;i++) data.phase[i]=random()*9;
 for (const [name,array] of Object.entries(data)) {
  const attribute = new T.BufferAttribute(array,name==="position"||name==="tint"?3:1);
  if (!twinkle && name==="position") attribute.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute(name,attribute);
 }
 const material = resources(new T.ShaderMaterial({...additive,vertexShader:pointVertex,fragmentShader:pointFragment,
  uniforms:{time:{value:0},pixelRatio:{value:1},opacity:{value:1},twinkle:{value:twinkle}},
 }));
 return {points:new T.Points(geometry,material),geometry,material,data};
}

export function createSpace(scene, resources, mobile, nebulaMap) {
 const random = randomGenerator(33885);
 const space = new T.Group();
 scene.add(space);
 const nebula = resources(new T.ShaderMaterial({
  depthWrite:false,transparent:true,
  uniforms:{time:{value:0}, drift:{value:new T.Vector2()}, nebulaMap:{value:nebulaMap}},
  vertexShader:`varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy, .999, 1.);}`,
  fragmentShader:`
   varying vec2 vUv;
   uniform float time;
   uniform vec2 drift;
   uniform sampler2D nebulaMap;
   void main(){
    vec2 p=vUv-.5+drift;
    float border=1.-smoothstep(.35,.50,max(abs(vUv.x-.5),abs(vUv.y-.5)));
    float edge=(1.-smoothstep(.25,.68,length(p)))*border;
    vec3 field=texture2D(nebulaMap,vUv*.80+.07+drift+vec2(time*.0016,-time*.0008)).rgb;
    float n=field.r;
    float warp=texture2D(nebulaMap,vUv*.91+.04+drift+vec2(-time*.0009,time*.0006)).g;
    float filament=exp(-abs(p.y+p.x*.66+.25*(warp-.5))*7.);
    float cloud=pow(max(warp-.23,0.),1.55)*filament;
    float dust=exp(-dot(p-vec2(.31,-.08),p-vec2(.31,-.08))*9.)*n;
    vec3 hue=mix(vec3(.29,.13,.53),vec3(.05,.28,.66),smoothstep(-.35,.36,p.x-p.y*.4));
    vec2 q=vec2(p.x+.31,p.y-.31);
    q=mat2(.8,-.6,.6,.8)*q*vec2(1.,3.8);
    float gal=exp(-length(q)*35.)+.23*exp(-length(q)*12.);
    vec3 color=vec3(.019,.029,.077)+hue*(cloud*1.33+dust*.14)+vec3(.45,.51,.77)*gal*.61;
    gl_FragColor=vec4(color,edge*.82);
    #include <colorspace_fragment>
   }`,
 }));
 const background = new T.Mesh(resources(new T.PlaneGeometry(2,2)),nebula);
 background.frustumCulled=false;
 background.renderOrder=-10;
 scene.add(background);
 const maxStars = mobile ? 540 : 1050;
 const stars = makePoints(resources,maxStars,random,1);
 for (let i=0;i<maxStars;i++) {
  const depth=9+Math.floor(random()*4)*10+random()*8;
  stars.data.position.set([(random()-.5)*depth*.85,(random()-.5)*depth*.85,10-depth],i*3);
  const bright=.12+Math.pow(random(),3.0)*.91;
  stars.data.tint.set([bright*(.65+random()*.48),bright*(.75+random()*.26),bright],i*3);
  stars.data.size[i]=.48+random()**4*1.52;
 }
 stars.points.renderOrder=-9; space.add(stars.points);

 const dust=makePoints(resources,mobile?42:100,random,0);
 for(let i=0;i<dust.data.size.length;i++){
  dust.data.position.set([(random()-.5)*12,(random()-.5)*12,(random()-.7)*14],i*3);
  dust.data.tint.set([.22,.23,.39],i*3);
  dust.data.size[i]=.28+random()*.5;
 }
 dust.material.uniforms.opacity.value=.44;
 space.add(dust.points);

 const stoneGeometry=resources(new T.IcosahedronGeometry(1,0));
 const stoneMaterial=resources(new T.MeshStandardMaterial({color:0x4f4a60,roughness:1,flatShading:true}));
 const rocks=Array.from({length:mobile?4:8},(_,i)=>{
  const rock=new T.Mesh(stoneGeometry,stoneMaterial);
  rock.scale.setScalar(.04+random()*.082);
  rock.position.set((random()-.5)*11,(random()-.5)*11,-4-random()*8);
  space.add(rock);
  return {rock,x:rock.position.x,phase:i+random()*4};
 });
 const tailCount=mobile?43:68, tracks=4;
 const comets=makePoints(resources,tailCount*tracks,random,0);
 comets.points.frustumCulled=false;
 space.add(comets.points);
 const setQuality = (quality,pixelRatio) => {
  stars.geometry.setDrawRange(0,Math.floor(maxStars*quality));
  dust.geometry.setDrawRange(0,Math.floor(dust.data.size.length*quality));
  for(const field of [stars,dust,comets]) field.material.uniforms.pixelRatio.value=pixelRatio;
 };
 function update(time,mouse,reduced,quality) {
  if(!reduced){
   space.position.x+=(mouse.x*.20-space.position.x)*.035;
   space.position.y+=(mouse.y*.20-space.position.y)*.035;
   nebula.uniforms.drift.value.set(-space.position.x*.041,-space.position.y*.041);
  }
  nebula.uniforms.time.value=time;
  stars.material.uniforms.time.value=time;
  dust.points.rotation.z=time*.009;
  for(const {rock,x,phase} of rocks){
   rock.position.x=x+Math.sin(time*.056+phase)*1.1;
   rock.rotation.set(time*.11+phase,time*.08,time*.07);
  }
  const age=(time+4)%47;
  const show=!reduced&&(age<6.3 || (age>29&&age<33.4));
  comets.points.visible=show;
  if(!show)return;
  const shower=age>29, trackCount=shower?(quality>.69?4:2):1;
  const trail=age-(shower?29:0);
  comets.geometry.setDrawRange(0,tailCount*trackCount);
  for(let j=0;j<trackCount;j++){
   for(let i=0;i<tailCount;i++){
    const k=j*tailCount+i, fraction=i/(tailCount-1), t=trail-j*.64-fraction*(shower?.66:2.05);
    const streak=(1-fraction)**2.65*Math.min(1,Math.max(0,t)*5);
    const offset=k*3;
    comets.data.position[offset]=7.1-t*2.63+j*1.2;
    comets.data.position[offset+1]=4.1-t*.94+j*.42+fraction*fraction*.19;
    comets.data.position[offset+2]=-5-t*.25-j*.58;
    comets.data.tint[offset]=.53*streak;
    comets.data.tint[offset+1]=.73*streak;
    comets.data.tint[offset+2]=streak;
    comets.data.size[k]=(shower?.9:1.6)*(1-.66*fraction);
   }
  }
  for(const name of ["position","tint","size"])comets.geometry.getAttribute(name).needsUpdate=true;
 }
 return {update,setQuality};
}

const wedgeVertex = `
attribute vec3 aa,ab,ac,acentre;
varying vec3 vWorld,vNormal,vLocal;
varying vec2 vUv;
void main(){
 vec3 p=position.x<.5?aa:position.x<1.5?ab:position.x<2.5?ac:acentre*position.z;
 vLocal=p;
 vUv=vec2(position.y,0.);
 vec4 world=modelMatrix*instanceMatrix*vec4(p-acentre,1.);
 vWorld=world.xyz; vNormal=vec3(0.,0.,1.);
 gl_Position=projectionMatrix*viewMatrix*world;
}
`;

function wedgeGeometry(resources, mobile) {
 const geometry=resources(new T.InstancedBufferGeometry());
 // Each triangle of a staggered geodesic patch becomes the outer face of a wedge.
 geometry.setAttribute("position",new T.Float32BufferAttribute([
  0,0,0,1,0,0,2,0,0, 0,1,0,3,1,.33,1,1,0, 1,1,0,3,1,.33,2,1,0, 2,1,0,3,1,.33,0,1,0,
 ],3));
 const random=randomGenerator(24891), columns=mobile?8:13, bands=mobile?4:6;
 const rows=Array.from({length:bands+1},(_,row)=>Array.from({length:columns},(_,col)=>{
  const polar=(row+(row===0||row===bands?0:(random()-.5)*.40))*Math.PI/bands;
  const longitude=(col+row*.31+(random()-.5)*.43)*Math.PI*2/columns;
  return new T.Vector3(Math.sin(polar)*Math.cos(longitude), Math.cos(polar), Math.sin(polar)*Math.sin(longitude));
 }));
 const faces=[];
 for(let row=0;row<bands;row++){
  for(let col=0;col<columns;col++){
   const next=(col+1)%columns;
   if(row>0)faces.push([rows[row][col],rows[row][next],rows[row+1][col]]);
   if(row<bands-1)faces.push([rows[row][next],rows[row+1][next],rows[row+1][col]]);
  }
 }
 const centers=faces.map(([a,b,c])=>a.clone().add(b).add(c).multiplyScalar(1/3));
 for(let k=0;k<3;k++) geometry.setAttribute(["aa","ab","ac"][k],
  new T.InstancedBufferAttribute(Float32Array.from(faces.flatMap(face=>face[k].toArray())),3));
 geometry.setAttribute("acentre",new T.InstancedBufferAttribute(Float32Array.from(centers.flatMap(center=>center.toArray())),3));
 return {geometry,centers};
}

const flareVertex = `
varying vec3 vWorld,vNormal;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 vWorld=p.xyz;vNormal=mat3(modelMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*p;
}
`;
const flareFragment = `
uniform vec3 tint;
uniform float strength;
varying vec3 vWorld,vNormal;
void main(){
 float r=abs(dot(normalize(vNormal),normalize(cameraPosition-vWorld)));
 float rim=exp(-r*9.)*smoothstep(.01,.25,r);
 gl_FragColor=vec4(tint,rim*strength);
 #include <colorspace_fragment>
}
`;

export function createDebris(scene, resources, moons, mobile, sphere, bloom) {
 const {geometry,centers}=wedgeGeometry(resources,mobile);
 const random=randomGenerator(38721);
 const dummy=new T.Object3D(), scratch=new T.Vector3(), settled=new T.Vector3();
 const spin=new T.Quaternion(), direction=new T.Vector3(), axis=new T.Vector3();
 const shock=makePoints(resources,mobile?84:190,random,0);
 shock.points.frustumCulled=false;
 scene.add(shock.points);
 const sparks=Array.from({length:shock.data.size.length},(_,i)=>{
  const vector=new T.Vector3(random()-.5,random()-.5,random()-.5).normalize();
  shock.data.size[i]=.48+random()*1.47;
  return {vector, speed:.2+random()*2.45};
 });
 const trailsGeometry=resources(new T.BufferGeometry());
 const trailPositions=new Float32Array(sparks.length*6), trailColors=new Float32Array(sparks.length*6);
 for(const [name,array] of [["position",trailPositions],["color",trailColors]]){
  trailsGeometry.setAttribute(name,new T.BufferAttribute(array,3).setUsage(T.DynamicDrawUsage));
 }
 const trails=new T.LineSegments(trailsGeometry,resources(new T.LineBasicMaterial({...additive,vertexColors:true,opacity:.82})));
 trails.frustumCulled=false;trails.visible=false;scene.add(trails);
 const flashUniforms={tint:{value:new T.Color()},strength:{value:0}};
 const waveMaterial=resources(new T.ShaderMaterial({...additive,vertexShader:flareVertex,fragmentShader:flareFragment,
  side:T.DoubleSide,forceSinglePass:true,uniforms:flashUniforms}));
 const wave=new T.Mesh(sphere,waveMaterial);
 wave.visible=false;scene.add(wave);
 const origin=new T.Vector3(), normal=new T.Vector3(), drift=new T.Vector3(), center=new T.Vector3();
 const flashGlow=bloom(flashUniforms.tint.value,0);
 flashGlow.visible=false;
 let started=-Infinity, activePair=null, activeImpact=null;
 for(const moon of moons){
  const material=resources(new T.ShaderMaterial({vertexShader:wedgeVertex,fragmentShader:moonFragment,side:T.DoubleSide,
   uniforms:{...moon.mesh.material.uniforms,shattered:{value:1}}}));
  const mesh=new T.InstancedMesh(geometry,material,centers.length);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
  const fragments=centers.map(center=>({
   center,
   velocity:center.clone().normalize().multiplyScalar(.10+random()*.54)
    .add(new T.Vector3(random()-.5,random()-.5,random()-.5).multiplyScalar(.41)),
   axis:new T.Vector3(random()-.5,random()-.5,random()-.5).normalize(),
   spin:(random()-.5)*5.8,
   position:new T.Vector3(), flight:new T.Vector3(), absorbed:false,
  }));
  moon.debris={mesh,fragments,origin:new T.Vector3(),pose:new T.Quaternion(),outgoing:new T.Vector3(),elapsed:0};
 }

 function impact(event){
  const {a,b,at,contact,severity}=event;
  started=at;activeImpact=event;activePair=[a,b];
  origin.copy(contact);normal.copy(event.normal);drift.copy(event.drift);center.copy(event.center);
  flashUniforms.tint.value.copy(a.color).lerp(b.color,.5).lerp(new T.Color(0xffdfb1),.52);
  const larger=a.radius>=b.radius?a:b;
  for(const moon of activePair){
   moon.state=MoonState.IMPACT;
   const debris=moon.debris;
   debris.origin.copy(moon===a?event.positionA:event.positionB);
   debris.outgoing.copy(moon===a?event.outgoingA:event.outgoingB);
   debris.pose.copy(moon.mesh.quaternion);
   debris.elapsed=0;
   debris.larger=moon===larger;
   moon.vx+=(moon===a?-1:1)*(.35+severity)*Math.sqrt(1-normal.z**2);
   if(event.kind!=="fragment")continue;
   for(const fragment of debris.fragments){
    fragment.position.copy(fragment.center).multiplyScalar(moon.radius).applyQuaternion(debris.pose).add(debris.origin);
    direction.copy(fragment.position).sub(origin);
    const nearContact=Math.max(0,1-direction.length()/(2*moon.radius));
    direction.normalize();
    fragment.flight.copy(debris.outgoing)
     .addScaledVector(direction,(.10+nearContact*.56)*(.6+severity))
     .addScaledVector(scratch.copy(fragment.velocity).applyQuaternion(debris.pose),.35);
    fragment.absorbed=false;
   }
  }
 }

 function settle(moon,time){
  moon.state=MoonState.ORBITING;
  moon.impactHeat=0;
  moon.cooldown=time+COLLISION_COOLDOWN;
  moon.mesh.visible=true;
  moon.mesh.scale.setScalar(moon.radius);
  moon.debris.mesh.visible=false;
 }

 const smooth=t=>T.MathUtils.smoothstep(t,0,1);
 function updateIntact(moon,age){
  const debris=moon.debris, merged=activeImpact.kind==="merge";
  const recover=smooth((age-(merged?2.2:.65))/(merged?1.9:2.9));
  if(merged){
   const gather=smooth(age/.45);
   scratch.copy(debris.origin).lerp(center,gather).addScaledVector(drift,age);
   const blend=gather*(1-recover);
   const combined=Math.cbrt(activePair[0].radius**3+activePair[1].radius**3);
   moon.mesh.scale.setScalar(T.MathUtils.lerp(moon.radius,debris.larger?combined:0,blend));
   moon.mesh.visible=moon.mesh.scale.x>moon.radius*.12;
  }else{
   scratch.copy(debris.origin).addScaledVector(debris.outgoing,age);
  }
  moon.mesh.position.lerp(scratch,1-recover);
 }

 function updateFragments(moon,age){
  const debris=moon.debris;
  moon.state=moonStateAt(age);
  moon.mesh.visible=moon.state===MoonState.IMPACT;
  debris.mesh.visible=!moon.mesh.visible;
  if(moon.mesh.visible){
   moon.mesh.position.copy(debris.origin).addScaledVector(debris.outgoing,age);
   return;
  }
  const elapsed=age-IMPACT_END, assembly=reconstructionWeight(age);
  const dt=Math.max(0,elapsed-debris.elapsed);
  const steps=Math.max(1,Math.ceil(dt/.045)), step=dt/steps;
  debris.elapsed=elapsed;
  for(let i=0;i<debris.fragments.length;i++){
   const fragment=debris.fragments[i], radius=moon.radius;
   for(let n=0;n<steps&&!fragment.absorbed;n++){
    const distance=fragment.position.length();
    if(distance<PLANET_RADIUS){fragment.absorbed=true;break;}
    fragment.flight.addScaledVector(fragment.position,-.44*step/distance**3);
    fragment.position.addScaledVector(fragment.flight,step);
   }
   axis.copy(fragment.axis).applyQuaternion(debris.pose);
   spin.setFromAxisAngle(axis,fragment.spin*elapsed);
   dummy.quaternion.copy(spin).multiply(debris.pose).slerp(moon.mesh.quaternion,assembly);
   settled.copy(fragment.center).multiplyScalar(radius).applyQuaternion(moon.mesh.quaternion).add(moon.mesh.position);
   dummy.position.copy(fragment.position).lerp(settled,assembly);
   dummy.scale.setScalar(radius*(fragment.absorbed?assembly:1));
   dummy.updateMatrix();
   debris.mesh.setMatrixAt(i,dummy.matrix);
  }
  debris.mesh.instanceMatrix.needsUpdate=true;
 }

 function update(time,reduced,quality,pixelRatio){
  const age=time-started, strength=activeImpact?.severity??0;
  const flash=age>=0&&age<1.15?Math.exp(-age*5.4):0;
  wave.visible=flash>.008&&!reduced;
  flashGlow.visible=wave.visible&&age<.46;
  if(flashGlow.visible){
   flashGlow.position.copy(origin);
   flashGlow.scale.setScalar(.29+age*.85+strength*.28);
   flashGlow.material.uniforms.opacity.value=flash*(.38+strength*1.22);
  }
  if(wave.visible){
   wave.position.copy(origin);
   wave.scale.setScalar(.13+age*(.65+strength*1.35));
   flashUniforms.strength.value=flash*(.35+strength*.94);
  }
  const shattered=activeImpact?.kind==="fragment";
  shock.points.visible=age>=0&&age<(shattered?4.3:1.8)&&!reduced;
  trails.visible=shock.points.visible&&shattered&&age<1.65;
  if(shock.points.visible){
   const count=Math.floor(sparks.length*quality*(shattered?1:.42));
   shock.geometry.setDrawRange(0,count);
   if(trails.visible)trailsGeometry.setDrawRange(0,count*2);
   shock.material.uniforms.pixelRatio.value=pixelRatio;
   const fade=Math.exp(-age*(shattered?1.4:2.8))*(.38+strength*.62);
   const color=flashUniforms.tint.value;
   for(let i=0;i<count;i++){
    const {vector,speed}=sparks[i];
    // Ejecta spreads mainly across the contact plane and carries the pair's orbital drift.
    direction.copy(vector).addScaledVector(normal,-vector.dot(normal)*.77)
     .multiplyScalar(speed*(.24+strength*.63)).add(drift);
    scratch.copy(origin).addScaledVector(direction,age);
    scratch.toArray(shock.data.position,i*3);
    const cool=Math.min(1,age*.54), heat=fade*(.54+speed*.27);
    const r=(color.r+.33)*heat, g=(color.g*(1.-cool*.55)+.1)*heat, b=color.b*(1.-cool*.86)*heat;
    shock.data.tint[i*3]=r;shock.data.tint[i*3+1]=g;shock.data.tint[i*3+2]=b;
    if(trails.visible){
     const offset=i*6;
     scratch.toArray(trailPositions,offset);
     scratch.addScaledVector(direction,-Math.min(age,.09+speed*.052)).toArray(trailPositions,offset+3);
     trailColors[offset]=r;trailColors[offset+1]=g;trailColors[offset+2]=b;
     trailColors[offset+3]=r*.04;trailColors[offset+4]=g*.04;trailColors[offset+5]=b*.04;
    }
   }
   for(const name of ["position","tint"])shock.geometry.getAttribute(name).needsUpdate=true;
   if(trails.visible)for(const name of ["position","color"])trailsGeometry.getAttribute(name).needsUpdate=true;
  }
  if(activePair){
   if(age>=(shattered?RECOVERY_TIME:4.1)){
    for(const moon of activePair)settle(moon,time);
    activePair=null;
   }else for(const moon of activePair){
    moon.impactHeat=(.14+strength*1.15)*Math.exp(-age*(shattered?.88:3.8));
    if(shattered)updateFragments(moon,age);
    else updateIntact(moon,age);
   }
  }
  return !reduced&&age<.34?Math.sin(age*40)*Math.exp(-age*15)*strength*.019:0;
 }
 function finish(time){
  if(activePair)for(const moon of activePair)settle(moon,time);
  activePair=null;activeImpact=null;started=-Infinity;
  update(time,true,1,1);
 }
 return {impact,update,finish};
}
