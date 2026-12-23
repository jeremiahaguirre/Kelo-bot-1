Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/weld-look (Workshop work #22), code head dddcca13, main d584bec4 merged in (2026-12-22). BUG-230. No attribution lines, no PR.
Pictures: .claude/handoffs/fix-weld-look/before-after.jpg (code head); clip-tig-eyes.mp4, clip-mig-explore.mp4 (code of 412dc768: before the rod hand moved clear of the hood and the glare went round the cup; to be made again).
Cause, measured: the arc's lamp gave 28 to 55 candela 0.15 units from the plate, under three glows; sparks were round points; the bead stopped at 140 ripples a piece (none from part 3 on); a decorative weld blob (js/materials.js) was welded on as a part, the yellow lump; a box on a post was welded along its own edge.
Done
- js/weldlook.js (after js/matterstate.js, it needs vKeloWorld): arc, light, sparks, bead, tools, hands, rod, lens. Numbers in WELD_ARC, WELD_BEAD, WELD_LENS, WELD_ROD. One lamp still (forgeArcLight; decay 2.001 marks it in the shader), softened near, stopped by his body (7 bars) and the table. js/scene.js: the same arc for welding elsewhere (weldRig.loose; not seen live).
- assets/models/workshop/weld-tools.glb. Torch at the right lean, wrists turned, rod from its tray and back; a step back and bent knees for a joint under an overhang.
- White in the picture, 2 a.m., High, before -> now: eyes 6.03 -> 0.01 %, Follow 0.72 -> 0.05 %, across the table 5.54 -> 0.00 %. Follow by day 0.84 %: the sun through the window.
Checked
- Full npm test on a clean checkout of aeddd2ef: 3124 pass, 0 fail. On dddcca13 only the 7 weld test files: 63 pass; build:site; 0 page errors in the picture run.
- Whole piece live (JOB=1) on 412dc768: torch to pool median 0.4 cm, max 7.4; other hand max 18.7; one 18 cm jump up out of the crouch, cured after it in aeddd2ef, NOT run again (the run on dddcca13 was cut off).
Next, in order
1. JOB=1 again (tig, mig, stick): no jump over 10 cm, rod to palm (20.4 cm once, in that jump).
2. BUG-237, the hood, not begun: js/welding.js buildWeldHoodModel -> one Blender hood: closed shell with thickness and chin guard, lens frame let in, filter behind the glass, a ratchet knob each side, a headband round his head; swings on the knobs; on its hook it hangs by the band; test: every part touches the next.
   Skins: one group in his head's space, origin at the head joint, for Classic's head (0.6 wide, 0.615 high); weldRig.hood stays its name, `visible` means worn, userData.lens is used in js/welding.js. node scripts/skin-wear.cjs _site out.jpg <ids> with SHOTS=hood,torch (on fix/skins). Tell the Skins machine when it changes.
3. Cost: PERF=1 node scripts/weld-look.cjs <out> tig 13 high|fast, here and with SITE=<main site>: not measured yet.
4. From his eyes the torch hand's cuff looks hollow: his forearm is hidden near the lens (js/eyecam.js eyeCamHideNear).
5. Floor pallet, a joint of heavy parts (HEAVY=1 scripts/live-weld.cjs), stick by day: not seen with this code.
6. Pictures and clips again with the hood, then full gates on a clean checkout: npm test, build:web, smoke, old save, all still open.
From others: fix/signs-roads moved makeSignMesh to js/signs.js; js/additive.js WSH_SAYS_LINEAR (fix/workshop-truck) must keep weld-tools; the studio's fire extinguisher moves 0.35 on fix/solid-forklift (agreed).
Then fix/workshop-next: .claude/handoffs/fix-workshop-next.md, BUG-227 first (measured, not cured).
Commands
- node scripts/weld-look.cjs <out> tig|mig|stick <hour> high|balanced|fast [eyes,follow,explore,side]; JOB=1 (TRACE=1), PERF=1, CLIP=6 CLIP_VIEW=eyes. One browser at a time: two starve each other.
- PYTHONPATH=<numpy for Blender's Python> blender -b --python tools/blender/workshop/weld_tools.py
