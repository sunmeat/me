import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {APPS,STATS} from "../src/data.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {promoCopy,copyFor,COVER,ART,PLAY_URL,MICROSOFT_URL,PLAYGAMA_URL,WEB_URL,ITCH_URL,MUSIC_URL,gamePath} from "../src/promo-copy.js";

test("all 14 editions contain the complete carousel, game and app copy",()=>{
    assert.deepEqual(Object.keys(promoCopy).sort(),[...SUPPORTED_LANGUAGES].sort());
    const keys=Object.keys(promoCopy.en).sort();
    for(const language of SUPPORTED_LANGUAGES){
        const copy=copyFor(language);
        assert.deepEqual(Object.keys(copy).sort(),keys,language);
        for(const key of keys)assert.ok(typeof copy[key]==="string"&&copy[key].trim(),language+":"+key);
        assert.match(copy.apps,/[7७]/u);
        assert.match(copy.count,/[7७]/u);
        assert.equal(gamePath(language),language==="uk"?"/knotty-pine":"/knotty-pine?lang="+encodeURIComponent(language));
    }
});
test("seven published apps, required ordering and actual artwork",()=>{
    assert.equal(APPS.length,7);
    assert.deepEqual(APPS.slice(0,3).map(app=>app.id),["com.maxcringe.knottypine","sunmeat.munchkin","com.sunmeat.vzhuh"]);
    assert.equal(APPS[0].url,PLAY_URL);
    assert.equal(APPS[0].icon,ART);
    assert.equal(STATS.find(stat=>stat.label==="Published Android apps").value,"7");
    for(const img of [ART,COVER])assert.ok(existsSync("public"+img));
});
test("game page and privacy page route separately; Android is the primary destination",()=>{
    const vercel=JSON.parse(readFileSync("vercel.json","utf8"));
    assert.ok(vercel.rewrites.some(r=>r.source==="/knotty-pine"&&r.destination==="/__pages/knotty-pine.html"));
    assert.ok(vercel.rewrites.some(r=>r.source==="/knotty-pine/privacy"&&r.destination==="/knotty-pine/privacy.html"));
    assert.equal(WEB_URL,"https://knotty-pine.vercel.app/");
    assert.equal(ITCH_URL,"https://sunmeat.itch.io/knotty-pine");
    const page=readFileSync("src/components/KnottyPine.jsx","utf8");
    assert.equal(PLAYGAMA_URL,'https://playgama.ai/play/ob7jtocx4lchj3');
    assert.equal(MICROSOFT_URL,"https://apps.microsoft.com/detail/9P2VT0XTFQ2F");
    assert.ok(page.indexOf('url:PLAY_URL')<page.indexOf('url:MICROSOFT_URL'));
    assert.ok(page.indexOf('url:MICROSOFT_URL')<page.indexOf('url:PLAYGAMA_URL'));
    assert.match(page,/kp-store--microsoft/);
    assert.ok(page.indexOf('url:PLAYGAMA_URL')<page.indexOf('url:WEB_URL'));
    assert.ok(page.indexOf('url:WEB_URL')<page.indexOf('url:ITCH_URL'));
    assert.match(page,/getLanguagePath\(language\)/);
    const carousel=readFileSync("src/components/PromoCarousel.jsx","utf8");
    assert.match(carousel,/slideClass\(2\)[\s\S]*?href=\{gamePath\(language\)\}/);
    assert.match(carousel,/slideClass\(4\)[\s\S]*?href=\{getDotnetPath\(language\)\}/);
    assert.match(carousel,/slideClass\(3\)[^\n]*<StarlinkOffer\/>/);
    assert.match(carousel,/href=\{gamePath\(language\)\}/);
    assert.match(carousel,/prefers-reduced-motion/);
});

test("carousel advances automatically left without visible controls",()=>{
    const jsx=readFileSync("src/components/PromoCarousel.jsx","utf8");
    const css=readFileSync("src/components/styles/PromoCarousel.css","utf8");
    assert.match(jsx,/},5000\)/);
    assert.doesNotMatch(jsx,/<button|promo-carousel__dots|promo-carousel__controls/);
    assert.match(css,/promo-enter-left/);
    assert.match(css,/translateX\(-100%\)/);
    assert.match(css,/prefers-reduced-motion:reduce/);
    for(const handler of ["onPointerDown","onPointerMove","onPointerUp","onPointerCancel","onLostPointerCapture","onClickCapture","onKeyDown"])assert.ok(jsx.includes(handler),handler);
    assert.match(css,/touch-action:pan-y/);
    assert.match(jsx,/move\(dx<0\?1:-1\)/);
    assert.match(jsx,/suppressClick\.current/);
    assert.match(css,/promo-enter-right/);
});

test("game page has a single set of links, language flags and page-scoped music",()=>{
 const page=readFileSync("src/components/KnottyPine.jsx","utf8");
 assert.doesNotMatch(page,/className="kp-platform"/);
 assert.match(page,/buttons\(stores.slice\(0,2\)\)/);
 assert.match(page,/buttons\(stores.slice\(2\)\)/);
 assert.match(page,/GameFlag/);
 assert.match(page,/new Audio\(MUSIC_URL\)/);
 assert.match(page,/pagehide/);
 assert.match(page,/visibilitychange/);
 assert.match(page,/track.pause\(\)/);
 assert.match(MUSIC_URL,/creepy-tokyogeisha\.mp3$/);
});

test("fifth carousel slide keeps desktop artwork and links to the localized package catalog",async()=>{
    const {NUGET_BANNER,NUGET_URL,PROMO_SLIDE_COUNT,nextPromoSlide}=await import("../src/promo-copy.js");
    assert.ok(existsSync("public"+NUGET_BANNER));
    assert.equal(NUGET_URL,"https://www.nuget.org/packages?q=sunmeat");
    assert.equal(PROMO_SLIDE_COUNT,6);
    assert.deepEqual([0,1,2,3,4,5].map(nextPromoSlide),[1,2,3,4,5,0]);
    const jsx=readFileSync("src/components/PromoCarousel.jsx","utf8");
    assert.ok(jsx.indexOf("slideClass(2)")<jsx.indexOf("slideClass(3)")&&jsx.indexOf("slideClass(3)")<jsx.indexOf("slideClass(4)"));
    assert.match(jsx,/href=\{getDotnetPath\(language\)\}/);
    assert.match(jsx,/src=\{NUGET_BANNER\}/);
    assert.match(jsx,/\{dotnetCopy\(language\)\.explore\}/);
    assert.match(jsx,/previous===i/);
});

test("Knotty Pine language menu expands naturally and both storefronts have matching icon tiles",()=>{
    const css=readFileSync("src/components/styles/KnottyPine.css","utf8");
    const menu=css.match(/\.kp-lang__menu\{([^}]+)\}/)?.[1]||"";
    assert.match(menu,/max-height:none/);
    assert.match(menu,/overflow:visible/);
    assert.doesNotMatch(menu,/overflow(?:-y)?:\s*(?:auto|scroll)/);
    for(const store of ["primary","microsoft"]){
        const tile=css.match(new RegExp("\\.kp-store--"+store+" \\.kp-store__icon\\{([^}]+)\\}"))?.[1]||"";
        assert.match(tile,/padding:8px/);
        assert.match(tile,/border-radius:11px/);
    }
    assert.match(css,/\.kp-store--primary\{[^}]*#ffe3a9[^}]*#ff9a45/);
});

test("autoplay continues under a stationary mouse and mobile NuGet shows artwork and five package logos above the action",async()=>{
    const {NUGET_BANNER,NUGET_MOBILE_BANNER}=await import("../src/promo-copy.js");
    const jsx=readFileSync("src/components/PromoCarousel.jsx","utf8");
    const css=readFileSync("src/components/styles/PromoCarousel.css","utf8");
    assert.doesNotMatch(jsx,/setHover|onPointerEnter/);
    assert.match(jsx,/if\(reduced\|\|focus\|\|dragging\)return/);
    assert.match(jsx,/},5000\)/);
    assert.equal(NUGET_BANNER,"/Gemini_Generated_Image_7n5e8w7n5e8w7n5e.jpeg");
    assert.equal(NUGET_MOBILE_BANNER,NUGET_BANNER);
    assert.ok(existsSync("public"+NUGET_BANNER));
    assert.ok(existsSync("public"+NUGET_MOBILE_BANNER));
    for(const name of ["prism","pulse","guard","diff","morph"]){
        assert.ok(existsSync("public/nuget-logos/"+name+".webp"));
    }
    assert.match(jsx,/coverLibraries = \["Prism","Pulse","Guard","Diff","Morph"\]/);
    assert.ok(jsx.indexOf('className="promo-nuget__picture"')<jsx.indexOf('className="promo-nuget__logos"'));
    assert.ok(jsx.indexOf('className="promo-nuget__logos"')<jsx.indexOf('className="promo-nuget__cta promo-cta"'));
    assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
    assert.match(jsx,/<picture className="promo-nuget__picture">/);
    assert.match(jsx,/<source media="\(max-width:760px\)" srcSet=\{NUGET_MOBILE_BANNER\}/);
    assert.match(css,/\.promo-nuget__picture\{position:absolute;inset:0;/);
    assert.match(css,/\.promo-nuget__art\{display:block;width:100%;height:100%;/);
    assert.doesNotMatch(css,/\.promo-nuget__art\{display:none/);
});

test("sixth slide opens AI News and wraps in both directions",async()=>{
    const {TELEGRAM_BANNER,TELEGRAM_URL,movePromoSlide}=await import("../src/promo-copy.js");
    assert.ok(existsSync("public"+TELEGRAM_BANNER));
    assert.equal(TELEGRAM_URL,"https://t.me/sanyaGPT");
    assert.equal(movePromoSlide(0,-1),5);
    assert.equal(movePromoSlide(5,1),0);
    const jsx=readFileSync("src/components/PromoCarousel.jsx","utf8");
    assert.match(jsx,/slideClass\(5\)[\s\S]*?href=\{TELEGRAM_URL\}/);
    assert.match(jsx,/src=\{TELEGRAM_BANNER\}/);
    assert.match(jsx,/target="_blank" rel="noopener noreferrer"/);
    assert.match(jsx,/movePromoSlide\(active,step\)/);
    const css=readFileSync("src/components/styles/PromoCarousel.css","utf8");
    assert.match(css,/\.promo-telegram__cta\{position:absolute;top:[^}]*right:/);
    assert.match(css,/\.promo-telegram__art\{[^}]*object-fit:contain/);
});

test("ZeroWipe is the second independent advertisement, with localized copy and an external link",async()=>{
    const {ZEROWIPE_BANNER,ZEROWIPE_URL,PROMO_SLIDE_COUNT,movePromoSlide}=await import("../src/promo-copy.js");
    assert.equal(PROMO_SLIDE_COUNT,6);
    assert.equal(ZEROWIPE_URL,"https://zerowipe.vercel.app/");
    assert.ok(existsSync("public"+ZEROWIPE_BANNER));
    for(const lang of SUPPORTED_LANGUAGES){
        for(const key of ["zeroWipeTitle","zeroWipeDescription","zeroWipeCta"])assert.ok(copyFor(lang)[key]?.trim(),lang+":"+key);
    }
    const jsx=readFileSync("src/components/PromoCarousel.jsx","utf8");
    const first=jsx.slice(jsx.indexOf("slideClass(1)"),jsx.indexOf("slideClass(2)"));
    assert.match(first,/href=\{ZEROWIPE_URL\} target="_blank" rel="noopener noreferrer"/);
    assert.match(first,/src=\{ZEROWIPE_BANNER\}/);
    assert.match(first,/t\.zeroWipeTitle/);
    assert.match(first,/t\.zeroWipeDescription/);
    assert.match(first,/t\.zeroWipeCta/);
    assert.deepEqual([0,1,2,3,4,5].map(i=>movePromoSlide(i,-1)),[5,0,1,2,3,4]);
});

test("Link Remote Control is the first slide with a translated CTA and local artwork",async()=>{
    const {LINK_REMOTE_BANNER,LINK_REMOTE_URL,PROMO_SLIDE_COUNT}=await import("../src/promo-copy.js");
    assert.equal(LINK_REMOTE_URL,"https://link-remote-control.vercel.app/");
    assert.equal(PROMO_SLIDE_COUNT,6);
    assert.ok(existsSync("public"+LINK_REMOTE_BANNER));
    for(const lang of SUPPORTED_LANGUAGES){
        for(const key of ["linkRemoteTitle","linkRemoteDescription","linkRemoteCta"])assert.ok(promoCopy[lang][key]?.trim(),lang+":"+key);
    }
    const jsx=readFileSync("src/components/PromoCarousel.jsx","utf8");
    const first=jsx.slice(jsx.indexOf("slideClass(0)"),jsx.indexOf("slideClass(1)"));
    assert.match(first,/href=\{LINK_REMOTE_URL\} target="_blank" rel="noopener noreferrer"/);
    assert.match(first,/src=\{LINK_REMOTE_BANNER\}/);
    assert.match(first,/t\.linkRemoteTitle/);
    assert.match(first,/t\.linkRemoteDescription/);
    assert.match(first,/t\.linkRemoteCta/);
    assert.deepEqual([...jsx.matchAll(/slideClass\((\d+)\)/g)].map(m=>Number(m[1])),[0,1,2,3,4,5]);
});
