Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/weld-look (Workshop work #25), NOT ready. trial/sixtyeighth 0d5b6863 merged in (80cac4ae); pictures after that. BUG-230, 237. No attribution lines, no PR.
Pictures: .claude/handoffs/fix-weld-look/hood-tig-mig.jpg (2 a.m., four sides; drawn just before the merge), hood-day.jpg (hook, up, down, on the way). The two clips there are OLD (Workshop #22).
Done
- The hood: assets/models/workshop/weld-hood.glb (tools/blender/workshop/weld_hood.py measures his head in kelo.glb), js/weldhood.js, tests/weld-hood.test.js. Headgear stays on his head, the shell swings on its knobs, the aerial is laid back under it. Hook on the column beside the cart; weldSetup.hoodAt 'cart' means on its hook.
- He puts it on and hangs it up (weldHoodCarry). Live, merged code: hands at most 8.4 cm (on), 11.8 (off), 0 cm into his head, 4 s each.
- weld-extractor.glb instead of the black pyramid and the old arm. The blue ball is part 4 of the test piece.
- He stands before each seam (weldSeamStand; WELD_ARC.stand, lean, under, follow): hood 12 cm clear of the work, about 6 under an overhang; the torch goes with a curved seam by 15 %. No arc before the torch is there (weldTorchThere). Forearm drawn in the glove (weldSleevesFill). Hand and rod turn one way round (weldTurnBy).
- The torch's lead lies on the table behind the work (weldLeadWay): Forklift #7 counted 17.3 s of him in things while welding, mostly this cable; NOT counted again.
- Whole job, merged code, one run each: TIG torch to pool max 2.6 cm; MIG 0.8, stick 1.5.
- Skins: Skins #9 session_014qc4kKL7ufYjc5e1fz45PS owns fix/skins; the coordinator passed on weldHoodFitAll. Keep commit 3eb50ef (fix/skins) in js/weldgloves.js. By eye the band hangs free on Copper, Ice King, Sunflower, Aurora, Taxi, Black Hole.
Next, in order
0. The coordinator's list on hood-tig-mig.jpg (2026-12-23 02:40 UTC), BEFORE Jeremiah sees it, then the same eight pictures and one by day:
   a. Closed gloves are crumpled bags: four fingers and a thumb round torch and rod, as the open MIG hand has (js/weldgloves.js; the fist is closed round the handle, measured, but no finger can be told apart). Rod out from between thumb and fingers.
   b. The yellow cuff edge ("welt" mesh of the glove) is torn into flaps: a clean hem round the sleeve.
   c. The arc must be the brightest thing and light joint, gloves, hood front and table, falling off, no flicker, nothing blown out through the lens (WELD_ARC.light 1.8, soft, glow in js/weldlook.js; tests/weld-look.test.js holds the ceiling on white).
   d. Round parts are ten-sided: make them round. Show the finished bead (ripples, heat colours). The dashed ring at the foot is meant to be part 1's finished bead with its heat tint (scripts/weld-look.cjs lays it).
   e. The blue ball is part 4 of the test piece, lying on the stock plates; the blue block is the bench vise as far as I know (js/weldstudio.js, not checked again). Decide: real stock look, or away from the arc.
0b. Skins #9: join on fix/skins e97e3030 sets WELD_HOOD.ear and weldRig.hood.position.y per skin and reads weldHoodMove.s and weldRig.hood.visible: keep these names, never copy WELD_HOOD.ear at load.
0c. Hood on and off with big heads (js/weldhood.js, measured by Skins #9 on d6187d9e + fix/skins): Taxi fine; Lightning Bot (fit 1.46, 1.48, 1.69) hand 24 cm off, up to 29 cm inside his head at steps 1.9 to 2.4. WELD_HOOD.turn (side, ahead), step 2 of weldHoodKey and WELD_HOOD_SPOT must grow with userData.fit; his arm reaches only 0.48 m. Then Surfer, Dancer, Dragon, Explorer (not run). To wear one: state.skins = { owned: [id], equipped: id, purchases: [] }; await keloWearSoon(id).
1. (Whole jobs for all three are run, see above.) Run them again only after the next merge; TRACE=1 prints FAR lines with u, arm and stand where the torch is over 3 cm off.
2. The cable: run scripts/solid-check.cjs on the welding parts, main against here.
3. Frame cost, in turns with main on High and Low: PERF=1, SITE=<main's _site>. Not measured yet.
4. Floor pallet and a heavy joint (HEAVY=1 scripts/live-weld.cjs), stick by day, an arc elsewhere than the table (weldRig.loose), the first time he fetches the hood from the Storehouse and hangs it up (js/welding.js weldFetch 'hood', weldEase): none seen with this code.
5. A picture under an overhang (without SEAM=1) and Follow; two new clips: CLIP=6 CLIP_VIEW=eyes tig, CLIP_VIEW=open mig.
6. Merge the newest trial, full gates on a clean checkout: npm test, build:site, build:web, smoke, old save. Then READY with the sha.
Open findings
- BUG-256, his empty arms snap 10 to 34 cm in a frame as he stops walking: Solid world #3 session_014qc4kKXDQHfSQ91a5EBEoY has the numbers. Not cured here.
- One run each for all live numbers.
Then fix/workshop-next: .claude/handoffs/fix-workshop-next.md, BUG-227 first.
Commands
- node scripts/weld-hood.cjs <out> 11 (PICS=0: numbers only); SEAM=1 node scripts/weld-look.cjs <out> tig|mig|stick 2.1 high eyes,explore,open,torch (4 min a run; software drawing); JOB=1 TRACE=1 node scripts/weld-look.cjs <out> tig 13 fast (3 min). One browser at a time, and do not rebuild _site under a run: copy it and use SITE=.
- Blender: PYTHONPATH=<numpy for Python 3.12: pip install --target X --python-version 3.12 --only-binary=:all: numpy> blender -b --python tools/blender/workshop/weld_hood.py
