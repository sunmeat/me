import {getSupportPath} from "../language-routing.js";
import {useLanguage, withTranslation} from "../i18n.jsx";
import React from "react";
import {COFFEE_URL} from "../data.js";
import {showcaseCopy} from "../dotnet-showcase-data.js";
import Icon from "./Icon.jsx";

function Footer() {
    const {language} = useLanguage();
    const isJapanese = language === "ja";
    const t = showcaseCopy(language);
    return (
        <footer className="footer">
            <div className="footer__inner">
                <span translate="no">© 2019–{new Date().getFullYear()} • Oleksandr Zahoruiko • {t.built} <span style={{color:"#b68aff"}}>💜</span></span>
                <a className="coffee-btn" href={getSupportPath(language)}>
                    <Icon name={language === "cu" ? "goblet" : "coffee"} size={15}/>
                    <span translate="no">{language === "uk" ? "Підтримати проєкти" : "Support my projects"}</span>
                </a>
                <a className="coffee-btn" href={COFFEE_URL} target="_blank" rel="noopener noreferrer" translate="no"><span style={{color:"#b68aff"}} aria-hidden="true">♥</span><span>{t.donate} · Monobank</span></a>
                <button
                    className="footer__top"
                    onClick={() => document.getElementById("top")?.scrollIntoView({behavior: "smooth"})}
                >
                    {language === "cu" ? "Возвратися горѣ" : isJapanese ? "ページ上部へ戻る" : "Back to top"}
                    <Icon name="arrow" size={14}/>
                </button>
            </div>
        </footer>
    );
}

export default withTranslation(Footer);