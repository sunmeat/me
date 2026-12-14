# Winter atmosphere

The holiday layer is mounted once in `src/main.jsx` for the portfolio, localized editions, .NET showcase, support and Knotty Pine. It does not replace existing themes or the interactive support snow globe.

- `src/components/WinterVillage.jsx`: inline winter illustrations (trees, Santa, sleigh, reindeer, snowman and Snow Maiden); hidden outside season.
- `src/seasonal-snow.js`: date cutoff and deterministic particle configuration.
- `src/components/SeasonalSnow.jsx`: root flag, one viewport snowfall, visibility cleanup.
- `src/components/WinterSnowCanvas.jsx`: continuous snowfall, wind and intensity, DPR cap, visibility and motion preferences.
- `src/components/WinterGarland.jsx`: independent lamps in header and footer.
- Postcards animate waving, blinking, scarf, reindeer and sleigh; offscreen scenes are paused.
- `src/components/styles/WinterDecor.css`: visual tokens, garland, snow caps, footer glow and responsive/reduced-motion behavior.
- `tests/winter-decor.test.mjs`: particle budget, position, opacity and cutoff.

Default cutoff: March 1, 2027 at 00:00 Kyiv time (the pre-existing seasonal-snow cutoff). Disable immediately for future builds by setting `VITE_WINTER_DECOR=off`, or adjust `SNOW_END` to change the season. No dependency, external image or additional network request is required. Snow uses one bounded Canvas 2D loop, with pre-rendered particle sprites, a ~20 FPS paint cap and bounded 650,000-pixel backing store and a 78-second smooth weather cycle.

Desktop supports up to 84 particles in three depth layers, mobile 32; reduced-motion disables falling snow and keeps lights static. Hidden tabs pause animations. The main hero snow cap is removed. The light palette follows existing text/accent tokens, with special colors for themed editions and explicit light-theme overrides.

Before deployment run `npm run lint` and `npm run build`. Review the main page, news, .NET, support and Knotty Pine routes at 390px and 1440px; switch languages (including RTL, Korean and Quenya), check menus, links, forms, keyboard focus and reduced motion. Compare performance with the flag off; use the browser Performance panel for actual measurements.

The Quenya edition uses elven clothing, the Korean edition uses fictional security-officer costumes, and the Ukrainian edition has a stylized Bandera portrait and Saint Nicholas. The second postcard uses two seamless scrolling background layers.
