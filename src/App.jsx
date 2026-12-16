import React from "react";
import {LanguageProvider} from "./i18n.jsx";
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
import {isSupportPath,isDotnetPath} from "./language-routing.js";
import KoreanMarch from "./components/KoreanMarch.jsx";
import QuenyaMusic from "./components/QuenyaMusic.jsx";
import HolidayMusic from "./components/HolidayMusic.jsx";
import WinterVillage from "./components/WinterVillage.jsx";

export default function App() {
    if (isSupportPath(window.location.pathname)) return <Support/>;
    if (window.location.pathname.replace(/\/+$/, "") === "/knotty-pine") return <KnottyPine/>;
    return (
        <LanguageProvider>
        <JapaneseCyberpunk/>
        <KoreanMarch/>
        <QuenyaMusic/>
        <HolidayMusic/>
        <div className="page">
            <Nav/>
            {isDotnetPath(window.location.pathname) ? <DotnetShowcase/> : <main>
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
            {isDotnetPath(window.location.pathname) && <WinterVillage/>}
            <Footer/>
        </div>
        </LanguageProvider>
    );
}