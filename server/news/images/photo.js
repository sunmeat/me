import sharp from "sharp";
import { rasterInfo } from "./image-validator.js";

// A conservative screen for flat artwork, page captures and colour overlays.
// Pixel statistics cannot establish provenance or prove camera capture.
export async function photographicOriginal(photo) {
    const size = photo && rasterInfo(photo.body);
    if (!size || size.width < 600 || size.height < 315) return false;
    try {
        const { data, info } = await sharp(photo.body, { limitInputPixels: 25000000, failOn: "warning" })
            .resize(256, 256, { fit: "inside" }).removeAlpha().toColourspace("srgb")
            .raw().toBuffer({ resolveWithObject: true });
        const total = info.width * info.height;
        const histogram = new Uint32Array(256);
        let saturated = 0, neutral = 0, edges = 0, previous = 0;
        for (let i = 0; i < total; i++) {
            const r = data[i*3], g = data[i*3+1], b = data[i*3+2];
            const value = Math.round(0.299*r + 0.587*g + 0.114*b);
            const spread = Math.max(r,g,b) - Math.min(r,g,b);
            if (spread > 110) saturated++;
            if (spread < 12) neutral++;
            if (i % info.width && Math.abs(value - previous) > 42) edges++;
            previous = value;
            histogram[value]++;
        }
        let entropy = 0;
        for (const count of histogram) {
            const p = count / total;
            if (p) entropy -= p * Math.log2(p);
        }
        if (entropy < 5 || (entropy < 5.8 && edges > total * 0.06)) return false;
        if (saturated > total * 0.60 && neutral < total * 0.02) return false;
        return edges > total * 0.001;
    } catch {
        return false;
    }
}
