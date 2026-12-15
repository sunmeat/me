export const model = "deepseek-ai/deepseek-v4.1-flash-1017";
// Alex News uses the new release without changing other site integrations.
export const editorModel = "deepseek-ai/deepseek-v4.1-flash-1214";
export function chat(key, body, signal, fetcher = fetch) {
  return fetcher("https://api.deploy.com/api/v1/chat/completions", {
    method: "POST",
    redirect: "error",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}
