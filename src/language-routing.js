// The URL determines the language.
export const DEFAULT_LANGUAGE = "en";
export const SUPPORTED_LANGUAGES = ["en","uk","fr","it","es","pt-BR","zh","ko-KP","ar","sa","de","ja","hv","qya"];

export function getLanguageFromPath(pathname) {
    const path = (pathname || "/").replace(/^\/+|\/+$/g, "");
    const dotnet = path === "dotnet" || path.startsWith("dotnet/");
    const code = dotnet ? path.slice("dotnet/".length) : path;
    return SUPPORTED_LANGUAGES.includes(code) ? code : dotnet ? "uk" : DEFAULT_LANGUAGE;
}

export function getLanguagePath(language) {
    return language !== DEFAULT_LANGUAGE && SUPPORTED_LANGUAGES.includes(language)
        ? `/${language}` : "/";
}

export function getSupportPath(language) {
    return SUPPORTED_LANGUAGES.includes(language) && language !== "en" ? "/support/" + language : "/support";
}
export function isSupportPath(pathname) {
    return /^\/support(?:\/[^/]+)?\/?$/.test(pathname || "");
}
export function getSupportLanguage(pathname, search = "") {
    const path = (pathname || "").replace(/\/+$/, "");
    const code = path.slice("/support/".length);
    if (path.startsWith("/support/") && SUPPORTED_LANGUAGES.includes(code)) return code;
    // Preserve previously shared query-string links.
    if (path === "/support") {
        const legacy = new URLSearchParams(search).get("lang");
        if (SUPPORTED_LANGUAGES.includes(legacy)) return legacy;
    }
    return "en";
}

// Keep the portfolio document (and its audio elements) alive across internal sections.
export function portfolioSection(pathname) {
    const path = (pathname || "/").replace(/\/+$/, "") || "/";
    if (isSupportPath(path)) return "support";
    if (isDotnetPath(path)) return "dotnet";
    if (path === "/" || SUPPORTED_LANGUAGES.includes(path.slice(1))) return "home";
    return null;
}
export function portfolioLanguage(pathname, search = "") {
    return isSupportPath(pathname) ? getSupportLanguage(pathname, search) : getLanguageFromPath(pathname);
}
export function navigatePortfolio(href) {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin || !portfolioSection(url.pathname)) return false;
    window.history.pushState(null, "", url.pathname + url.search + url.hash);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.requestAnimationFrame(() => {
        const id = url.hash.slice(1);
        let target;
        try { target = id && document.getElementById(decodeURIComponent(id)); } catch { /* invalid hash */ }
        if (target) target.scrollIntoView();
        else window.scrollTo({top: 0, behavior: "instant"});
    });
    return true;
}

export function isDotnetPath(pathname) { return /^\/dotnet(?:\/[^/]+)?\/?$/.test(pathname || ""); }
// Preserve the published URLs of the Ukrainian-first .NET catalog.
export function getDotnetPath(language) {
    return language !== "uk" && SUPPORTED_LANGUAGES.includes(language) ? "/dotnet/" + language : "/dotnet";
}
