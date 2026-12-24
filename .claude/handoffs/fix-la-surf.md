Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf, from trial/eightysixth bb2b9be. STEP 1 (the waves) is ready to be looked at; STEP 2 (the riding) waits for the coordinator's word (.claude/plans/la-surf.md on main).

Done
- js/lasurf.js (new, the 22nd LA module): the spot (sheet rows about 1090 to 1487, the peak at 1420, the peel runs north toward the pier), sets of 11 waves about 9.6 s apart, set waves 1.45 to 2.8 u by day, wind and rain. laSurfAt(x, z, out) gives height, slope and state (flat, green, breaking, white); the shader's words and the JS are held together by tests/la-surf.test.js. A lip that throws, foam, spray, run-up on the sand, laSurfLoud for the sound.
- js/lamap.js: a sandbank under the spot (laSurfBank), the sea floor below 2.85 u no longer drawn (laGroundSunk). js/lalook.js: LA's water got a stone floor's finish by mistake (rough, stone picture on it); now it is water. The fountains had it too. js/realism.js: waterDeepAt, KELO_NO_WAKES. js/lacoast.js: boats from 215 u out. js/worldsfx.js: the surf swells with the waves.
- scripts/foam-texture.py makes assets/textures/seafoam.webp (own work).
- Frame at the beach (software GL, scripts/la-surf-perf.cjs, the old build against itself in brackets): against trial/eightysixth Low -0.7 % (1.2), Balanced -0.2 % (0.5), High -1.2 % (0.3); against live main 31c745e Low +0.1 % (0.7), Balanced -0.6 % (0.9), High -0.8 % (0.2). Balanced and High against the trial were taken before Low was made lighter (nothing of theirs changed since). Triangles: Low about 12k fewer, High 13k to 21k more.
- npm run test:affected --base bb2b9be: 78 files passed (before the last change, two numbers for Low). Smoke: 0 page errors.
- Pictures and clip: .claude/handoffs/fix-la-surf/.

Next (step 2)
1. laRentSurfboard and laGoSurfing (js/lacoast.js) still ride flat water at sheet rows 1100 and 1120, just north of the waves: move them to the spot. Way out: the unbroken water at s 110 to 140 (laSurfXZ). Take-off near s 0 to 20, q about 100; a wave runs along the coast for about 11 s.
2. The wave to take: laSurfNow.waves (D the crest, B0, kB, B1 where it breaks: laSurfBreak).

Not checked
- Whether the first sight of the waves makes a long frame (they are built with LA behind the tunnel's black, but that was not measured). The sound was not listened to. A small day was reckoned, not looked at. The fountains' new look was not looked at. No old save loaded. Just after sunset (20.2 h) the water is nearly black close up, on the old build too as far as was seen.

Commands
- node scripts/la-surf-shots.cjs _site <out> <fast|balanced|high> <hour> <shot@seconds@hour,...> (DAY=2.7 for a big day, CLIP=10 for frames)
- node scripts/la-surf-perf.cjs <old site> _site <level> 10 (alone on the machine, 4 to 7 min)
