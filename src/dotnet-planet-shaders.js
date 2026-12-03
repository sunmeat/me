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

const worldLight = `
uniform vec3 sun;
varying vec3 vWorld,vNormal,vLocal;
varying vec2 vUv;
vec3 viewDir(){return normalize(cameraPosition-vWorld);}
`;

export const planetFragment = `
${worldLight}
${noise}
uniform sampler2D surfaceMap, reliefMap, weatherMap, atlasMap;
uniform float cloudOffset, labelStrength, surfaceDetail;
float terrainHeight(vec3 p){
 float warp=noise3(p*27.+vec3(4.,9.,17.));
 return (1.-abs(2.*noise3(p*91.+vec3(warp*.82))-1.))*.66+
  (1.-abs(2.*noise3(p*174.-vec3(12.))-1.))*.34;
}
void main(){
 vec3 n=normalize(vNormal),eye=viewDir();
 vec3 rel=texture2D(reliefMap,vUv).rgb;
 vec3 tangent=normalize(vec3(vLocal.z+.00002,0.,-vLocal.x));
 // Derivatives give a stable tangent basis even when the globe is dragged.
 vec3 q0=dFdx(vWorld), q1=dFdy(vWorld);
 vec2 st0=dFdx(vUv), st1=dFdy(vUv);
 vec3 right=normalize(q0*st1.y-q1*st0.y+.000001*tangent);
 vec3 up=normalize(-q0*st1.x+q1*st0.x+.000001*n);
 vec2 slope=(rel.rg-.5)*2.;
 vec3 pigment=texture2D(surfaceMap,vUv).rgb;
 float ocean=smoothstep(.015,.12,pigment.b-pigment.r);
 vec3 local=normalize(vLocal);
 float footprint=length(fwidth(local));
 float detail=surfaceDetail*(1.-smoothstep(.009,.030,footprint));
 if(detail>.02){
  // Sphere-space detail remains seamless at the date line and the poles.
  float fine=1.-smoothstep(.002,.010,footprint);
  float ridges=terrainHeight(local);
  float grain=noise3(local*236.+vec3(7.));
  float amplitude=detail*(1.-ocean*.96);
  float coastalWater=smoothstep(.19,.59,ocean)*(1.-smoothstep(.59,.92,ocean));
  pigment*=1.+amplitude*((ridges-.64)*.23+(grain-.5)*.19*fine);
  pigment+=coastalWater*detail*vec3(.006,.025,.021)*(.4+ridges*.6);
  vec3 east=normalize(vec3(local.z+.00001,0.,-local.x));
  vec3 north=normalize(cross(local,east)+vec3(0.,.00001,0.));
  float stepSize=max(.0023,footprint*.65);
  vec2 neighboring=vec2(terrainHeight(local+east*stepSize),terrainHeight(local+north*stepSize));
  float poleFade=smoothstep(.001,.04,abs(1.-abs(local.y)));
  slope-=(neighboring-ridges)*(.77*amplitude*poleFade);
 }
 vec3 roughNormal=normalize(n+right*slope.x*.72+up*slope.y*.72);
 vec4 letters=texture2D(atlasMap,vUv);
 float daylight=smoothstep(-.24,.18,dot(n,sun));
 float diffuse=max(dot(roughNormal,sun),0.);
 float shadows=texture2D(weatherMap,vUv+vec2(cloudOffset+.012,-.006)).r;
 float fresnel=.15+.85*pow(1.-clamp(dot(n,eye),0.,1.),4.);
 float spec=pow(max(dot(reflect(-sun,roughNormal),eye),0.),58.)*ocean*(.67+.72*fresnel);
 float rim=pow(1.-max(dot(n,eye),0.),3.4);
 vec3 albedo=mix(pigment,letters.rgb,letters.a*labelStrength*.93);
 vec3 light=albedo*(.07+.25*daylight+1.31*diffuse*(1.-.32*shadows));
 light+=spec*vec3(.57,.74,.91)*daylight*.62;
 light+=vec3(1.,.51,.095)*pow(rel.b,1.5)*(1.-daylight)*1.55;
 light+=vec3(.033,.14,.44)*rim*(.22+.88*daylight);
 gl_FragColor=vec4(light,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;

export const cloudFragment = `
${worldLight}
${noise}
uniform sampler2D weatherMap;
uniform float time, density, lightning, surfaceDetail;
uniform vec2 storm;
void main(){
 float cover=texture2D(weatherMap,vUv).r;
 float height=0.;
 float cloudLOD=surfaceDetail*(1.-smoothstep(.012,.037,length(fwidth(vLocal))));
 if(cloudLOD>.03){
  vec3 p=normalize(vLocal);
  height=(noise3(p*88.)-.5)*cloudLOD;
  cover=clamp(cover+height*.32*smoothstep(.09,.43,cover),0.,1.);
 }
 float d=smoothstep(.055,.81,cover*density);
 vec3 n=normalize(vNormal);
 float lit=smoothstep(-.16,.82,dot(n,sun));
 vec2 delta=vUv-storm;
 delta.x=fract(delta.x+.5)-.5;
 delta.x*=1.55;
 float dist=dot(delta,delta);
 float flash=lightning*exp(-dist*1170.)*smoothstep(.09,.52,cover);
 float branch=abs(delta.x+.006*sin(delta.y*250.)+.002*cos(delta.y*617.));
 float fork=abs(delta.x-delta.y*.47+.004*sin(delta.y*380.));
 float bolt=(1.-smoothstep(.001,.0025,min(branch,fork)))*exp(-dist*4950.);
 vec3 color=mix(vec3(.018,.034,.079),vec3(.72,.81,.94),lit)*( .53+.52*cover+.18*height);
 color+=vec3(.22,.36,.87)*flash*2.2+vec3(.60,.72,1.)*bolt*flash*.68;
 gl_FragColor=vec4(color,clamp(d*.68+flash*.2,0.,.87));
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
${noise}
uniform float time;
void main(){
 vec3 p=normalize(vLocal),n=normalize(vNormal);
 float oval=.831+.025*sin(atan(p.z,p.x)*3.+time*.09)+.034*noise3(p*7.);
 float latitude=abs(p.y);
 float curtain=exp(-abs(latitude-oval)*42.);
 float rays=.18+.82*noise3(vec3(p.x*47.,p.z*47.,time*.12));
 float pulse=.54+.46*noise3(p*14.+vec3(0.,time*.13,0.));
 float visible=1.-smoothstep(-.25,.53,dot(n,sun));
 float colorMix=smoothstep(.83,.90,latitude);
 vec3 color=mix(vec3(.07,1.,.57),vec3(.28,.21,1.),colorMix);
 color=mix(color,vec3(.08,.75,1.),.38*pulse);
 gl_FragColor=vec4(color,curtain*rays*pulse*(.18+.7*visible)*smoothstep(.02,.26,dot(n,viewDir())));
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
