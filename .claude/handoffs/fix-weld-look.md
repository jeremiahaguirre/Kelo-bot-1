# fix/weld-look2 (Workshop work #28; follow GEMINI.md section 3 Blender rules and 4.5 owners)

State 2026-12-23 23:12 UTC: READY for the looks update (trial/eightyfifth, Looks update #1), code 6c528073, trial/eightythird 234874d3 merged in. 440 nearest tests pass, 0 fail, both builds; full gates not run here (once on the joined update, coordinator). Jeremiah on the three clips: "Welding looks right" (the look; his yes to going live, relayed by the coordinator 22:29 UTC, is for the one looks update). NOTHING visible in the welding changes from here without showing him; the one change since is the MIG gun below (coordinator: cure it), before/after in fix-weld-look/gun-before-after.jpg.
Done: BUG-332 (the crane's post passed 0.4 u before the lens: js/followcam.js fcamCloseBy), BUG-333 (js/welding.js weldEyesOn, weldHoodDown; js/weldlook.js; bay lamp on while he works, js/weldstudio.js), his near hand on the table (WELD_REST_HAND), things fade as a whole (fcamFadeThing, weldFadeThing), Follow at his side while he welds (FCAM_WORK_SIDE).
- BUG-424 (43f849c2, joined): what his hands are on and what stands before him in his reach never fades for his hands (fcamWorksWith); what faded stays so 1.2 s. scripts/fade-blinks.cjs cook|gouge|weld: lathe 16 blinks at his hands -> 0; a whole weld 46 -> 9, at his hands 33 -> 4 (the crane's post). The pan's 39 blinks were never seen here.
- BUG-352: the lens was never inside the AOI; its shell faded and its inside stood there solid. A machine fades as one thing (fcamFadeMachine), the one he works at only where it hides his head (fcamHisMachine), floor 2 is a known room ('workshop2'). Played with the finder's replay on factory-line5 merged with this: lens within 1.8 of him 32 of 107 samples, before 44 of 94; one short moment right behind his head as he sets off is left.
- The MIG gun from its hook to the table: held across in front of him (weldGunCarried, WELD_GUN_CARRY). Checker l10 / l16: 0.7 / 0.7 s in things (trial 2.2 / 2.0).
Frame time, the welding code (6a18b05) against trial fef730f, level fast and high, cheaper quarter of each round: fast day +0.7, +0.6, -0.5 %; high day -2.3, -1.1 %; fast evening +0.4 %; high evening +0.2, +2.8 % (the second scattered, pairs 8.0 +-3.8 %). BUG-352 and BUG-424 are newer than these numbers: not measured.
Rulers: scripts/weld-perf-rounds.sh <A> <B> [rounds] [pairs] [level] [process] [hour]; numbers from before 2c1157c are void (controls.update() moved the eye after it was put down). scripts/follow-walks.cjs: a machine's box alone is not "inside".
Open, in this order
1. BUG-358 (Electronics floor #18): let fcamWorkSide() (js/followcam.js) also read a side that a step of js/electronics.js sets, so his back does not hide the board.
2. He squats when he lays the gun on the table (head down to 1.33 of 1.82), before my change just as much.
3. Thighs 5 cm in the pallet at (47.83,-20.53); s32 at (52.35,-24.6) 5 cm at the front spot.
4. Points 7 to 9 of #27 below: carried part 23 to 30 cm, weldRig.loose, the work clamp's step, BUG-227. The white count through his Eyes, live. An old save with money in the wallet through a weld.

# fix/weld-look (Workshop work #27)

State 2026-12-23: trial/eightythird merged in. Full gates on the join are the coordinator's; run here: tests/weld*, surfaces, materials. No attribution lines, no PR.
Done by #27
- Drawing cost. Shadows: one coarse shape each (weldShadowOf, weldCoarse; the parts carry userData.noShadow or js/realism.js switches them on again). Plain painted parts of hood, fume arm, vise, grinder, can joined by a colour palette (weldJoinPlain).
  The arc's light: his body as WELD_BARS worked out once a frame (weldArcBar); only what stands within reach has its code (define KELO_ARC 2: he, table, tools, part; 1: the floor, the table's shadow alone; weldArcSee, made ready by shaderWarmTurned). Never write `#if KELO_ARC > 1` outside `defined( KELO_ARC )`: WebGL does not compile it.
- Measured on Low, software drawing, scripts/weld-perf-rounds.sh (both starting orders, fresh browsers): before these cures about +14 % over trial 83, now +1.0 % (cheaper quarter) / +4.8 +-1.6 % (mean of pairs), 4 rounds; over main +0.7 / +4.8 +-2.5 %, 2 rounds. No finer ruler here; High and a graphics card not measured.
  The earlier +5.5 % of #26 came from scripts/weld-perf-ab.mjs: the same site against itself read 5 to 10 % dearer when started second. Use the rounds.
- MIG and stick: his free hand lies flat on the table (WELD_FLAT, weldHandFlat). The first part gets no bead (it only stands on the table); a part beside another is welded along that one's edge (weldFootSeam).
- Gloves: split leather (surface suede, wgCreased: creases and soot in the points' colours). Brushed metal in js/surfaces.js drawn finer, and round on turned pieces: whole game; seen on brake lathe, wood lathe, Haas VS-1, High and Low (only the wood lathe's bed changes to the eye); a corner of the kitchen without steel in it.
- BUG-293: the plate that waits for the crane lies where he stands at the cylinder. The crane reaches free floor in two places only: that one, and the strip every way he walks goes through. So he steps up onto it (weldStepUp): seen live, play-check part l16, 28 to 42 s.
- BUG-319 (sha 53e6141, 93 test files, 1275 pass): js/followcam.js fcamHands: while he stands at a job, what is before his hands or 20 cm beside them fades too; seen live. js/weldcrane.js stop "clear": he goes to the pallet by the welder's side; before he walked under the plate on the hook (12.5 cm, 0.4 s). The parked hook was never the matter: WELD_CRANE_PARK as it was. New and small: the welder's cart 4.6 cm for 0.2 s (l16).
- cc31902: what Follow fades keeps its material's defines (js/followcam.js fcamFadeCopy). Without it the arc on a see-through table flared up white again: 936 white pixels, now 133 (High, table forced see-through, looked at). three's clone() drops defines: whoever clones a material near the arc must copy them.
- 53e6141 is joined in trial/eightythird; cc31902 joined too (bd0f4710). fix/machine-looks (js/lighting.js KELO_LAMP_GLINT) and weldlook's shader patch land side by side, checked on the text only: look at an arc once both are joined.
The coordinator looked at weld-day.mp4 and weld-evening.mp4 (here) picture by picture: gloves, hood off its hook, the swing up are good; NOT shown to Jeremiah because of 1 to 5.
Old saves, done: `node scripts/live-weld-oldsave.cjs <main _site> <new _site>` (16 min): a save made on main in the middle of part 2 of 3 loads here with tools and piece, he welds it to the end and it stands in the Museum; the same save with its welding set-up taken out (a stand-in for one from before the studio, not a real one that old): he sets everything up first, then the same. 0 page errors. The wallet stood at 0 in it, so money kept is not proven. Build cc31902, nothing drawn, his own decisions off.
Not run on this branch since 579392a: full gates, web build, smoke.

Open, in this order
1. BUG-332, blocks the update: in Follow, walking from the hood's hook to the table, 2 to 3 black pictures (at 15 a second), three runs, each time. Film pictures 244, 245 with fading on, 251 to 253 with it off (NOFADE=1), so the fade is not what makes them. Not looked into: where the lens is then (guess: inside something at the welder's cart or cylinder; js/followcam.js fcamLensStep). To see it: DRESS=1 WHOLE=7 CLIP=18 FROM=238 CLIP_VIEW=film.
2. In both clips the arc burns about 0.8 s before he looks at the weld. The clip runs the game's own weldRunBead (hood down 0.4 s, then the torch, then the arc), so most likely in play too; not seen there. He must look at it, hood down, before the arc. Where: js/welding.js weldRunBead, weldHoodDown, weldStrike; his head in poseKeloForWelding, pose.kind 'weld'.
3. The arc is too small and weak, in the evening nearly nothing. Wanted: the brightest thing in the hall, a small pure white core, a blue-white halo, flicker, light that visibly jumps on hood, gloves and wall, more sparks, thin smoke to the extractor; at most 0.02 % white pixels. Where: js/weldlook.js WELD_ARC (light, soft, glow, core, flick, sparks, smoke) and weldArcShow. Only what has KELO_ARC gets the softened light; the wall behind has not (weldArcSee): a jump on the wall comes from the plain lamp. tests/weld-look.test.js counts white pixels.
4. His near hand is open in the air before the part. I measured palm and fingers 0.2 cm over the table, but only for the points of the glove behind the table's front edge; in the clips the hand is at that edge. So the height is right and the place is not: weldFreeHand (js/welding.js), WELD_FLAT, weldHandFlat (js/weldlook.js). Further in on the table, or on the torch's neck.
5. The hall is darker at 1 p.m. than at 8 p.m. Read in the code: js/weldstudio.js updateWeldingStudio gives the studio's lamp 0.4 + 1.6 x darkness, so by day a fifth. Someone works there: on.
6. Then both clips anew. Day: `W=960 H=540 DRESS=1 WHOLE=7 CLIP=26 CLIP_VIEW=film SEAM=1 SITE=<site> node scripts/weld-look.cjs <out> mig 13 high` (15 min, alone on the machine), evening the same with 20. Pictures 2 to 82 gloves, 134 to 182 hood, 248 to 368 arc and hood up; that last stretch with NOFADE=1 FROM=240, or the table is see-through after the cut. ffmpeg puts them together. LOOK at every picture. The window (BUG-323) not behind him. Never W=... and $W/... in one command.
7. The carried part 23 to 30 cm off his hand at "Fitting part 2" of the heavy job (rule 20 cm).
8. An arc away from the table (weldRig.loose); the work clamp's step from close by.
9. fix/workshop-next 08fcaf6c with BUG-227 (the go-kart's notching, 20.7 cm for a moment).
Told the coordinator, not ours: two hall lamps mirrored in the window as white glare over the studio in Follow, in the trial too, also with the arc out.
Lessons: a picture far cheaper than before means a shader that does not compile, look at it; a unit test on made-up numbers was green while the post stood solid live; ask scripts for the picture's own pixels before believing a thumbnail.

# What #26 left
Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/weld-look (Workshop work #26), READY: code e429a6d, full gates 3541 pass, 0 fail; both builds, smoke 161 / 0, a save from main f08d3c3 loads. trial/eightysecond 4544ec0d merged in. BUG-230, 237. No attribution lines, no PR.
Done by #26 (2026-12-23)
- The crumpled gloves were his wrists: aimed while the arms still hung at rest, both hands were folded back 112 and 157 degrees into their own cuffs. weldHandRound now goes by his forearm as drawn (weldForesDrawn): 0 and 28 degrees, live.
- Gloves (welding-gloves.py, js/weldgloves.js wgSewn, wgHemOff): palm, three fingers (he has three) and thumb sewn from pieces of their own, a hem that keeps its thickness. The other glove pairs are one skin and bend as before.
- Rod nearly along the seam (WELD_ROD.way): his left glove was 7 cm inside the hood, now 4 cm clear (TIG, part 2); MIG's right glove 0.8 cm clear.
- Arc: no new lamp. WELD_ARC.light, soft, scatter (bare metal throws it back all round, in the shader), whiter core. The task light of js/workshopbuilding.js stood 40 cm over his hood and burned a white spot into it: over the table now.
- Bead: darker dimes with grooves, the heat colours as a film that only darkens (multiplied), strips bent round a curve.
- Round parts in js/scene.js buildCreationGroup and js/weldstudio.js. weld-bench.glb (tools/blender/workshop/weld_bench.py): vise, grinder, spray can. MIG gun's neck one smooth bend.
- A part with a painted finish is bare steel on the stock and while welded (weldStockLook); after grinding he sprays it (weldPaintParts).
- Hood on the biggest heads: WELD_HOOD.big, weldHoodBig; numbers from a search in the game.
- Stick: the electrode leans along the seam (WELD_ARC.stick.lean): his glove was 12 cm inside the hood, now 3.6 cm clear.
- The lead (weldLeadWay, weldLeadFloor, weldLeadEase): over the table, over its edge to a lowered hand, along the floor round him; one tube moved.
Measured (one run each unless said)
- Whole jobs, torch to pool at most: TIG 0.7, MIG 2.1, stick 5.6 cm (0.4 median). First-time set-up from the Storehouse up to the gloves going on (the run ends there): every step done, hands within 20 cm but the work clamp (28 cm, 15 frames; he takes a step now, not seen live).
- Heavy piece on the pallet by the crane: finished, on its pallet; the forklift's part not awaited.
- He in things (solid-check l10 / l16): main 45.6 / 44.8 s, before the lead's new way 5.0 / 4.7 s, now 1.8 / 1.5 s.
- Frame while welding against trial/seventysixth (which has none of this branch), in turns, software drawing: script +1.8 %, a drawn picture +5.5 % on Low; High measured before the last savings +5.3 %. Over the 3 % wanted; no graphics card measured.
- Hood on big heads, hand to hood / into the head at most: Lightning Bot 15.4 / 9.6 cm, Dragon 18 / 10.9, Surfer 10.4 / 2.6, Dancer 10.7 / 4.2, Explorer 9.4 / 3.0.
Open
- An arc elsewhere than at the table (weldRig.loose): not seen with this code. Paint step: hand 6.3 cm at most, one picture looked at.
- "held gap" 23 to 30 cm at "Fitting part 2" of the heavy job for about 50 frames; the trial without this branch has it too (69 frames).
- The parked jib hook hangs at 1.4 u beside the hood's hook: he brushes it 0.6 s a job (Forklift #8).
- Drawing cost, see above.
Next, in order
1. What the coordinator or Jeremiah says to the pictures (hood-tig-mig.jpg, stick-day.jpg, the two clips here).
2. fix/workshop-next 08fcaf6c: 5 commits are not in trial/eightysecond (git log HEAD..origin/fix/workshop-next). Merge the newest trial into it, then BUG-227: the oil change part is cured (Workshop #21), left is the go-kart's notching, 20.7 cm for a moment (js/metalbench.js; node scripts/live-build-step.cjs). Not begun by #26.
3. The drawing cost while he welds (node scripts/weld-perf-ab.mjs, two scenes with HOT=, nothing else running): 5.5 % on Low, 3 % wanted. Left to save: triangles of gloves (4946 each) and hood (5568), each drawn again for the shadow.
Tools
- scripts/weld-look.cjs HOT=<port> and scripts/weld-hood.cjs HOT=<port> SKIN=<id>: the scene stays open, POST game code to try it, GET /<view> for a picture.
- node scripts/weld-hood.cjs <out> 11 (PICS=0: numbers only); SEAM=1 node scripts/weld-look.cjs <out> tig|mig|stick 2.1 high eyes,explore,open,torch; JOB=1 TRACE=1 node scripts/weld-look.cjs <out> tig 13 fast. At most two browsers at once: three timed out.
- Cable and body in things: JOBS=1 SITE=<_site> node scripts/solid-check.cjs l10,l16 out.json.
