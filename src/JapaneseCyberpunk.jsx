import {useEffect} from "react";
import {useLanguage} from "./i18n.jsx";
import {CyberpunkEffects} from "./CyberpunkEffects";
import "./JapaneseCyberpunk.css";

export default function JapaneseCyberpunk(){
    const {language}=useLanguage();
    useEffect(()=>{
        if(language!=="ja") return;
        const root=document.documentElement;
        root.dataset.jpCyberpunk="cyberpunk";
        return ()=>{delete root.dataset.jpCyberpunk;};
    },[language]);
    return language==="ja" ? <CyberpunkEffects/> : null;
}
