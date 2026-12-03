import {useId} from "react";

export default function ProductArt({name}){
 const uid=useId().replace(/[^a-zA-Z0-9_-]/g,""),g=uid+"-surface",h=uid+"-line";
 const fill="url(#"+g+")",line="url(#"+h+")";
 const panel=(x,y,w,h,r=10)=> <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke="currentColor" strokeOpacity=".48"/>;
 const text=(x,y,value,size=11)=> <text x={x} y={y} fontSize={size} fill="#f0edf8" fontFamily="ui-monospace, monospace" textAnchor="middle">{value}</text>;
 let art;
 switch(name){
 case "Prism":
  art=<>{["JSON","XML","YAML","TOML","CBOR","Binary"].map((v,i)=>{const y=19+i*24;return <g key={v}><path d={"M204 90 C232 90 230 "+y+" 270 "+y} fill="none" stroke={line} strokeWidth="1.5"/>{panel(270,y-10,68,20,5)}{text(304,y+4,v,9)}</g>})}<path d="M20 90H112" stroke={line} strokeWidth="2"/>{panel(20,71,72,38)}{text(56,94,"C# object",9)}<path d="M114 90 157 24 204 90 157 156Z" fill={fill} stroke="currentColor" strokeWidth="1.6"/><path d="M114 90H204M157 24V156" stroke="currentColor" strokeOpacity=".65"/><path d="M125 90 157 42 193 90 157 138Z" fill="currentColor" fillOpacity=".13"/>{text(157,94,"PRISM",11)}</>;
  break;
 case "Guard":
  art=<>{panel(27,36,108,104)}<path d="M42 55H119M42 70H100M42 85H111M42 100H93M42 115H115" stroke="currentColor" strokeOpacity=".46" strokeWidth="4" strokeLinecap="round"/><path d="M135 88H185M244 88H322" stroke={line} strokeWidth="2" strokeDasharray="4 5"/><path d="M215 22 257 39V85C257 112 237 134 215 148 193 134 173 112 173 85V39Z" fill={fill} stroke="currentColor" strokeWidth="1.6"/><path d="m195 83 14 14 29-31" stroke="#c6fff0" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/><circle cx="317" cy="88" r="15" fill={fill} stroke="currentColor"/><path d="m311 88 4 4 8-9" fill="none" stroke="#c6fff0" strokeWidth="2"/></>;
  break;
 case "Pulse":
  art=<>{panel(24,18,312,144,13)}{[42,67,92,117,142].map(y=><path key={y} d={"M39 "+y+"H321"} stroke="currentColor" strokeOpacity=".12"/>)}<path d="M40 93H81L92 83 102 101 116 92H136L148 60 162 126 176 43 188 94H221L233 77 244 104 258 92H320" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/><circle cx="176" cy="43" r="4" fill="#fff"/><circle cx="176" cy="43" r="10" fill="currentColor" fillOpacity=".14"/>{text(77,38,"INFO",10)}{text(277,38,"TRACE",10)}</>;
  break;
 case "Nexus":
  art=<>{panel(18,64,83,52)}{text(59,85,"C# client",10)}{text(59,100,".NET",9)}<path d="M101 90H141" stroke={line} strokeWidth="2"/><circle cx="180" cy="90" r="39" fill={fill} stroke="currentColor" strokeWidth="1.7"/><circle cx="180" cy="90" r="28" fill="currentColor" fillOpacity=".09" stroke="currentColor" strokeOpacity=".35"/>{text(180,94,"NEXUS",11)}{["HTTP","WS","SSE","GraphQL"].map((v,i)=>{const y=24+i*44;return <g key={v}><path d={"M219 90C245 90 236 "+y+" 269 "+y} stroke={line} strokeWidth="1.6"/>{panel(269,y-12,73,24,6)}{text(305,y+4,v,9)}</g>})}</>;
  break;
 case "Morph":
  art=<>{panel(24,31,102,117)}{panel(234,31,102,117)}{[0,1,2].map(i=><g key={i}><rect x="37" y={48+i*29} width={76-i*7} height="14" rx="4" fill="currentColor" fillOpacity=".13" stroke="currentColor" strokeOpacity=".36"/><rect x="247" y={48+i*29} width={76-(2-i)*7} height="14" rx="4" fill="currentColor" fillOpacity=".13" stroke="currentColor" strokeOpacity=".36"/><path d={"M126 "+(55+i*29)+"C181 "+(55+i*29)+" 180 "+(113-i*29)+" 234 "+(113-i*29)} fill="none" stroke={line} strokeWidth="1.8"/></g>)}<circle cx="180" cy="89" r="26" fill={fill} stroke="currentColor"/><path d="M164 84H195l-7-7M196 95H165l7 7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></>;
  break;
 case "Forge":
  art=<>{[0,1,2].map(i=><g key={i} transform={"translate("+(i*100+30)+" "+(i%2*16+31)+")"}>{panel(0,0,100,108,12)}<circle cx="50" cy="30" r="14" fill="currentColor" fillOpacity=".24" stroke="currentColor" strokeOpacity=".6"/><path d="M27 56Q50 37 73 56" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" opacity=".55"/><path d="M20 78H80M20 91H65" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".4"/></g>)}<path d="M80 145H280" stroke={line} strokeDasharray="3 4"/>{text(180,163,"seed: 42",10)}</>;
  break;
 case "Diff":
  art=<>{panel(25,21,310,138)}<path d="M180 21V159" stroke="currentColor" strokeOpacity=".4"/>{[0,1,2,3].map(i=><g key={i}><rect x="40" y={38+i*26} width="125" height="19" rx="4" fill={i===1?"#da758a":"currentColor"} fillOpacity={i===1?".2":".08"}/><rect x="195" y={38+i*26} width="125" height="19" rx="4" fill={i===1?"#85e8bd":"currentColor"} fillOpacity={i===1?".2":".08"}/><path d={"M58 "+(48+i*26)+"H"+(147-i*8)+"M213 "+(48+i*26)+"H"+(300-i*6)} stroke={i===1?"#d3f3ea":"currentColor"} strokeOpacity=".6" strokeWidth="3" strokeLinecap="round"/></g>)}<text x="45" y="76" fontSize="13" fill="#ff9aae">−</text><text x="200" y="76" fontSize="13" fill="#a5f1c8">+</text></>;
  break;
 case "Vault":
  art=<>{panel(97,23,166,135,20)}<rect x="112" y="38" width="136" height="105" rx="13" fill="currentColor" fillOpacity=".07" stroke="currentColor" strokeOpacity=".5"/><circle cx="180" cy="89" r="35" fill={fill} stroke="currentColor" strokeWidth="1.7"/><circle cx="180" cy="89" r="25" stroke="currentColor" strokeOpacity=".4"/><path d="M180 64V114M155 89H205M162 71L198 107M198 71L162 107" stroke="currentColor" strokeOpacity=".75" strokeWidth="2.5" strokeLinecap="round"/><circle cx="180" cy="89" r="8" fill="#d4fff2"/><path d="M263 66H278M263 113H278M82 66H97M82 113H97" stroke={line} strokeWidth="3"/>{text(180,168,"AES-256-GCM",10)}</>;
  break;
 case "Signal":
  art=<>{panel(30,59,106,62)}<path d="M43 75h80v30H43zM43 75l40 23 40-23" stroke="currentColor" fill="none" strokeWidth="2"/>{[45,90,135].map(y=><g key={y}><path d={"M136 90h36L224 "+y+"H249"} stroke={line} strokeWidth="2"/>{panel(249,y-14,77,28,7)}<path d={"m271 "+y+" 5 5 9-10"} stroke="currentColor" strokeWidth="2"/></g>)}</>;
  break;
 case "Portal":
  art=<>{panel(24,34,92,108,14)}{panel(244,34,92,108,14)}{[0,1,2].map(i=><g key={i}><rect x="36" y={48+i*27} width="68" height="16" rx="4" fill="currentColor" fillOpacity=".15" stroke="currentColor" strokeOpacity=".55"/><rect x="256" y={48+i*27} width="68" height="16" rx="4" fill="currentColor" fillOpacity=".15" stroke="currentColor" strokeOpacity=".55"/></g>)}<circle cx="180" cy="88" r="43" fill={fill} stroke="currentColor"/><circle cx="180" cy="88" r="31" fill="none" stroke="currentColor" strokeDasharray="4 6"/><path d="M116 88H157M203 88H244M148 81l9 7-9 7M235 81l9 7-9 7" stroke="currentColor" strokeWidth="2"/><path d="m168 88 9 9 16-19" stroke="#e2f9ff" strokeWidth="3" strokeLinecap="round"/></>;
  break;
 case "Scribe":
  art=<>{[0,1,2].map(i=><g key={i} transform={"translate("+(70+i*55)+" "+(34+i*8)+")"}>{panel(0,0,92,110,8)}<path d="M15 25H76M15 37H61M15 56H75M15 70H63M15 84H70" stroke="currentColor" strokeWidth="3" strokeOpacity=".6" strokeLinecap="round"/></g>)}<path d="M42 138H318" stroke={line} strokeDasharray="4 6"/></>;
  break;
 case "Flux":
  art=<>{[[45,45],[45,135],[315,45],[315,135]].map(([x,y],i)=><g key={i}><path d={"M"+x+" "+y+"Q180 "+y+" 180 90"} stroke={line} strokeWidth="2" strokeDasharray={i%2?"4 5":undefined}/><circle cx={x} cy={y} r="15" fill={fill} stroke="currentColor"/></g>)}<circle cx="180" cy="90" r="39" fill={fill} stroke="currentColor"/><path d="M159 83H201l-8-8M201 97H159l8 8" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></>;
  break;
 case "Synapse":
  art=<>{[[55,50],[55,130],[135,28],[135,152],[225,28],[225,152],[305,50],[305,130]].map(([x,y],i)=><g key={i}><path d={"M180 90L"+x+" "+y} stroke={line} strokeWidth="1.5"/><circle cx={x} cy={y} r={i%2?9:13} fill={fill} stroke="currentColor"/></g>)}<circle cx="180" cy="90" r="43" fill={fill} stroke="currentColor"/><circle cx="180" cy="90" r="27" stroke="currentColor" strokeDasharray="3 4"/><path d="M180 73v34M163 90h34M168 78l24 24M192 78l-24 24" stroke="#eafff7" strokeWidth="2"/></>;
  break;
 case "Lens":
 default:
  art=<>{[[180,57,84,38],[32,118,90,38],[238,118,90,38]].map(([x,y,w,h],i)=><g key={i}>{panel(x-w/2*(i===0?1:0),y-30,w,h)}<path d={"M"+(i===0?147:x+12)+" "+(y-6)+"h"+(w-24)} stroke="currentColor" strokeOpacity=".6" strokeWidth="2"/></g>)}<path d="M180 65V94H77V88M180 94H283V88" fill="none" stroke={line} strokeWidth="2"/><circle cx="180" cy="94" r="4" fill="currentColor"/>{text(180,43,"Type",10)}{text(77,105,"Class",10)}{text(283,105,"Interface",10)}<path d="M77 128V151H283V128" stroke="currentColor" strokeOpacity=".35" strokeDasharray="4 4" fill="none"/></>;
 }
 return <svg className="dn-product-art" viewBox="0 0 360 180" fill="none" aria-hidden="true" focusable="false">
  <defs><linearGradient id={g} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="currentColor" stopOpacity=".23"/><stop offset="1" stopColor="#12121e" stopOpacity=".9"/></linearGradient><linearGradient id={h}><stop stopColor="currentColor" stopOpacity=".25"/><stop offset=".5" stopColor="currentColor"/><stop offset="1" stopColor="currentColor" stopOpacity=".4"/></linearGradient></defs>{art}
 </svg>;
}
