Brief for Jeremiah: how large AAA open-world games stream their worlds, and what Kelo-1 can take from them.

## How this was researched, and its limits

- Every page fetch failed because the hosts are outside this session's network allowlist: guerrilla-games.com, adriancourreges.com, 80.lv, dev.epicgames.com, www.gamedeveloper.com and cgvr.informatik.uni-bremen.de all returned ENOTFOUND. Reading primary pages directly needs those hosts allowed in the session's network settings.
- So every fact below comes from web-search result summaries of the cited pages. I did not read the pages myself. Treat exact quotes and numbers as needing a check against the original before anyone relies on them.
- Labels used below:
  - **OFFICIAL**: an engine document, a developer's talk or slides, or a developer's own statement.
  - **SECONDARY**: press or community analysis.
  - **SPECULATION**: fan claims, or my own inference.

## 1. Spatial partitioning (cells and grids)

**Unreal World Partition (OFFICIAL)**
- The whole world is stored in one persistent level and split into streamable grid cells by a configurable runtime grid.
- Each grid has a Cell Size and a Loading Range. Example values shown in the docs: a 256 m cell with a 768 m loading range. The example config also lists CellSize=51200, which is centimetres, so 512 m.
- Epic says the defaults are tuned for Fortnite Battle Royale-sized islands.
- Sources: https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine and https://dev.epicgames.com/documentation/en-us/uefn/streaming-and-hlods-in-unreal-editor-for-fortnite

**Unreal streaming sources and priority (OFFICIAL, API docs)**
- Extra streaming sources can be added with a WorldPartitionStreamingSourceComponent. Each has a Priority.
- When a cell overlaps several sources, it takes the highest priority among them.
- Each source has a bBlockOnSlowLoading flag. When streaming falls behind, World Partition can block (wait) until the cells finish.
- A third-party CVar wiki says wp.Runtime.BlockOnSlowStreaming defaults to 1. That is SECONDARY.
- Sources: https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/FWorldPartitionStreamingSource , https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/EStreamingSourcePriority , https://indxzero.github.io/ue544cvarwiki/articles/wp.runtime.blockonslowstreaming

**Bethesda Creation Engine (community wiki of Bethesda's Creation Kit, near-OFFICIAL)**
- Exterior cells are 4096 units per side.
- uGridsToLoad is the size of the loaded square of cells around the player (default 5, so 5x5). The "diameter" reading comes from a Nexus forum post, SECONDARY.
- Interiors are separate CELL records outside the worldspace ("each interior cell is essentially its own universe"). They are reached through load doors, which show a loading screen.
- Sources: https://ck.uesp.net/wiki/Exterior_Cells , https://ck.uesp.net/wiki/UGridsToLoad , https://ck.uesp.net/wiki/Interior_Cells , https://en.uesp.net/wiki/Tes5Mod:Mod_File_Format/CELL , https://forums.nexusmods.com/topic/13000854-psa-ugridstoload-limits

**Insomniac, Sunset Overdrive (OFFICIAL talk, SECONDARY recap)**
- Elan Ruskin gave a GDC talk, "Streaming in Sunset Overdrive's Open World".
- A recap says the map was tiled into hexes, each with a known set of neighbouring regions loaded around it.
- Insomniac's engine already streamed in Ratchet & Clank and Fuse.
- Sources: https://gdcvault.com/play/1022268/contactUs , https://gamedeveloper.com/design/how-insomniac-squeezed-last-gen-tech-to-build-the-open-world-i-sunset-overdrive-i-

**Insomniac, Marvel's Spider-Man (OFFICIAL)**
- GDC 2019, "'Marvel's Spider-Man': A Technical Postmortem" (Ruskin): adapting streaming and rendering to fit New York on a Blu-ray.
- Insomniac's core technology director said that when you are downtown, not much of Midtown is in memory, and that the same architecture was reused for Ratchet & Clank: Rift Apart.
- A third-party summary says swing speed was over 20 m/s, with aggressive asset deduplication and procedural facades. That is SECONDARY and unverified against the slides.
- Sources: https://gdcvault.com/browse/gdc-19/play/1026496 , https://schedule2019.gdconf.com/session/marvels-spider-man-a-technical-postmortem/864429 , https://tech-branch.9999ch.com/en/article/legacy-877-2019e5b9b4e381aegdc-e3839ee383

**Ubisoft Dunia lineage (OFFICIAL Q&A, but about The Crew 2, not Far Cry)**
- The world is split into "areas", each split into "sectors". A limited number of sectors and areas is always loaded around the player.
- I found no public talk on Far Cry's own streaming. Remi Quenin, who worked on Far Cry's low-level streaming, gave GDC talks on the data pipeline instead.
- Sources: https://gamedeveloper.com/design/q-a-inside-the-tools-and-techniques-used-to-build-i-the-crew-2-i-s-open-world , https://gdconf.com/news/qa-remi-quenin-discusses-data-pipeline-farcry-5

**CD Projekt RED (OFFICIAL)**
- Witcher 3: the streaming system was rewritten after Witcher 2 so the world can be walked without loading screens. Umbra visibility data is streamed in "tomes": about 250 MB on disk for Novigrad and 45 to 80 MB resident at runtime.
- Cyberpunk 2077: a GDC 2024 slide deck describes a world streaming system that streams "sectors", with a job chain that starts once the camera position is known.
- Cyberpunk developers described "vertical" streaming. In a 2019 interview (reported via a press article, so SECONDARY) a producer said looking up can stream out what is below, and the reverse.
- Sources: https://www.gamewatcher.com/2014-10-04-the-witcher-3-s-use-of-umbra-3-engine-explained-in-gdc-presentation , https://media.gdcvault.com/gdc2024/Slides/GDC+slide+presentations/Tremblay_Charles_Anatomy_of_a.pdf , https://gdcvault.com/play/1028981/Building-Night-City-The-Technology , https://wccftech.com/cyberpunk-2077-to-feature-vertical-asset-streaming-to-maximize-visual-quality-of-the-game/ , https://gamingbolt.com/cyberpunk-2077-uses-an-overhauled-streaming-system

**Guerrilla Decima (OFFICIAL)**
- Jan-Jaap van Muijden's talk "Streaming the World of Horizon Zero Dawn" covers the asset pipeline, low- and high-level streaming, memory management and scheduling. I could not read the slides.
- The Decima visibility deck says objects load and unload on a background thread over several frames, and that an object cannot be drawn once its vertex and index data are streamed out.
- Horizon's vegetation is placed procedurally on the GPU at runtime from density maps and "ecotopes", so foliage is not stored per object: 500+ asset types, 100k+ objects, about 250 µs of GPU time on average (GDC 2017).
- Sources: https://www.guerrilla-games.com/read/Streaming-the-World-of-Horizon-Zero-Dawn , https://www.slideshare.net/guerrillagames/decima-engine-visibility-in-horizon-zero-dawn , https://www.guerrilla-games.com/media/News/Files/GDC2017_VanMuijden_GPUBasedProceduralPlacementInHorizonZeroDawn.pdf

**Rockstar RAGE (GTA V / RDR2)**
- No official technical talk on Rockstar's world streaming was found.
- Adrian Courrèges' frame analysis (SECONDARY, but careful) says GTA V streams models and textures as you move. Character switching jumps the camera across the map and suddenly overloads the streaming system; it is hidden by a zoom-out, move, zoom-in animation that "doesn't feel like a loading screen at all". He also says planes are too fast for the streaming system, so their speed was greatly reduced on purpose. Two caveats: that summary came from an earlier search, and the second search could not find the plane claim, so it needs checking against the PDF. He calls Rockstar's LOD best-in-class.
- Sources: https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/ , https://cgvr.informatik.uni-bremen.de/teaching/vr_literatur/GTA%20V%20-%20Graphics%20Study%20-%20Adrian%20Courreges.pdf

**Naughty Dog**
- No public streaming talk was found. What is documented is that Uncharted 4 used in-engine cutscenes so it never cuts to a loading or black screen (OFFICIAL statement in press).
- A GDC 2015 engine talk by Christian Gyrling was referenced, but I did not verify its contents.
- Source: https://gamerant.com/uncharted-4-game-size/

## 2. HLOD and impostors

**Unreal World Partition HLOD layer types (OFFICIAL)**
- **Instancing:** instanced meshes at the lowest LOD. Epic calls it ideal for impostor meshes such as trees.
- **Merged Mesh:** one proxy mesh, no simplification.
- **Simplified Mesh:** merged, then simplified.
- **Approximated Mesh:** a rebuilt approximation. Its settings were not described in the results.
- **Custom.**
- HLOD replaces cells that are not loaded. Each HLOD layer has its own cell size and loading range. The closest an HLOD is ever seen is the grid's loading range. HLODs exist to cut draw calls.
- Sources: https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition---hierarchical-level-of-detail-in-unreal-engine , https://dev.epicgames.com/documentation/unreal-engine/API/Runtime/Engine/EHLODLayerType

**Octahedral impostors**
- Ryan Brucks' Shaderbits article (2018) is the standard reference, by citation (SECONDARY). Epic ships an Impostor Baker plugin (OFFICIAL).
- three.js implementations exist on the official three.js forum (community).
- Sources: https://dev.epicgames.com/documentation/en-us/unreal-engine/impostor-baker-plugin-in-unreal-engine , https://discourse.threejs.org/t/octahedral-impostors-for-three-js/80318 , https://discourse.threejs.org/t/a-forest-of-octahedral-impostors/85735

## 3. LOD transitions (dither and cross-fade)

**Unity (OFFICIAL)**
- Cross-fading is usually done with screen-space dithering or transparency.
- URP offers Bayer, blue-noise or stencil dithering. The shader receives the fade factor in unity_LODFade.x, under the LOD_FADE_CROSSFADE keyword.
- Source: https://docs.unity3d.com/6000.1/Documentation/Manual/class-LODGroup.html , https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.1/api/UnityEngine.Rendering.Universal.LODCrossFadeDitheringType.html

**GTA V**
- Uses dithered LOD blending. Community explanation (SECONDARY): with deferred shading, dithering gives a fade without alpha blending and keeps depth.
- Source: https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study-part-2/

**Not verified:** Unreal's "Dithered LOD Transition" material option. My search returned no result for it.

## 4. Predictive prefetch, priority and cancellation

**Documented**
- Unreal streaming-source priority and block-on-slow-streaming (section 1).
- Cyberpunk's sector job chain keyed to the camera position.
- The camera-dependent vertical streaming the Cyberpunk developers described.

**Not found**
- Any official source on velocity or mission-intent prefetch, or explicit cancellation queues, at Rockstar, Insomniac or Guerrilla.
- A secondary summary claims Insomniac loads "ahead of camera trajectories". It is UNVERIFIED.

**Documented design-side mitigations**
- Speed caps: GTA V plane speed, from Courrèges, SECONDARY.
- Masking animations: the GTA V character switch.
- Guerrilla said flying in Horizon Forbidden West was almost cut because of PS4 limits (OFFICIAL statement, Develop:Brighton 2023). The articles do not say the limit was specifically streaming.
- Sources: https://gamingbolt.com/horizon-forbidden-wests-flying-was-almost-cut-due-to-ps4-limitations , https://gamespot.com/articles/horizon-forbidden-west-almost-cut-an-entire-game-mechanic-due-to-ps4/1100-6515918/

## 5. Memory budgets and eviction

**Documented**
- Insomniac: unload districts you are not in.
- Witcher 3: about 45 to 80 MB of Umbra data resident per region.
- Decima: streaming out vertex and index data makes the object undrawable.
- Bethesda: a fixed NxN cell window, with memory flushed on load doors. The flush claim is one Nexus forum post, SECONDARY.

**Not found:** specific eviction policies such as LRU, from any studio.

## 6. Interiors, fast travel and tunnel tricks

- **Spider-Man (OFFICIAL, Ruskin on X):** the Fisk Tower interior is larger than its exterior and too big to keep in memory alongside Manhattan, "so we use some careful camerawork to hide the swap." https://x.com/despair/status/1120448811531427841
- **Bethesda:** interiors are separate cells behind load doors (section 1).
- **GTA V character switch:** zoom-out, move, zoom-in masking (section 1).
- **Spider-Man 2 on PS5:** fast travel takes about 1.33 s by IGN's measurement (SECONDARY). Insomniac's Mike Fitzgerald said the hold-to-confirm prompt was for usability, not to hide loading (OFFICIAL, via press).
  - https://pushsquare.com/news/2023/10/marvels-spider-man-2-really-does-load-ridiculously-quickly-on-ps5
  - https://gameranx.com/updates/id/478783/article/marvels-spider-man-2-dev-clears-misconception-over-fast-travel/
- **Ratchet & Clank: Rift Apart:** rift transitions were presented as relying on the PS5 SSD (SECONDARY). https://automaton-media.com/articles/newsjp/20231017-268428/

## 7. Data layout (spatially packed bundles)

- **Documented:** Spider-Man's disc-size work (asset deduplication; the detail is SECONDARY). Decima's talk covers object formats, but I could not read the slides. The Witcher 3 per-region Umbra tomes.
- **Not found:** explicit public documentation of "pack each cell's assets contiguously". It is a common industry belief, but UNVERIFIED here.

## 8. GTA 6: official versus speculation

- **OFFICIAL:** a 30 fps console target was reported after a Take-Two earnings call (via PCGamesN, not checked against the call transcript). Nothing official on streaming tech was found. https://www.pcgamesn.com/grand-theft-auto-vi/gta-6-release-date-setting-map-characters-gameplay-trailers
- **SPECULATION:** the "rockstar-files.pages.dev" reports, which claim a RAGE grid of spatial cells, have unclear provenance. Patent coverage concerns NPC driving, interior furnishing and animation. Outlets themselves say any GTA 6 link is unconfirmed, and no streaming patent was found.
  - https://rockstar-files.pages.dev/reports/04_technical/0319_World_Streaming_Architecture.html
  - https://www.videogameschronicle.com/news/gta6-npc-improvements-patent/
  - https://wccftech.com/grand-theft-auto-vi-patents-revolutionize-open-world-forever/

## 9. What Kelo-1 could take from this (SPECULATION: my recommendations, not tested)

1. **Grid streaming.** Put the ~1 km valley on a uniform grid of about 128 to 256 m cells (a World Partition / uGridsToLoad-style window). One always-loaded low-detail proxy of the whole valley acts as the HLOD layer, so distant areas are never empty.
2. **HLOD per cell.** Each cell gets one merged, low-poly mesh with an atlased texture, shown when the cell is unloaded or far away. Trees and vegetation use instanced impostors (Unreal's "Instancing" HLOD idea, octahedral impostors in three.js). Consider deterministic procedural placement for vegetation (the Horizon approach) so it costs almost no download.
3. **Dithered cross-fade.** Use a screen-door dither in the material when swapping a cell's HLOD for full detail. This avoids sorting transparent objects; it is the Unity and GTA V approach.
4. **Priority queue.** Score each cell by distance plus the player's look and travel direction, scaled by speed. Allow at most one or two decode or upload jobs per frame, and drop queued cells that are no longer wanted (cancellation). For the airstrip and aircraft, cap speed or raise the HLOD range (the GTA V plane lesson).
5. **Interiors and LA.** Load building interiors behind doors or camera framing (the Fisk Tower and Bethesda approach). The LA tunnel is the masking volume, like the GTA V character switch: start the LA prefetch when the player heads toward the tunnel, and if it is not ready, slow the train rather than show a blocking load.
6. **Cell bundles.** Ship one file per cell, holding every asset that cell needs (Kelo-1's own LA map would be the same). Name files by content hash so they cache per version. Whether this suits gzip-only GitHub Pages, service-worker caching and CSP is a separate question; it was not part of this task and I did not verify it.


---

Jeremiah, here is the brief on three.js and WebGL2 techniques for streaming Kelo-1's world.

The strongest evidence comes from reading the three.js r187 code itself. I read the game's vendored copy (/home/user/kelo-bot-1/js/vendor/three/three-global.js, REVISION '187') and the three@0.187.0 npm package, which I extracted to /tmp/claude-0/-home-user-kelo-bot-1/11ef1b8d-4709-5592-8d3c-d96184b34ee6/scratchpad/dl/t/package. Browser support figures come from @mdn/browser-compat-data 8.1.11 via npm, extracted to /tmp/claude-0/-home-user-kelo-bot-1/11ef1b8d-4709-5592-8d3c-d96184b34ee6/scratchpad/dl/bcd/package/data.json.

Some sites were blocked from this session: threejs.org, developer.mozilla.org, caniuse.com, registry.khronos.org, discourse.threejs.org, donmccurdy.com and cdn.jsdelivr.net. For those sources I only saw search-result summaries, and I mark them "(search summary)" below. If you allow those hosts, they can be read in full.

## A. What the r187 code does (checked in source, line numbers refer to three-global.js)

**1. THREE.LOD**
- It switches levels with a hard on/off of visibility. There is no cross-fade or dither.
- `addLevel(object, distance=0, hysteresis=0)` is the signature.
- `update(camera)` uses camera distance divided by `camera.zoom`, and hysteresis shrinks the switch distance of a level that is already visible.
- Every level is a child object, so each one still costs scene-graph traversal.
- For smooth transitions, you can fade between the two levels with `Material.alphaHash`. It exists in r187 (line 7012). The fade is a custom step you would write: set `alphaHash = true`, ramp `opacity`, and briefly draw both levels.
- Other engines use dithered fades (search summaries):
  - Cesium for Unreal fades over 0.5 s by default: https://cesium.com/blog/2022/10/20/smoother-lod-transitions-in-cesium-for-unreal/
  - Unreal forum users report that dithered fades cost overdraw: https://forums.unrealengine.com/t/dithered-lod-transition-on-grass-drops-frame-rate/404938/3

**2. InstancedMesh**
- Frustum culling treats the whole set as one object. `Frustum.intersectsObject` uses `object.boundingSphere` (line 8813), which `computeBoundingSphere()` builds around all instances.
- If you move instances, recompute that sphere, or the set may be culled wrongly.
- Instances inside a visible set are not culled one by one. So split instances per chunk: one InstancedMesh per chunk and type.
- The add-on @three.ez/instanced-mesh adds a BVH, per-instance culling and LOD (third-party, search summary): https://discourse.threejs.org/t/three-ez-instancedmesh2-enhanced-instancedmesh-with-frustum-culling-fast-raycasting-bvh-sorting-visibility-management-lod-skinning-and-more/69344
- The game already uses `new THREE.InstancedMesh` (26 hits in 8 files).

**3. BatchedMesh**
- Constructor: `(maxInstanceCount, maxVertexCount, maxIndexCount = maxVertexCount*2, material)`.
- Methods present: addGeometry, addInstance, setGeometryAt, deleteGeometry, deleteInstance, optimize, setMatrixAt, setColorAt, setVisibleAt, setGeometryIdAt, setInstanceCount, setGeometrySize, setCustomSort, getBoundingSphereAt.
- `perObjectFrustumCulled` and `sortObjects` both default to true.
- Each frame it does a CPU loop over every instance: matrix fetch, sphere test, push to a list, then sort (`_updateDrawParameters`, line 9673). That cost grows with instance count.
- When WEBGL_multi_draw is missing, it falls back to one `renderer.render` call per instance, setting the uniform `_gl_DrawID` each time (line 31097). It still works, but the draw-call saving is gone.
- Firefox has no WEBGL_multi_draw. Chrome has it from 86, Safari and iOS from 15 (BCD).
- History: instancing inside BatchedMesh landed in PR #28404, assigned to the r165 milestone. It was reverted and re-landed in #28462: https://github.com/mrdoob/three.js/pull/28404
- r187 also ships `examples/jsm/utils/SceneOptimizer.js`, which converts a scene to BatchedMesh or instancing. Its own header calls it "experimental".

**4. Merging geometry**
- `BufferGeometryUtils.mergeGeometries` is compiled into the vendored bundle (line 33186). It is not exposed on `window.THREE`, because js/three-global.mjs does not import it.
- To use it, add an import in js/three-global.mjs and rebuild.

**5. Shader compile hitches: compileAsync**
- `compileAsync(scene, camera, targetScene)` first calls `compile()`, which creates and links every program at once on the main thread. It then polls `program.isReady()` every 10 ms.
- `isReady()` reads COMPLETION_STATUS_KHR only when KHR_parallel_shader_compile is present. Without it, `programReady` starts as true (line 25641).
- So without the extension, compileAsync just resolves after one 10 ms timeout, and the driver may still stall later on first use.
- Support (BCD): Chrome 76+, Safari 14.1+, iOS 14.5+; not in Firefox. A Mozilla bug tracks it: https://bugzilla.mozilla.org/show_bug.cgi?id=1736076 (search summary).
- `renderer.debug.checkShaderErrors` defaults to true (line 30656). On first use, `onFirstUse` then makes synchronous getProgramInfoLog and getShaderInfoLog calls.
  - Unverified inference: setting it to false in release builds avoids those blocking calls. I did not measure this.
- The game calls `renderer.compile` once (js/basements.js:871) and never calls compileAsync.

**6. Texture uploads**
- `renderer.initTexture(texture)` exists (line 32238). It uploads synchronously through `textures.setTexture2D`, or the cube, 3D and array variants. It returns nothing and has no async form.
- Use it to move an upload to a frame you choose, about one texture per frame, rather than to make it free.
- r187 also has `initRenderTarget`.

**7. GLTFLoader image decoding**
- GLTFLoader uses ImageBitmapLoader unless `createImageBitmap` is missing, or the browser is Safari before 17 or Firefox before 98 (line 35451). In those cases it uses TextureLoader.
- ImageBitmapLoader calls `createImageBitmap(blob, {..., colorSpaceConversion:'none'})` (line 17933).

**8. Time-slicing helper**
- r187 has an internal `yieldToMain()` (line 331). It calls `scheduler.yield()` when available and otherwise waits one requestAnimationFrame.
- It is in the exported namespace, but I did not check whether the vendored `window.THREE` exposes it.
- There is also `probeAsync(gl, sync, interval)`, which polls `clientWaitSync`.

**9. GLTFLoader compression extensions**
- `setDRACOLoader`, `setKTX2Loader` and `setMeshoptDecoder` exist.
- Loading a file that uses meshopt or KTX2 without the matching decoder set throws an error (lines 34825 and 34893).
- EXT_mesh_gpu_instancing is supported.
- DRACOLoader and KTX2Loader are not in the vendored bundle, which includes only OrbitControls, GLTFLoader, HDRLoader, Sky and the post-processing passes.

## B. Decoders against the game's CSP

I read the CSP in /home/user/kelo-bot-1/index.html.
- `script-src` has no `'wasm-unsafe-eval'`, so WebAssembly compilation is blocked.
- `worker-src 'self' blob:` already allows the blob-URL workers that all three decoders create (DRACOLoader line 430, KTX2Loader line 342, meshopt line 114).

| Decoder | Needs WASM? | Non-WASM fallback | Size in three@0.187.0 |
|---|---|---|---|
| meshopt (`meshopt_decoder.module.js`) | Yes. Without WebAssembly it reports `supported:false`; the README suggests a polyfill. It picks SIMD automatically. | None | 29 KB JS with the WASM embedded |
| Draco (`DRACOLoader`) | No | Yes: `setDecoderConfig({type:'js'})`, also used automatically when `typeof WebAssembly !== 'object'`. I found no eval or `new Function` in the JS files. | Pure JS: 719 KB, or 512 KB for the glTF build. WASM: 286 KB + 59 KB wrapper. |
| KTX2 / Basis (`KTX2Loader`) | Yes | None | 528 KB .wasm + 58 KB JS |

Sources for the meshopt row: https://github.com/zeux/meshoptimizer/blob/master/js/README.md. Draco's JS option is also described at https://github.com/google/draco/blob/main/javascript/example/README.md.

- **Recommended fix: add `'wasm-unsafe-eval'` to `script-src`.** BCD lists support in Chrome and Edge 97, Firefox 102, Safari and iOS 16, and Android WebView 97. That covers Electron (Chromium), the Android Capacitor WebView, and iOS 16+ WKWebView.
  - Inference, not tested: the iOS app's WKWebView follows Safari's version.
  - One conflict: a caniuse search summary showed Safari support only from 26.4. BCD says 16. Test on a real iPhone before relying on it.
- **meshopt fallback buffers:** EXT_meshopt_compression lets a file include uncompressed `"fallback": true` buffers, so a loader without the decoder can still read it. A placeholder buffer with no URI makes the extension required. The spec says decoding runs at about 1 GB/s with WASM SIMD and is meant to be combined with gzip, which suits GitHub Pages' gzip-only serving. Source: https://raw.githubusercontent.com/KhronosGroup/glTF/main/extensions/2.0/Vendor/EXT_meshopt_compression/README.md
- **WASM SIMD support (BCD):** Chrome 91, Firefox 89, Safari 16.4.
- **KTX2:**
  - `detectSupport(renderer)` is mandatory and checks ASTC, ETC2, S3TC and BPTC. S3TC is missing on Chrome Android, so phones get ETC2 or ASTC.
  - KTX2 textures stay compressed in GPU memory and upload less data. Sources (search summaries): https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md and https://www.donmccurdy.com/2024/02/11/web-texture-formats/
  - UASTC files can be larger on disk than ETC1S (search summary). Use ETC1S by default and UASTC only where quality needs it.

## C. Culling and terrain

- **Occlusion culling:**
  - WebGLRenderer has none. Search summaries of the three.js forum say occlusion queries exist only in WebGPURenderer: https://discourse.threejs.org/t/in-three-js-have-occlusion-culling/15076
  - Doing it by hand with WebGL2 `beginQuery` and ANY_SAMPLES_PASSED_CONSERVATIVE works in Chrome 56, Firefox 51 and Safari 15 (BCD).
  - Results arrive asynchronously, so they lag by a frame or more. You must draw a proxy box, because a hidden object produces no query result.
  - In this game, chunk-level frustum culling plus distance limits and fog are the cheaper wins. js/chunks.js already skips whole chunks through a custom `Layers.test`.
- **Terrain LOD:**
  - Geomipmapping (de Boer, 2000): fixed grid patches with mip-style detail levels; cracks between levels need stitching. https://www.flipcode.com/archives/Fast_Terrain_Rendering_Using_Geometrical_MipMapping.shtml
  - CDLOD (Strugar, JGT 14(4), 2009): a quadtree of regular grids, distance-based LOD, and vertex morphing in the shader that removes cracks and popping. https://github.com/CarsF/CDLOD (search summary; I did not read the paper's text).
  - For a valley about 1 km across, either works. With CDLOD, one shared grid geometry plus a heightmap texture sampled in the vertex shader keeps uploads small (inference).
- **Impostors and billboards:** a three.js forum demo with 200k trees used InstancedMesh2 with a BVH, a simplified mesh up to about 100 units, and octahedral impostors beyond. It is third-party and unreleased (search summary): https://discourse.threejs.org/t/a-forest-of-octahedral-impostors/85735

## D. Workers, decoding and scheduling (support from BCD)

- **Transferables:** moving an ArrayBuffer to or from a worker is zero-copy, and the sender's `byteLength` becomes 0. Pass `attribute.array.buffer` in the transfer list, then rebuild the BufferGeometry on the main thread. Source: https://developer.chrome.com/blog/transferable-objects-lightning-fast
  - For the game this means building chunk geometry (terrain, merged props) in a worker. A worker file from 'self' is allowed by the current CSP.
- **createImageBitmap:**
  - Support: Chrome 50, Firefox 42, Safari and iOS 15. `imageOrientation` and `colorSpaceConversion` options from Safari 15; `premultiplyAlpha` from Safari 17.
  - It moves image decoding off the critical path but does not reduce the GPU upload cost (three.js forum, search summary: https://discourse.threejs.org/t/imagebitmap-try-to-use-it-whenever-possible/78218).
  - A Chromium thread reports about 170 ms per texImage2D for 5-megapixel images (search summary): https://groups.google.com/a/chromium.org/g/chromium-dev/c/0j74Nd7i7IA
  - So limit uploads to roughly one texture, or a set number of MB, per frame, and use KTX2.
- **OffscreenCanvas:** Chrome 69, Firefox 105, Safari 16.4; WebGL2 in OffscreenCanvas needs Safari 17. Moving the whole renderer into a worker is possible (https://web.dev/articles/offscreen-canvas), but it is a big refactor for a global-script game that reads the DOM. I recommend workers for data, not for rendering.
- **requestIdleCallback:** Chrome 47, Firefox 55. Not in Safari or iOS (flag or preview only), so it is absent in the iOS Capacitor app.
- **scheduler.yield:** Chrome 129, Firefox 142. Not in Safari.
- **scheduler.postTask:** Chrome 94, Firefox 142. Not in Safari.
- Guidance on long tasks: https://developer.chrome.com/blog/use-scheduler-yield
- Recommended pattern (inference): a per-frame budget inside the existing requestAnimationFrame loop. For example, spend at most about 2–4 ms on streaming work per frame, using `performance.now()` checks, and yield with `scheduler.yield` if present, otherwise `setTimeout(0)` or `MessageChannel`. Do not depend on requestIdleCallback.

## E. Disposal and leaks

- Geometries, materials, textures and render targets each need `.dispose()`; removing an object from the scene does not free its GPU memory. Manual (search summary): https://threejs.org/manual/en/how-to-dispose-of-objects.html
- `renderer.info.memory` has `geometries` and `textures` (lines 24085–24086). `renderer.info.programs` lists the cached shader programs.
- Disposing an object that is still in the scene makes it re-upload on the next frame, which causes stutter (forum, search summary).
- The manual's FAQ notes some internal objects stay cached and are reused across scene rebuilds, so a flat count is not proof of a leak.
- Suggested check: log `info.memory` and the `info.programs` length after each chunk unload and after the LA tunnel unload, and confirm they return to their baseline.

## F. What this means for Kelo-1 (inference, nothing here was tested or measured)

1. Add `'wasm-unsafe-eval'` to `script-src` and ship meshopt (plus fallback buffers if you want maximum safety) and KTX2 decoders as local files. If WASM must stay off, the only choices are Draco's pure-JS decoder (about 0.5–0.7 MB, slower) and uncompressed GLB with gzip.
2. Keep one InstancedMesh per chunk and type, or a BatchedMesh per chunk, so culling works per chunk. Expect BatchedMesh to give no draw-call saving on Firefox.
3. Warm shaders with `compileAsync` behind the intro, and before the LA tunnel finishes, using a scene that holds one mesh of every material and light setup. Set `debug.checkShaderErrors = false` in release builds. Expect Firefox to still hitch.
4. Upload textures with `initTexture`, a small number per frame, while chunks enter range ahead of the player.
5. Build terrain and merged geometry in a worker with transferable buffers. Use a CDLOD or geomipmap grid for the valley, alphaHash fades for LOD swaps, and impostors for distant trees.
6. Use `renderer.info` as the leak check for chunk streaming and for the LA load and unload.

Nothing above has been run, profiled or measured in the game.


---

Jeremiah, here is the web delivery and caching brief for Kelo-1.

# Fast first load and caching on GitHub Pages: technical brief

## How this was researched (read this first)
- **Fetched:** web search results only. Full-page reads failed. `developer.mozilla.org` and `electronjs.org` do not resolve in this session's network, and `*.github.io` is blocked by the proxy (403). So I **could not measure live GitHub Pages headers** with curl. Each claim below comes from search-result extracts of the cited pages, not a full read of them.
- **To close the gaps:** allow those hosts in the session's network settings. Or run `curl -sI -H 'Accept-Encoding: br, gzip' https://jeremiahaguirre.github.io/kelo-bot-1/index.html` from any normal machine. That one command settles the cache-header and brotli questions.
- **Labels:** [V] = stated by the cited source (primary where noted). [S] = secondary, old, or my inference. [UNVERIFIED] = from memory, not confirmed this session.

## What the repo shows (read from files)
- `/home/user/kelo-bot-1/index.html` has a meta CSP: `default-src 'self' file:`, `worker-src 'self' blob:`, and script-src allowing cdn.tailwindcss.com, unpkg (phosphor icons) and cdn.jsdelivr.net.
  - It loads `https://cdn.tailwindcss.com/3.4.17` and unpkg phosphor at lines 11 and 13. These are **cross-origin, render-blocking scripts**. They work against "play in seconds" and against offline use: a service worker can only precache them as opaque/CORS responses.
- Script tags are classic, in order: `three-global.js` is 1.43 MB unminified on disk, followed by many `./js/*.js`.
- `/home/user/kelo-bot-1/desktop/main.js:199` uses `win.loadFile(...)`, so Electron runs on file://. It has `sandbox: true` and `contextIsolation: true`. Electron is 44.11.2.
- `/home/user/kelo-bot-1/capacitor.config.json`:
  - Capacitor is 8.6.0.
  - `ios.limitsNavigationsToAppBoundDomains: false`.
  - No `server.iosScheme` or `androidScheme` is set.
- `assets/` is 23 MB.

## 1. GitHub Pages HTTP behaviour
- **Cache-Control:** [S] Pages sends `Cache-Control: max-age=600` on all content, and you cannot change it. A GitHub support answer quoted on Stack Exchange says so, and a 2013 Stack Overflow report says the same.
  - https://backiee.wasmer.app/http_webapps_stackexchange_com/questions/119286/caching-assets-in-website-served-from-github-pages
  - https://kiwix.lema.org/stackoverflow.com_en_all_2023-11/a/15122268
- **ETag and Last-Modified:** [S] Pages sends both. Third-party source only: https://www.jquery.app/tools/cache-control-header-builder/
  - Consequence (inference from standard HTTP semantics): after 10 minutes, each file costs a conditional request that returns 304.
  - So **content-hashed filenames do NOT give immutable caching on Pages**, because you cannot add `immutable` or a long max-age. A service worker is the only way to get "second visit instant, offline" on Pages.
- **No custom headers.** [S] https://github.com/orgs/community/discussions/4444 and https://discourse.gohugo.io/t/is-it-possible-to-add-custom-http-header-in-hugo-using-github-pages/32182
  - This also means **no CSP header and no COOP/COEP**, so no SharedArrayBuffer [inference].
- **Compression is gzip only.** Brotli is not confirmed. [S]
  - https://1010.gitlab.io/posts/brotli-gzip-gitlab-pages (2023) says Pages gzips by default and has no brotli.
  - An older Fastly doc said brotli requests were normalised to gzip, but current Fastly docs support brotli: https://www.fastly.com/documentation/guides/concepts/compression/
  - Status on Pages today: UNVERIFIED (needs the curl above).
  - Pre-compressed `.br` files will not be negotiated on Pages [S].
- **Limits.** [V] https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
  - 1 GB published site.
  - 100 GB/month soft bandwidth limit.
  - 10-minute deploy timeout.
  - Rate limits may apply.
  - 10 builds/hour soft limit, which does not apply when publishing with a custom Actions workflow.

## 2. Code splitting with classic global scripts (no modules)
- **Ordered dynamic loading.** [V] web.dev, https://web.dev/articles/speed-script-loading: scripts created by script are async by default and run as soon as they download. Set `s.async = false` before appending: they download in parallel but run in insertion order.
  - Spec background: https://wiki.whatwg.org/wiki/Dynamic_Script_Execution_Order
- **Suggested pattern** [inference]:
  - The build script emits a boot bundle plus chunks, e.g. `core.<hash>.js`, `world-home.<hash>.js`, `la.<hash>.js`, and a `manifest.json` listing chunks with hashes and sizes.
  - A tiny inline-free loader (`boot.js`, CSP 'self') reads the manifest and injects chunks with `async=false`.
  - It loads the LA chunk only when the player approaches the tunnel.
- **This works under the current CSP.** No eval is needed, because injected `<script src>` from 'self' is allowed [inference from CSP script-src semantics].
- **Resource hints** [V]:
  - Preload is mandatory, early, and caches the response for later use. Use it sparingly, and `as` must match the resource type: https://web.dev/preload-critical-assets/ and https://web.dev/learn/performance/resource-hints
  - `fetchpriority` is progressive enhancement: https://web.dev/articles/fetch-priority
  - Prefetch is low priority and meant for likely future navigations: https://web.dev/learn/performance/resource-hints
  - `modulepreload` only applies to ES modules, so it does not apply to global scripts [inference].
  - Recommendation: `<link rel=preload as=script>` for the first 1–2 chunks. For LA, warm the service worker cache in the background rather than use prefetch.

## 3. Service worker (the core of "second visit instant/offline")
- **Lifecycle** [V]:
  - A new worker waits until no clients use the old one.
  - `skipWaiting()` forces activation, and `clients.claim()` controls already-open pages.
  - The first page load is not controlled by the worker.
  - Sources: https://web.dev/articles/service-worker-lifecycle and https://developer.mozilla.org/docs/Web/API/ServiceWorkerGlobalScope/skipWaiting
- **Recommended flow** [inference, standard pattern]:
  - Precache cache named `kelo-v<build>` holding the shell and the home-valley chunks and assets, listed by URL plus revision hash from the build manifest.
  - Runtime cache holding the LA assets, cache-first.
  - On `activate`, delete caches not in the expected list.
  - Show an "update ready, reload" prompt instead of an unconditional `skipWaiting`, so a running game never mixes versions.
- **Workbox without a bundler** [V]:
  - `workbox-sw` can be loaded via `importScripts`, from a CDN or from local copied files: https://developer.chrome.com/docs/workbox/using-workbox-without-precaching
  - Precache manifests come from `workbox-cli`/`workbox-build`, using `injectManifest` with `self.__WB_MANIFEST` or `generateSW`: https://developer.chrome.com/docs/workbox/the-ways-of-workbox
  - Alternative [inference]: the existing build script already knows every file and hash, so a ~60-line hand-written SW that reads that list avoids a dependency.
  - If you use Workbox, self-host it. Do not use the CDN, so CSP stays 'self' and offline works.
- **CSP and the service worker** [V]:
  - The page's meta CSP does not apply to the SW script. Service workers and dedicated workers are governed by the CSP in their own response headers, which Pages cannot set.
    - https://searchfox.org/firefox-main/source/testing/web-platform/tests/content-security-policy/inside-worker/serviceworker-script-src.https.sub.html
    - https://codereview.chromium.org/714833002
    - https://groups.google.com/a/chromium.org/g/blink-dev/c/sH75Nkx_OZ0
  - So on Pages the SW runs without CSP. Keep its code minimal and same-origin.
  - `worker-src` covers Worker, SharedWorker and ServiceWorker: https://developer.mozilla.org/docs/Web/HTTP/Headers/Content-Security-Policy/worker-src
  - The current `worker-src 'self' blob:` already permits registering `./sw.js` [inference].

## 4. Storage quota and eviction
- **Quota is per origin**, and eviction is LRU by origin [V/S]: https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- **Safari 17+ (and WebKit apps on iOS/iPadOS 17, macOS Sonoma)** [V, primary, https://webkit.org/?p=14403]:
  - Origin quota is up to 60% of disk for browser apps and up to 15% for other apps (i.e. WKWebView apps such as Capacitor iOS).
  - Cross-origin frames get 10% of that.
  - Eviction is whole-origin, LRU.
  - An origin may be excluded from eviction if it has an active page or is in persistent mode.
- **Chrome and Firefox:**
  - [UNVERIFIED] Chrome's pool is around 60% of disk per origin.
  - [V] Storage is "best effort" (browser may clear it) vs "persistent": https://web.dev/articles/storage-for-the-web
  - Call `navigator.storage.persist()` after first play and `navigator.storage.estimate()` before downloading LA.
  - [S] persist is supported from Chrome 55 and Safari 15.2, per an MDN compat snippet.
- **Safari ITP 7-day cap** [V, primary, https://webkit.org/?p=10218]:
  - Deletes all script-writable storage (IndexedDB, localStorage, SW registrations) after 7 days of Safari use with no user interaction on the site.
  - Home-screen web apps are exempt for their first-party domain: https://webkit.org/blog/11338/cname-cloaking-and-web-privacy/
  - So iPhone web players lose the offline cache after a week away. Treat the cache as best-effort and re-download quietly.
- **Cache API vs IndexedDB** [inference]: both count against the same origin quota. Use the Cache API for files keyed by URL, and IndexedDB only for saves and generated data.

## 5. Electron (Windows app)
- **Current state:** the app uses `loadFile`, so it runs on file://. Service workers over file:// are not a supported path. An Electron maintainer called the old file:// SW handling "hacks" [S]: https://github.com/electron/electron/pull/36606
- **To share one code path with web, use a privileged custom scheme** [V, docs via search extracts]:
  - Call `protocol.registerSchemesAsPrivileged([{scheme:'app', privileges:{standard:true, secure:true, supportFetchAPI:true, allowServiceWorkers:true}}])` before `ready`.
  - Serve files with `protocol.handle('app', req => net.fetch(pathToFileURL(...)))`.
  - `allowServiceWorkers` and `supportFetchAPI` both default to false.
  - The handler must be registered on the window's session if a custom partition is used.
  - Sources: https://electronjs.org/docs/latest/api/protocol and https://electronjs.org/docs/latest/api/structures/custom-scheme
- **But the Electron app does not need a SW at all** [inference]: files are already local on disk. Recommendation: skip SW registration when `location.protocol` is not `https:`. Optionally move to `app://` anyway, for a proper origin, so `fetch()` of local chunks works and CSP `'self'` is meaningful.
- **Meta CSP still applies to the Electron page.** It currently includes `file:`, which can be dropped after the switch to `app://`.

## 6. Capacitor (Android and iOS)
- **The app bundles its files, so no service worker is needed for offline** [inference]. Recommendation: do not register the SW inside Capacitor. Detect `window.Capacitor?.isNativePlatform()`.
- **iOS WKWebView** [S, Apple forums and WebKit bugs]:
  - Service workers work only with App-Bound Domains: `WKAppBoundDomains` in Info.plist plus `limitsNavigationsToAppBoundDomains` true.
  - Capacitor's `capacitor://` scheme prevents SW use for offline content.
  - Max 3 service workers was reported in 2021.
  - Sources: https://bugs.webkit.org/show_bug.cgi?id=206741, https://developer.apple.com/forums/thread/781744, https://bugs.webkit.org/show_bug.cgi?id=227589, https://webkit.org/?p=10882
  - The repo has `limitsNavigationsToAppBoundDomains: false`, so **SW is unavailable on iOS as configured**. That is fine if the SW is skipped there.
  - The WKWebView origin quota is 15% of disk (section 4).
- **Android WebView** [S]:
  - `ServiceWorkerController`/`ServiceWorkerControllerCompat` (API 24+) exists: https://developer.android.com/reference/androidx/webkit/ServiceWorkerControllerCompat
  - Capacitor users report SW registration failures on localhost that need `shouldInterceptRequest` workarounds: https://coderapp.vercel.app/answer/78821494
- **Scheme defaults** [S]: https://capacitorjs.com/docs/v5/config and https://capacitorjs.com/docs/v6/config
  - iOS defaults to `capacitor://localhost`, Android to `http(s)://localhost`.
  - [UNVERIFIED] Capacitor 6+ defaults `androidScheme` to `https`. Check against the v8 docs.

## 7. CSP for WASM decoders (Draco, Basis/KTX2, meshopt) and workers
- **`'wasm-unsafe-eval'`** in script-src permits WebAssembly compile and instantiate only. It does not permit JS eval or new Function. Plain `'unsafe-eval'` permits both [S]: https://www.nutrient.io/guides/web/troubleshooting/content-security-policy/ and the CSP3 spec https://www.w3.org/TR/CSP/
- **Fallback chain:** `worker-src` falls back to `child-src`, then `script-src`, then `default-src` [V, W3C CSP3]: https://www.w3.org/TR/CSP/
- **three.js decoders spawn workers from blob: URLs** [UNVERIFIED for r187 specifically]. That needs `worker-src blob:`, which the current CSP already has. WASM inside those workers needs `'wasm-unsafe-eval'`.
  - Workers are governed by their own response CSP (section 3).
  - Whether a blob: worker inherits the creator's policy is not confirmed in the sources found.
  - Chromium has WPTs that test the wasm-eval check inside workers: https://chromium.googlesource.com/external/w3c/web-platform-tests/+/refs/heads/chromium-export-cl-3152118%5E%21/
  - Test on each target.
- **No-WASM option:** meshopt has a JS fallback decoder [UNVERIFIED], which avoids changing the CSP.
- **Minimal change if WASM is adopted:** add `'wasm-unsafe-eval'` to script-src. Keep `worker-src 'self' blob:`.

## 8. Concrete plan for Kelo-1 (inference, built on the facts above)
1. **Self-host Tailwind output and the phosphor icons.** Build Tailwind CSS at build time and drop the CDN scripts. This removes two cross-origin blocking scripts and gives full offline. It is the single largest first-load and offline win visible in the repo.
2. **Minify and split the 3 MB bundle.** The build script emits `boot.js` (loader plus manifest), `core.<hash>.js` (three plus engine) and `home.<hash>.js`, which are needed to play. It also emits `la.<hash>.js` plus LA assets, loaded on approaching the tunnel. Gzip on Pages helps transfer size, but parse and compile time still scale with JS size.
3. **Content-hashed names plus a build manifest.** On Pages the hashes do not extend HTTP caching beyond the fixed 10-minute max-age (section 1). They make SW cache versioning and atomic updates correct.
4. **Add `sw.js`, web (https) only:**
   - Precache shell plus home on install, in the background after the game starts, so it does not delay first play.
   - Cache-first for hashed files.
   - Network-first for `index.html` and `manifest.json`.
   - Runtime-cache LA.
   - On `activate`, delete old versions.
   - Prompt to reload on update.
   - Call `persist()` after first session.
5. **Preload** core and home chunks with `<link rel=preload as=script>`. Warm the LA cache via the SW during idle time once the home valley is running.
6. **Electron:** optionally switch `loadFile` to a privileged `app://` scheme. Skip the SW there.
7. **Capacitor:** skip the SW, since files are bundled.
8. **Remaining measurements:**
   - Real Pages headers and br/gzip.
   - Actual chunk sizes after minify and gzip.
   - SW behaviour on iOS Safari (7-day cap) and Android Chrome.
   - WASM decoders under the CSP in all three shells.

## Unverified or open items
- Live GitHub Pages headers and brotli status. Not measured: proxy blocked.
- Chrome's per-origin quota figure.
- Capacitor 8 scheme defaults.
- Whether three r187 decoders use blob: workers.
- blob: worker CSP inheritance.
- Current behaviour of the iOS App-Bound Domains SW limit.

---

TECHNICAL BRIEF (for Jeremiah): asset formats, budgets and measurement for streaming Kelo-1 on the web

Scope and method: I read primary sources. MDN pages came from the mdn/content GitHub source, because developer.mozilla.org and threejs.org did not resolve in this session. To get round that, I read the three.js 0.187.0 npm package directly (it was in the scratchpad, at /tmp/claude-0/-home-user-kelo-bot-1/11ef1b8d-4709-5592-8d3c-d96184b34ee6/scratchpad/dl/t/package). Each finding is tagged VERIFIED (I read it in the source or a primary document, cited) or UNVERIFIED (forum posts, inference, or something I did not test). I did not run any benchmark.

== 0. THE BLOCKER: our CSP currently prevents every WASM decoder (VERIFIED) ==
- The CSP meta tag in /home/user/kelo-bot-1/index.html line 8 has script-src with no 'wasm-unsafe-eval'. Its worker-src is 'self' blob:.
- MDN says: "If a page has a CSP header and 'wasm-unsafe-eval' isn't specified in the script-src directive, WebAssembly is blocked from loading and executing on the page." It also says 'wasm-unsafe-eval' is "a much safer alternative to 'unsafe-eval', since it does not enable general evaluation of JavaScript." Sources: https://github.com/mdn/content/blob/main/files/en-us/web/http/reference/headers/content-security-policy/script-src/index.md and .../content-security-policy/index.md
- Moving decoding into a worker does not get round this. MDN: a worker whose URL is blob: or data: "does inherit the content security policy of the document or worker that created it" (same CSP page, section "CSP in workers"). In r187, KTX2Loader (line 342) and DRACOLoader (line 430) both create their workers from blob: URLs, so they inherit the page CSP.
- Fix: add 'wasm-unsafe-eval' to script-src. This is a meta-tag change, so it works on GitHub Pages without custom headers. It does not enable JS eval. Which browser versions honour the keyword in a meta CSP: UNVERIFIED (not tested).

== 1. Textures: KTX2/Basis vs WebP/AVIF ==
GPU memory:
- VERIFIED: JPEG, PNG and WebP are fully decompressed in GPU memory; KTX2 "stays compressed on the GPU". The Khronos example lamp is 13 MB as JPG/PNG but 96 MB in GPU memory. As KTX2 it is 10 MB on disk and 21 MB in GPU memory (22% of the GPU size). Source: https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md
- VERIFIED target sizes: ASTC 4x4 and UASTC are 8 bpp, versus 32 bpp for uncompressed RGBA8. ETC1S is about 0.3-3 bpp on disk. ETC1S and UASTC can be transcoded to ASTC, BC1-5, BC7, ETC1/ETC2 and PVRTC. Source: https://github.com/BinomialLLC/basis_universal/blob/master/README.md
- VERIFIED: mipmaps add about 33% memory for square textures. Some drivers allocate the full mip chain regardless, so use texStorage. Source: https://github.com/mdn/content/blob/main/files/en-us/web/api/webgl_api/webgl_best_practices/index.md
- My arithmetic from those figures (not measured): a 2048² RGBA8 texture with mips is about 22 MB. As ASTC/BC7 (8 bpp) it is about 5.6 MB; as BC1/ETC1 (4 bpp) about 2.8 MB.

Which codec for which texture:
- VERIFIED (Khronos guide): ETC1S for base colour and emissive, where small files matter. UASTC for normal maps and ORM/packed textures. UASTC with RDO plus Zstd shrinks the files.
- The glTF-Transform commands `uastc` (--rdo, --zstd) and `etc1s` exist. Sources: https://github.com/donmccurdy/glTF-Transform/blob/main/packages/cli/README.md and packages/cli/src/cli.ts

Transcoder (VERIFIED from the r187 package):
- examples/jsm/libs/basis contains basis_transcoder.js (57.5 KB), described as a "JavaScript wrapper for the WebAssembly transcoder", and basis_transcoder.wasm (527 KB). It runs in a worker pool, and `detectSupport(renderer)` picks the target format.
- No pure-JS Basis transcoder exists in three.js or in the official repo, and my search found no maintained one. The official builds are WASM: https://github.com/BinomialLLC/basis_universal/blob/master/README.md and https://github.com/lexaknyazev/Basis-Universal-Transcoders
- Transcode cost: the Basis README calls ETC1S "slightly faster transcoding ... vs. libjpeg". I found no per-device millisecond figures; that would need measuring (UNVERIFIED).

WASM-free path (VERIFIED in r187 KTX2Loader.js, lines 499-504 and 1131-1147):
- If a KTX2 file's vkFormat is not UNDEFINED (raw BC7, ASTC or ETC2 blocks rather than Basis), the loader skips the transcoder and calls createRawTexture().
- If that raw file is Zstd-supercompressed, it loads ZSTDDecoder (zstddec.module.js), which uses WebAssembly.
- So uncompressed raw KTX2 needs no WASM, but you would have to ship one file per GPU family (BC for desktop, ASTC/ETC2 for phones), which costs more storage and bandwidth. MDN: S3TC on desktop, ETC on mobile, ASTC newer.

WebP/AVIF:
- Smallest download, but full RGBA8 in GPU memory (Khronos guide).
- glTF-Transform has `webp` and `avif` commands (cli.ts). Decoding is done by the browser, so no WASM is needed.
- UNVERIFIED (forum and bug-tracker reports): createImageBitmap/ImageBitmapLoader moves decoding off the main thread in Chrome when given a Blob, but texImage2D upload still blocks the main thread, and Firefox has reported main-thread decode. https://github.com/mrdoob/three.js/issues/28101 and https://bugzilla.mozilla.org/show_bug.cgi?id=1969390
- Recommendation (my inference): KTX2 for the world and terrain textures, which make up the bulk of VRAM. WebP only for UI images.

== 2. Geometry ==
meshopt (EXT_ and KHR_meshopt_compression), VERIFIED:
- The decoder is WASM only (meshopt_decoder.module.js, 29 KB in r187, calls WebAssembly.instantiate). The README says to use a polyfill on browsers without WASM.
- Fallback option: gltfpack `-cf`, or EXT_meshopt "fallback" buffers, which store uncompressed copies that only browsers without WebAssembly load.
- Speed: about 1 GB/s (extension spec); 1-3 GB/s with SIMD (README). Output is designed to gzip further, which fits GitHub Pages because it only serves gzip.
- Async decoding in workers via useWorkers() and decodeGltfBufferAsync.
- Encoder gotcha: the JS encoder's default vertex encoding is KHR-compatible, not EXT-compatible. Use encodeGltfBuffer (v0) to produce EXT.
- Sources: https://github.com/zeux/meshoptimizer/blob/master/js/README.md, https://github.com/zeux/meshoptimizer/blob/master/gltf/README.md, https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Vendor/EXT_meshopt_compression/README.md

Draco, VERIFIED from the r187 package:
- A pure-JS (Emscripten) decoder ships alongside the WASM one. draco/gltf/draco_decoder.js is 512 KB; the WASM build is 192 KB plus a 58 KB wrapper.
- DRACOLoader picks the JS decoder when WebAssembly is absent or when decoderConfig.type === 'js'. I grep'd draco_decoder.js for eval( and new Function and found neither. I did not test it under our CSP.
- The JS decoder is slower than WASM (my inference, not measured). Draco compresses geometry only; meshopt also covers animation and morph targets (glTF-Transform README).

Lowest-risk option without WASM:
- `gltf-transform quantize` (KHR_mesh_quantization) needs no decoder at all, plus gzip on top. The command exists in cli.ts.
- Whether three.js r187 GLTFLoader supports KHR_mesh_quantization: UNVERIFIED (not checked).

Packing:
- glTF-Transform `optimize` runs dedup, prune, weld, simplify, compress and texture compression in one pass. Separate commands also exist: `partition`, `join`, `instance`, `resize`, `meshopt`, `draco`, `uastc`, `etc1s`, `webp`, `avif`, `gzip` (cli.ts).
- `partition`, which splits buffers per mesh, can help build per-chunk streaming files (my inference).

== 3. Mip streaming and progressive textures on WebGL2 ==
- VERIFIED: three r187 has renderer.initTexture(texture). Its doc says it is "Useful for preloading a texture rather than waiting until first render (which can cause noticeable lags due to decode and GPU upload overhead)". Use it to upload behind a loading budget.
- VERIFIED: renderer.compileAsync uses KHR_parallel_shader_compile (WebGLRenderer.js lines 1510-1559).
- VERIFIED: r187 sets TEXTURE_MAX_LEVEL from mipmaps.length and supports partial texture uploads through texture.updateRanges (WebGLTextures.js).
- VERIFIED: MDN recommends texStorage plus texSubImage.
- I found nothing built into three.js for mip-tail-first streaming. Workable patterns (inference):
  (a) Load a small low-mip KTX2 first and swap in the full texture when it arrives.
  (b) Spread uploads across frames with a per-frame upload-byte budget.
- Library option: @needle-tools/gltf-progressive loads mesh and texture LODs on demand based on screen density. It needs assets preprocessed with LOD data, and its latest version (4.0.0-alpha.1, targeting three r183) is alpha. These claims come from the vendor. https://www.npmjs.com/package/@needle-tools/gltf-progressive, https://engine.needle.tools/docs/how-to-guides/optimization/progressive-loading-and-lods

== 4. Memory budgets and context loss ==
- VERIFIED (MDN best practices): "WebGL doesn't offer APIs to query the maximum amount of video memory". Handle webglcontextlost, which "can be emitted when the GPU runs out of memory". The only errors a well-formed page produces are OUT_OF_MEMORY and CONTEXT_LOST_WEBGL. Call getError sparingly, because it forces a GPU round-trip. Depth and stencil buffers round up to 32 bpp.
- I found no official per-browser VRAM budget from Chrome or Apple. Treat any budget as something we choose and test, not a documented limit.
- UNVERIFIED (Apple forums, WebKit bugs): the iOS Safari limit "is not a set number" and depends on device RAM and system load. Texture-heavy pages get killed and reloaded, or lose the context. Safari has a separate total canvas memory cap. Backgrounding the tab can lose the context. https://developer.apple.com/forums/thread/741624, https://bugs.webkit.org/show_bug.cgi?id=261685, https://discourse.threejs.org/t/texture-is-causing-loss-of-context-in-ipados-ios-17-5-1-when-using-react-three-fiber/68643
- UNVERIFIED (Chromium graphics-dev): Chromium caps the number of active WebGL contexts and the back-buffer size. https://groups.google.com/a/chromium.org/g/graphics-dev/c/fmNedEEAYpA
- Suggested self-imposed budgets, which are my speculation and need measuring on real devices: phone about 256 MB of textures plus geometry; laptop/desktop about 512 MB-1 GB. Implement contextlost/contextrestored handling that rebuilds GPU resources from the cached files.

== 5. Measuring hitches and memory in automated headless Chromium ==
Hitches:
- VERIFIED: PerformanceObserver type 'longtask' reports main-thread tasks of 50 ms or more. MDN marks it experimental and non-standard. https://github.com/mdn/content/blob/main/files/en-us/web/api/performancelongtasktiming/index.md
- VERIFIED: 'long-animation-frame' (LoAF) reports frames over 50 ms, with blockingDuration, renderStart, styleAndLayoutStart and per-script attribution (main thread only, not workers). https://github.com/mdn/content/blob/main/files/en-us/web/api/performance_api/long_animation_frame_timing/index.md
- Both have a 50 ms floor, so 20-50 ms game hitches need our own measurement: record the rAF delta every frame into a histogram (for example 0-8/8-16/16-33/33-50/50-100/100+ ms buckets), and report p50/p95/p99, the worst frame, and the count over 33 ms during a scripted walk and drive across chunk borders and through the LA tunnel. This is my recommendation, not a sourced standard.

Memory:
- VERIFIED: performance.memory is deprecated, non-standard, Chromium-only and "unreliable"; fields are jsHeapSizeLimit, totalJSHeapSize, usedJSHeapSize. https://github.com/mdn/content/blob/main/files/en-us/web/api/performance/memory/index.md
- VERIFIED: performance.measureUserAgentSpecificMemory() covers iframes and workers but needs a secure context and crossOriginIsolated (COOP same-origin plus COEP require-corp or credentialless). GitHub Pages cannot send those headers, so use it only in the test harness, served locally with those headers. https://github.com/mdn/content/blob/main/files/en-us/web/api/performance/measureuseragentspecificmemory/index.md and .../window/crossoriginisolated/index.md
- VERIFIED: three r187 WebGLInfo exposes memory.geometries, memory.textures and programs. These are counts, not bytes, so a VRAM byte estimate has to be computed ourselves from texture format and size.
- UNVERIFIED: Chrome's --enable-precise-memory-info flag (I did not check it).

Headless GPU setup:
- VERIFIED (blink-dev Intent to Remove, chromedp commit): automatic SwiftShader fallback for WebGL is deprecated. Without a GPU, Chromium 139+ needs --enable-unsafe-swiftshader or WebGL context creation fails. https://groups.google.com/a/chromium.org/g/blink-dev/c/yhFguWS_3pM, https://chromium.googlesource.com/external/github.com/chromedp/chromedp/+/refs/tags/v0.14.1
- SwiftShader timings are CPU-rendered and not representative of real GPU frame times. Use them for regression and relative comparison: long-task counts, decode/upload times, heap growth, and leaks across repeated tunnel trips. (Inference.)

Local environment (VERIFIED): /usr/bin/google-chrome exists. package.json has no Playwright or Puppeteer dependency. js/scene.js already references one of the measurement APIs (grep hit only; not inspected).

== 6. Recommended stack (inference from the above, needs measuring) ==
1. Add 'wasm-unsafe-eval' to script-src in index.html. Check the Electron and Capacitor CSP and WASM support; I have not verified them.
2. Textures: KTX2 with ETC1S for colour and UASTC+RDO+Zstd for normals/ORM, via glTF-Transform. Send the basis_transcoder.js and .wasm files (about 585 KB) to the device cache on first visit with the versioned files.
3. Geometry: meshopt (EXT, or KHR on r187 if supported; not checked) plus gzip. Draco JS or KHR_mesh_quantization as the fallback where WASM is absent.
4. Spread uploads: renderer.initTexture and compileAsync, with a per-frame upload budget.
5. Handle contextlost/contextrestored.
6. Automated headless Chromium run that collects LoAF, a rAF frame-time histogram, renderer.info and measureUserAgentSpecificMemory (on a local server with COOP/COEP).