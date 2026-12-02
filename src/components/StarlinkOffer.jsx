import {withTranslation} from "../i18n.jsx";
import "./styles/StarlinkOffer.css";

function StarlinkOffer() {
    return (
        <section className="starlink-offer" aria-label="Starlink referral offer">
            <div className="starlink-offer__space" aria-hidden="true">
                <span className="star star--1" />
                <span className="star star--2" />
                <span className="star star--3" />
                <span className="star star--4" />
                <span className="star star--5" />
                <span className="star star--6" />
                <div className="starlink-offer__satellite" aria-hidden="true">
                    <svg viewBox="0 0 420 240" fill="none" role="presentation">
                        <defs>
                            <linearGradient id="sat-metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f5f8ff"/><stop offset=".48" stopColor="#788b9d"/><stop offset="1" stopColor="#202c3b"/></linearGradient>
                            <linearGradient id="sat-panel" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#193c58"/><stop offset="1" stopColor="#030b18"/></linearGradient>
                        </defs>
                        <g transform="translate(210 115) rotate(-22)">
                            <path d="M-46 -8h-112v-58h112zM46 -8h112v-58H46z" fill="url(#sat-panel)" stroke="#91b8d2" strokeWidth="2"/>
                            <path d="M-46 8h-112v58h112zM46 8h112v58H46z" fill="url(#sat-panel)" stroke="#91b8d2" strokeWidth="2"/>
                            <path d="M-130 -66v132M-102 -66v132M-74 -66v132M74 -66v132M102 -66v132M130 -66v132M-158 -37h112M-158 37h112M46 -37h112M46 37h112" stroke="#7db0d0" strokeOpacity=".45"/>
                            <path d="M-48 -4h96v8h-96z" fill="#a5b5c6"/>
                            <path d="M-24 -23h48l15 23-15 23h-48L-39 0z" fill="url(#sat-metal)" stroke="#d4e2ef" strokeWidth="2"/>
                            <path d="M-12 -23v46M12 -23v46" stroke="#162638" strokeWidth="3"/>
                            <circle cx="0" cy="0" r="9" fill="#07101a" stroke="#d7e7f5" strokeWidth="3"/>
                            <path d="M0 -25v-28M-5 -52h10" stroke="#d5e3ef" strokeWidth="3"/>
                            <path d="M0 -52l18 -14" stroke="#a3b9cb" strokeWidth="2"/>
                            <circle cx="19" cy="-67" r="3" fill="#fff"/>
                        </g>
                    </svg>
                </div>
                <span className="starlink-offer__orbit starlink-offer__orbit--1" />
                <span className="starlink-offer__orbit starlink-offer__orbit--2" />
            </div>

            <div className="starlink-offer__scan" aria-hidden="true" />

            <div className="starlink-offer__content">
                <div className="starlink-offer__eyebrow">
                    <span className="starlink-offer__status" />
                    STARLINK REFERRAL
                </div>

                <div className="starlink-offer__main">
                    <div className="starlink-offer__copy">
                        <div className="starlink-offer__label">LIMITED OFFER</div>

                        <h2 className="starlink-offer__title">
                            1 MONTH <span>FREE</span>
                        </h2>

                        <p className="starlink-offer__text">
                            Activate Starlink through my referral link and get
                            one month of service free.
                        </p>
                    </div>

                    <a
                        className="starlink-offer__button"
                        href="https://starlink.com/ua?referral=RC-DF-15338060-21168-90&app_source=share"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Activate Starlink
                        <span className="starlink-offer__button-arrow" aria-hidden="true">
                            →
                        </span>
                    </a>
                </div>

                <div className="starlink-offer__footer">
                    <p className="starlink-offer__note">
                        *Offer subject to Starlink eligibility and terms.
                    </p>
                    <span className="starlink-offer__coordinates">
                        LOW EARTH ORBIT · 550 KM
                    </span>
                </div>
            </div>
        </section>
    );
}

export default withTranslation(StarlinkOffer);