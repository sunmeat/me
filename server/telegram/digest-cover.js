import { deflateSync } from "node:zlib";

const W = 960, H = 540;
const glyph = {
 A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[14,17,16,16,16,17,14],
 D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], G:[14,17,16,23,17,17,15],
 I:[31,4,4,4,4,4,31], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17], N:[17,25,21,19,17,17,17], O:[14,17,17,17,17,17,14],
 R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
 V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], Y:[17,17,10,4,4,4,4],
 X:[17,17,10,4,10,17,17], P:[30,17,17,30,16,16,16], F:[31,16,16,30,16,16,16], U:[17,17,17,17,17,17,14], H:[17,17,17,31,17,17,17]
};
const crcTable = Array.from({length:256}, (_, n) => {
 for(let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0); return n>>>0;
});
function chunk(type, data) {
 const name=Buffer.from(type), len=Buffer.alloc(4), crc=Buffer.alloc(4);
 len.writeUInt32BE(data.length);
 let c=0xffffffff;
 for(const b of name) c=(c>>>8)^crcTable[(c^b)&255];
 for(const b of data) c=(c>>>8)^crcTable[(c^b)&255];
 crc.writeUInt32BE((c^0xffffffff)>>>0);
 return Buffer.concat([len,name,data,crc]);
}
const cache = new Map();
export function digestCover(text) {
 const author = /^(?:EDITOR.S PICK|TOOL OF THE DAY|AI COMPARISON|AI EXPLAINED|EDITOR.S OPINION|WORTH TRYING)$/i.test(text);
 const kind = author ? text.toUpperCase().replace(/[’\x27]/g,"") : /(?:AI WEEKLY REVIEW|Weekly Review)/i.test(text) ? "WEEKLY REVIEW" : /(?:MORNING AI DIGEST|Morning Brief)/i.test(text) ? "MORNING DIGEST" : /(?:AFTERNOON AI DIGEST|Midday Brief)/i.test(text) ? "AFTERNOON DIGEST" : /(?:EVENING AI DIGEST|Evening Brief)/i.test(text) ? "EVENING DIGEST" : "DAILY DIGEST";
 if(cache.has(kind)) return cache.get(kind);
 const accent = kind.startsWith("MORNING") ? [253,178,91] : kind.startsWith("AFTERNOON") ? [77,220,219] : kind.startsWith("WEEKLY") ? [167,143,255] : [104,166,255];
 const pixels=Buffer.alloc((W*3+1)*H);
 const put=(x,y,color) => {
   if(x<0||y<0||x>=W||y>=H) return;
   const p=y*(W*3+1)+1+x*3;
   pixels[p]=color[0]; pixels[p+1]=color[1]; pixels[p+2]=color[2];
 };
 const rect=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,c);};
 const label=(s,x,y,scale,c)=>{
   for(const ch of s){const rows=glyph[ch];if(rows)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(rows[j]&(1<<(4-i)))rect(x+i*scale,y+j*scale,scale,scale,c);x+=6*scale;}
 };
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const glow=Math.max(0,1-Math.hypot(x-770,y-240)/500);
   const grid=(x%40===0||y%40===0)?4:0;
   put(x,y,[9+Math.floor(glow*accent[0]*.11)+grid,13+Math.floor(glow*accent[1]*.12)+grid,27+Math.floor(glow*accent[2]*.18)+grid]);
 }
 const line=(x,y,X,Y,c)=>{
   const n=Math.max(Math.abs(X-x),Math.abs(Y-y));
   for(let k=0;k<=n;k++){const a=n?k/n:0;rect(Math.round(x+(X-x)*a),Math.round(y+(Y-y)*a),2,2,c);}
 };
 const nodes=[[760,90],[855,155],[877,265],[822,370],[700,390],[650,280],[680,160],[765,247]];
 for(let i=0;i<nodes.length-1;i++){line(...nodes[i],...nodes[(i+1)%7],accent.map(v=>Math.floor(v*.46)));line(...nodes[i],...nodes[7],accent.map(v=>Math.floor(v*.58)));}
 for(const [x,y] of nodes){rect(x-6,y-6,13,13,accent);rect(x-2,y-2,5,5,[242,247,255]);}
 rect(52,53,74,5,accent); rect(52,478,856,2,[55,69,92]);
 label("ALEX NEWS",52,107,10,[242,247,255]);
 label(kind,52,246,Math.min(5,Math.floor(570/(kind.length*6))),accent);
 label("LLM  AI CODING",52,420,3,[157,175,201]);
 const header=Buffer.alloc(13);header.writeUInt32BE(W);header.writeUInt32BE(H,4);header[8]=8;header[9]=2;
 const body=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(pixels)),chunk("IEND",Buffer.alloc(0))]);
 const result={body,mime:"image/png"};cache.set(kind,result);return result;
}
