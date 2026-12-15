import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const dir = "public/images/news/editions";
mkdirSync(dir, { recursive: true });
const range = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const covers = [
  ["morning", "Morning Brief", "#0b3263", "#ffc666"],
  ["afternoon", "Midday Brief", "#063b97", "#55e5ff"],
  ["evening", "Evening Brief", "#451677", "#ff84da"],
  ["weekly", "Weekly Review", "#221b11", "#eaba63"],
  ["author0", "Editor’s Pick", "#123548", "#ffc777"],
  ["author1", "Tool of the Day", "#0e3945", "#58eedf"],
  ["author2", "AI Comparison", "#29346c", "#9bacff"],
  ["author3", "AI Explained", "#143b64", "#7dd6ff"],
  ["author4", "Editor’s Opinion", "#422755", "#fcb4fc"],
  ["author5", "Worth Trying", "#184433", "#90f39b"],
];
for (const [index, [key, title, bg, color]] of covers.entries()) {
  const rings = range(
    38,
    (i) =>
      '<ellipse rx="206" ry="95" transform="rotate(' +
      i * 4.74 +
      ')" fill="none" stroke="' +
      color +
      '" opacity=".64" stroke-width="1.6"/>',
  );
  const chip =
    range(
      4,
      (i) =>
        '<g transform="rotate(' +
        90 * i +
        ')">' +
        range(
          12,
          (j) =>
            '<path d="M ' +
            (j * 20 - 110) +
            " -120 v -40 l " +
            (j * 20 - 110) +
            ' -110 v -160" fill="none" stroke="' +
            color +
            '" stroke-width="2"/><circle cx="' +
            (j * 20 - 110) +
            '" cy="-135" r="4" fill="white"/>',
        ) +
        "</g>",
    ) +
    '<rect x="-120" y="-120" width="240" height="240" rx="20" fill="#071d40" stroke="' +
    color +
    '" stroke-width="6"/><g transform="scale(.48)">' +
    rings +
    "</g>";
  const sun =
    '<circle cy="-35" r="178" fill="url(#sun)"/>' +
    range(
      22,
      (i) =>
        '<rect x="-318" y="' + (i * 10 + 15) + '" width="636" height="' + (3 + i * 0.28) + '" fill="' + bg + '"/>',
    );
  const city = range(17, (j) => {
    const h = 70 + ((j * 79) % 210);
    return (
      '<g transform="translate(' +
      (j * 35 - 278) +
      " " +
      (198 - h) +
      ')"><rect width="32" height="' +
      h +
      '" fill="#100f33" stroke="' +
      color +
      '"/>' +
      range(
        Math.floor(h / 13),
        (k) =>
          '<path d="M 6 ' +
          (k * 13 + 7) +
          " h " +
          (k % 3 ? 10 : 21) +
          '" stroke="' +
          color +
          '" stroke-width="3"/>',
      ) +
      "</g>"
    );
  });
  const mesh = range(
    10,
    (i) =>
      '<path d="M-380 ' +
      (145 + i * 14) +
      " Q-80 " +
      (-115 + i * 46) +
      ' 360 150" stroke="' +
      color +
      '" opacity=".6" fill="none"/><circle cx="' +
      (-380 + i * 61) +
      '" cy="' +
      (145 + i * 14) +
      '" r="5" fill="' +
      color +
      '"/>',
  );
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><radialGradient id="sky" cx=".76" cy=".44" r=".74"><stop stop-color="' +
    bg +
    '"/><stop offset="1" stop-color="#060c18"/></radialGradient><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffefb2"/><stop offset="1" stop-color="' +
    color +
    '"/></linearGradient></defs><rect width="1280" height="720" fill="url(#sky)"/><g transform="translate(966 343)">' +
    ([sun + mesh, chip, sun + city, rings][index] ||
      '<g transform="scale(.9) rotate(' + index * 17 + ')">' + rings + "</g>" + mesh) +
    '</g><g font-family="DejaVu Sans" font-weight="bold"><path d="M82 89h86" stroke="' +
    color +
    '" stroke-width="8"/><text x="80" y="164" font-size="46" letter-spacing="7" fill="white">ALEX NEWS</text><text x="74" y="376" fill="white" font-size="' +
    (title.length > 13 ? 68 : 78) +
    '" letter-spacing="-3">' +
    title +
    '</text><text x="80" y="463" font-size="21" letter-spacing="5" fill="' +
    color +
    '">INDEPENDENT TECHNOLOGY</text><path d="M80 583h1120" stroke="#ffffff" opacity=".3"/><text x="80" y="644" font-size="22" fill="#b2c6e4" letter-spacing="4">LLM   /   AI CODING   /   AI TOOLS</text></g></svg>';
  writeFileSync(dir + "/" + key + ".svg", svg);
  execFileSync("inkscape", [dir + "/" + key + ".svg", "-o", dir + "/" + key + ".png"]);
}
