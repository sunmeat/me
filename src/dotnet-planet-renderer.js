import {CAMERA_Z,FOCAL,PLANET_RADIUS,ORBIT_PLANES,orbitPoint,sampleMoons,projectPoint,isOcculted,sphereMesh} from "./dotnet-planet-model.js";
import {createPlanetTexture} from "./dotnet-planet-texture.js";

const projection=`
uniform vec2 uView;
vec3 viewRotate(vec3 p){
 float c=cos(uView.x),s=sin(uView.x),cx=cos(uView.y),sx=sin(uView.y);
 vec3 q=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
 return vec3(q.x,q.y*cx-q.z*sx,q.y*sx+q.z*cx);
}
vec4 cameraProject(vec3 p){
 vec3 q=viewRotate(p);
 float z=q.z-${CAMERA_Z.toFixed(1)};
 return vec4(q.x*${FOCAL.toFixed(2)},q.y*${FOCAL.toFixed(2)},-1.020202*z-.4040404,-z);
}
`;
const sphereVertex=`
attribute vec3 aPosition;
attribute vec2 aUV;
uniform vec3 uCenter;
uniform float uRadius;
uniform float uSpin;
uniform float uTilt;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vViewPos;
varying vec2 vUV;
${projection}
void main(){
 float c=cos(uSpin),s=sin(uSpin),ct=cos(uTilt),st=sin(uTilt);
 vec3 p=vec3(aPosition.x*c+aPosition.z*s,aPosition.y,aPosition.z*c-aPosition.x*s);
 p=vec3(p.x*ct-p.y*st,p.x*st+p.y*ct,p.z);
 vec3 world=uCenter+p*uRadius;
 vNormal=viewRotate(p);vLocal=aPosition;vUV=aUV;vViewPos=viewRotate(world);
 gl_Position=cameraProject(world);
}
`;
const sphereFragment=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uMap;
uniform vec3 uColor;
uniform float uKind;
uniform float uActive;
uniform float uTime;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vViewPos;
varying vec2 vUV;
float hash(vec3 p){
 p=fract(p*.1031+vec3(.1,.17,.23));
 p+=dot(p,p.yzx+19.19);
 return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void main(){
 vec3 n=normalize(vNormal),eye=normalize(vec3(0,0,10)-vViewPos);
 float front=dot(n,eye),rim=pow(1.0-max(front,0.0),3.0);
 vec3 sun=normalize(vec3(-.62,.78,.85));
 float diffuse=max(dot(n,sun),0.0);
 if(uKind>1.5){
  if(front<0.0)discard;
  gl_FragColor=vec4(vec3(.36,.52,1.0)*(.72+.28*diffuse),rim*.53);return;
 }
 float detail=noise(vLocal*22.0)*.6+noise(vLocal*67.0)*.4;
 vec3 color;
 if(uKind<.5){
  vec3 mapColor=texture2D(uMap,vUV).rgb;
  float clouds=noise(vLocal*7.0+vec3(uTime*.008,0,0))*.66+noise(vLocal*19.0)*.24+noise(vLocal*42.0)*.10;
  float wisps=smoothstep(.63,.82,clouds)*.40;
  color=mix(mapColor*(.92+.18*detail),vec3(.78,.89,1.0),wisps);
  float spec=pow(max(dot(reflect(-sun,n),eye),0.0),25.0);
  color=color*(.43+.78*diffuse)+vec3(.18,.37,.64)*spec*.34+vec3(.20,.36,.83)*rim*.62;
 }else{
  float terrain=noise(vLocal*6.0)*.58+detail*.42;
  float ridges=pow(abs(sin(terrain*19.0)),5.0);
  color=mix(uColor*.18, uColor*.88+vec3(.13),terrain);
  color*=.32+.92*diffuse;
  color+=uColor*(rim*.56+ridges*.055)+vec3(.20,.22,.30)*rim*.32;
  color+=uColor*uActive*.25;
 }
 gl_FragColor=vec4(clamp(color,0.0,1.0),1.0);
}
`;
const lineVertex=`
attribute vec3 aPosition;
${projection}
void main(){gl_Position=cameraProject(aPosition);}
`;
const lineFragment=`
precision mediump float;
uniform vec4 uLineColor;
void main(){gl_FragColor=uLineColor;}
`;
function program(gl,vertex,fragment,resources){
 const compile=(type,source)=>{
  const shader=gl.createShader(type);resources.shaders.push(shader);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||"Shader compile failed");
  return shader;
 };
 const p=gl.createProgram();resources.programs.push(p);
 gl.attachShader(p,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||"WebGL program link failed");
 return p;
}
function rgb(hex){
 return [parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255];
}
export function createPlanetRenderer(canvas,products){
 const gl=canvas.getContext("webgl",{alpha:true,antialias:true,depth:true,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:"low-power"});
 if(!gl)throw Error("WebGL unavailable");
 const resources={buffers:[],textures:[],programs:[],shaders:[]};
 const dispose=()=>{
  for(const b of resources.buffers)gl.deleteBuffer(b);
  for(const t of resources.textures)gl.deleteTexture(t);
  for(const p of resources.programs)gl.deleteProgram(p);
  for(const s of resources.shaders)gl.deleteShader(s);
 };
 try{
  const sphere=program(gl,sphereVertex,sphereFragment,resources);
  const lines=program(gl,lineVertex,lineFragment,resources);
  const uniforms=(p,names)=>Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]));
  const su=uniforms(sphere,["uView","uCenter","uRadius","uSpin","uTilt","uMap","uColor","uKind","uActive","uTime"]);
  const lu=uniforms(lines,["uView","uLineColor"]);
  const sp=gl.getAttribLocation(sphere,"aPosition"),uv=gl.getAttribLocation(sphere,"aUV"),lp=gl.getAttribLocation(lines,"aPosition");
  const mesh=sphereMesh();
  const buffer=(type,data,usage=gl.STATIC_DRAW)=>{
   const b=gl.createBuffer();resources.buffers.push(b);gl.bindBuffer(type,b);gl.bufferData(type,data,usage);return b;
  };
  const vertex=buffer(gl.ARRAY_BUFFER,mesh.vertices),index=buffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indices);
  const ringBuffers=ORBIT_PLANES.map(plane=>{
   const vertices=[];
   for(let i=0;i<=128;i++)vertices.push(...orbitPoint(plane,i/128*Math.PI*2));
   return buffer(gl.ARRAY_BUFFER,new Float32Array(vertices));
  });
  const beam=buffer(gl.ARRAY_BUFFER,new Float32Array(6),gl.DYNAMIC_DRAW);
  const texture=gl.createTexture();resources.textures.push(texture);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,createPlanetTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const colors=products.map(p=>rgb(p.color));
  function drawSphere(center,radius,spin,tilt,kind,color,active){
   gl.uniform3fv(su.uCenter,center);gl.uniform1f(su.uRadius,radius);gl.uniform1f(su.uSpin,spin);gl.uniform1f(su.uTilt,tilt);
   gl.uniform1f(su.uKind,kind);gl.uniform3fv(su.uColor,color);gl.uniform1f(su.uActive,active);
   gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
  }
  function bindSphere(yaw,pitch,time){
   gl.useProgram(sphere);gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
   gl.enableVertexAttribArray(sp);gl.vertexAttribPointer(sp,3,gl.FLOAT,false,20,0);
   gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
   gl.uniform2f(su.uView,yaw,pitch);gl.uniform1i(su.uMap,0);gl.uniform1f(su.uTime,time);
  }
  function draw({time,moonTime,yaw=0,pitch=0,selected=-1}){
   const moons=sampleMoons(moonTime);
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.disable(gl.BLEND);gl.depthMask(true);
   bindSphere(yaw,pitch,time);
   drawSphere([0,0,0],PLANET_RADIUS,time*.105,-.16,0,[1,1,1],0);
   moons.forEach((m,i)=>drawSphere(m.position,m.radius*(i===selected?1.12:1),time*(.09+i*.006),i*.19,1,colors[i]||[.6,.5,.9],i===selected?1:0));
   gl.disableVertexAttribArray(sp);gl.disableVertexAttribArray(uv);
   gl.enable(gl.BLEND);gl.depthMask(false);gl.useProgram(lines);
   gl.uniform2f(lu.uView,yaw,pitch);gl.enableVertexAttribArray(lp);
   ringBuffers.forEach((b,i)=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(lp,3,gl.FLOAT,false,0,0);
    gl.uniform4fv(lu.uLineColor,[[.62,.45,1,.31],[.27,.72,1,.26],[.86,.50,1,.23]][i]);gl.drawArrays(gl.LINE_STRIP,0,129);
   });
   if(selected>=0&&moons[selected]){
    gl.bindBuffer(gl.ARRAY_BUFFER,beam);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array([0,0,0,...moons[selected].position]));
    gl.vertexAttribPointer(lp,3,gl.FLOAT,false,0,0);gl.uniform4fv(lu.uLineColor,[...colors[selected],.8]);gl.drawArrays(gl.LINES,0,2);
   }
   gl.disableVertexAttribArray(lp);
   bindSphere(yaw,pitch,time);
   drawSphere([0,0,0],PLANET_RADIUS*1.035,time*.105,-.16,2,[1,1,1],0);
   gl.disableVertexAttribArray(sp);gl.disableVertexAttribArray(uv);gl.depthMask(true);gl.disable(gl.BLEND);
   return moons.map((m,i)=>{
    const p=projectPoint(m.position,yaw,pitch);
    return {...p,size:m.radius*(i===selected?1.12:1)*p.k,occluded:isOcculted(m.position,yaw,pitch)};
   });
  }
  const resize=()=>{
   const rect=canvas.getBoundingClientRect();
   // 1.5x DPR and 960px ceiling cap the fragment workload.
   const side=Math.max(1,Math.min(960,Math.round(Math.min(rect.width,rect.height)*Math.min(window.devicePixelRatio||1,1.5))));
   if(canvas.width!==side||canvas.height!==side){canvas.width=side;canvas.height=side;}
  };
  return {draw,resize,dispose};
 }catch(error){dispose();throw error;}
}
