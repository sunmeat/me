// Values used by code or external services must never pass through text localization.
const opaqueProps = new Set(["locale", "dateLocale", "formatLocale", "lang", "language", "dateTime", "publishedAt", "updatedAt", "createdAt", "article", "originalUrl", "canonicalUrl", "imageUrl", "mimeType", "encoding", "currency", "timeZone", "integrity", "as", "nonce", "pattern", "accept", "action", "formAction", "poster", "sizes", "srcLang"]);
export const isOpaqueLocalizationProp = key => opaqueProps.has(key);

export function safeDateLabel(value, locale, options = {dateStyle: "medium"}) {
    if (value == null || value === "") return "";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    try {
        return new Intl.DateTimeFormat(locale || "en-US", options).format(date);
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return new Intl.DateTimeFormat("en-US", options).format(date);
    }
}
