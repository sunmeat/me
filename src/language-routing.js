// The URL determines the language. Ukrainian is always the unprefixed default.
export const DEFAULT_LANGUAGE = "uk";
export const SUPPORTED_LANGUAGES = ["en","uk","fr","pt-BR","es","zh","ko-KP","ar","sa","de","ja","hv","qya"];

export function getLanguageFromPath(pathname) {
    const path = (pathname || "/").replace(/^\/+|\/+$/g, "").replace(/^dotnet(?:\/|$)/, "");
    return SUPPORTED_LANGUAGES.includes(path) ? path : DEFAULT_LANGUAGE;
}

export function getLanguagePath(language) {
    return language !== DEFAULT_LANGUAGE && SUPPORTED_LANGUAGES.includes(language)
        ? `/${language}` : "/";
}

// Support has its own English default, independent of the portfolio's Ukrainian root.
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

export function isDotnetPath(pathname) { return /^\/dotnet(?:\/[^/]+)?\/?$/.test(pathname || ""); }
export function getDotnetPath(language) { const suffix=getLanguagePath(language); return "/dotnet"+(suffix==="/"?"":suffix); }
