# Cranes, round 8 (fix/std-workshop e98329a, 00e0dc4), built site, SwiftShader

Run: `KELO_ROOT=<checkout>/_site node cranes.cjs <outdir>` (log.txt, samples.json).

1. Still unless worked (e98329a, valid): 60 s with `state.isBuilding` and a workshop job flagged, nobody holding a
   remote: all three cranes (10 t, hangar 20 t, big hangar 20 t) kept their exact pose (log line "same: true");
   20 s after the job: same; 0 page errors.
2. "Taurus" job with free will paused (test aid; machine known, supplies counted as in hand): it ran to the end
   (remote taken, hook down/up, set down, park, remote back; 56 motion samples, all but the hand-back sample with the
   remote held) BUT the samples show Kelo at (32.65, -49) and the bridge never left its stop (b -6.5): the `taurus`
   key is now the Haas GM-2-5AX in the north building (step 3 was already done), so the lift ran the Workshop's
   10 t crane from another building. Shots 01-06 show it (Kelo in the north building with the yellow remote).
   Fixed in 00e0dc4: that job has no crane step and moves no crane (tests/workshop-cranes.test.js 4/4).
