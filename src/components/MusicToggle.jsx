import React from "react";

export default function MusicToggle({playing, label, onClick, ...props}) {
    return (
        <button {...props} type="button" className="music-toggle"
            onClick={onClick} aria-label={label} aria-pressed={playing}
            style={{
                position: "fixed", right: "max(10px, env(safe-area-inset-right, 0px))",
                bottom: "calc(12px + env(safe-area-inset-bottom, 0px))", zIndex: 1000,
                display: "grid", placeItems: "center", boxSizing: "border-box",
                width: 48, height: 48, padding: 0, border: "1px solid var(--accent, currentColor)",
                borderRadius: "50%", background: "var(--surface, #151515)",
                color: "var(--accent, #fff)", cursor: "pointer",
                boxShadow: "0 4px 14px rgba(0,0,0,.22)"
            }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
                strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="M11 5 6 9H3v6h3l5 4V5Z"/>
                {playing ? <>
                    <path d="M15 9a4 4 0 0 1 0 6"/>
                    <path d="M18 6a8 8 0 0 1 0 12"/>
                </> : <path d="m15 9 6 6m0-6-6 6"/>}
            </svg>
        </button>
    );
}
