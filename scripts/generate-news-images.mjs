import { execFile } from "node:child_process";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import { topicImageIds, categoryImageIds } from "../src/shared/news-images.js";
import { topics, categories } from "./news-art-specs.mjs";

const rect = (x, y, w, h, r = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const path = d => `<path d="${d}"/>`;
const ellipse = (x, y, a, b, angle = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${angle} ${x} ${y})"/>`;
const group = (data, attrs = "") => `<g ${attrs}>${data}</g>`;
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join("");
const shell = (data, attrs = "") => group(data, `fill="url(#glass)" stroke="url(#ink)" ${attrs}`);
const wire = (data, attrs = "") => group(data, `fill="none" stroke="url(#ink)" ${attrs}`);

const motifs = {
    neural(v) {
        const points = [[-432,-70],[-297,-223],[-302,129],[-121,-132],[-151,239],[36,-20],[157,-218],[232,150],[365,-94],[427,114]];
        const nodes = points.map(([x,y], i) => [x, y + Math.round(36 * Math.sin(i * (v + 1)))]);
        return wire(repeat(24, i => {
            const [x,y] = nodes[i % nodes.length];
            const [a,b] = nodes[(i * 3 + 1 + v) % nodes.length];
            return path(`M${x} ${y} Q${(x+a)/2} ${(y+b)/2-42} ${a} ${b}`);
        }), 'opacity=".57"') + nodes.map(([x,y], i) => shell(
            circle(x,y, i === 5 ? 50 : 28) + circle(x,y,10) + wire(circle(x,y,i === 5 ? 77 : 43), 'opacity=".35"')
        )).join("");
    },
    vault(v) {
        const towers = [[-258,-84],[-78,-180],[95,-120],[205,36],[-135,75]].slice(0,3 + v%3);
        return wire(ellipse(0,180,420,135,-8)+ellipse(0,180,345,107,-8),'opacity=".5"')
            + towers.map(([x,y], i) => shell(path(`M${x} ${y} l120 -65 100 55 v${178+i*15} l-120 66 -100 -56 Z m0 0 l100 55 120 -65 m-120 65 v${177+i*15}`)
                + wire(repeat(4, n => path(`M${x+17} ${y+42+n*27} l57 31`)), 'opacity=".65"'))).join("");
    },
    cloud(v) {
        return shell(path("M -345 50 C -474 -4 -398 -166 -292 -147 C -240 -147 -238 -264 -111 -250 C -26 -254 34 -178 43 -140 C 141 -202 244 -147 267 -72 C 382 -94 423 54 316 98 L -318 98 Z"))
            + wire(repeat(5, i => path(`M${-279+i*135} 99 v${62+i%2*38} l${-39+v*14} 34 v68`)))
            + shell(repeat(5, i=>circle(-318+i*135+v*14,263+i%2*38,15)))
            + wire(ellipse(0,112,450,150,-9),'opacity=".34"');
    },
    orbit(v) {
        return shell(circle(v*17-35,-3,102 + 12*v))
            + wire(repeat(7, i=>ellipse(0,0,404-i*19,110+i*7, v*19+i*31)), 'opacity=".66"')
            + shell(repeat(15,i=>circle(Math.round(320*Math.cos(i*1.91)),Math.round(212*Math.sin(i*1.71)),6+i%4*4)));
    },
    wave(v) {
        return wire(repeat(15, i => {
            const y = -175+i*25;
            return path(`M-465 ${y} C-340 ${y-125-v*20} -240 ${y+115} -105 ${y+40} S132 ${y-155} 243 ${y+5} S435 ${y+44} 467 ${y-58-v*10}`);
        }), 'opacity=".7"') + wire(repeat(30,i=>{
            const h=Math.abs(Math.sin(i*(.7+v*.23)))*160+14;
            return path(`M${i*29-420} ${-h/2} v${h}`);
        }), 'opacity=".32"');
    },
    chip(v) {
        const die = shell(rect(-238,-224,476,448,48)+rect(-164,-155,328,310,35)
            + wire(repeat(8,i=>rect(-121+(i%4)*62,-84+Math.floor(i/4)*94,54,78,8))))
            + wire(repeat(12,i => {
                const x=-205+i*37;
                return path(`M ${x} -224 V -268 l${i%2 ? 33 : -33} -26 v-60 M ${x} 224 v43 l${i%2 ? 33 : -33} 26 v60`);
            }) + repeat(9,i=>path(`M-238 ${-172+i*43} h-${78+v*22+i%3*20} M238 ${-172+i*43} h${121-v*12+i%3*10}`)));
        return group(die,`transform="rotate(${v*14-19}) scale(.86)"`);
    },
    blocks(v) {
        return repeat(31, i => {
            const col = i % (8-v), row = Math.floor(i/(8-v));
            const x = col*74-300 + row*(23+8*v), y = row*58-215 + [22,-35,0,30][col%4];
            return group(shell(path(`M${x} ${y} l42 -25 42 25 v52 l-42 25 -42 -25 Z m0 0 l42 25 42 -25 m-42 25 v52`)), `opacity="${i%5 === 0 ? ".42" : ".86"}"`);
        });
    },
    portrait(v) {
        return shell(path("M 6 -265 C165 -266 236 -124 208 -25 C184 61 137 115 134 164 L 236 239 H-230 L-129 158 C-120 104 -202 45 -208 -67 C-224 -180 -127 -260 6 -265Z"))
            + wire(repeat(12, i => ellipse(0,-90+i*12,200-i*10,92+i*4, (i*13+v*49)%140)), 'opacity=".52"')
            + wire(path("M-112 -52 l49 -15 38 21 m56 0 34 -22 49 11 M-48 68 Q 0 99 61 63"), 'stroke-width="6"');
    },
    rocket() {
        return wire(repeat(8,i=>ellipse(-201,231,424-i*36,133-i*8,-22)), 'opacity=".58"')
            + shell(path("M-35 99 C-108 -65 12 -249 292 -302 C299 -161 205 54 45 112 L-21 216 -49 136 -153 159 Z")
                + circle(119,-105,46) + circle(119,-105,31))
            + wire(path("M-23 139 Q-160 232 -323 284 M-77 156 Q-141 211 -237 227 M1 162 Q-51 269 -157 303"), 'opacity=".64"');
    },
    tokens(v) {
        return shell(repeat(21, i => {
            const row = Math.floor(i/7), x = -409 + i%7*113 + (row%2)*41, y = row*111-160 - i%7*(3+v*5);
            return rect(x,y,71+i%4*11,58,13)+wire(path(`M${x+15} ${y+22} h${27+i%4*8} m-27 14 h${18+i%3*9}`));
        })) + wire(path("M-419 170 H354 m-707 27 H172"),'opacity=".46"');
    },
    panels(v) {
        return repeat(3, i => {
            const x=-407+i*204, y=-187+(i%2)*82+i*v*19;
            return shell(rect(x,y,345-i*17,264,20)
                + wire(path(`M${x} ${y+43} h${345-i*17} m-305 -21 h16 m12 0 h19`))
                + wire(rect(x+31,y+73,120,133,12)+repeat(3,n=>path(`M${x+179} ${y+99+n*36} h${80+n*13}`))));
        }) + (v === 0 ? shell(path("M -27 -25 L 74 28 -27 80 Z")) : "");
    },
    lock(v) {
        return wire(repeat(4,i=>ellipse(0,13,452-i*29,190-i*15, -16+v*14)), 'opacity=".46"')
            + shell(path("M0 -270 218 -171 V6 C201 171 87 236 0 283 C-86 234 -199 175 -218 6 V-171Z")
                + wire(path("M-64 -21 v-39 a64 64 0 0 1 128 0 v39")) + rect(-91,-22,182,139,23)
                + circle(0,32,17) + path("M0 48 v32"));
    },
    terminal(v) {
        return shell(rect(-382,-221,688,395,29) + wire(path("M-382 -154 H306"))
            + repeat(3,i=>circle(-341+i*34,-184,7))
            + wire(path("M-314 -73 l32 29 -32 30 m51 0 h92"))
            + wire(repeat(5,i=>path(`M${-308+i%2*43} ${30+i*24} h${149+(i*(v+27))%117}`)), 'opacity=".7"'))
            + shell(rect(119,56,261,187,21)+wire(path("M153 109 h130 m-130 41 h178 m-178 41 h98")));
    },
    circuit(v) {
        return wire(repeat(10, i=>{
            const y=-207+i*46, x=-400+i%3*29;
            return path(`M${x} ${y} H${-211+i*21} l${55+5*v} ${i%2 ? -60 : 60} H${295+i%4*29}`)+circle(x-9,y,8);
        })) + shell(repeat(4,i=>circle(-245+i*152,Math.sin(i+v)*98,48)+circle(-245+i*152,Math.sin(i+v)*98,30)));
    },
    chart(v) {
        return shell(rect(-419,-247,838,490,25)) + wire(repeat(7,i=>path(`M-383 ${-184+i*61} H382`)), 'opacity=".29"')
            + shell(repeat(11,i=>{const h=56+i*16+(i*(87+v*19)%99);return rect(-357+i*66,188-h,39,h,5);}))
            + wire(path("M-378 81 Q-230 -107 -141 -28 T51 -116 T215 -128 T372 -194"), 'stroke-width="8"');
    },
    database(v) {
        const units = [[-251,44], [31,-90], [284,30]].slice(0, v%2+2);
        return wire(ellipse(0,150,452,133,-10),'opacity=".45"') + units.map(([x,y], i) =>
            shell(path(`M${x-100} ${y-72} v198 a100 32 0 0 0 200 0 v-198`)+ellipse(x,y-72,100,38)
                + wire(repeat(3,n=>path(`M${x-100} ${y+n*49-18} a100 34 0 0 0 200 0`)))
                + circle(x+54,y+14+i*17,9))).join("");
    },
    prism(v) {
        return shell(path(`M-215 144 L${-35+v*43} -252 279 -109 348 167 25 234 Z`)
            + path(`M${-35+v*43} -252 L25 234 279 -109 -215 144 348 167 Z`))
            + wire(repeat(10,i=>path(`M-434 ${-166+i*27} L${-35+v*43} ${-30+i*13} 418 ${-211+i*45}`)), 'opacity=".68"')
            + wire(ellipse(0,120,420,109,-12),'opacity=".37"');
    },
    mobile(v) {
        const phone = (x,y,w,h) => shell(rect(x,y,w,h,30)+rect(x+17,y+20,w-34,h-40,20)
            + wire(path(`M${x+w*.34} ${y+34} h${w*.33}`))
            + wire(rect(x+35,y+70,w-70,100,12)+repeat(3,i=>rect(x+35,y+190+i*43,w-70,30,8))));
        return group(phone(-282,-211,221,397),`transform="rotate(${-21+v*3})"`)
            + group(phone(10,-257,251,476),`transform="rotate(${15-v*4})"`)
            + shell(circle(301,130,64)+wire(path("M272 131 h57 m-29 -28 v57")));
    },
};

function svg([motif, variant, primary, secondary, tint]) {
    const flares = repeat(90, i=>{
        const x = (i * (129 + variant*24) + 62) % 1600;
        const y = (i * 181 + 41 * variant) % 900;
        return `<circle cx="${x}" cy="${y}" r="${i%6===0 ? 3 : 1}" opacity="${i%6===0 ? ".62" : ".28"}"/>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
<defs>
<radialGradient id="ground" cx="${63-variant*4}%" cy="${38+variant*5}%" r="74%"><stop stop-color="#${tint}"/><stop offset="1" stop-color="#080d1b"/></radialGradient>
<radialGradient id="flare"><stop stop-color="#${secondary}" stop-opacity=".34"/><stop offset="1" stop-color="#${secondary}" stop-opacity="0"/></radialGradient>
<linearGradient id="ink" x1="-440" x2="440" y1="-240" y2="240" gradientUnits="userSpaceOnUse"><stop stop-color="#${primary}"/><stop offset="1" stop-color="#${secondary}"/></linearGradient>
<linearGradient id="glass" x2=".85" y2="1"><stop stop-color="#${primary}" stop-opacity=".35"/><stop offset=".49" stop-color="#${tint}" stop-opacity=".95"/><stop offset="1" stop-color="#${secondary}" stop-opacity=".22"/></linearGradient>
<pattern id="grid" width="52" height="52" patternUnits="userSpaceOnUse"><path d="M0 0h52M0 0v52" stroke="#${secondary}" stroke-opacity=".13" fill="none"/></pattern>
</defs>
<path fill="url(#ground)" d="M0 0h1600v900H0Z"/><ellipse cx="${750+variant*33}" cy="440" rx="700" ry="421" fill="url(#flare)"/>
<path fill="url(#grid)" opacity=".72" d="M0 0h1600v900H0Z"/>
<g fill="#${primary}">${flares}</g>
<g fill="none" stroke="#${secondary}" opacity=".32"><path d="M76 221V79h176 M1348 79h176v142 M76 681v140h176 M1348 821h176V681"/><path d="M110 100h99m-99 19h53m1310 680h-99m99-19h-53"/></g>
<g transform="translate(800 443) scale(1.19)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">${motifs[motif](variant)}</g>
<path d="M142 742h155m-155 19h79m1050-609h155m-79 19h79" stroke="#${primary}" opacity=".45" fill="none"/>
</svg>\n`;
}

const render = promisify(execFile);
const files = [];
for (const [name, specs, registry] of [["topics", topics, topicImageIds], ["categories", categories, categoryImageIds]]) {
    const expected = Object.values(registry).sort();
    if (JSON.stringify(expected) !== JSON.stringify(Object.keys(specs).sort())) throw Error(`Artwork registry mismatch: ${name}`);
    const directory = `public/images/news/${name}`;
    await mkdir(directory, { recursive: true });
    for (const [id, spec] of Object.entries(specs)) {
        const filename = `${directory}/${id}`;
        await writeFile(`${filename}.svg`, svg(spec));
        files.push(filename);
    }
}
if (!process.argv.includes("--svg-only")) {
    async function rasterize() {
        while (files.length) {
            const name = files.pop();
            await render("inkscape", [`${name}.svg`, "--export-width=1200", "--export-height=675", `--export-filename=${name}.png`],
                { env: { ...process.env, XDG_CACHE_HOME: "/tmp/sunmeat-art-cache", XDG_CONFIG_HOME: "/tmp/sunmeat-art-config" } });
            const optimized = `${name}.opt.png`;
            await render("magick", [`${name}.png`, "-alpha", "off", "-dither", "None", "-colors", "192",
                "-strip", `PNG8:${optimized}`]);
            await rename(optimized, `${name}.png`);
        }
    }
    await Promise.all(Array.from({ length: 4 }, rasterize));
}
