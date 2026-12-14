# Winter atmosphere

The holiday layer is mounted once in `src/main.jsx` for the portfolio, localized editions, .NET showcase, support and Knotty Pine. It does not replace existing themes or the interactive support snow globe.

- `src/components/WinterVillage.jsx`: inline winter illustrations (trees, Santa, sleigh, reindeer, snowman and Snow Maiden); hidden outside season.
- `src/seasonal-snow.js`: date cutoff and deterministic particle configuration.
- `src/components/SeasonalSnow.jsx`: root flag, one viewport snowfall, visibility cleanup.
- `src/components/styles/WinterDecor.css`: visual tokens, garland, snow caps, footer glow and responsive/reduced-motion behavior.
- `tests/winter-decor.test.mjs`: particle budget, position, opacity and cutoff.

Default cutoff: March 1, 2027 at 00:00 Kyiv time (the pre-existing seasonal-snow cutoff). Disable immediately for future builds by setting `VITE_WINTER_DECOR=off`, or adjust `SNOW_END` to change the season. No dependency, external image, animation loop or additional network request is required.

Desktop shows 72 flakes in three depth layers, mobile 28; reduced-motion disables falling snow and keeps lights static. Hidden tabs pause animations. The light palette follows existing text/accent tokens, with special colors for themed editions and explicit light-theme overrides.

Before deployment run `npm run lint` and `npm run build`. Review the main page, news, .NET, support and Knotty Pine routes at 390px and 1440px; switch languages (including RTL, Korean and Quenya), check menus, links, forms, keyboard focus and reduced motion. Compare performance with the flag off; use the browser Performance panel for actual measurements.
