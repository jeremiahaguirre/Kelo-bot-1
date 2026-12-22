Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branches (Workshop work #19). No attribution lines.
- fix/tool-in-hand c01d1b3, from trial/fortyfourth 9743b9a0: BUG-191 and the white balls of BUG-193, small, for the early update.
- fix/workshop-next (head: this commit, code e596d16): from fix/workshop-oil d080ba1 / 50e31c9, origin/main 29c4f99 and fix/tool-in-hand merged in. NOT ready for a trial: frame cost of the hall, no full gates.
Done
- BUG-185: he stopped 0.16 u short on the way back from the press (not his lean: that theory was tried and was wrong). js/benchtools.js benchStepTo. Live 20.8 to 9.8 cm, saw 17.6 to 10.9.
- BUG-186: js/trackservice.js (new): every garage job of a tracked machine on the floor of bay 2; blade or bucket down from the seat; hydraulics by js/oilchange.js with oilJob.hyd and its own ISO 46 dolly;
  a track shoe changed, grease gun at the adjuster. Live to the end, 0 page errors: tracks 19.0 cm (excavator), 18.5 (bulldozer); hydraulics 15.0 (excavator, driven in and out), 14.9 (bulldozer).
- js/shopmaker.js: the four walks use walkThere and are off the KNOWN list; tests/maker-walks.test.js.
- BUG-191: js/scene.js keloFistTool: microPose 'digging' or proceduralMotion.tool ('torch', 'drill') only, never words. tests/tool-in-hand.test.js. 350 affected test files passed on dbcac12.
- BUG-193, white balls: the Workshop's north wing was missing in js/matterstate.js matterDryBoxes, so it snowed and rained in there; pollen (js/ambience.js) drifted through walls.
  Measured at the bench: snow 10 to 71 px before, 0 after; pollen 20 to 99 before, 0 after. Winter #1 (js/seasons.js) should know.
Next, in order
0. The coordinator's order (2026-12-22 16:04 UTC): BUG-192 and BUG-197 first (1 to 3 below), send that sha; then the hall's frame cost (5: Jeremiah wants no slowdown); then 193 (4); then 6 and 7. trial/fortysixth has dbcac12, not yet c01d1b3 (the snow).
   BUG-197 (Gloves #6): fitting glass he swings the cordless drill like a hammer: js/assembly.js assemblyPose picks the clip by the verb ('fit' falls to 'hammer'); pick it by the step's tool too (drill, driver, wrench, level...).
   Leave room in buildNextSubAssembly for fix/gloves4 f7e5447's hook (gloveJob / gloveJobDone); it joins in the trial.
1. BUG-192, notching: a tube notcher (hole saw, real size) on the steel bench beside the drill press (js/benchtools.js BENCH_MACH, benchMachinesBuild, benchMachineWork: same way as the press); add 'notch' to BENCH_TOOLS;
   the tube in his hands, clamped, the lever fed, its end fish-mouthed; safety glasses, no gloves. Then the same for the go-kart's notch with the angle grinder.
2. BUG-192, the other steps with no piece or no machine at work: chop saw (1 step), metal band saw (3), weld (3: nothing on the table, no hood or gloves; js/welding.js is Gloves #6's), and the steps at the site with a stationary tool
   (guitar and drone: band saw 2, drill press 1). List by verb and tool: the 209 plan steps through stepWorkSpot, ASSEMBLY_STATIONARY and benchToolKind (js/assembly.js, js/benchtools.js).
3. BUG-192, the card's place: js/assembly.js sets it only when he has to walk, so already at the bench it still says "build bay 1". Set currentLocKey / customPlaceName from stepWorkSpot at every step.
4. BUG-193, looks: the bench's hammer, saw, chisels, clamps and vise are boxes (js/workbench.js buildWorkBench3D); the arc at the torch's tip is a flat ball (js/kelo-body.js keloWeldTipGlow, now shown only while lit).
5. Frame cost of the garage hall: branch against main 25a23e7, High, in turns: 11.5 against 11.1 ms, draws +87 at the seat facing the front, +50 facing west, +24, -15. Join the still parts of the pan, the two dollies, the shoes and the gun per material (wsMergeStatic). Low not measured.
6. Contact sheets of all floors, day 12.5 and night 22, with the machines drawn (see fix-workshop-oil.md, Next 1), then a short list of suggestions to the coordinator. Build nothing from it.
7. Merge origin/main, full gates once, old save, send the sha. When fix/gloves3 comes in: fix-workshop-oil.md, Next 0.
Open
- New, not numbered yet: an engine pull on a machine at the column lifts or on the floor rolls the hoist to the two-post lift's spot (js/garagehall.js HOIST_WAY is fixed). Read in the code, not seen live.
- Truck hydraulics still have two steps of 30 game minutes (js/machines.js WS_CYCLES.garage).
- Not run: an old save on either branch; a tracked machine's brake job live; a reload in the middle of the new hydraulics or track job.
Commands
- SERVICE=tires|hydraulics [DRIVE=1] node scripts/live-oil.cjs "An excavator"    (1 to 2 min; SITE=<dir>)
- LOG=1 TOOL=lift|press|machines node scripts/live-bench-tools.cjs _site shed    (30 s to 2 min)
- SAY="Notching tube ends for flush welded joints" node scripts/live-step.cjs _site <out prefix> ultralight notch    (35 s, his eyes and the side)
- node scripts/perf-hall-ab.cjs <main site> _site high|fast    (90 s, nothing else running)
