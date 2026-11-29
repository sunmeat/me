import {getSupportPath} from "../language-routing.js";
import {useLanguage, withTranslation} from "../i18n.jsx";
import React from "react";
import Icon from "./Icon.jsx";

function Footer() {
    const {language} = useLanguage();
    const isJapanese = language === "ja";
    return (
        <footer className="footer">
            <div className="footer__inner">
                <span>{language === "cu" ? `© 2019-${new Date().getFullYear()} • Александр Загоруйко • Сотворено съ усердїемъ • Къ новымъ трудамъ готовъ` : isJapanese ? `© 2019-${new Date().getFullYear()} • Oleksandr Zahoruiko • ❤️ と React で制作 • ご依頼受付中` : `© 2019-${new Date().getFullYear()} • Oleksandr Zahoruiko • Built with ❤️ & React • Available for projects`}</span>
                <a className="coffee-btn" href={getSupportPath(language)}>
                    <Icon name={language === "cu" ? "goblet" : "coffee"} size={15}/>
                    <span translate="no">{language === "uk" ? "Підтримати проєкти" : "Support my projects"}</span>
                </a>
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