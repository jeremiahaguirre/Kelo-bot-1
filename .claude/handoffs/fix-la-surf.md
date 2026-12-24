Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf, from trial/eightysixth bb2b9be. STEP 1 (the waves) is done; Jeremiah, through the coordinator 2026-12-24: they look right. STEP 2 (the riding) has the go and is NOT begun: a fresh machine takes it.

Done
- js/lasurf.js (the 22nd LA module): the spot (sheet rows about 1090 to 1487, the peak at 1420, the peel runs north toward the pier), sets of 11 waves about 9.6 s apart, set waves 1.45 to 2.8 u by day, wind and rain. laSurfAt(x, z, out) (LA-local) gives y, slope (dx, dz), h, foam, state (flat, green, breaking, white). Shader and JS are held together by tests/la-surf.test.js. Lip, foam, spray, run-up, laSurfLoud for the sound.
- js/lamap.js: sandbank (laSurfBank), unseen sea floor not drawn (laGroundSunk), the sea's sheet to 2400 u further (laSeaOutline): a level horizon from above, sand, pier and along the coast; it was bent on the old builds too. js/lalook.js: LA's sea had a stone floor's finish by mistake, now it is water; it keeps the sky's light after sunset. js/realism.js: waterDeepAt, KELO_NO_WAKES. js/lacoast.js: boats from 215 u out. js/worldsfx.js: the surf swells with the waves.
- Fountains: the same as before by day and night (plaza, looked at beside the old build; the park's was not looked at).
- Frame at the beach against trial/eightysixth (software GL; the old build against itself in brackets), long horizon in: Low -0.1 % (0.5), Balanced -0.6 % (0.2), High -1.0 % (0.2). Against live main before the long horizon: Low +0.1 %, Balanced -0.6 %, High -0.8 %. After that only the spray's light and four flat frames at arrival were moved.
- First sight (one run each, Low): 520 ms, old build 616 and 724 ms. Balanced was 1657 against 1478 ms BEFORE that cure and was not run again; High not at all with the waves on.
- An old save made in LA on trial/eightysixth loads, progress whole, 0 page errors. Affected tests 78 files passed, smoke 0 page errors.
- A small day (DAY=1.45) looked at: a smaller, whole wave.

Next: STEP 2 (.claude/plans/la-surf.md on main, and the coordinator's list)
1. He fetches or rents the board, carries, waxes, leash, wades in, paddles out through the unbroken water (s 110 to 140, laSurfXZ), over or under what comes, sits and waits, picks a wave, turns, paddles, stands up, rides the green face just ahead of the white water with weight and lean, up and down, kicks out or falls now and then, several waves, back in, board returned. No steering, no new button. Not at night or in a storm. By free will and when told. Old saves. All 30 skins. Hands within 20 cm, board and feet on the drawn water every frame, nothing snaps. Follow camera without jumps. No sharks. Realistic but short.
2. Where it is now: laRentSurfboard, laBoardOnWater, laGoSurfing (js/lacoast.js), still on flat water at sheet rows 1100 and 1120, just north of the waves; clips surf and paddle (js/kelo-clips.js); la.surf.session (js/jobtimes.js). Stay out of the carousel's functions in js/lacoast.js (fix/carousel).
3. The wave to take: laSurfNow.waves (D the crest as q, H, B0, kB, B1, seed); it breaks at s where laSurfBreak(s, B0, kB, B1, seed) = D, so the peel point is about s = (B0 - D) / kB. The crest comes in at laSurfSpeed(D). Take-off s 0 to 20, q about 100; about 11 s of ride to s 85. laSurfAt knows nothing of the lip: keep him ahead of it.
4. laSurfNow.k is 0 and laSurfAt says flat while the camera is over 390 u away: the riding must bear that. The waves go by the frame's time, so a slept tab jumps to other waves.
5. For Jeremiah: a clip of about 20 s and 4 to 6 pictures as soon as one whole ride looks right; tell the coordinator the sha.

Not checked: the sound by ear; the clip as a film (still frames only; it is from before the level horizon).

Commands
- node scripts/la-surf-shots.cjs _site <out> <fast|balanced|high> <hour> <shot@seconds@hour,...> (DAY=2.7 a big day, CLIP=10 PART=0/2 for frames, SIZE=2560x1440). Two browsers at once at most.
- node scripts/la-surf-perf.cjs <old site> _site <level> 10 and node scripts/la-surf-first.cjs _site <level> (alone on the machine)
- npm run test:affected -- --base bb2b9bedb5934fe08ad8264e3789906b173c8a75 (78 files)
