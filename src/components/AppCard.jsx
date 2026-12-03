import {copyFor} from "../promo-copy.js";
import {useLanguage,withTranslation} from "../i18n.jsx";
import Icon from "./Icon.jsx";
import {formatPlayDownloads} from "../play-downloads.js";

function AppCard({app,downloads}) {
    const {language}=useLanguage(), isKnotty=app.id==="com.maxcringe.knottypine", t=copyFor(language);
    return (
        <a className="app-card" href={app.url} target="_blank" rel="noopener noreferrer">
            <div className="app-card__top">
                <div className="app-card__icon">{app.icon?<img src={app.icon} alt="" width="48" height="48" loading="lazy" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"inherit"}}/>:app.mono}</div>
                <div className="app-card__heading">
                    <h3 translate={isKnotty?"no":undefined}>{app.name}</h3>
                    <span className="app-card__pkg" translate="no">{formatPlayDownloads(downloads,language)}</span>
                </div>
            </div>
            <p className="app-card__desc" translate={isKnotty?"no":undefined}>{isKnotty?t.description:app.desc}</p>
            <div className="app-card__foot">
                <span className="tag tag--soft" translate={isKnotty?"no":undefined}>{isKnotty?t.genre:app.tag}</span>
                {app.rating ? (
                    <span className="app-card__rating">
            <Icon name="star" size={13}/>
                        {app.rating}
          </span>
                ) : (
                    <span className="app-card__rating app-card__rating--new"></span>
                )}
                <span className="app-card__link">
          Google Play <Icon name="external" size={13}/>
        </span>
            </div>
        </a>
    );
}

export default withTranslation(AppCard);