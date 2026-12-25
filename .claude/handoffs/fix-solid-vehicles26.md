# Driving #56 (2026-12-24), branch fix/solid-vehicles26 (from 6b0177f). NOT live, no PR
Done: steps 1, 2, 3; the low-loader's getting out from step 5; BUG-555 half. NOT started: step 4 (KX308 and the other six back-hinged doors), wrecker in.
## 1. Low-loader's drawn stand-in (8b373b3)
Its door has the low part, handle and pull (as js/towtruck.js); test tests/cab-doors-drawn.test.js (red before: 6 cm of nothing under his palm). The stand-ins of grain truck, dump truck, mixer and pickup have no cab marks, so no door row until their file is on: their door still turns by itself for those seconds (read in the code, not played).
## 2. The white tanks (e2cd983)
Cause: js/materials.js applyMaterialLook guessed the aluminium as bright steel (roughness 0.32), whatever js/heavykit.js said. Now a material may say what it is (userData.madeOf) and keeps its own roughness; hvMat('alu') is satin aluminium, 0.6. Burnt-out pixels 0.84 % -> 0 on High; low-loader and wrecker, 11 h and 23 h, Low and High looked at (tanks.jpg). hvMat 'chrome' is still guessed as steel: no glare seen on the stacks, left.
Seen, NOT cured: the low-loader file's headlamps glow white by day while it is parked (low-file.jpg).
## 3. Whole jobs beside b74cb18 (before the doors), seed 7 (j/*.js, whole.sh, res.sh)
| job | start | now | end |
|---|---|---|---|
| dump truck, dirt hauled | 198 s | 207 s (+4.5 %; 208 before 1582a55) | same (4 loads left the pile at 1; home "false" both) |
| mixer, path poured | 972 s | 977 s (before 1582a55) | same |
| low-loader, KX308 to 118,-62 | 535 s | 551 s (+3 %, before 1582a55) | same |
| wrecker, pickup towed + home, seed 3 | 131 + 48 s | 136 + 51 s (+4.5 %) | same; seed 7: start "tow-failed", now "towed" |
No "door by itself" in any; 0.03 to 0.13 s a door without a palm. Touches in things: dump 0.7 s -> 0.6, others 0 or the same. Past 3.5 cm as he gets out: low-loader 0.10 to 0.13 at the start, 1.27 to 1.67 in the job, cured to 0.67 in the errand (1582a55), still MORE than the start: his left forearm on the gear lever, 0.47 s. The low-loader and mixer jobs were not played again after 1582a55.
1582a55: getting out he waited 1.6 s for a door his arm had as far as it goes (keloDoorStuck).
Hands seen on all four handles (hands.jpg), marshmallow and titanium_pro at the dump truck (skins.jpg, palm 0 cm). Old save (b74cb18, saved with him in the dump truck) loads: 0 page errors, same vehicles. LA: no la*.js uses vehicleMeshes or his climb, so no ride there.
## 4. BUG-555 (9 red at 6b0177f, checked there)
Combine 18,991 and low-loader 18,990 triangles (axles, inner tyres, drum under its cable): budget test green, vehicle-glb green, low-loader's file looked at, combine not. The 7 in vehicle-holds stay red and the TEST IS RIGHT: real gaps in the models: compact (up to 10 cm, on no list), crusher (47 and 40 mm), excavator travel levers (58 and 40 mm), tractor (8 mm). To do in tools/blender/vehicles.
## 5. Next
1. js/vehicleglb.js vglbCabTakes + cabFile (Recovery truck model #1 pushes it as a commit of its own; not there at 21:46 UTC): cherry-pick, flag in js/lowloader.js, measure the forearm. Leave the wrecker's tank and door row to that machine.
2. KX308: ../fix-solid-vehicles25/kx308-try.patch.txt. Worked out on paper, NOT tried: seated, his arm (0.43 m) reaches the door only at about 0.2 rad or less. From the step, facing in, right shoulder at (0.33, -1.30), a pull 0.8 m from the hinge is 0.60 m off at 1.0 rad but 0.45 m at 0.8 rad; just inside at (0.30, -0.95), facing forward, the point 0.7 m out is 0.43 m off at 0.6 rad. So: open only 0.8 rad, step up nearer the front (x about 0.65), take the pull with the right hand from the step, change to the left as he turns.
3. The holds above; the mixer and low-loader jobs again.
## Gates
test:affected from 6b0177f: 55 files passed. FOUND: it picks neither vehicle-holds nor vehicle-budget when a vehicle file (.glb) changes: that is how BUG-555 went unseen. Run both by themselves (budget 27 of 27 now, holds 79 of 86).
## Tools (this folder; paths are this session's scratchpad; solid-high.cjs from trial-eightysixth/last-round, pc-jobs.cjs from the handoffs)
hand.cjs site out "vehicle" skin "x,y,z" (hand on the handle; waits for the file), tank.cjs (day and night), mat.cjs (what a vehicle's materials became), osave.cjs, kk.sh, tris.cjs.
