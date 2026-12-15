---
name: kelo-live-check
description: Run Kelo-1 in a real browser to prove a feature, load an old save, or measure frames, positions and gaps. Use for any live proof, old-save load or screenshot.
---
# Kelo-1 live check

- Quick load: `npm run build:site && npm run smoke` (serves _site/, cache off, prints real models / page errors / local 4xx; exit 1 on errors).
- Own scripts: Playwright `require('playwright')` with Chromium (preinstalled; never `playwright install`). Serve `_site/` and ALWAYS disable the HTTP cache: `const c = await page.context().newCDPSession(page); await c.send('Network.setCacheDisabled', { cacheDisabled: true });` (a cached index.html names an old bundle and 404s). Collect `pageerror`; a pass needs 0.
- Old save: build current main in a separate checkout/worktree, start the game there and save (it stamps kelo1_fresh_start_2026_12_14); copy localStorage (all keys) into the same browser profile on your build and load. Check 0 page errors and that progress is intact (wallet, LA unlocked, builds).
- Pitfalls (GEMINI.md 4.3): never force isBusy/isPracticing false while his brain is mid-activity (routines interleave); below 2 fps ride effects stop; seeding doesn't keep runs in step; screenshots of WebGL need render-to-canvas; pause free will for a single-routine proof and say so.
- Measure, don't eyeball: positions, gaps to the drawn ground (terrainMeshHeightAt), poses inside colliders, frame times. Report numbers and what was not checked.
- Run each live proof once, after the models/footprints it depends on have landed (GEMINI.md 4.5 owners). Keep outputs short.
