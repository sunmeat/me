export const model = "deepseek-ai/deepseek-v4.1-flash-1017";
export function chat(key, body, signal, fetcher = fetch) {
  return fetcher("https://api.deploy.com/api/v1/chat/completions", {
    method: "POST",
    redirect: "error",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}
