import { editorialImage, imageDimensionsOkay } from "../../../src/shared/news-images.js";
import { readPublicResource } from "../public-resource.js";

export function rasterInfo(bytes) {
    if (bytes.length >= 57 && bytes.subarray(0, 16).toString("hex") === "89504e470d0a1a0a0000000d49484452" &&
        bytes.includes(Buffer.from("IDAT"), 33) && bytes.subarray(-12).toString("hex") === "0000000049454e44ae426082") {
        return { mime: "image/png", width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
    }
    if (bytes.length < 16 || bytes.readUInt16BE(0) !== 0xffd8 || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) return null;
    for (let index = 2; index + 9 < bytes.length;) {
        if (bytes[index++] !== 0xff) return null;
        while (bytes[index] === 0xff) index++;
        const marker = bytes[index++];
        if (marker === 0xda || marker === 0xd9) return null;
        if (index + 2 >= bytes.length) return null;
        const length = bytes.readUInt16BE(index);
        if (length < 2 || index + length > bytes.length) return null;
        if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker) && length >= 8) {
            return { mime: "image/jpeg", width: bytes.readUInt16BE(index + 5), height: bytes.readUInt16BE(index + 3) };
        }
        index += length;
    }
    return null;
}

export function canUploadImage(bytes, expectedMime) {
    if (!Buffer.isBuffer(bytes) || bytes.length > 8_000_000) return false;
    const image = rasterInfo(bytes);
    return Boolean(image && image.mime === expectedMime && imageDimensionsOkay(image.width, image.height) &&
        image.width + image.height <= 10000);
}

export async function downloadApprovedImage(url, hosts, fetchResource = readPublicResource, {
    timeoutMs = 2600, log = (..._args) => {},
} = {}) {
    if (!editorialImage(url) || !hosts.has(new URL(url).hostname)) return null;
    const host = new URL(url).hostname;
    const signal = AbortSignal.timeout(Math.max(1, Math.min(6000, timeoutMs)));
    const result = await fetchResource(url, {
        hosts, signal, accepts: "image/jpeg,image/png",
        types: new Set(["image/jpeg", "image/png"]), maxBytes: 8_000_000, validate: editorialImage,
    }).catch(() => null);
    if (!result) {
        log("image_download", { host, reason: signal.aborted ? "timeout" : "resource_unavailable" });
        return null;
    }
    if (!canUploadImage(result.body, result.mime)) {
        log("image_download", { host, reason: "invalid_raster" });
        return null;
    }
    log("image_download", { host, reason: "approved_original", bytes: result.body.length });
    return result;
}
