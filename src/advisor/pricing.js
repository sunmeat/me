export const HOURLY_RATE_USD=35;
export function validateMessages(messages){
 if(!Array.isArray(messages)||!messages.length||messages.length>29||messages.length%2!==1)return null;
 let total=0;
 for(let i=0;i<messages.length;i++){const m=messages[i];if(!m||m.role!==(i%2?"assistant":"user")||typeof m.content!=="string"||!m.content.trim()||m.content.length>5000)return null;total+=m.content.length;}
 if(total>24000)return null;
 return messages.map(({role,content})=>({role,content}));
}
export function calculateEstimate(raw){
 if(!raw||typeof raw.title!=="string"||!raw.title.trim()||!Array.isArray(raw.tasks)||!raw.tasks.length||raw.tasks.length>15)return null;
 if(raw.tasks.some(t=>!t||typeof t.name!=="string"||!t.name.trim()||!Number.isInteger(t.hours)||t.hours<1||t.hours>1000))return null;
 const tasks=raw.tasks.map(t=>({name:t.name.slice(0,140),hours:t.hours}));
 const hours=tasks.reduce((s,t)=>s+t.hours,0);if(hours>5000)return null;
 const express=raw.express===true,rate=HOURLY_RATE_USD*(express?1.25:1);
 const low=Math.max(1,Math.floor(hours*0.85)),high=Math.ceil(hours*1.25);
 const clean=a=>Array.isArray(a)?a.filter(x=>typeof x==="string").slice(0,15).map(x=>x.slice(0,240)):[];
 return {title:raw.title.slice(0,150),tasks,stack:clean(raw.stack),assumptions:clean(raw.assumptions),express,hours:[low,high],weeks:[Math.max(1,Math.ceil(low/40)),Math.max(1,Math.ceil(high/40))],cost:[Math.round(low*rate),Math.round(high*rate)],currency:"USD",rate};
}


/** Parse a complete JSON object, even when wrapped in fences or short prose. */
export function parseAdvisorReply(content){
 if(typeof content!=="string"||content.length>100000)return null;
 const text=content.replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi,"").trim();
 const valid=value=>value&&typeof value==="object"&&!Array.isArray(value)&&typeof value.reply==="string"&&value.reply.trim()&&Object.prototype.hasOwnProperty.call(value,"estimate");
 try{const value=JSON.parse(text);if(valid(value))return value;}catch{}
 let start=-1,depth=0,quoted=false,escaped=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(start<0){if(ch==="{"){start=i;depth=1;quoted=false;escaped=false;}continue;}
  if(quoted){if(escaped)escaped=false;else if(ch==="\\")escaped=true;else if(ch==='"')quoted=false;continue;}
  if(ch==='"'){quoted=true;continue;}
  if(ch==="{")depth++;
  else if(ch==="}"&&--depth===0){
   try{const value=JSON.parse(text.slice(start,i+1));if(valid(value))return value;}catch{}
   start=-1;
  }
 }
 return null;
}
