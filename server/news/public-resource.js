import { BlockList } from "node:net";
import { lookup } from "node:dns/promises";
import https from "node:https";
import { publicUrl } from "./articles.js";

const blocked = new BlockList();
for (const [address, bits] of [
    ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
    ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
    ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
]) blocked.addSubnet(String(address), Number(bits), "ipv4");

export async function publicAddress(host, resolve = lookup) {
    const addresses = await resolve(host, { all: true, family: 4 });
    const address = addresses[0]?.address;
    if (!address || addresses.some(record => record.family !== 4 || blocked.check(record.address))) {
        throw new Error("Invalid public address");
    }
    return address;
}

async function withinDeadline(task, signal) {
    let abort;
    try {
        return await Promise.race([task, new Promise((_, reject) => {
            abort = () => reject(signal.reason);
            signal.addEventListener("abort", abort, { once: true });
            if (signal.aborted) abort();
        })]);
    } finally {
        signal.removeEventListener("abort", abort);
    }
}

export async function readPublicResource(start, { hosts, signal, accepts, types, maxBytes, validate = publicUrl }) {
    let target = new URL(start);
    for (let redirects = 0; redirects <= 2; redirects++) {
        if (!validate(target.href) || !hosts.has(target.hostname)) throw new Error("Unapproved resource");
        signal.throwIfAborted();
        const address = await withinDeadline(publicAddress(target.hostname), signal);
        signal.throwIfAborted();
        const result = await new Promise((resolve, reject) => {
            const request = https.get(target, {
                signal, family: 4,
                lookup: (_host, options, callback) => options.all
                    ? callback(null, [{ address, family: 4 }]) : callback(null, address, 4),
                headers: { "User-Agent": "SunmeatPortfolio/2.0 (https://sunmeat.dev)", Accept: accepts },
            }, response => {
                const mime = (response.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
                if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
                    response.destroy();
                    resolve({ redirect: response.headers.location });
                    return;
                }
                if (response.statusCode !== 200 || !types.has(mime) || Number(response.headers["content-length"]) > maxBytes) {
                    response.destroy();
                    reject(new Error("Public resource unavailable"));
                    return;
                }
                const chunks = [];
                let bytes = 0;
                response.on("data", chunk => {
                    bytes += chunk.length;
                    if (bytes > maxBytes) request.destroy(new Error("Resource exceeds limit"));
                    else chunks.push(chunk);
                });
                response.on("error", reject);
                response.on("end", () => resolve({ body: Buffer.concat(chunks), mime, url: target.href }));
            });
            request.on("error", reject);
        });
        if (result.body) return result;
        target = new URL(result.redirect, target);
    }
    throw new Error("Too many resource redirects");
}
