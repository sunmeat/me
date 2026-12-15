export class ProviderError extends Error {
    constructor(status, headers, reason) {
        super("News source request failed");
        this.status = status;
        this.headers = headers;
        this.reason = reason;
    }
}

export async function responseText(response, maxBytes = 2_000_000) {
    const reader = response.body?.getReader();
    if (!reader) return "";
    const decoder = new TextDecoder();
    let bytes = 0;
    let text = "";
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) return text + decoder.decode();
            bytes += value.length;
            if (bytes > maxBytes) throw new Error("News response exceeds the size limit");
            text += decoder.decode(value, { stream: true });
        }
    } finally {
        await reader.cancel().catch(() => {});
    }
}

export async function request(context, url, { query=undefined, headers=undefined, body=undefined, xml = false, sameEndpointRedirects = 0 } = {}) {
    const endpoint = new URL(url);
    for (const [key, value] of Object.entries(query || {})) {
        if (value !== undefined) endpoint.searchParams.set(key, value);
    }
    const options = {
        method: body ? "POST" : "GET",
        headers: {
            "User-Agent": "SunmeatPortfolio/2.0 (https://sunmeat.dev)",
            Accept: xml ? "application/rss+xml, application/atom+xml, application/xml, text/xml" : "application/json",
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...headers,
        },
        body: body && JSON.stringify(body),
        redirect: sameEndpointRedirects ? "manual" : "error",
        signal: context.signal,
    };
    let response = await context.fetch(endpoint, options);
    for (let hops = 0; hops < sameEndpointRedirects && [301, 302, 303, 307, 308].includes(response.status); hops++) {
        const location = response.headers.get("location");
        await response.body?.cancel();
        if (!location) throw new Error("Missing provider redirect location");
        const next = new URL(location, endpoint);
        if (next.origin !== endpoint.origin || next.pathname !== endpoint.pathname || next.username || next.password) {
            throw new Error("Unexpected provider redirect location");
        }
        response = await context.fetch(next, options);
    }
    if (xml && context.validators) {
        if (response.status === 304) {
            context.validators.unchanged = true;
            return "";
        }
        context.validators.etag = response.headers.get("etag")?.slice(0, 256) || "";
        context.validators.modified = response.headers.get("last-modified")?.slice(0, 128) || "";
    }
    if (!response.ok) {
        const payload = await responseText(response, 16384).catch(() => "");
        const reason = /monthly (limit|quota)|month.{0,10}exhausted/i.test(payload) ? "month"
            : /daily (limit|quota)|day.{0,10}exhausted/i.test(payload) ? "day"
            : /insufficient.*(?:credits|balance)|payment.required|credits.*exhausted|quotaExceeded/i.test(payload) ? "balance"
            : undefined;
        throw new ProviderError(response.status, response.headers, reason);
    }
    if (response.headers.get("x-ratelimit-remaining") === "0") context.exhausted = response.headers;
    const value = await responseText(response);
    return xml ? value : JSON.parse(value);
}
