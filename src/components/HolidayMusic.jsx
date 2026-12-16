import {useEffect, useRef, useState} from "react";
import {useLanguage} from "../i18n.jsx";
import {showHolidayMusic, SNOW_END} from "../seasonal-snow.js";

import {getHolidayTrack, getHolidayPositionKey} from "../music-tracks.js";
const PAUSE_KEY = "sunmeat-holiday-music-paused";
const allowed = import.meta.env.VITE_WINTER_DECOR !== "off";
const labels = {
    en: ["Play music", "Pause music"],
    uk: ["Увімкнути музику", "Призупинити музику"],
    fr: ["Activer la musique", "Mettre la musique en pause"],
    it: ["Riproduci musica", "Metti in pausa la musica"],
    es: ["Reproducir música", "Pausar música"],
    "pt-BR": ["Tocar música", "Pausar música"],
    zh: ["播放音乐", "暂停音乐"],
    ar: ["تشغيل الموسيقى", "إيقاف الموسيقى مؤقتًا"],
    sa: ["सङ्गीतं वादयतु", "सङ्गीतं विरामयतु"],
    de: ["Musik abspielen", "Musik pausieren"],
    ja: ["音楽を再生", "音楽を一時停止"]
};

function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Storage unavailable */ }
}
function savePosition(audio, positionKey) {
    if (audio && Number.isFinite(audio.currentTime) && audio.currentTime > 0) {
        write(positionKey, String(audio.currentTime));
    }
}

function HolidayPlayer({language, track}) {
    const positionKey = getHolidayPositionKey(track);
    const audioRef = useRef(null);
    const pausedByUser = useRef(read(PAUSE_KEY) === "1");
    const [playing, setPlaying] = useState(false);
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        let live = true;
        let attempted = false;
        let restored = false;
        const restore = () => {
            if (restored || audio.readyState < 1) return;
            restored = true;
            const saved = Number(read(positionKey));
            if (Number.isFinite(saved) && saved > 0 && saved < audio.duration) {
                try { audio.currentTime = saved; } catch { /* Not seekable yet */ }
            }
        };
        const play = () => {
            if (!live || pausedByUser.current || Date.now() >= SNOW_END) return;
            restore();
            attempted = true;
            audio.play().then(() => {
                if (!live || pausedByUser.current || Date.now() >= SNOW_END) audio.pause();
            }).catch(() => {});
        };
        const onGesture = () => {
            if (audio.paused && !pausedByUser.current) play();
        };
        const onMetadata = () => {
            restore();
            if (!attempted) play();
        };
        const onPageHide = () => savePosition(audio, positionKey);
        audio.addEventListener("loadedmetadata", onMetadata);
        window.addEventListener("pointerdown", onGesture, {passive: true});
        window.addEventListener("keydown", onGesture);
        window.addEventListener("pagehide", onPageHide);
        restore();
        play();
        return () => {
            live = false;
            savePosition(audio, positionKey);
            audio.pause();
            audio.removeEventListener("loadedmetadata", onMetadata);
            window.removeEventListener("pointerdown", onGesture);
            window.removeEventListener("keydown", onGesture);
            window.removeEventListener("pagehide", onPageHide);
        };
    }, [positionKey]);

    const toggle = async () => {
        const audio = audioRef.current;
        if (!audio || Date.now() >= SNOW_END) return;
        if (!audio.paused || playing) {
            pausedByUser.current = true;
            write(PAUSE_KEY, "1");
            savePosition(audio, positionKey);
            audio.pause();
        } else {
            pausedByUser.current = false;
            write(PAUSE_KEY, "0");
            try { await audio.play(); } catch { setPlaying(false); }
        }
    };
    const label = (labels[language] || labels.en)[playing ? 1 : 0];
    return <>
        <audio ref={audioRef} src={track} loop preload="metadata"
            onTimeUpdate={() => savePosition(audioRef.current, positionKey)}
            onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)}
            onError={() => setPlaying(false)}/>
        <button type="button" onClick={toggle} onPointerDown={event => event.stopPropagation()}
            onKeyDown={event => { if (event.key === "Enter" || event.key === " ") event.stopPropagation(); }}
            aria-label={label} aria-pressed={playing} title={label}
            style={{position:"fixed", right:20, bottom:20, zIndex:1000, border:"1px solid currentColor", borderRadius:999, padding:"10px 14px", background:"#151515", color:"#fff", cursor:"pointer"}}>
            {playing ? "♫ " : "♪ "}{label}
        </button>
    </>;
}

export default function HolidayMusic() {
    const {language} = useLanguage();
    const [inSeason, setInSeason] = useState(() => allowed && Date.now() < SNOW_END);
    useEffect(() => {
        if (!allowed) return;
        let timer;
        const sync = () => {
            clearTimeout(timer);
            const remaining = SNOW_END - Date.now();
            setInSeason(remaining > 0);
            if (remaining > 0) timer = setTimeout(sync, Math.min(60000, remaining));
        };
        sync();
        document.addEventListener("visibilitychange", sync);
        window.addEventListener("pageshow", sync);
        return () => {
            clearTimeout(timer);
            document.removeEventListener("visibilitychange", sync);
            window.removeEventListener("pageshow", sync);
        };
    }, []);
    if (!inSeason || !showHolidayMusic(language)) return null;
    const track = getHolidayTrack(language);
    return <HolidayPlayer key={track} language={language} track={track}/>;
}
