import {DOWNLOAD_LABELS} from "./nuget-downloads.js";

export function formatPlayDownloads(count, language = "en") {
    const label = DOWNLOAD_LABELS[language] || DOWNLOAD_LABELS.en;
    const locale = ["hv","qya","sa"].includes(language) ? "en" : language;
    const value = Number.isSafeInteger(count) && count >= 0
        ? new Intl.NumberFormat(locale).format(count) : "—";
    return value + " " + label;
}

// Known counts descend, unknown counts follow; stable ties retain catalog order.
export function sortAppsByDownloads(apps, downloads = {}) {
    const count = app => Number.isSafeInteger(downloads[app.id]) && downloads[app.id] >= 0 ? downloads[app.id] : -1;
    return [...apps].sort((a,b) => count(b) - count(a));
}
