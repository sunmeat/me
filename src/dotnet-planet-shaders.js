export const noise = `
float hash(vec3 p) {
 p = fract(p * .1031 + vec3(.1,.17,.23));
 p += dot(p,p.yzx+19.19);
 return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p) {
 vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p) {
 return .55*noise3(p)+.25*noise3(p*2.13+12.)+.13*noise3(p*4.27-5.)+.07*noise3(p*8.61+24.);
}
`;

export const sphereVertex = `
varying vec3 vWorld, vNormal, vLocal;
varying vec2 vUv;
void main(){
 vUv=uv; vLocal=position;
 vec4 world=modelMatrix*vec4(position,1.);
 vWorld=world.xyz;
 vNormal=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*world;
}
`;


export const reliefAmplitude = .044;
const decodeHeight = `
float rawHeight(vec2 uv){return dot(texture2D(reliefMap,uv).rg,vec2(.99610895,.00389105));}
float heightAt(vec2 uv){
 vec2 stepUv=vec2(.00105,.0016);
 return rawHeight(uv)*.36+.16*(rawHeight(uv+vec2(stepUv.x,0.))+rawHeight(uv-vec2(stepUv.x,0.))
  +rawHeight(uv+vec2(0.,stepUv.y))+rawHeight(uv-vec2(0.,stepUv.y)));
}
`;

export const terrainVertex = `
uniform sampler2D reliefMap;
${decodeHeight}
varying vec3 vWorld,vNormal,vLocal;
varying vec2 vUv;
void main(){
 vUv=uv;
 vLocal=position;
 vec4 world=modelMatrix*vec4(position*(1.+${reliefAmplitude}*heightAt(uv)),1.);
 vWorld=world.xyz;
 vNormal=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*world;
}
`;

export const shellVertex = sphereVertex.replace("void main(){", `
varying vec3 localEye;
void main(){
 vec3 scale2=vec3(dot(modelMatrix[0].xyz,modelMatrix[0].xyz),
  dot(modelMatrix[1].xyz,modelMatrix[1].xyz),dot(modelMatrix[2].xyz,modelMatrix[2].xyz));
 localEye=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz)/scale2;
`);

const shellRay = `
varying vec3 localEye;
vec2 shellRay(vec3 p,vec3 ray,float bottom){
 float b=dot(p,ray);
 float disc=b*b-1.+bottom*bottom;
 return vec2(disc>0.?-b-sqrt(disc):-2.*b, max(0.,-b));
}
vec2 sphereUv(vec3 p){
 vec3 n=normalize(p);
 return vec2(fract(atan(n.z,-n.x)/6.2831853+1.),1.-acos(clamp(n.y,-1.,1.))/3.14159265);
}
`;

const worldLight = `
uniform vec3 sun;
varying vec3 vWorld,vNormal,vLocal;
varying vec2 vUv;
vec3 viewDir(){return normalize(cameraPosition-vWorld);}
`;

export const planetFragment = `
${worldLight}
${noise}
uniform sampler2D surfaceMap, reliefMap, weatherMap;
uniform float cloudOffset, surfaceDetail;
float terrainHeight(vec3 p){
 float warp=noise3(p*27.+vec3(4.,9.,17.));
 return (1.-abs(2.*noise3(p*91.+vec3(warp*.82))-1.))*.66+
  (1.-abs(2.*noise3(p*174.-vec3(12.))-1.))*.34;
}
${decodeHeight}
void main(){
 vec3 n=normalize(vNormal),eye=viewDir(),local=normalize(vLocal);
 vec3 rel=texture2D(reliefMap,vUv).rgb;
 vec3 pigment=texture2D(surfaceMap,vUv).rgb;
 float water=rel.b*(1.-smoothstep(.22,.61,pigment.r));
 float footprint=length(fwidth(local));
 float detail=surfaceDetail*(1.-smoothstep(.009,.035,footprint));
 float height=heightAt(vUv)*${reliefAmplitude};
 float waves=0.;
 if(detail>.02){
  waves=(noise3(local*216.+vec3(cloudOffset*90.))-.5)*detail;
  float ridges=terrainHeight(local), fine=noise3(local*372.);
  float rock=detail*(1.-water)*smoothstep(.005,.029,height);
  pigment*=1.+rock*((ridges-.64)*.58+(fine-.5)*.25);
  height+=(ridges-.64)*rock*.00068+waves*water*.00031;
 }
 // Derivatives of the sampled elevation preserve valleys smaller than a mesh triangle.
 vec3 detailed=normalize(vWorld)*(1.+height);
 vec3 surfaceNormal=normalize(cross(dFdx(detailed),dFdy(detailed)));
 vec3 roughNormal=normalize(mix(n,surfaceNormal,.67));
 float day=dot(n,sun);
 float daylight=smoothstep(-.25,.21,day);
 float diffuse=max(dot(roughNormal,sun),0.);
 float shadows=texture2D(weatherMap,vUv+vec2(cloudOffset+.009,-.004)).r;
 float fresnel=.024+.96*pow(1.-clamp(dot(n,eye),0.,1.),5.);
 float glint=max(dot(reflect(-sun,roughNormal),eye),0.);
 float spec=(pow(glint,54.)*.44+pow(glint,210.)*.56)*water*(.33+fresnel);
 float rim=pow(1.-max(dot(n,eye),0.),3.3);
 vec3 light=pigment*(.085+.29*daylight+1.37*diffuse*(1.-.46*shadows));
 light+=spec*vec3(.78,.86,1.)*daylight*(1.-shadows*.73);
 float towns=smoothstep(.72,.91,noise3(local*240.))*smoothstep(.46,.74,noise3(local*37.));
 float dryLand=1.-smoothstep(.006,.065,rel.b);
 float night=1.-smoothstep(-.27,-.035,day);
 light+=vec3(1.,.45,.09)*towns*dryLand*night*(1.-smoothstep(.013,.047,height))*.77;
 light+=vec3(.083,.25,.55)*rim*(.17+.58*daylight);
 gl_FragColor=vec4(light,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;

export const cloudFragment = `
${worldLight}
${shellRay}
uniform sampler2D weatherMap;
uniform float density,surfaceDetail;
uniform int cloudSteps;
uniform vec3 storms[5];
float cloudProfile(vec3 map,float altitude){
 float top=mix(.36,.97,map.g);
 float deck=smoothstep(.02,.23,altitude)*(1.-smoothstep(top-.22,top,altitude));
 float veil=exp(-pow((altitude-.79)*8.,2.))*map.b*.12;
 return deck*smoothstep(.15,.69,map.r*density)+veil;
}
void main(){
 vec3 p=normalize(vLocal), ray=normalize(p-localEye);
 const float bottom=.974;
 float travel=shellRay(p,ray,bottom).x;
 vec3 sunlight=normalize(sun);
 float incidence=dot(normalize(vNormal),sunlight);
 float day=smoothstep(-.21,.42,incidence);
 float forward=pow(max(0.,dot(-viewDir(),sunlight)),9.);
 vec3 radiance=vec3(0.);
 float transmission=1.;
 vec2 frontUv=sphereUv(p+ray*travel*.4);
 float stormLight=0., channelLight=0.;
 for(int j=0;j<5;j++){
  vec3 cell=storms[j];
  if(cell.z<.008)continue;
  vec2 d=frontUv-cell.xy;
  d.x=(fract(d.x+.5)-.5)*1.65;
  float radius2=dot(d,d);
  float glow=cell.z*exp(-radius2*1090.);
  float trunk=abs(d.x+.003*sin(d.y*570.)+.0013*sin(d.y*1810.));
  float fork=abs(d.x-d.y*.46+.002*sin(d.y*743.));
  float channel=(1.-smoothstep(.00065,.0021,min(trunk,fork)))*exp(-radius2*5600.);
  stormLight+=glow;
  channelLight+=channel*glow;
 }
 // Integrate extinction and scattering through the cloud shell, from its visible edge inward.
 float stepSize=travel/float(cloudSteps);
 for(int i=0;i<7;i++){
  if(i>=cloudSteps||transmission<.027)break;
  vec3 samplePoint=p+ray*(float(i)+.5)*stepSize;
  float altitude=(length(samplePoint)-bottom)/(1.-bottom);
  vec2 uv=sphereUv(samplePoint);
  vec3 cover=texture2D(weatherMap,uv).rgb;
  float cloud=cloudProfile(cover,altitude);
  float litCloud=smoothstep(.11,.52,cover.r)*exp(-17.*(altitude-.42)*(altitude-.42));
  float flash=stormLight*litCloud;
  float shadow=(1.-cover.r*.74*(1.-altitude))*(.64+.36*max(0.,incidence));
  vec3 scattering=mix(vec3(.028,.046,.098),vec3(.87,.93,1.),
   day*(.58+.42*shadow))*(.31+.69*shadow+.22*forward);
  scattering+=flash*(vec3(.36,.58,1.4)*1.45+vec3(.74,.84,1.)*channelLight*3.2/max(stormLight,.001));
  float opacity=1.-exp(-(cloud*mix(63.,87.,surfaceDetail)+flash*4.)*stepSize);
  radiance+=scattering*(opacity*transmission);
  transmission*=1.-opacity;
 }
 float alpha=1.-transmission;
 gl_FragColor=vec4(radiance/max(alpha,.0001),min(alpha,.96));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;

export const atmosphereFragment = `
${worldLight}
uniform float strength;
void main(){
 vec3 n=normalize(vNormal);
 float incidence=abs(dot(n,viewDir()));
 float edge=exp(-incidence*8.)*smoothstep(.018,.18,incidence);
 float lit=smoothstep(-.36,.85,dot(n,sun));
 vec3 tint=mix(vec3(.30,.17,.83),vec3(.14,.52,1.),lit);
 gl_FragColor=vec4(tint,edge*strength*(.27+.73*lit));
 #include <colorspace_fragment>
}
`;

export const auroraFragment = `
${worldLight}
${shellRay}
${noise}
uniform float time;
void main(){
 vec3 p=normalize(vLocal), ray=normalize(p-localEye);
 const float bottom=.912;
 float travel=shellRay(p,ray,bottom).x;
 vec3 pole=normalize(vec3(.135,1.,-.17));
 float start=dot(p,pole), end=dot(p+ray*travel,pole);
 if(max(abs(start),abs(end))<.64||(start*end>0.&&min(abs(start),abs(end))>.91))discard;
 vec3 emission=vec3(0.);
 float dark=1.-smoothstep(-.25,.48,dot(normalize(vNormal),sun));
 if(dark<.03)discard;
 for(int i=0;i<8;i++){
  vec3 q=p+ray*(float(i)+.5)*(travel/8.);
  float altitude=(length(q)-bottom)/(1.-bottom);
  vec3 n=normalize(q);
  float latitude=abs(dot(n,pole));
  float lon=atan(n.z+.15*n.y,n.x-.14*n.y);
  float oval=.798+.032*sin(lon*3.+time*.14)+.015*sin(lon*9.-time*.25)+.021*noise3(n*12.);
  float curtain=exp(-abs(latitude-oval-altitude*.034)*83.);
  float rays=.20+.80*noise3(vec3(n.x*81.,n.z*81.,time*.17));
  float flutter=.35+.65*noise3(n*16.+vec3(time*.17,0.,0.));
  vec3 color=mix(vec3(.075,1.,.39),vec3(.53,.16,.80),smoothstep(.51,.91,altitude));
  color=mix(vec3(.14,.49,.98),color,smoothstep(.04,.19,altitude));
  emission+=color*curtain*rays*flutter*sin(clamp(altitude,0.,1.)*3.14159);
 }
 float intensity=length(emission)*dark*min(1.,travel*7.)*.43;
 gl_FragColor=vec4(emission/max(length(emission),.0001),intensity);
 #include <colorspace_fragment>
}
`;

export const moonFragment = `
${worldLight}
${noise}
uniform vec3 brand;
uniform int kind;
uniform float energy, time, shattered;
void main() {
 vec3 p=normalize(vLocal);
 float field=fbm(p*5.7);
 float grit=noise3(p*68.);
 float bands=sin(field*25.+p.y*9.);
 vec3 pigment=brand*(.18+field*.78);
 float glow=0., shine=.10;
 if(kind==0){ // Prism
  float facet=floor(noise3(floor(p*23.)/3.)*5.)/5.;
  pigment=mix(brand,vec3(.31,.62,.95),facet*.75)*(.28+facet*.81);
  glow=pow(abs(bands),18.)*.25; shine=.46;
 }else if(kind==1){ // Pulse
  pigment*=.46;
  glow=exp(-abs(field-.55)*110.)*.9;
 }else if(kind==2){ // Nexus
  vec3 grid=abs(fract(p*15.)-.5);
  float lines=1.-smoothstep(.008,.043,min(grid.x,min(grid.y,grid.z)));
  pigment*=.59+lines*.25;
  glow=lines*smoothstep(.46,.69,noise3(floor(p*15.)*.48))*.83;
 }else if(kind==3){ // Lens
  float facets=floor(field*9.)/9.;
  pigment=mix(brand,vec3(.09,.39,.78),facets)*(.48+facets);
  glow=pow(max(0.,cos(field*27.)),13.)*.32; shine=.62;
 }else if(kind==4 || kind==5){ // Guard and Vault
  vec3 plates=abs(fract(p*(kind==4?11.:7.))-.5);
  float seams=smoothstep(.029,.062,min(plates.x,min(plates.y,plates.z)));
  pigment=mix(brand*.145,brand*(kind==4?.7:.32),seams)*( .55+.65*grit);
  glow=(1.-seams)*smoothstep(.58,.8,field)*.32; shine=kind==4?.55:.31;
 }else if(kind==6){ // Morph
  pigment*=.59+.49*smoothstep(-.9,.85,bands);
  pigment+=vec3(.06,.012,.047)*bands; shine=.35;
 }else if(kind==7){ // Forge
  pigment=mix(vec3(.025,.014,.018),vec3(.22,.076,.028),field);
  glow=exp(-abs(field-.54)*78.)*.83+smoothstep(.68,.78,field)*.42;
 }else if(kind==8){ // Diff
  float regions=fbm(p*3.+2.);
  pigment=mix(pigment,regions>.51?vec3(.07,.52,.26):vec3(.57,.075,.09),smoothstep(.034,.074,abs(regions-.51))*.86);
  glow=exp(-abs(regions-.51)*75.)*.24;
 }else if(kind==9){ // Signal
  float rings=cos(acos(clamp(dot(p,normalize(vec3(.8,.6,.8))),-1.,1.))*49.+field*6.);
  pigment*=.65+.33*rings;
  glow=pow(max(rings,0.),13.)*.47;
 }else if(kind==10){ // Portal
  pigment=mix(brand,vec3(.64,.17,.044),smoothstep(.39,.64,field))*.55;
  glow=exp(-abs(field-.51)*135.)*.96;
 }else if(kind==11){ // Scribe
  float strata=cos((p.y+field*.3)*53.);
  vec3 cuts=abs(fract((p+p.yzx*.35)*11.)-.5);
  float glyphs=smoothstep(.009,.036,min(cuts.x,min(cuts.y,cuts.z)));
  pigment*=.61+.20*strata+.21*glyphs;
 }else if(kind==12){ // Flux
  float streams=sin(field*39.+p.z*9.+time*.31);
  pigment*=.39+.26*streams;
  glow=pow(abs(streams),22.)*.75;
 }else{ // Synapse
  float fiber=abs(sin((field+p.y*.2)*38.)*sin(p.x*34.+fbm(p*12.)*8.));
  pigment*=.54+.26*fiber;
  glow=exp(-fiber*25.)*smoothstep(.42,.69,field)*.9;
 }
 vec3 n=normalize(vNormal);
 vec3 dx=dFdx(vWorld),dy=dFdy(vWorld);
 if(shattered>.5){
  n=normalize(cross(dx,dy));
 }else{
  float lod=1.-smoothstep(.015,.06,length(fwidth(p)));
  float raw=noise3(p*25.+vec3(float(kind)*7.));
  float pits=smoothstep(.15,.34,raw);
  float rimRock=smoothstep(.26,.46,raw)*(1.-smoothstep(.46,.58,raw));
  float relief=pits*.58+rimRock*.28+grit*.14;
  float dhx=dFdx(relief),dhy=dFdy(relief);
  vec3 grad=cross(dy,n)*dhx+cross(n,dx)*dhy;
  float det=max(1e-8,abs(dot(dx,cross(dy,n))));
  n=normalize(n-clamp(grad/det,vec3(-9.),vec3(9.))*.047*lod);
  pigment*=mix(1.,.73+.32*pits+.17*rimRock,lod*.78);
 }
 float lit=max(dot(n,sun),0.);
 vec3 eye=viewDir();
 float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
 float gloss=pow(max(dot(reflect(-sun,n),eye),0.),35.)*shine*(.36+.65*grit);
 vec3 emission=kind==7||kind==10?vec3(1.,.24,.034):brand;
 vec3 color=pigment*(.16+lit*1.06+energy*.47)*(.85+.29*grit)+
 emission*(glow*(.48+.52*(1.-lit))+rim*(.29+energy*.30))+gloss*vec3(.79,.85,.95);
 if(shattered>.5&&vUv.x>.5){
  float cooling=clamp(energy,0.,1.);
  float veins=pow(1.-abs(field*2.-1.),5.)*(.32+.68*grit);
  color=mix(color,vec3(.038,.022,.019)*(.40+lit)+vec3(1.5,.27,.035)*veins*cooling,.88);
 }
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;


const moonGroundHeight = `
float crater(vec3 p){
 vec3 cell=floor(p), q=fract(p)-.5;
 q-=vec3(hash(cell),hash(cell+11.),hash(cell+29.))*.19-.095;
 float r=length(q);
 return -.75*(1.-smoothstep(.07,.28,r))+.31*exp(-484.*(r-.29)*(r-.29));
}
float groundHeight(vec3 n){
 return .010*(fbm(n*12.)-.5)+.008*crater(n*22.)+.0037*crater(n*66.+8.);
}
`;
export const moonGroundVertex = `
${noise}
${moonGroundHeight}
varying vec3 vWorld,vNormal,vLocal;
varying vec2 vUv;
void main(){
 vLocal=position;
 vNormal=normalize(mat3(modelMatrix)*normal);
 vUv=uv;
 vec4 world=modelMatrix*vec4(position*(1.+groundHeight(position)),1.);
 vWorld=world.xyz;
 gl_Position=projectionMatrix*viewMatrix*world;
}
`;
export const moonGroundFragment = `
${worldLight}
${noise}
${moonGroundHeight}
uniform vec3 stoneTint;
void main(){
 vec3 p=normalize(vLocal), radial=normalize(vNormal);
 float height=groundHeight(p);
 vec3 base=cameraPosition-vWorld;
 vec3 shellPoint=radial*(1.+height);
 vec3 normal=normalize(cross(dFdx(shellPoint),dFdy(shellPoint)));
 float grains=noise3(p*980.);
 float scree=noise3(p*245.);
 float ridges=1.-smoothstep(.21,.52,noise3(p*93.));
 float lit=max(0.,dot(mix(radial,normal,.58),sun));
 float bounce=pow(max(0.,dot(radial,normalize(-vWorld))),1.5);
 float rim=1.-smoothstep(.015,.14,dot(radial,normalize(base)));
 vec3 regolith=mix(vec3(.115,.107,.10),vec3(.49,.46,.42),clamp(.29+ridges*.16+scree*.42+grains*.2+height*7.,0.,1.));
 regolith=mix(regolith,stoneTint,.09);
 vec3 light=regolith*(.13+.18*bounce+1.16*lit)*(.63+.37*smoothstep(.22,.58,scree));
 light+=vec3(.09,.11,.15)*rim*(.65+lit*.35);
 gl_FragColor=vec4(light,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;
