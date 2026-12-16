import {copyFor} from "../promo-copy.js";
import {useLanguage,withTranslation} from "../i18n.jsx";
import Eyebrow from "./Eyebrow.jsx";
import AppCard from "./AppCard.jsx";
import {APPS} from "../data.js";
import {usePlayDownloads} from "../use-play-downloads.js";
import {sortAppsByDownloads} from "../play-downloads.js";

function Apps() {
    const {language}=useLanguage();
    const downloads=usePlayDownloads();
    return (
        <section className="section" id="apps">
            <div className="section__inner">
                <Eyebrow>$ ls apps/ --published</Eyebrow>
                <h2 className="section__title">Live on Google Play right now.</h2>
                <p className="section__sub" translate="no">{copyFor(language).apps}</p>
                <div className="apps__grid">
                    {sortAppsByDownloads(APPS,downloads).map((app) => (
                        <AppCard app={app} downloads={downloads[app.id]} key={app.id}/>
                    ))}
                </div>
            </div>
        </section>
    );
}

export default withTranslation(Apps);