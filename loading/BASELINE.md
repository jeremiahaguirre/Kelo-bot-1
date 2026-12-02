# Loading baseline (task 10)

Measured on the published build (`_site`, `npm run build:site`), current main **5a24fee** (Map 2026 and Visual 2026 included), against the pre-Map-2026 main **e673bba**.
- **Server:** gzip like GitHub Pages, `max-age=600`, browser cache off.
- **Script:** `qa/loadbase.js`.
- **Desktop:** 1280×800.
- **Phone:** 390×844 at 3×, with a 4× slower CPU.
- **"4g":** the DevTools Fast 4G profile, 9 Mbit/s down, 60 ms.

**Caveat:** this is software GL (SwiftShader) in a container. Rendering and shader compiling run on the CPU, so anything measured in frames is not meaningful: "playable" varied from 6 s to 92 s between near-identical runs. Below are only the numbers that hold:
- bytes;
- time to DOMContentLoaded and the first frame (script and world-build bound);
- main-thread work before the first frame;
- memory and GPU objects;
- triangles and draw calls.

## What a first visit downloads (current main)

| | Low | High |
|---|---|---|
| Total on the wire (gzip) | **4.05 MB**, 26 requests | **5.07 MB**, 41 requests |
| Scripts | 1.43 MB: game bundle 1.05 MB + three.js 0.38 MB | same |
| HDR sky photos (fetch) | 0.95 MB: day, dusk and night, all three at start | same |
| Images and textures | 1.16 MB | 2.21 MB |
| Fonts | 0.52 MB (7 subsets actually used, of 64) | same |
| CSS + HTML | 0.09 MB | same |

The pre-Map-2026 build downloads 4.02 / 5.04 MB. Map 2026 added about 30 kB.

## Time to the first frame (ms; all page errors: none)

| | DCL | first frame | main-thread work before it |
|---|---|---|---|
| desktop Low, no throttle | 3612 (pre: 3310) | 3619 (3316) | 3358 (3016) |
| desktop Low, 4G | 5034 (4713) | 5040 (4720) | 3091 (2847) |
| desktop High, no throttle | 3938 (3395) | 3949 (3404) | 3688 (3121) |
| desktop High, 4G | 5790 (5168) | 5800 (5178) | 3863 (3243) |
| phone Low, no throttle | 5996 (5244) | 6041 (5287) | 6075 (5344) |
| phone Low, 4G | 8142 (6599) | 8175 (6639) | 6546 (5024) |
| phone High, no throttle | 7894 (5800) | 7946 (5853) | 22504 (5978) * |
| phone High, 4G | 9168 (7908) | 9215 (7949) | 22587 (6361) * |

\* On phone High, the first rendering task on current main runs about 15 s on the 4× CPU; the pre-Map-2026 build's runs about 0.5 s. Under SwiftShader that task includes drawing and shader compiling. A real GPU will differ, so treat this as a lead, not a result: the likely cause is building every tile's three levels of detail and the meadow life up front.

## Memory and GPU objects (desktop Low, after settling)
- **JS heap:** 54.6 MB (pre: 49.6).
- **Geometries / textures / shader programs:** 821 / 65 / 51 (pre: 813 / 65 / 53).
- **High:** 911 / 107 / 74.
- **Triangles and draw calls in the start view:** Low 251k / 1283 calls (pre: 279k / 1296).

## Where the time goes (CPU profile, desktop Low, first 30 s; `profile-desktop-low.json`)
- **Native work (GL, shader compiles, layout):** 54.8 s. It is mostly SwiftShader.
- **JS:** three.js 4.0 s (texture first-use uploads 2.0 s), the game bundle 1.3 s. The top game functions are the terrain height (`siteNaturalHeight`), `refreshTerrainAround`, `makeSignMesh` and `obstacleProbe`.
- **One 20 s task right after the first frame:** the first full render, with all 51 shader programs compiled on first use.

## Code-split scan (`lazy-scan.json`)
Every game script was checked for work done at load time (code that runs beyond declarations) and for its names being used unguarded by other scripts.
- Most of the big scripts register rules, wrap other functions or add DOMContentLoaded handlers at load, and core code calls them directly. Examples: itemmodels, agent, scene, machinemodels, workshopbuilding, farm.
- The clean candidates are small: procbrain, sitemigrate, forms, humanize, brainrank and realmodels, together about 80 kB raw.
- So splitting the 1.05 MB game bundle saves less, and carries more risk, than the items below.

## What the numbers point to (biggest measured win first)
1. **Load only the sky for the time of day at start.** The other two HDRs (about 0.63 MB) load after the first frame. Small and safe.
2. **Shader warm-up off the first frame:** `compileAsync` (`KHR_parallel_shader_compile`) on a scene with one mesh per material, during the intro.
3. **Build the valley lazily:** only the far level of each tile at start, with the near levels and the meadow cells built in a per-frame budget as the camera comes near. That's the streaming framework's first piece.
4. **Service worker** (https only): second visits instant and offline; the plan's P3.
5. **Code split** (loader, manifest, `loadChunk`): first for whole features that are self-contained (the LA chunk when it lands, then the painting studio once its load-time hooks are moved behind stubs).

## After the first changes (agent/loading)
- **Sky photo for the hour first; shaders compiled before the first frame** (397e2a5). Same-time A/B, desktop Low, Fast 4G, two runs each:
  - first frame 4.9–5.1 s → 3.2–3.3 s;
  - main-thread work before it 2.9–3.2 s → 1.2–1.3 s;
  - HDRs fetched by first frame + 3 s: 3 → 1.

  SwiftShader has no parallel shader compile, so here that work moves to just after the first frame. The real-GPU gain is unverified. Lighting is unchanged (valley-high and town-north differ by 0.4–0.7 levels on average).
- **Service worker** (built `_site/sw.js`, registered by js/swreg.js over https only). `qa/swtest.js`, localhost with `?sw=1`:
  - first visit: registered, controlling, 27 files cached;
  - second visit: **2 requests, 37 kB** (the page and growth.json) instead of about 4 MB;
  - offline (server shut): the game starts, with no page errors;
  - update: the new worker installs, waits, and the toast offers a reload.

  The first visit downloaded about twice the usual in this test, because Playwright's request interception turns the HTTP cache off; in a real browser the worker's fetches can come from the HTTP cache (unverified).
