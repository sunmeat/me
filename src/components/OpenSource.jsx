import {useLanguage, withTranslation} from "../i18n.jsx";
import {alexHarnessCopy} from "../alex-harness-copy.js";
import Eyebrow from "./Eyebrow.jsx";
import Icon from "./Icon.jsx";
import {REPOS} from "../data.js";

function OpenSource() {
    const {language} = useLanguage();
    const [harnessTag, harnessDescription] = alexHarnessCopy(language);
    return (
        <section className="section section--alt" id="opensource">
            <div className="section__inner">
                <Eyebrow>$ git log --stat</Eyebrow>
                <div className="opensource__head">
                    <h2 className="section__title">Open source &amp; teaching material.</h2>
                    <a
                        className="btn btn--ghost"
                        href="https://github.com/sunmeat"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        View GitHub profile
                        <Icon name="external" size={15}/>
                    </a>
                </div>
                <div className="repos__grid">
                    {REPOS.map((r) => (
                        <a
                            className="repo-card"
                            href={r.url || `https://github.com/sunmeat/${r.name}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            key={r.name}
                        >
                            <div className="repo-card__name" translate={r.name === "alex-harness" ? "no" : undefined}>{r.name}</div>
                            <p className="repo-card__desc" translate={r.name === "alex-harness" ? "no" : undefined}>{r.name === "alex-harness" ? harnessDescription : r.desc}</p>
                            <span className="repo-card__lang">
                <span className="repo-card__dot"/>
                                {r.name === "alex-harness" ? <span translate="no">{harnessTag}</span> : r.lang}
              </span>
                        </a>
                    ))}
                </div>
            </div>
        </section>
    );
}

export default withTranslation(OpenSource);