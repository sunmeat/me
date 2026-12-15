import React,{useState,useEffect} from "react";
import {createRoot} from "react-dom/client";
import {createPortal} from "react-dom";
import {FixedLanguageProvider} from "./i18n.jsx";
import {SUPPORTED_LANGUAGES} from "./language-routing.js";
import Nav from "./components/Nav.jsx";
import Footer from "./components/Footer.jsx";
import SeasonalSnow from "./components/SeasonalSnow.jsx";
import "./App.css";
import "./components/styles/WinterDecor.css";
const selected=()=>{const lang=new URLSearchParams(location.search).get("lang");return SUPPORTED_LANGUAGES.includes(lang)?lang:"uk"};
function Chrome(){
  const [language,update]=useState(selected);
  const setLanguage=next=>{
    if(!SUPPORTED_LANGUAGES.includes(next))return;
    const url=new URL(location.href);url.searchParams.set("lang",next);
    history.replaceState(null,"",url);update(next);
  };
  useEffect(()=>{
    document.documentElement.lang=language;
    document.documentElement.dir=language==="ar"?"rtl":"ltr";
    window.dispatchEvent(new CustomEvent("alex-news-language",{detail:language}));
  },[language]);
  useEffect(()=>{const sync=()=>update(selected());window.addEventListener("popstate",sync);return()=>window.removeEventListener("popstate",sync)},[]);
  return <FixedLanguageProvider language={language} setLanguage={setLanguage}>
    {createPortal(<Nav/>,document.getElementById("portfolio-header"))}
    {createPortal(<Footer copyrightOnly/>,document.getElementById("portfolio-footer"))}
    <SeasonalSnow/>
  </FixedLanguageProvider>;
}
createRoot(document.getElementById("portfolio-season")).render(<Chrome/>);
