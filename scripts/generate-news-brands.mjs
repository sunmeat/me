import { execFile } from "node:child_process";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { promisify } from "node:util";
import { brandImagePath, newsBrands } from "../src/shared/news-brands.js";

const run = promisify(execFile);
const raster = !process.argv.includes("--svg-only");
const env = { ...process.env, XDG_CACHE_HOME: "/tmp/sunmeat-art-cache", XDG_CONFIG_HOME: "/tmp/sunmeat-art-config" };

function logoFragment(source) {
    if (/<(?:script|image|foreignObject)\b|\bon[a-z]+\s*=|(?:xlink:)?href=["'](?!#)/i.test(source)) {
        throw new Error("Unsupported external logo dependency");
    }
    const root = source.match(/<svg\b([^>]*)>([\s\S]*?)<\/svg\s*>/i);
    const attributes = root?.[1];
    if (!attributes) throw new Error("Logo has no document element");
    const size = attribute => {
        const value = attributes.match(new RegExp(`\\b${attribute}=["']([\\d.]+)(px|pt)?["']`, "i"));
        return value ? Number(value[1]) * (value[2] === "pt" ? 4 / 3 : 1) : 0;
    };
    const width = size("width");
    const height = size("height");
    const box = attributes.match(/viewBox=["']([^"']+)["']/i)?.[1] || (width && height ? `0 0 ${width} ${height}` : "");
    if (!box) throw new Error("Logo has no viewBox or intrinsic dimensions");
    const content = root[2].replace(/<metadata\b[^>]*>[\s\S]*?<\/metadata>/gi, "")
        .replace(/<sodipodi:namedview\b[^>]*\/>/gi, "")
        .replace(/\s(?:inkscape|sodipodi):[\w-]+=["'][^"']*["']/gi, "");
    return { box, content };
}

const escape = value => value.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function cover(brand, logo) {
    const accent = `#${brand.accent}`;
    const seed = [...brand.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const points = Array.from({ length: 26 }, (_, i) => {
        const x = 824 + (i * 113 + seed) % 740;
        const y = 45 + (i * 127 + seed * 4) % 800;
        return `<circle cx="${x}" cy="${y}" r="${2 + i % 4}" opacity=".${3 + i % 5}"/>`;
    }).join("");
    const curves = Array.from({ length: 11 }, (_, i) => {
        const y = 95 + i * 65;
        return `<path d="M560 ${y+120} Q${930 + seed % 200} ${y-145} 1290 ${y-20} T1650 ${y+48}"/>`;
    }).join("");
    const label = escape(brand.label);
    const attribution = brand.id === "android" ? '<text x="104" y="778" fill="#c6decc" font-family="sans-serif" font-size="22"><tspan x="104">The Android robot is reproduced or modified from work created and shared by Google</tspan><tspan x="104" dy="28">and used according to terms described in the Creative Commons 3.0 Attribution License.</tspan></text>' : "";
    const mark = logo ? `<svg x="100" y="235" width="285" height="240" viewBox="${logo.box}" fill="${accent}">${logo.content}</svg>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1600 900" width="1600" height="900">
<defs><radialGradient id="field" cx="78%" cy="46%" r="71%"><stop stop-color="${accent}" stop-opacity=".36"/><stop offset="1" stop-color="#111926" stop-opacity="0"/></radialGradient>
<pattern id="matrix" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M0 0h64 M0 0v64" stroke="${accent}" opacity=".15" fill="none"/></pattern></defs>
<path d="M0 0h1600v900H0z" fill="#0c1421"/><path d="M0 0h1600v900H0z" fill="url(#field)"/><path d="M0 0h1600v900H0z" fill="url(#matrix)"/>
<g stroke="${accent}" stroke-width="3" fill="none" opacity=".43">${curves}<ellipse cx="1261" cy="453" rx="206" ry="308" transform="rotate(34 1261 453)"/><ellipse cx="1261" cy="453" rx="246" ry="328" transform="rotate(36 1261 453)"/></g>
<g fill="${accent}">${points}</g>
<path d="M85 165V82h209 M1306 82h209v83 M85 732v86h209 M1306 818h209v-86" fill="none" stroke="${accent}" opacity=".48" stroke-width="3"/>
<path d="M104 655H695M104 673H370" stroke="${accent}" stroke-width="3" opacity=".5"/>
${mark}<text x="103" y="${logo ? 600 : 502}" fill="#ecf4ff" font-family="sans-serif" font-size="${label.length > 12 ? 100 : 124}" font-weight="600" letter-spacing="-2">${label}</text>${attribution}
</svg>\n`;
}

async function generate(queue) {
    while (queue.length) {
        const brand = queue.pop();
        const name = "public" + brandImagePath(brand, "svg");
        const png = name.replace(/\.svg$/, ".png");
        const source = brand.logo ? logoFragment(await readFile(`public/images/news/logos/${brand.logo}.svg`, "utf8")) : null;
        await mkdir(dirname(name), { recursive: true });
        await writeFile(name, cover(brand, source).replace(/[ \t]+$/gm, ""));
        if (!raster) continue;
        await run("inkscape", [name, "--export-width=1200", "--export-height=675", `--export-filename=${png}`], { env });
        await run("magick", [png, "-alpha", "off", "-dither", "None", "-colors", "192", "-strip", `PNG8:${png}.tmp`], { env });
        await rename(`${png}.tmp`, png);
    }
}
const queue = [...newsBrands];
await Promise.all(Array.from({ length: 4 }, () => generate(queue)));
