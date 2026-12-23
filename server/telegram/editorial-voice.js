// Rolling editorial history, including every analytical block of a rich article.
const words = s => (String(s||"").toLowerCase().replace(/ё/g,"е").match(/[\p{L}\p{N}]+/gu)||[]);
const grams=(w,n)=>Array.from({length:Math.max(0,w.length-n+1)},(_,i)=>w.slice(i,i+n).join(" "));
const opener=s=>words(s).slice(0,4).join(" ");
export const opinionHeading="<b>✍️ Что я об этом думаю</b>\n";
const decode=s=>s.replace(/&(amp|lt|gt|quot|#39);/g,(_,k)=>({amp:"&",lt:"<",gt:">",quot:'"', "#39":"'"}[k]));
export function extractOpinion(message) {
    const text=message?.text;
    if(typeof text!=="string")return "";
    if(message.rich_article === true) return text.slice(0,5000);
    const start=text.lastIndexOf(opinionHeading);
    if(start<0)return "";
    const body=text.slice(start+opinionHeading.length).split(/\n\n<b>/)[0];
    return decode(body.replace(/<[^>]*>/g,"")).trim().slice(0,350);
}
export function opinionHistory(history=[],messageId,message) {
    const list=Array.isArray(history)?history:[];
    const text=extractOpinion(message);
    if(!messageId||!text)return list.slice(-50);
    return [...list.filter(x=>x?.messageId!==messageId),{messageId,text}].slice(-50);
}
export function isRepeatedOpinion(text,history=[]) {
    const w=words(text),full=w.join(" "),first=opener(text);
    if(!full)return false;
    const g=new Set(grams(w,5));
    return history.some(item=>{
        const old=typeof item==="string"?item:item?.text;
        if(!old)return false;
        const ow=words(old);
        if(full===ow.join(" "))return true;
        if(w.length>=4&&ow.length>=4&&first===opener(old))return true;
        const og=new Set(grams(ow,5));
        let hits=0;for(const v of g)if(og.has(v))hits++;
        return hits>=2;
    });
}
