# Engine / technology recommendation (research, 2026-12-01)

Recommendation: STAY on three.js, adopt WebGPURenderer incrementally; ONE renderer for all platforms with per-platform quality tiers (Electron = WebGPU high tier; desktop web = WebGPU with WebGL2 fallback; phones = medium/low on whatever backend). No second native renderer for Windows (would double all visual work permanently).

Coordinator correction: the researcher read an outdated checkout; n8ao 2.1.0 IS used on main (package.json, js/look.js, js/three-global.mjs). Re-count renderer-coupled code on current main before planning.

Why not others (see sources in the research): Babylon.js (Apache-2.0) ~1.9 MB gzip global build, custom GLSL path needs unsafe-eval, full rewrite; PlayCanvas (MIT engine) build contains WASM loaders and new Function(), full rewrite; Godot web = WebGL2 only; Unity runtime proprietary (fails licence rule); Unreal pixel streaming needs GPU servers; Bevy WASM, WebGL2 default; all need 'wasm-unsafe-eval' and a full port of ~130 JS files. Needle Engine licence excluded; Filament stale.

Facts (verified in three@0.187.0 source): WebGPURenderer falls back to its WebGL2 backend; standard materials auto-convert to node materials; ShaderMaterial and onBeforeCompile do NOT carry over; EffectComposer is WebGL-only (TSL post nodes instead). Forum reports (search) show WebGPURenderer ~2x CPU per draw call vs WebGLRenderer up to r183, so gains need low draw counts (instancing/BatchedMesh) and compute.
WebGPU support: Chrome/Edge desktop since 113, Android 12+ since 121; Firefox Windows 141; Safari 26 on by default; Electron 44 = Chromium 152 (inferred on). WKWebView/Android WebView: not confirmed on devices.

First steps: (1) extend scripts/vendor-three.mjs to handle export const/function and emit three-webgpu-global.js; (2) a ?renderer=webgpu switch, Electron first, WebGL stays default; (3) port look.js post chain to TSL (bloom, tone mapping, GTAO, fog) → onBeforeCompile patches → ShaderMaterials; (4) cut draw calls (InstancedMesh/BatchedMesh, compute for scatter/culling); (5) asset compression via gltf-transform (KTX2/meshopt need 'wasm-unsafe-eval' or the uncompressed fallback) + compileAsync; (6) test on real hardware (Electron on Windows, iOS 26.4+ via Capacitor, Android WebView).
Add-ons worth adding: three-mesh-bvh (MIT) for raycasts/collision; gltf-transform (MIT) offline.
Risks: WebGPURenderer CPU cost per draw, TSL API churn, look.js maintained twice during the port, WebView WebGPU unconfirmed, nothing measured on Kelo-1 yet.
