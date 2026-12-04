import * as T from "three";
import {IMPACT_END, PLANET_RADIUS, MoonState, RECOVERY_TIME, moonStateAt, randomGenerator, reconstructionWeight} from "./dotnet-planet-model.js";
import {noise} from "./dotnet-planet-shaders.js";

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
  side:T.BackSide,
  uniforms:{nebulaMap:{value:nebulaMap}},
  vertexShader:`
   varying vec3 sky;
   varying vec4 clip;
   void main(){
    sky=position;
    clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position=clip;
   }
  `,
  fragmentShader:`
   varying vec3 sky;
   varying vec4 clip;
   uniform sampler2D nebulaMap;
   void main(){
    vec3 n=normalize(sky);
    vec2 uv=vec2(atan(n.z,n.x)/6.2831853+.5,asin(n.y)/3.14159265+.5);
    vec3 field=texture2D(nebulaMap,uv*vec2(3.,1.)).rgb;
    vec3 plane=normalize(vec3(.39,.67,.37));
    float lane=dot(n,plane);
    float filament=exp(-abs(lane+.13*(field.g-.5))*7.);
    float nebular=pow(max(field.r-.20,0.),1.6)*filament;
    vec3 tint=mix(vec3(.23,.093,.42),vec3(.052,.21,.38),field.b);
    vec3 color=vec3(.003,.005,.012)+tint*nebular*.60+vec3(.10,.13,.19)*filament*.18;
    vec2 edge=abs(clip.xy/clip.w);
    float fade=1.-smoothstep(.65,1.,max(edge.x,edge.y));
    gl_FragColor=vec4(color,fade*.81);
    #include <colorspace_fragment>
   }`,
 }));
 const background = new T.Mesh(resources(new T.SphereGeometry(1,48,28)),nebula);
 background.scale.setScalar(72);
 background.renderOrder=-10;
 scene.add(background);
 const radial=(radius,min=0)=>{
  const y=random()*2-1, theta=random()*Math.PI*2, ring=Math.sqrt(1-y*y);
  const distance=min+random()*(radius-min);
  return [ring*Math.cos(theta)*distance,y*distance,ring*Math.sin(theta)*distance];
 };
 const maxStars = mobile ? 950 : 1900;
 const stars = makePoints(resources,maxStars,random,1);
 for (let i=0;i<maxStars;i++) {
  stars.data.position.set(radial(67,35),i*3);
  const bright=.25+Math.pow(random(),2.1)*.92;
  stars.data.tint.set([bright*(.65+random()*.48),bright*(.75+random()*.26),bright],i*3);
  stars.data.size[i]=2.9+random()**5*4.1;
 }
 stars.points.renderOrder=-9; space.add(stars.points);

 const dust=makePoints(resources,mobile?42:100,random,0);
 for(let i=0;i<dust.data.size.length;i++){
  dust.data.position.set(radial(21,7),i*3);
  dust.data.tint.set([.22,.23,.39],i*3);
  dust.data.size[i]=.28+random()*.5;
 }
 dust.material.uniforms.opacity.value=.44;
 space.add(dust.points);

 const stoneGeometries=Array.from({length:4},()=>{
  const geometry=resources(new T.IcosahedronGeometry(1,1));
  const vertices=geometry.getAttribute("position");
  const point=new T.Vector3();
  for(let i=0;i<vertices.count;i++){
   point.fromBufferAttribute(vertices,i);
   const lump=.72+.20*Math.sin(point.x*5+point.y*7)+.12*Math.cos(point.z*11+point.y*9);
   vertices.setXYZ(i,point.x*lump,point.y*lump,point.z*lump);
  }
  geometry.computeVertexNormals();
  return geometry;
 });
 const stoneMaterial=resources(new T.MeshStandardMaterial({color:0x201f26,roughness:.97,flatShading:true}));
 const rocks=Array.from({length:mobile?16:30},(_,i)=>{
  const rock=new T.Mesh(stoneGeometries[i%stoneGeometries.length],stoneMaterial);
  rock.scale.setScalar(.04+random()**2*.16);
  rock.position.fromArray(radial(16,5.4));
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
 function update(time,mouse,scroll,reduced,quality,camera){
  background.position.copy(camera.position);
  const drift=reduced?0:Math.tanh(scroll*1.45);
  background.rotation.x=drift*.038;
  space.position.set(reduced?0:mouse.x*.12,drift*1.8+(reduced?0:mouse.y*.12),drift*.65);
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

const fragmentVertex = `
varying vec3 rock,world;
void main(){
 rock=position;
 vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
 world=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
}
`;
const fragmentFragment = `
${noise}
uniform vec3 sun,stone;
uniform float heat;
varying vec3 rock,world;
void main(){
 vec3 p=normalize(rock), eye=normalize(cameraPosition-world);
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 float lit=max(0.,dot(n,sun));
 float grain=fbm(p*17.);
 float fractures=pow(1.-abs(2.*noise3(p*7.+vec3(grain))-1.),10.);
 float glow=heat*(fractures*.95+smoothstep(.58,.82,grain)*.46);
 float edge=pow(1.-max(0.,dot(n,eye)),2.);
 vec3 base=mix(vec3(.030,.022,.019),stone,.23)*(.35+grain*.65);
 vec3 color=base*(.14+lit*1.6)+(vec3(1.9,.26,.026)*glow+vec3(.64,.07,.016)*heat*edge);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;

function fragmentGeometry(resources,mobile){
 const geometry=resources(new T.SphereGeometry(1,mobile?10:14,mobile?7:10));
 const vertices=geometry.getAttribute("position"), p=new T.Vector3();
 for(let i=0;i<vertices.count;i++){
  p.fromBufferAttribute(vertices,i);
  const lobe=.86+.17*Math.sin(p.x*6+p.y*3+p.z*2)+.11*Math.cos(p.y*9-p.z*5);
  const chip=1.-.27*Math.exp(-4*(1-p.x*.69+p.y*.54+p.z*.45));
  p.multiplyScalar(lobe*chip);
  vertices.setXYZ(i,p.x,p.y,p.z);
 }
 return geometry;
}

const plumeVertex = `
varying vec3 local,eye;
void main(){
 local=position;
 vec3 d=cameraPosition-modelMatrix[3].xyz;
 eye=vec3(dot(d,modelMatrix[0].xyz)/dot(modelMatrix[0].xyz,modelMatrix[0].xyz),
          dot(d,modelMatrix[1].xyz)/dot(modelMatrix[1].xyz,modelMatrix[1].xyz),
          dot(d,modelMatrix[2].xyz)/dot(modelMatrix[2].xyz,modelMatrix[2].xyz));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;
const plumeFragment = `
uniform vec3 tint;
uniform float strength,age;
varying vec3 local,eye;
${noise}
void main(){
 vec3 p=normalize(local), ray=normalize(p-eye);
 float lengthInside=max(0.,-2.*dot(p,ray));
 float opacity=0.,radiant=0.;
 for(int i=0;i<6;i++){
  vec3 q=p+ray*(float(i)+.5)*(lengthInside/6.);
  float radius=length(q);
  float filaments=fbm(q*5.4-vec3(age*1.45));
  float edge=radius-.63+(filaments-.5)*.31;
  float shell=exp(-31.36*edge*edge);
  float density=smoothstep(.21,.77,filaments+.20)*(1.-smoothstep(.48,.99,radius));
  opacity+=density*(.63+.75*shell);
  radiant+=density*exp(-radius*2.2);
 }
 vec3 hue=mix(tint*.62,vec3(1.,.69,.31),clamp(radiant*.79*exp(-age*2.15),0.,1.));
 gl_FragColor=vec4(hue,(1.-exp(-opacity*lengthInside*.39))*strength);
 #include <colorspace_fragment>
}
`;

function impactVisual(scene,resources,mobile,sphere,bloom,seed){
 const random=randomGenerator(seed);
 const shock=makePoints(resources,mobile?260:580,random,0);
 shock.geometry.getAttribute("tint").setUsage(T.DynamicDrawUsage);
 shock.points.frustumCulled=false;
 shock.material.vertexShader=pointVertex.replace("12.);","24.);");
 shock.material.fragmentShader=pointFragment.replace("exp(-r*r*5.)","(.64*exp(-r*r*9.)+.36*exp(-r*r*2.8))");
 scene.add(shock.points);
 const sparks=Array.from({length:shock.data.size.length},(_,i)=>{
  const vector=new T.Vector3(random()-.5,random()-.5,random()-.5).normalize();
  shock.data.size[i]=.24+random()**3*2.28;
  return {vector,speed:.19+random()**1.6*4.2,life:.54+random()**2*3.5,delay:random()**2*.26};
 });
 const trailsGeometry=resources(new T.BufferGeometry());
 const trailPositions=new Float32Array(sparks.length*6), trailColors=new Float32Array(sparks.length*6);
 for(const [name,array] of [["position",trailPositions],["color",trailColors]]){
  trailsGeometry.setAttribute(name,new T.BufferAttribute(array,3).setUsage(T.DynamicDrawUsage));
 }
 const trails=new T.LineSegments(trailsGeometry,resources(new T.LineBasicMaterial({...additive,vertexColors:true,opacity:.77})));
 trails.frustumCulled=false;scene.add(trails);
 const tint=new T.Color();
 const uniforms={tint:{value:tint},strength:{value:0},age:{value:0}};
 const plume=new T.Mesh(sphere,resources(new T.ShaderMaterial({...additive,vertexShader:plumeVertex,
  fragmentShader:plumeFragment,uniforms})));
 plume.renderOrder=5;
 scene.add(plume);
 const flash=bloom(new T.Color(0xfff6df),0);
 const halo=bloom(new T.Color(0xff7224),0);
 const origin=new T.Vector3(), normal=new T.Vector3(), drift=new T.Vector3();
 const launch=new T.Vector3(), position=new T.Vector3();
 const hot=new T.Color(0xffdfb6), cool=new T.Color(0xe35c1c);
 let event=null;
 function start(impact){
  event=impact;
  origin.copy(impact.contact);normal.copy(impact.normal);drift.copy(impact.drift);
  plume.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,normal);
 }
 function update(time,quality,pixelRatio){
  const age=event?time-event.at:Infinity;
  const shattered=event?.kind==="fragment";
  const active=age>=0&&age<(shattered?5.4:2.0);
  shock.points.visible=active;
  trails.visible=active&&age<1.6;
  plume.visible=active&&shattered&&age<3.9;
  flash.visible=active&&age<.48;
  halo.visible=active&&shattered&&age<1.32;
  if(!active)return;
  const power=.16+.84*event.severity;
  tint.copy(hot).lerp(cool,1-Math.exp(-age*1.66));
  if(halo.visible){
   halo.position.copy(origin).addScaledVector(drift,age*.65);
   halo.scale.setScalar(.31+power*.54+age*1.28);
   halo.material.uniforms.opacity.value=Math.exp(-age*4.3)*power*.77;
  }
  if(flash.visible){
   flash.position.copy(origin);
   flash.scale.setScalar(.23+power*.56+age*.94);
   flash.material.uniforms.opacity.value=Math.exp(-age*9)*(.58+power*1.28);
  }
  if(plume.visible){
   plume.position.copy(origin).addScaledVector(drift,age);
   const width=.16+age*(.55+power*.98);
   plume.scale.set(width,width*(.39+age*.063),width*.89);
   uniforms.strength.value=Math.exp(-age*.97)*power*1.44;
   uniforms.age.value=age;
  }
  const count=Math.floor(sparks.length*quality*(shattered?1:.34));
  shock.geometry.setDrawRange(0,count);
  trailsGeometry.setDrawRange(0,count*2);
  shock.material.uniforms.pixelRatio.value=pixelRatio;
  for(let i=0;i<count;i++){
   const {vector,speed,delay,life}=sparks[i];
   const flight=Math.max(0,age-delay);
   const ignite=T.MathUtils.smoothstep(age,delay,delay+.035);
   const survive=1.-T.MathUtils.smoothstep(flight,life*.55,life);
   launch.copy(vector).addScaledVector(normal,-vector.dot(normal)*.61)
    .multiplyScalar(speed*(.18+power*.72)).add(drift);
   position.copy(origin).addScaledVector(launch,flight);
   position.addScaledVector(origin,-.016*age*age/Math.max(1,origin.lengthSq()));
   position.toArray(shock.data.position,i*3);
   const heat=Math.exp(-flight*(.59+speed*.53))*(.55+power*1.20)*ignite*survive;
   const r=tint.r*heat,g=tint.g*heat,b=tint.b*heat;
   shock.data.tint.set([r,g,b],i*3);
   if(trails.visible){
    const offset=i*6;
    position.toArray(trailPositions,offset);
    position.addScaledVector(launch,-Math.min(flight,.042+speed*.081)).toArray(trailPositions,offset+3);
    trailColors.set([r,g,b,r*.015,g*.015,b*.015],offset);
   }
  }
  for(const name of ["position","tint"])shock.geometry.getAttribute(name).needsUpdate=true;
  if(trails.visible)for(const name of ["position","color"])trailsGeometry.getAttribute(name).needsUpdate=true;
 }
 function stop(){event=null;update(0,1,1);}
 return {start,update,stop};
}

export function createDebris(scene, resources, moons, mobile, sphere, bloom) {
 const geometry=fragmentGeometry(resources,mobile);
 const random=randomGenerator(38721);
 const dummy=new T.Object3D(), scratch=new T.Vector3(), settled=new T.Vector3();
 const spin=new T.Quaternion(), direction=new T.Vector3(), axis=new T.Vector3();
 const origin=new T.Vector3(), worldImpact=new T.Vector3();
 const active=new Set(), visuals=new Set(), available=[];
 for(const moon of moons){
  const count=mobile?68:126;
  const heat={value:0};
  const material=resources(new T.ShaderMaterial({vertexShader:fragmentVertex,fragmentShader:fragmentFragment,
   uniforms:{sun:moon.mesh.material.uniforms.sun,stone:{value:moon.color},heat}}));
  const mesh=new T.InstancedMesh(geometry,material,count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
  const fragments=Array.from({length:count},()=>{
   const center=new T.Vector3(random()-.5,random()-.5,random()-.5).normalize().multiplyScalar(.47+random()*.42);
   const size=.030+random()**2.7*.255;
   return {center,size,shape:new T.Vector3(.56+random()*.75,.51+random()*.77,.56+random()*.79),
    velocity:center.clone().normalize().multiplyScalar(.15+random()*.76)
     .add(new T.Vector3(random()-.5,random()-.5,random()-.5).multiplyScalar(.54)),
    axis:new T.Vector3(random()-.5,random()-.5,random()-.5).normalize(),
    spin:(random()-.5)*7.3,
    position:new T.Vector3(),flight:new T.Vector3(),absorbed:false,
   };
  });
  moon.debris={mesh,fragments,origin:new T.Vector3(),pose:new T.Quaternion(),outgoing:new T.Vector3(),elapsed:0};
 }

 function impact(event){
  const {severity,kind,chain,bodies}=event;
  active.add(event);
  for(const pair of chain){
   const visual=available.pop()??impactVisual(scene,resources,mobile,sphere,bloom,38721+visuals.size);
   const flash=kind==="fragment"?{...pair,kind,severity:Math.max(pair.severity,severity*.54)}:pair;
   visual.start(flash);
   visuals.add({visual,end:pair.at+5.4});
  }
  for(const [moon,pair] of bodies){
   moon.state=MoonState.IMPACT;
   const debris=moon.debris, first=moon===pair.a;
   debris.started=pair.at;
   debris.origin.copy(first?pair.positionA:pair.positionB);
   debris.outgoing.copy(first?pair.outgoingA:pair.outgoingB);
   debris.pose.copy(moon.mesh.quaternion);
   debris.elapsed=0;
   debris.larger=first ? moon.radius>=pair.b.radius : moon.radius>pair.a.radius;
   moon.vx+=(first?-1:1)*(.35+severity)*Math.sqrt(1-pair.normal.z**2);
   if(kind!=="fragment")continue;
   origin.copy(pair.contact);
   for(const fragment of debris.fragments){
    fragment.position.copy(fragment.center).multiplyScalar(moon.radius).applyQuaternion(debris.pose).add(debris.origin);
    direction.copy(fragment.position).sub(origin);
    const nearContact=Math.max(0,1-direction.length()/(2*moon.radius));
    direction.normalize();
    fragment.flight.copy(debris.outgoing)
     .addScaledVector(direction,(.10+nearContact*.58)*(.52+severity))
     .addScaledVector(scratch.copy(fragment.velocity).applyQuaternion(debris.pose),.37);
    fragment.absorbed=false;
   }
  }
 }

 function settle(moon,time){
  moon.state=MoonState.ORBITING;
  moon.impactHeat=0;
  moon.cooldown=time;
  moon.mesh.visible=true;
  moon.mesh.scale.setScalar(moon.radius);
  moon.debris.mesh.visible=false;
 }

 const smooth=t=>T.MathUtils.smoothstep(t,0,1);
 function updateIntact(moon,age,event){
  const debris=moon.debris, merged=event.kind==="merge";
  const recover=smooth((age-(merged?2.2:.65))/(merged?1.9:2.9));
  if(merged){
   const gather=smooth(age/.45);
   scratch.copy(debris.origin).lerp(event.center,gather).addScaledVector(event.drift,age);
   const blend=gather*(1-recover);
   const combined=Math.cbrt(event.a.radius**3+event.b.radius**3);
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
    if(distance<PLANET_RADIUS*1.02){fragment.absorbed=true;break;}
    fragment.flight.addScaledVector(fragment.position,-.44*step/distance**3);
    fragment.position.addScaledVector(fragment.flight,step);
   }
   axis.copy(fragment.axis).applyQuaternion(debris.pose);
   spin.setFromAxisAngle(axis,fragment.spin*elapsed);
   dummy.quaternion.copy(spin).multiply(debris.pose).slerp(moon.mesh.quaternion,assembly);
   settled.copy(fragment.center).multiplyScalar(radius).applyQuaternion(moon.mesh.quaternion).add(moon.mesh.position);
   dummy.position.copy(fragment.position).lerp(settled,assembly);
   dummy.scale.copy(fragment.shape).multiplyScalar(radius*fragment.size*(fragment.absorbed?assembly:1));
   dummy.updateMatrix();
   debris.mesh.setMatrixAt(i,dummy.matrix);
  }
  debris.mesh.instanceMatrix.needsUpdate=true;
 }

 function update(time,quality,pixelRatio,cameraPosition,worldMatrix){
  let shake=0;
  for(const entry of visuals){
   if(time>=entry.end){
    entry.visual.stop();
    visuals.delete(entry);
    available.push(entry.visual);
   }else entry.visual.update(time,quality,pixelRatio);
  }
  for(const event of active){
   const shattered=event.kind==="fragment";
   const age=time-event.at;
   if(age>=0&&age<1.39){
    worldImpact.copy(event.contact).applyMatrix4(worldMatrix);
    const proximity=1/(1+worldImpact.distanceTo(cameraPosition)*.085);
    shake=Math.max(shake,Math.exp(-age*4.1)*(.045+event.severity*.16)*proximity*(shattered?1:.36));
   }
   const duration=shattered?RECOVERY_TIME:4.1;
   for(const moon of event.bodies.keys()){
    const age=time-moon.debris.started;
    if(age<0)continue;
    if(age>=duration){
     settle(moon,time);
     event.bodies.delete(moon);
     continue;
    }
    moon.impactHeat=(.14+event.severity*1.15)*Math.exp(-age*(shattered?.88:3.8));
    if(shattered){moon.debris.mesh.material.uniforms.heat.value=Math.exp(-age*.82)*(.42+event.severity*1.26);updateFragments(moon,age);}
    else updateIntact(moon,age,event);
   }
   if(!event.bodies.size)active.delete(event);
  }
  return shake;
 }
 function finish(time){
  for(const event of active)for(const moon of event.bodies.keys())settle(moon,time);
  active.clear();
  for(const {visual} of visuals){visual.stop();available.push(visual);}
  visuals.clear();
 }
 return {impact,update,finish};
}


// A surface-attached volcanic cone, glowing lava and GPU animated ash/embers.
// All coordinates are local to the spinning globe; no extra asset downloads.
export function createVolcano(globe, resources, mobile) {
 const vent=new T.Group();
 const latitude=.277*Math.PI, longitude=.445*2*Math.PI;
 const normal=new T.Vector3(-Math.cos(longitude)*Math.sin(latitude),Math.cos(latitude),Math.sin(longitude)*Math.sin(latitude));
 vent.position.copy(normal).multiplyScalar(PLANET_RADIUS*1.017);
 vent.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);
 globe.add(vent);
 const profile=[[0,0],[.24,0],[.19,.044],[.13,.092],[.072,.165],[.051,.178],[.036,.168],[.021,.13],[0,.13]];
 const mountain=new T.Mesh(resources(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),mobile?32:64)),resources(new T.MeshStandardMaterial({color:0x38282a,roughness:1,side:T.DoubleSide})));
 vent.add(mountain);
 const lava=new T.Mesh(resources(new T.CircleGeometry(.037,32)),resources(new T.MeshBasicMaterial({color:0xff6620,toneMapped:false})));
 lava.rotation.x=-Math.PI/2; lava.position.y=.169; vent.add(lava);
 const lavaMaterial=resources(new T.MeshBasicMaterial({color:0xff4b08,toneMapped:false}));
 for(let k=0;k<5;k++){
  const angle=k*2.39996;
  const points=Array.from({length:12},(_,i)=>{
   const t=i/11,r=.055+.17*t,a=angle+Math.sin(t*8+k)*.17;
   return new T.Vector3(Math.cos(a)*r,.168*(1-t)+.012,Math.sin(a)*r);
  });
  vent.add(new T.Mesh(resources(new T.TubeGeometry(new T.CatmullRomCurve3(points),16,.0045,5,false)),lavaMaterial));
 }
 const glow=createBloom(vent,resources)(new T.Color(0xff5a12),.72);
 glow.position.y=.185;glow.scale.setScalar(.18);
 const count=mobile?100:220,random=randomGenerator(47211);
 const geometry=resources(new T.BufferGeometry());
 const seeds=new Float32Array(count*4), positions=new Float32Array(count*3);
 for(let i=0;i<count;i++)for(let j=0;j<4;j++)seeds[i*4+j]=random();
 geometry.setAttribute("position",new T.BufferAttribute(positions,3));
 geometry.setAttribute("seed",new T.BufferAttribute(seeds,4));
 const shader=resources(new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time:{value:0},pixelRatio:{value:1}},
  vertexShader:`
   attribute vec4 seed;
   uniform float time,pixelRatio;
   varying float age,ash,burst;
   void main(){
    ash=step(.48,seed.w);
    float lifetime=mix(1.7,5.5,ash);
    age=fract(time/lifetime+seed.x);
    float angle=seed.y*6.2831853;
    burst=.72+.28*sin((time-age*lifetime)*2.4);
    float radius=mix(.19*age,.30*age,ash)*(.35+seed.z);
    float rise=mix(.16+.62*age-.55*age*age,.17+.65*age,ash);
    vec3 p=vec3(cos(angle)*radius+.10*age*age*ash,rise,sin(angle)*radius);
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
    float size=mix(3.5,11.+20.*age,ash)*(.6+seed.z*.8);
    gl_PointSize=clamp(size*pixelRatio*3./max(.35,-view.z),1.,48.);
   }`,
  fragmentShader:`
   varying float age,ash,burst;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float fade=(1.-smoothstep(.65,1.,age))*smoothstep(0.,.06,age);
    float alpha=exp(-r*r*4.)*fade*mix(.95,.38,ash)*burst;
    vec3 color=mix(mix(vec3(1.,.94,.42),vec3(1.,.12,.018),age),mix(vec3(.22,.17,.16),vec3(.36,.34,.33),age),ash);
    gl_FragColor=vec4(color,alpha);
    #include <colorspace_fragment>
   }`
 }));
 const plume=new T.Points(geometry,shader);plume.frustumCulled=false;plume.renderOrder=6;vent.add(plume);
 return {update(time,quality,pixelRatio,reduced){
  shader.uniforms.time.value=reduced?1.7:time;
  shader.uniforms.pixelRatio.value=pixelRatio;
  geometry.setDrawRange(0,Math.max(40,Math.floor(count*quality)));
  glow.material.uniforms.opacity.value=reduced?.6:.55+.23*Math.sin(time*3.7);
 }};
}
