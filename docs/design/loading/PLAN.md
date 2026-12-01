# Kelo-1 loading & streaming plan (research, 2026-12-01)

Correction checked by the coordinator: P1 is already done in the published build (_site/index.html has no cdn.tailwindcss/unpkg scripts; build-web compiles Tailwind and bundles icons locally). Live GitHub Pages headers could not be checked from the coordinator session (proxy).

Jeremiah, here is the combined research brief on how large games load their worlds, and how to apply that to Kelo-1 so it plays within seconds on the web.

**How sure this is.** Four research agents fed this brief. Most primary pages (MDN, threejs.org, the Epic docs, Guerrilla, GitHub Pages itself) could not be reached from this session. The agents worked from search-result summaries, the three.js r187 source, the mdn/content GitHub source and the browser-compat-data package. Each claim is tagged:
- [V]: read in source code or a primary document.
- [S]: secondary source or search summary only.
- [I]: my inference, not tested.

Nothing here has been run, profiled or measured in Kelo-1. I checked three things in the repo myself:
- The vendored GLTFLoader handles `KHR_mesh_quantization` and both `EXT_` and `KHR_meshopt_compression` (js/vendor/three/three-global.js lines 34219, 34222, 34350).
- The CSP is in a meta tag at index.html line 8.
- That CSP's `script-src` has no `'wasm-unsafe-eval'`.

## 1. What large games actually do

**Grid cells streamed around the player**
- Unreal World Partition puts the whole world in one level, split into grid cells. Each cell has a size and a loading range; the docs show a 256 m cell with a 768 m range [V via search: https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine].
- Unreal streaming sources have a priority. A "block on slow streaming" option waits instead of showing holes [V via search: https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/FWorldPartitionStreamingSource].
- Bethesda's Creation Engine uses 4096-unit exterior cells and a 5x5 loaded window (uGridsToLoad). Interiors sit behind load doors [near-V: https://ck.uesp.net/wiki/UGridsToLoad].
- Other cell or sector schemes:
  - Insomniac: hex tiles in Sunset Overdrive [S].
  - Ubisoft (The Crew 2): areas and sectors [V Q&A].
  - Cyberpunk 2077: a sector job chain keyed to the camera position [V, GDC 2024 slides].

**Distant stand-ins (HLOD)**
- HLOD swaps an unloaded cell for one merged or simplified proxy mesh, to cut draw calls [V via search: https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition---hierarchical-level-of-detail-in-unreal-engine].
- Trees far away use instanced impostors.
- Horizon Zero Dawn places vegetation procedurally on the GPU, so foliage costs almost nothing to download [V: https://www.guerrilla-games.com/media/News/Files/GDC2017_VanMuijden_GPUBasedProceduralPlacementInHorizonZeroDawn.pdf].

**LOD switches**
- Unity and GTA V both blend between detail levels with a dither pattern [V Unity docs; S GTA V].

**Hiding loads with design instead of a loading screen**
- GTA V hides its character switch behind a zoom-out, move, zoom-in animation [S, Courrèges: https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/].
- The claim that GTA V slowed its planes because of streaming limits is unverified.
- Spider-Man uses careful camerawork to hide the swap to the oversized Fisk Tower interior [V, Ruskin on X: https://x.com/despair/status/1120448811531427841].
- Uncharted 4 uses in-engine cutscenes so it never cuts to black [V via press].
- This is exactly the role Kelo-1's LA tunnel plays.

**Memory budgets**
- Insomniac keeps only the nearby districts in memory [V].
- The Witcher 3 keeps about 45 to 80 MB of visibility data resident per region [V via press].
- No studio's specific eviction policy (for example LRU) was found.

**GTA 6**
- Nothing official has been published about its streaming technology. A 30 fps console target was reported from an earnings call [S].
- The "rockstar-files" leak sites and the patent stories are speculation; the outlets themselves say any GTA 6 link is unconfirmed.

## 2. Plan for Kelo-1: web first, then Electron and Capacitor

Steps are in priority order. "CSP" says what each step needs added to the policy.

**P1. Stop the external scripts from blocking start-up and offline play.** CSP: remove entries, add none.
- index.html loads cdn.tailwindcss.com and unpkg (Phosphor icons) as cross-origin scripts that block rendering [V, read].
- Build the Tailwind CSS at build time and self-host the icon font.
- This is the biggest first-load and offline win visible in the repo [I].

**P2. Split and minify the 3 MB bundle.** CSP: none.
- The build script emits:
  - `boot.js`: loader plus a manifest of hashes and sizes.
  - `core.<hash>.js`: three.js plus the engine.
  - `home.<hash>.js`: the home valley.
  - `la.<hash>.js`: LA, plus its assets.
- The loader injects scripts with `async=false`, so they download in parallel but run in order [V: https://web.dev/articles/speed-script-loading]. Same-origin `<script src>` needs no eval.
- Add `<link rel=preload as=script>` for core and home [V: https://web.dev/learn/performance/resource-hints].
- **Target:** under 1 MB gzipped before the first playable frame, playable within 3 s on a 4G-speed connection on a laptop [I, a chosen target].

**P3. Service worker for "second visit instant, offline", on https only.** CSP: `worker-src 'self'` already allows it.
- GitHub Pages sends a fixed `Cache-Control: max-age=600` and allows no custom headers [S: https://github.com/orgs/community/discussions/4444].
  - So hashed filenames alone never become immutable in the HTTP cache. The service worker is the only route to instant second visits on Pages [I from S].
  - Check the headers with `curl -sI -H 'Accept-Encoding: br, gzip' <pages-url>`.
- Precache cache `kelo-v<build>` holds the shell plus the home valley. Fill it in the background after play starts.
- Hashed files: cache-first. `index.html` and the manifest: network-first.
- LA: runtime cache, warmed while the player is idle in the valley.
- On activate, delete old caches. Show "update ready, reload" instead of an unconditional `skipWaiting`, so a running game never mixes versions [V lifecycle: https://web.dev/articles/service-worker-lifecycle].
- Call `navigator.storage.persist()` after the first session, and `estimate()` before downloading LA [V: https://web.dev/articles/storage-for-the-web].
- Safari deletes script-writable storage after 7 days without the user interacting with the site. Home-screen web apps are exempt [V: https://webkit.org/?p=10218]. Treat the cache as best effort.
- The page's meta CSP does not cover the service worker script itself [S], so keep it small and hand-written. The build script already knows every file and hash.
- **Skip the service worker** when `location.protocol !== 'https:'` (Electron runs on file://) or when `Capacitor.isNativePlatform()` is true. Both shells already have their files on the device. iOS WKWebView only allows service workers with App-Bound Domains, which this repo has turned off [S].

**P4. Stream the valley in cells.** CSP: none.
- Use 128 to 256 m cells over the roughly 1 km valley [I, borrowed from World Partition and uGridsToLoad].
- One always-loaded low-poly proxy of the whole valley acts as the HLOD layer.
- Score each cell by distance, view direction and speed. Cancel queued cells that are no longer wanted.
- At airstrip and aircraft speeds, widen the proxy range instead of showing holes.
- Keep one InstancedMesh per chunk and type: three.js culls an InstancedMesh as one bounding sphere, not per instance [V, line 8813].
- BatchedMesh falls back to one draw per instance where WEBGL_multi_draw is missing, which includes Firefox [V source plus browser-compat-data].
- Build terrain and merged geometry in a worker and move the buffers back as transferables [V: https://developer.chrome.com/blog/transferable-objects-lightning-fast].

**P5. A per-frame work budget, instead of loading screens.** CSP: none.
- Inside the existing rAF loop, spend at most about 2 to 4 ms on streaming, checked with `performance.now()` [I].
- Upload about one texture per frame with `renderer.initTexture`, which is synchronous [V, line 32238].
- Yield with `scheduler.yield` where it exists, otherwise `setTimeout`/`MessageChannel`. Safari has neither `requestIdleCallback` nor `scheduler.*` [V browser-compat-data].
- Warm shaders with `compileAsync` during the intro, and again inside the LA tunnel, using a scene with one mesh of each material.

**P6. LA behind the tunnel.**
- Start fetching LA when the player heads toward the tunnel.
- If LA is not ready by the end, slow the train rather than block [I, the GTA V and Spider-Man masking idea].
- When LA unloads, dispose its geometries, materials and textures. Check that `renderer.info.memory` returns to its baseline [V the counters exist; S the disposal rules].

**P7. Compressed assets (optional; needs a CSP change for the best path).**

| Technique | CSP addition | Fallback without WASM |
|---|---|---|
| `KHR_mesh_quantization` + gzip | none | Not needed: no decoder [V, the loader supports it] |
| meshopt geometry | `'wasm-unsafe-eval'` in script-src | Uncompressed `"fallback": true` buffers in the glTF; there is no JS decoder [V: https://github.com/zeux/meshoptimizer/blob/master/js/README.md] |
| Draco geometry | none for JS; `'wasm-unsafe-eval'` for WASM | Pure-JS decoder, 512 KB; no eval found in it, but not tested under the CSP [V] |
| KTX2/Basis textures | `'wasm-unsafe-eval'` | Raw, uncompressed BC or ASTC KTX2, one set per GPU family, which costs more bandwidth [V KTX2Loader lines 499-504] |
| WebP textures | none | The browser decodes them, but they sit fully uncompressed in GPU memory |

- Blob-URL workers inherit the page CSP, so moving a decoder into a worker does not get around a missing `'wasm-unsafe-eval'` [V, MDN content source].
- `worker-src 'self' blob:` is already present.
- Support for `'wasm-unsafe-eval'` per browser-compat-data: Chrome/Edge 97, Firefox 102, Safari 16. A caniuse summary said Safari 26.4. **Test it on a real iPhone.**
- KTX2 stays compressed on the GPU. The Khronos lamp example uses 96 MB of GPU memory as JPEG/PNG and 21 MB as KTX2 [V: https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md].
- Use ETC1S for colour and UASTC for normal and ORM maps.
- **Recommendation:** add `'wasm-unsafe-eval'`. It allows WASM only, not JS eval [V MDN]. Ship meshopt and KTX2 locally (about 615 KB of decoders), with quantization-only files as the safe fallback.

**P8. Electron (optional).**
- Moving from `loadFile` to a privileged `app://` scheme gives the app a real origin, so `fetch()` of chunks behaves as it does on the web [S: https://electronjs.org/docs/latest/api/protocol].
- `file:` can then be dropped from the CSP.

**P9. GPU memory budgets and context loss.**
- WebGL has no way to query video memory [V MDN].
- Self-chosen budgets [I, to be measured on devices]:
  - Phones: about 256 MB of textures plus geometry.
  - Laptops: 512 MB to 1 GB.
- Handle `webglcontextlost`/`restored` by rebuilding GPU resources from the cached files. iOS kills or loses the context unpredictably when it runs short [S].

**Targets and automated measurement** (all targets are chosen, not sourced)
- **Setup:** a headless Chrome harness (Playwright or Puppeteer; /usr/bin/google-chrome exists). Without a GPU, Chromium 139+ needs `--enable-unsafe-swiftshader` [V blink-dev]. SwiftShader timings only show regressions, not real frame rates.
- **Scripted run:** a walk, a drive and a flight across cell borders, plus round trips through the LA tunnel.
- **What to record:**
  - The rAF frame delta in a histogram, reporting p95, p99, the worst frame, and the count of frames over 33 ms.
  - Long-animation-frame (LoAF) and longtask observers. These only report frames of 50 ms or more [V MDN].
  - `renderer.info` counts after each unload.
  - `measureUserAgentSpecificMemory`, which needs COOP/COEP headers. Pages cannot send them, so serve the test locally.
- **Targets:**
  - No frame over 50 ms while streaming.
  - p99 under 33 ms on desktop.
  - Geometry, texture and program counts back at baseline after 5 LA round trips.
  - A second visit with the network off still loads.

## 3. Pitfalls

- `THREE.LOD` hard-swaps levels. Fading needs `alphaHash` plus an opacity ramp, which you write yourself [V].
- Without KHR_parallel_shader_compile (missing in Firefox), `compileAsync` resolves after one 10 ms poll and the stall still comes on first use [V source].
- `debug.checkShaderErrors` defaults to true and makes synchronous log calls. Turning it off in release builds probably helps [I, not measured].
- `createImageBitmap` takes decoding off the main thread, but the GPU upload still blocks; one report put a 5-megapixel upload at about 170 ms [S].
- Disposing an object that is still in the scene makes it re-upload, which causes stutter [S].
- An InstancedMesh whose instances move needs its bounding sphere recomputed, or it gets culled wrongly [V].
- Dithered fades cost extra overdraw on phones [S].
- `mergeGeometries` is in the bundle but not exposed on `window.THREE`. Add an import in js/three-global.mjs [V].
- GitHub Pages is gzip only, so pre-compressed `.br` files are not served [S]. meshopt output is designed to be gzipped afterwards [V].

## 4. Sources

- https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine
- https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition---hierarchical-level-of-detail-in-unreal-engine
- https://ck.uesp.net/wiki/UGridsToLoad
- https://gdcvault.com/browse/gdc-19/play/1026496
- https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Tremblay_Charles_Anatomy_of_a.pdf
- https://www.guerrilla-games.com/read/Streaming-the-World-of-Horizon-Zero-Dawn
- https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/
- https://x.com/despair/status/1120448811531427841
- https://docs.unity3d.com/6000.1/Documentation/Manual/class-LODGroup.html
- https://web.dev/articles/speed-script-loading
- https://web.dev/learn/performance/resource-hints
- https://web.dev/articles/service-worker-lifecycle
- https://web.dev/articles/storage-for-the-web
- https://webkit.org/?p=10218
- https://webkit.org/?p=14403
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- https://github.com/orgs/community/discussions/4444
- https://electronjs.org/docs/latest/api/protocol
- https://github.com/mdn/content/blob/main/files/en-us/web/http/reference/headers/content-security-policy/script-src/index.md
- https://github.com/zeux/meshoptimizer/blob/master/js/README.md
- https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Vendor/EXT_meshopt_compression/README.md
- https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md
- https://github.com/BinomialLLC/basis_universal/blob/master/README.md
- https://developer.chrome.com/blog/transferable-objects-lightning-fast
- https://developer.chrome.com/blog/use-scheduler-yield
- https://github.com/mdn/content/blob/main/files/en-us/web/api/performance_api/long_animation_frame_timing/index.md
- https://groups.google.com/a/chromium.org/g/blink-dev/c/yhFguWS_3pM
- https://discourse.threejs.org/t/a-forest-of-octahedral-impostors/85735

Files read or used:
- /home/user/kelo-bot-1/index.html
- /home/user/kelo-bot-1/js/vendor/three/three-global.js
- /home/user/kelo-bot-1/desktop/main.js
- /home/user/kelo-bot-1/capacitor.config.json
- /tmp/claude-0/-home-user-kelo-bot-1/11ef1b8d-4709-5592-8d3c-d96184b34ee6/scratchpad/dl/t/package (three@0.187.0)

**Still to verify:**
- The live GitHub Pages headers and whether brotli is served.
- `'wasm-unsafe-eval'` on iOS.
- Capacitor 8 scheme defaults.
- The real chunk sizes after splitting and minifying.