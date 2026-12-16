import React, {useEffect, useState} from "react";
import {FixedLanguageProvider, LanguageProvider} from "./i18n.jsx";
import "./App.css";
import "./QuenyaEpic.css";
import JapaneseCyberpunk from "./JapaneseCyberpunk.jsx";

import Estimator from "./components/Estimator.jsx";
import Nav from "./components/Nav.jsx";
import Hero from "./components/Hero.jsx";
import About from "./components/About.jsx";
import Skills from "./components/Skills.jsx";
import Apps from "./components/Apps.jsx";
import OpenSource from "./components/OpenSource.jsx";
import Experience from "./components/Experience.jsx";
import Contact from "./components/Contact.jsx";
import Footer from "./components/Footer.jsx";
import Websites from "./components/Websites.jsx";
import AadsBanner from "./components/AadsBanner.jsx";
import VisitorSupport from "./components/VisitorSupport.jsx";
import NewsFeed from "./components/NewsFeed.jsx";
import PromoCarousel from "./components/PromoCarousel.jsx";
import KnottyPine from "./components/KnottyPine.jsx";
import Support from "./components/Support.jsx";
import DotnetShowcase from "./components/DotnetShowcase.jsx";
import {portfolioSection, portfolioLanguage, navigatePortfolio} from "./language-routing.js";
import KoreanMarch from "./components/KoreanMarch.jsx";
import QuenyaMusic from "./components/QuenyaMusic.jsx";
import HolidayMusic from "./components/HolidayMusic.jsx";
import WinterVillage from "./components/WinterVillage.jsx";

export default function App() {
    const readRoute = () => ({section: portfolioSection(window.location.pathname), language: portfolioLanguage(window.location.pathname, window.location.search)});
    const [route, setRoute] = useState(readRoute);
    const [musicLanguage, setMusicLanguage] = useState(() => readRoute().language);
    useEffect(() => {
        let previous = readRoute();
        const sync = () => {
            const next = readRoute();
            // Moving between sections keeps the current track, even if a link uses a default locale.
            // An explicit language change within a section selects that edition's soundtrack.
            if (next.section === previous.section && next.language !== previous.language) setMusicLanguage(next.language);
            previous = next;
            setRoute(next);
        };
        const click = event => {
            if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
            if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
            const url = new URL(link.href, window.location.href);
            if (url.origin !== window.location.origin || !portfolioSection(url.pathname)) return;
            if (url.pathname === window.location.pathname && url.search === window.location.search) return;
            if (navigatePortfolio(url.href)) event.preventDefault();
        };
        window.addEventListener("popstate", sync);
        document.addEventListener("click", click);
        return () => { window.removeEventListener("popstate", sync); document.removeEventListener("click", click); };
    }, []);
    if (window.location.pathname.replace(/\/+$/, "") === "/knotty-pine") return <KnottyPine/>;
    return <>
        <FixedLanguageProvider language={musicLanguage}>
            <KoreanMarch/>
            <QuenyaMusic/>
            <HolidayMusic/>
        </FixedLanguageProvider>
        {route.section === "support" ? <Support/> :
        <LanguageProvider key={route.section}>
        <JapaneseCyberpunk/>
        <div className="page">
            <Nav/>
            {route.section === "dotnet" ? <DotnetShowcase/> : <main>
                <Hero/>
                <WinterVillage/>
                <PromoCarousel/>
                <About/>
                <AadsBanner/>
                <VisitorSupport/>
                <Skills/>
                <Apps/>
                <Websites/>
                <OpenSource/>
                <Experience/>
                <Contact/>
                <Estimator/>
                <NewsFeed/>
            </main>}
            {route.section === "dotnet" && <WinterVillage/>}
            <Footer/>
        </div>
        </LanguageProvider>}
    </>;
}