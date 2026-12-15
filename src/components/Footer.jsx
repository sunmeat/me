import WinterGarland from "./WinterGarland.jsx";
import {getSupportPath} from "../language-routing.js";
import {useLanguage, withTranslation} from "../i18n.jsx";
import React from "react";
import {showcaseCopy} from "../dotnet-showcase-data.js";
import Icon from "./Icon.jsx";

function Footer({copyrightOnly=false}={}) {
    const {language} = useLanguage();
    const isJapanese = language === "ja";
    const t = showcaseCopy(language);
    return (
        <footer className="footer">
            <WinterGarland bottom/>
            <div className={"footer__inner"+(copyrightOnly?" footer__inner--copyright-only":"")}>
                <span translate="no">© 2019–{new Date().getFullYear()} • Oleksandr Zahoruiko • {t.built} <span style={{color:"#b68aff"}}>💜</span></span>
                {!copyrightOnly && <><a className="coffee-btn" href={getSupportPath(language)}>
                    <Icon name={language === "cu" ? "goblet" : "coffee"} size={15}/>
                    <span translate="no">{language === "uk" ? "Підтримати проєкти" : "Support my projects"}</span>
                </a>
                <button
                    className="footer__top"
                    onClick={() => document.getElementById("top")?.scrollIntoView({behavior: "smooth"})}
                >
                    {language === "cu" ? "Возвратися горѣ" : isJapanese ? "ページ上部へ戻る" : "Back to top"}
                    <Icon name="arrow" size={14}/>
                </button></>}
            </div>
        </footer>
    );
}

export default withTranslation(Footer);