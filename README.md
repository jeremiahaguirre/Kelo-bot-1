# Black block: repro and fix proof (fix/std-black-block)

View: winter, frozen lake, 16:37, Medium graphics (bloom, AO and water SSR on), camera (-30, 20, 30) looking into the low sun (heading 300°, pitch -6°). SwiftShader, 1280x800.

| Build | Guard | Black fraction of the frame |
|---|---|---|
| main 5450ce9 | as written (isnan/isinf) | 0 |
| main 5450ce9 | NaN check removed, as ANGLE/D3D may compile isnan away | 1.0 (whole frame) |
| fix 906abd5 | bit test (floatBitsToUint) | 0 |
| fix 906abd5 | NaN check removed (control) | 1.0 |

At heading 330° every variant stayed 0.

Shots: shots/. Logs and rigs: logs/.

Not explained: a 40-frame run (logs/tl2-main.log) with the stripped guard at the same view had 0 black frames, and the per-pass and NaN/inf counts at this view were 0 in later runs. One sweep (logs/win-main-balanced.log) saw 12 and 6 NaN/inf pixels in the scene buffer at headings 300° and 330°. The non-finite pixels are intermittent; their source is not identified.
