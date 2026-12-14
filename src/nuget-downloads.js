export const DOWNLOAD_LABELS = {
  "it": "download",
  "en": "downloads",
  "uk": "завантажень",
  "fr": "téléchargements",
  "pt-BR": "downloads",
  "es": "descargas",
  "zh": "次下载",
  "ko-KP": "내려받기",
  "ar": "تنزيل",
  "sa": "अवतरणानि",
  "de": "Downloads",
  "ja": "ダウンロード",
  "hv": "downloads",
  "qya": "downloads"
};

export function formatNugetDownloads(count, language = "en") {
    const label = DOWNLOAD_LABELS[language] || DOWNLOAD_LABELS.en;
    if (!Number.isSafeInteger(count) || count < 0) return "NuGet · — " + label;
    const locale = ["hv", "qya", "sa"].includes(language) ? "en" : language;
    return "NuGet · " + new Intl.NumberFormat(locale).format(count) + " " + label;
}
