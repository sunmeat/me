import {DOWNLOAD_LABELS} from "./nuget-downloads.js";

export function formatPlayDownloads(count, language = "en") {
    const label = DOWNLOAD_LABELS[language] || DOWNLOAD_LABELS.en;
    const locale = ["hv","qya","sa"].includes(language) ? "en" : language;
    const value = Number.isSafeInteger(count) && count >= 0
        ? new Intl.NumberFormat(locale).format(count) : "—";
    return value + " " + label;
}
