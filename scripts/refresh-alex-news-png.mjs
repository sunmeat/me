import {writeFileSync,readFileSync,readdirSync} from "node:fs";
import {digestCover} from "../server/telegram/digest-cover.js";
const dir="public/images/news/editions/";
for(const file of readdirSync(dir).filter(f=>f.endsWith(".svg"))) {
  const path=dir+file;
  writeFileSync(path,readFileSync(path,"utf8").replaceAll(">AI NEWS</text>",">ALEX NEWS</text>"));
}
for(const [key,title] of Object.entries({morning:"Morning Brief",afternoon:"Midday Brief",evening:"Evening Brief",weekly:"Weekly Review"})) {
  writeFileSync(dir+key+".png",digestCover(title).body);
}
