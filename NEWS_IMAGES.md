# News images

The OpenAI RSS feed usually supplies a title and summary without an image. Google News RSS generally does the same. Previously the card then rendered its empty media container. Expired URLs, hotlink restrictions, invalid files and blocked responses used the same empty container. The current card renders built-in artwork whenever an original image is missing or fails.

## Selection and rendering

- A usable image supplied by the provider takes priority. For publishers approved in NEWS_REUSE_APPROVED_HOSTS, the existing article metadata path checks Open Graph, Article or NewsArticle JSON-LD, Twitter Card, RSS media and large images inside the article. A provider image takes priority over extraction, while an RSS image can be replaced by higher-priority publisher metadata. Metadata is cached for up to 24 hours by canonical article URL. The initial visible card can request approved enrichment. Feed pagination does not fetch more lists or start image searches.
- The shared registry maps the English taxonomy to stable asset paths. The resolver first tries an original, then a relevant product, company or technology cover, and then the topic and category artwork. An unknown category uses the generic AI Models artwork. The card mounts exactly one image at a time, eagerly loads the active card and uses lazy loading when the same component is used for a hidden card. It advances once per failure or unsuitable intrinsic dimensions. A keyed sequence resets it when the article changes.
- Images reserve a 16:9 frame and use asynchronous decoding. Photos use cover, while portraits, panoramic images and recognizable screenshots or diagrams use contain. The card places the frame beside the text on desktop and above it on mobile. Named covers expose meaningful alt text. Decorative generic artwork uses an empty alt, and the article link has a 44 px minimum target.

## Assets

The 64 topic illustrations and eight category illustrations are original SVGs, each with a 1600 × 900 viewBox. The raster library contains the same 72 designs at 1200 × 675 PNG for Telegram. The images have no remote dependencies, fonts, scripts, logos or animation. Inkscape (GPL-2.0-or-later) rasterizes the designs, and ImageMagick (ImageMagick License) optimizes the PNG palette. Both tools run locally during asset development. Deployment and publication serve the committed output directly.

To add a topic or category, assign a stable slug in src/shared/news-images.js, add its art direction to scripts/news-art-specs.mjs and run `node scripts/generate-news-images.mjs` with Inkscape and ImageMagick 7 installed. The generator checks registry coverage. It also supports `--svg-only` while iterating. Commit both variants. [Inkscape license](https://inkscape.org/about/license/) · [ImageMagick license](https://imagemagick.org/script/license.php)

The brand registry in src/shared/news-brands.js ships 55 16:9 covers with SVG and 1200 × 675 PNG variants. It compares original headlines, publishers, descriptions and tag names, so articles about Django, Suno and ACE Studio can show different covers inside their broader tags. Neutral typography identifies referenced products where reuse of their official mark could not be established. Run `node scripts/generate-news-brands.mjs` to regenerate the committed covers and see the asset provenance in [NEWS_BRAND_ASSETS.md](NEWS_BRAND_ASSETS.md).

## Security

Browser originals use HTTPS without embedded authorization, temporary signatures, common tracking paths, favicons or SVG extensions. The browser checks dimensions while decoding and the card advances on a decode or transport error without a separate HEAD request. It sends no referrer. Telegram originals require an approved hostname in NEWS_IMAGE_REUSE_APPROVED_HOSTS, a pinned public IPv4 address, checks after each redirect, JPEG or PNG MIME and matching file markers and dimensions. Downloads have a 2.6-second default deadline (up to six seconds for Telegram when the publication budget permits) and 8 MB limit. Telegram tries approved originals first and otherwise requests a native large publisher link preview above the text. A confirmed preview-specific rejection allows local artwork; a successful or ambiguous send is never repeated. Telegram may not provide media for every publisher link. Logs record only hostname and rejection reason, never image URL or credentials. Publisher-page extraction has a separate exact-host allowlist and a 500 KB limit. There is no public image proxy or metered image lookup. Images and excerpts may be absent from publisher feeds. Add hosts only where the terms allow reuse.

## Visual verification

The compiled UI was checked in Chromium at 360, 375, 390, 430, 768, 1024, 1366, 1920 and 2560 px. Checks covered horizontal overflow, breakpoint placement, the minimum button target, title and excerpt length, original landscape images, portrait images, wide images, diagrams, an undersized image, damaged files, 403 and 404 responses, and transitions between articles. The site currently provides one dark theme. A mock feed supplies controlled visual fixtures and makes it possible to assert that resize and pagination make no new feed requests. Run `npm run build && node tests/news-image-browser.mjs` to reproduce.

[Mobile screenshot](docs/news-visuals/news-390.png) · [Desktop screenshot](docs/news-visuals/news-1366.png)
