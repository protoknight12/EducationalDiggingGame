# Build, deploy, test

Back to [INDEX](INDEX.md). Files: `build.mjs`, `package.json`, `tests/`. Related: [architecture](architecture.md).

```bash
npm install
npm run build      # esbuild → docs/game.js (ES2015 IIFE, ~680 KB min, ~470 KB of it three.js) + index.html, style.css, fonts, manifest
npm run dev        # rebuild on change (sourcemaps)
npm test           # tests/check.mjs
python3 tests/play3d.py [outdir]   # headless Chrome + SwiftShader WebGL: new game, dig, tunnel, scan, fly, unload, panels, save/reload, mobile layout → screenshots
```

- **Deploy:** GitHub Pages serves `docs/` on `main` → https://protoknight12.github.io/EducationalDiggingGame/ . Commit the built `docs/` with source changes.
- `tests/check.mjs`: data references, encyclopedia fields, formulas parse to known elements, icon templates 16×16, progression simulation (every item/machine/skill reachable with Mohs gates + space travel), vein rules (1–3 minerals), every vein mineral generates, base pad exists, dug RLE round-trip.
- `play3d.py` needs Playwright + `/usr/bin/google-chrome` and the flags `--use-angle=swiftshader --enable-unsafe-swiftshader`. Use `window.__orebit` (G) to teleport/inspect.
- Old 2D browser tests were removed with the 2D renderer.
- Local copy for the owner: `D:\Projects\OreBit` (Windows). Open `docs/index.html` through any static server (e.g. `npx serve docs`) — `file://` may block the font/manifest.
