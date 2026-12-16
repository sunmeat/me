import {advancePointerGesture, createPointerGesture, isPointerActivation, wheelZoomAmount} from "./dotnet-planet-model.js";

const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};

export function mountPlanetScene(root,canvas,anchors,products) {
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 const coarse=matchMedia("(pointer: coarse)");
 const mobile=coarse.matches||innerWidth<=700;
 const styles=anchors.map(()=>({}));
 const order=anchors.map((_,i)=>i);
 const occupied=[],labels=[];
 let labelMetrics=[];
 const mouse={x:0,y:0};
 const geography=root.querySelector(".dn-geography");
 let mapLabels=[];
 const viewButton=root.querySelector(".dn-moon-view");
 const viewName=viewButton.lastElementChild;
 let scroll=0, view=null;
 const setView=id=>{
  if(view===id)return;
  const restoreFocus=document.activeElement===viewButton&&id===null;
  view=id;
  viewButton.hidden=id===null;
  if(id!==null)viewName.textContent="Sunmeat."+products[id].name;
  if(restoreFocus)canvas.focus({preventScroll:true});
 };
 let scene=null, intersection=null, frame=0, last=null, generation=0;
 let visible=false,disposed=false,loading=false,contextLost=false,failed=false;
 let gesture=null,hovered=null,focused=null;
 const cleanup=[], touches=new Map();
 let pinching=false;
 const touchDistance=()=>{const [a,b]=touches.values();return a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):0;};
 const on=(target,name,callback,options)=>{
  target.addEventListener(name,callback,options);
  cleanup.push(()=>target.removeEventListener(name,callback,options));
 };
 const live=()=>visible&&!document.hidden&&!!scene;
 let labelElapsed=0;
 function paint(seconds){
  if(!scene)return;
  const selected=focused??hovered;
  const positions=scene.draw(seconds,{grabbed:gesture?.target,selected,mouse,scroll,reduced:reduced.matches});
  setView(scene.moonView());
  labelElapsed+=seconds;
  if(seconds>0 && labelElapsed<1/30 && !gesture) return;
  labelElapsed=0;
  scene.geography.forEach((entry,i)=>{
   const label=mapLabels[i];
   if(!label)return;
   if(label.hidden===entry.visible)label.hidden=!entry.visible;
   if(entry.visible)label.style.transform="translate("+entry.x.toFixed(1)+"px,"+entry.y.toFixed(1)+"px) translate(-50%,-50%)";
  });
  order.sort((a,b)=>positions[b].z-positions[a].z);
  occupied.length=0;labels.length=0;
  for(const i of order){
   const p=positions[i], anchor=anchors[i];
   if(!anchor)continue;
   const overlapped=occupied.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<(p.w+q.w)*.43);
   const hidden=!p.visible||overlapped;
   if(!hidden)occupied.push(p);
   const old=styles[i];
   if(old.hidden!==hidden){anchor.dataset.occluded=String(hidden);old.hidden=hidden;}
   if(old.intact!==p.intact){anchor.dataset.intact=String(p.intact);old.intact=p.intact;}
   if(hidden&&focused!==i)continue;
   for(const [key,value] of [["left",p.x],["top",p.y],["width",p.w]]){
    const rounded=Math.round(value*10)/10;
    if(old[key]===rounded)continue;
    old[key]=rounded;anchor.style[key]=rounded+"%";
   }
   const layer=Math.round(30+p.z*4);
   if(old.layer!==layer){old.layer=layer;anchor.style.zIndex=String(layer);}
  }
  for(const i of order){
   const p=positions[i], anchor=anchors[i], old=styles[i];
   const name=labelMetrics[i];
   if(!anchor||!name||old.hidden)continue;
   const y=p.y+p.w*.54;
   const covered=labels.some(q=>Math.abs(q.x-p.x)<(q.w+name.w)*.5&&Math.abs(q.y-y)<(q.h+name.h)*.55)
    || occupied.some(q=>q!==p&&Math.abs(q.x-p.x)<(q.w+name.w)*.45&&Math.abs(q.y-y-name.h*.5)<q.w*.40);
   if(old.crowded!==covered){anchor.dataset.crowded=String(covered);old.crowded=covered;}
   if(!covered){
    name.x=p.x;name.y=y;
    labels.push(name);
   }
  }
 }
 function tick(now){
  frame=0;
  if(!live()){last=null;return;}
  if(reduced.matches){last=null;paint(0);return;}
  const seconds=last===null?0:(now-last)/1000;
  last=now;
  paint(seconds);
  frame=requestAnimationFrame(tick);
 }
 function suspend(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;last=null;
 }
 function sync(){
  suspend();
  if (!live()) return;
  if(reduced.matches)paint(0);
  else frame=requestAnimationFrame(tick);
 }
 function sizeLabels(){
  const width=root.getBoundingClientRect().width;
  if(!width)return;
  labelMetrics=anchors.map(anchor=>{
   const rect=anchor?.querySelector(".dn-moon-name")?.getBoundingClientRect();
   return rect?{w:(rect.width+3)*100/width,h:rect.height*100/width,x:0,y:0}:null;
  });
 }
 function measureScroll(){
  const bounds=root.getBoundingClientRect();
  scroll=(innerHeight*.5-bounds.top-bounds.height*.5)/Math.max(1,innerHeight);
 }
 function alignCanvas(){
  const left=root.getBoundingClientRect().left;
  canvas.style.setProperty("--dn-stage-left",-left+"px");
  canvas.style.setProperty("--dn-stage-width",document.documentElement.clientWidth+"px");
 }
 function resize(){
  measureScroll();
  alignCanvas();
  if(!scene)return;
  sizeLabels();
  scene.resize();
  if(live()&&reduced.matches)paint(0);
 }
 function resetLinks(){
  styles.forEach((_,i)=>{
   const anchor=anchors[i];
   if(!anchor)return;
   for(const prop of ["left","top","width","z-index"])anchor.style.removeProperty(prop);
   anchor.dataset.occluded="false";
   anchor.dataset.intact="true";
   delete anchor.dataset.crowded;
   styles[i]={};
  });
 }
 function drop(){
  generation++;
  suspend();
  scene?.dispose();scene=null;loading=false;
  root.dataset.webgl="false";
  delete root.dataset.sceneError;
  setView(null);
  resetLinks();
  geography.replaceChildren();mapLabels=[];
 }
 async function init(){
  if(loading||scene||disposed||failed||contextLost||!visible||document.hidden)return;
  const current=++generation;
  loading=true;
  try{
   const {createPlanetRenderer}=await import("./dotnet-planet-renderer.js");
   if(current!==generation||disposed)return;
   const created=await createPlanetRenderer(canvas,products,mobile,()=>{
    if(live()&&reduced.matches)paint(0);
   });
   if(current!==generation||disposed){created.dispose();return;}
   scene=created;
   mapLabels=scene.geography.map(({name,kind})=>{
    const label=document.createElement("span");
    label.textContent=name;
    label.dataset.kind=kind;
    label.hidden=true;
    return label;
   });
   geography.replaceChildren(...mapLabels);
   alignCanvas();scene.resize();sizeLabels();
   // Reveal the canvas and labels only after textures and the first frame are ready.
   paint(0);
   root.dataset.webgl="true";
   sync();
  }catch {
   if(current===generation){failed=true;drop();root.dataset.sceneError="true";}
  }finally{
   if(current===generation)loading=false;
  }
 }
 function visibility(){
  init();
  sync();
 }
 function clearGesture(){
  const id=gesture?.id;
  gesture=null;
  if(id!==undefined&&!touches.has(id)&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  delete root.dataset.dragging;
 }
 function clearPointers(){
  const ids=[...touches.keys()];
  touches.clear();pinching=false;
  clearGesture();
  for(const id of ids)if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
 }
 function toggleView(id){
  if(!scene)return;
  setView(scene.toggleMoonView(id));
  if(reduced.matches&&live())paint(0);
 }
 function changeZoom(amount,reset=false,point){
  if(!Number.isFinite(amount)||!scene?.zoom(amount,reset,point))return false;
  if(reduced.matches&&live())paint(0);
  return true;
 }
 const mediaChange=()=>{clearPointers();sync();};
 on(reduced,"change",mediaChange);
 on(document,"visibilitychange",()=>{
  if(document.hidden){clearPointers();hovered=null;}
  visibility();
 });
 on(canvas,"webglcontextlost",event=>{
  event.preventDefault();contextLost=true;clearPointers();drop();
 });
 on(canvas,"webglcontextrestored",()=>{contextLost=false;failed=false;visibility();});
 on(canvas,"pointerdown",event=>{
  if(!scene||event.button!==0)return;
  if(event.pointerType==="touch"){
   if(touches.size>=2)return;
   touches.set(event.pointerId,[event.clientX,event.clientY]);
   canvas.setPointerCapture(event.pointerId);
   if(touches.size===2){pinching=true;clearGesture();hovered=null;return;}
  }
  if(gesture||!event.isPrimary)return;
  const target=scene.pick(event.clientX,event.clientY);
  if(target===null)return;
  canvas.setPointerCapture(event.pointerId);
  gesture=createPointerGesture(event.pointerId,event.clientX,event.clientY,event.pointerType,target);
  gesture.at=event.timeStamp;
  focused=null;
 });
 on(canvas,"pointermove",event=>{
  if(!scene)return;
  const {clientX:x,clientY:y}=event;
  if(touches.has(event.pointerId)){
   const [,previousY]=touches.get(event.pointerId);
   const before=touchDistance();
   touches.set(event.pointerId,[x,y]);
   if(pinching){
    const after=touchDistance();
    if(before>4&&after>4){
     const [a,b]=touches.values();
     changeZoom(Math.log(before/after),false,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,at:event.timeStamp});
    }
    return;
   }
   if(!gesture){
    window.scrollBy({top:previousY-y,behavior:"instant"});
    return;
   }
  }
  const r=canvas.getBoundingClientRect();
  if(event.pointerType==="mouse"){
   mouse.x=(x-r.left)*2/r.width-1;mouse.y=1-(y-r.top)*2/r.height;
  }
  if(gesture?.id===event.pointerId){
   const delta=advancePointerGesture(gesture,x,y);
   if(!delta)return;
   root.dataset.dragging="true";
   scene.drag(gesture.target,...delta,Math.max(.016,(event.timeStamp-gesture.at)/1000),reduced.matches,x,y);
   gesture.at=event.timeStamp;
  }else if(event.pointerType==="mouse"){
   hovered=scene.pick(x,y);
   canvas.dataset.hit=hovered===null?"space":hovered<0?"planet":"moon";
  }
  if(reduced.matches)paint(0);
 });
 function endPointer(event,cancelled){
  if(touches.delete(event.pointerId)&&pinching){
   if(!touches.size)pinching=false;
   return;
  }
  if(!scene||gesture?.id!==event.pointerId)return;
  const {clientX:x,clientY:y}=event;
  advancePointerGesture(gesture,x,y);
  const hit=cancelled?null:scene.pick(x,y);
  const index=gesture.target;
  const activate=index>=0&&isPointerActivation(gesture,cancelled,hit);
  clearGesture();
  if(activate)toggleView(index);
  if(reduced.matches)paint(0);
 }
 on(canvas,"pointerup",event=>endPointer(event,false));
 on(canvas,"pointercancel",event=>endPointer(event,true));
 on(canvas,"lostpointercapture",event=>endPointer(event,true));
 on(canvas,"wheel",event=>{
  if(!scene||gesture||pinching||!event.cancelable||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
  if(document.activeElement!==canvas&&view===null&&scene.pick(event.clientX,event.clientY)===null)return;
  if(changeZoom(wheelZoomAmount(event.deltaY,event.deltaMode,canvas.clientHeight),false,
   {x:event.clientX,y:event.clientY,at:event.timeStamp}))event.preventDefault();
 },{passive:false});
 on(viewButton,"click",()=>toggleView(view));
 on(window,"scroll",measureScroll,{passive:true});
 on(root,"keydown",event=>{
  if(event.key==="Escape"&&view!==null){event.preventDefault();toggleView(view);}
 });
 on(canvas,"pointerleave",()=>{
  if(gesture)return;
  mouse.x=0;mouse.y=0;hovered=null;
  if(live()&&reduced.matches)paint(0);
 });
 const rotateWithKey=(event,index)=>{
  const delta=arrows[event.key];
  if(!scene||!delta||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  event.preventDefault();
  scene.drag(index,delta[0]*(index<0?19:12),delta[1]*(index<0?19:12),.18,true);
  if(reduced.matches)paint(0);
 };
 on(canvas,"keydown",event=>{
  if(!event.altKey&&!event.ctrlKey&&!event.metaKey&&["+", "=", "-", "0"].includes(event.key)){
   if(scene){event.preventDefault();changeZoom(event.key==="-"?.23:-.23,event.key==="0");}
   return;
  }
  rotateWithKey(event,-1);
 });
 anchors.forEach((anchor,i)=>{
  if(!anchor)return;
  on(anchor,"focus",()=>{focused=i;if(live()&&reduced.matches)paint(0);});
  on(anchor,"blur",()=>{focused=null;if(live()&&reduced.matches)paint(0);});
  on(anchor,"keydown",event=>{
   if(event.key===" "&&scene){
    event.preventDefault();
    if(!event.repeat)toggleView(i);
    return;
   }
   rotateWithKey(event,i);
  });
 });
 const size=typeof ResizeObserver==="function"?new ResizeObserver(resize):null;
 size?.observe(root);
 document.fonts?.ready.then(()=>{if(!disposed&&scene){sizeLabels();if(live()&&reduced.matches)paint(0);}});
 on(window,"resize",resize);
 if(typeof IntersectionObserver==="function"){
  intersection=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;
   if(!visible){clearPointers();hovered=null;}
   visibility();
  },{rootMargin:"160px 0px"});
  intersection.observe(root);
 }else{visible=true;visibility();}
 return ()=>{
  disposed=true;
  clearPointers();
  intersection?.disconnect();size?.disconnect();
  for(const remove of cleanup)remove();
  drop();
 };
}
