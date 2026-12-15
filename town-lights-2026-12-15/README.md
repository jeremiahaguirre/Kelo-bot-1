# Town lights: before (main 6eb5287) / after (fix/town-lights 48e9667)
Same night (23:00 game time), same fixed camera per pair, Balanced graphics, 1280x720, built _site.

| view | door-area mean luminance before → after | pixels >= 240 before → after |
|---|---|---|
| 1 NetNode front | 138.1 → 43.0 | 5.68% → 0.00% |
| 2 Bean & Byte front | 67.3 → 51.5 | 0.03% → 0.00% |
| 3 Post Office front | 140.2 → 26.7 | 10.28% → 0.00% |
| 4 over the roofs (whole frame) | 40.9 → 35.8 | 0.06% → 0.06% |

- Glow source: the Shore Promenade street lamps (js/roads.js: pole, emissive bulb, additive cone, 16 cd PointLight) stood at z 4.55 with the light at 5.63, inside the shop fronts, which reach z 5.75 / 7.19 / 6.94.
- Lampposts: live, every lamppost is at least 1.12 units from every loaded building model mesh (museum not loaded in that run; the unit test covers it from the GLB).
- Drone: before, a 0x38bdf8 mesh moving at y 8.6 (nextgen-world.js RC drone); after, 0 turquoise movers. It is not in frame in before-4 at that moment (it circles at a radius of 16).
