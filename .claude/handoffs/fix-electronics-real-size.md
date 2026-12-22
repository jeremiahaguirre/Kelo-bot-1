Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/electronics-real-size from fix/ws-plasma 8e1f7b7 (origin/main NOT merged since). Owner: Electronics and gloves #1 -> #2. No PR, no AI attribution.
Owns js/electronics*.js, js/additive.js, js/nitrilegloves.js, js/weld*.js, Workshop floor 2.

## Done (58e0036)
- Nitrile gloves: js/nitrilegloves.js (stations gloves1, gloves2, glovesN; nitrileFor / nitrileDone around a job step), bent by js/weldgloves.js (NITRILE_GLOVE; every glove has its own numbers g.W; grab 'peel' + g.fold turns it inside out). Models: items/nitrile-gloves.glb, workshop/glove-station.glb.
- Used in SLA/DLP/MSLA (fill, collect, wash), SLS, DMLS, MJF, binder, EBM, PolyJet, the SLA enclosure. SLS, MJF and binder now need 'gloves' too.
- Live at gloves1 and glovesN (30 frames a second of game clock): on and off true, at most 7.2 cm a frame, dropped 0 cm off the bin's middle, held within 5.8 cm (measured before the last small changes), 0 page errors. On 13 s, off about 12 s.
- Leather glove looked at: the thumb no longer shows; his palm's corner did at the first knuckle. Fixed (his palm is hidden inside a worn glove), looked at again.
- Tests: nitrile-gloves 5/5, weld-gloves 7/7. The 39 affected files: 7 failures, all the missing new file in two tests' set-up; fixed; the set again with the new test's file: 531 pass, 0 fail. Smoke 148 models, 0 errors.

- LIVE SLA job to the end (random print failures switched off; in the run before, one came up): gloves on, fill, print started, gloves off, he leaves; on, print off and washed, off; on, into the cure, off; bare hands for the cured part, supports clipped, logged true, 3 collects. 0 page errors, no new hand target over 20 cm from his hands; its frames took 0.1 s or more, so jumps cannot be judged there (hand speed at most 3.3 m/s). Not run live: the powder jobs, PolyJet, the SLA enclosure.

## Done by #2 (from f4f97ba on; f4f97ba itself = gloves + ws-plasma only, reported to the coordinator)
- Floor 2 decision sent: fix-electronics-floor2-plan.md (A real line, recommended with the bench-top selective solder machine; B bench-top line). Jeremiah chooses; the machines themselves are untouched and still too small.
- Built for both: esd bench (x 2.86, z -0.6) and scopebench (x 2.86, z 2.2), backs to the lift rail, elparts shelving on the south wall; tools/blender/workshop/electronics_benches.py; mat 9 cm under his elbows (EL_TOP). A saved job keeps its stop numbers: the microscope check is inside the AOI's stop (elScopeCheck).
- Wrist strap (elStrap): on for the design, the microscope and the assembly, hung back before he walks. Live: his hand within 7 cm of the band on and off. keloLeftHand is the hand at the bench's +x; never read his own wrist inside a reach function (it gives the arm before it is bent).
- LIVE pcbline (FDM) to the end before the strap was added: 0 page errors, 4 visits, no new hand target over 20 cm at the work. Its frames took 0.15 to 0.4 s, so jumps cannot be judged there. The last run with the strap in the whole job: not done.
- Old save from main with the mill and the SLA enclosure half done (scripts/live-electronics-oldsave.cjs <old _site> <new _site>): loads, 0 page errors, the board collected, the gadget being screwed shut when the 240 s ran out.
- Probe: look.cjs with fix-electronics-strap-probe.js.

## Later the same day (#2)
- Gloves live, all with 0 page errors: gloves2 on and off; SLS and PolyJet jobs to the end (logged true, print failures off; for SLS the powder's forklift trip was skipped: JOB run with wsLiftHeavySupplies answering ok). He puts them on to load powder or cartridges. NOT gloved: lifting the part out of the SLS cake (amBigCollect 'Lifting it out') and taking it off the PolyJet tray. Depowdering and blasting are closed cabinets with their own gloves. In the SLS run two new hand targets lay 38 and 44 cm away as he let go of the cabinets (eased, not looked at).
- Lift (js/workshopbuilding.js WS_LIFT_GAP, wsLiftGateZ): floor 2's gate 1.69 m at z 3.1 to 5.8, clear of the column and the mast he walked through; floor 3's 0.81 m between the wood bench and the mast; floor 1's as it was (its line at z 6 still passes the mast at 6.14 closely; the waterjet and the print bench stand where a wider one would be). The leaves were joined into the static mesh and never moved: now they slide (0.9 s). The platform's west fence is open at the gates. Beams under deck 2 and a 750 kg/m2 sign (rating est.).
- Benches moved north for the gate: esd z -1.0, scopebench z 1.7. fix-electronics-layoutA-probe.js still has the lift at z 6 and must be run again with the new gate. Layout A's test bench, shelving and selective machine positions are in it.
- Tests after the lift change: the workshop, lift, visit and electronics files pass (91 + 5). test:affected (234 files, passed) was run BEFORE the lift change: run it again. Smoke not run since.

## Done by #3 (e4ce6a4, holds trial/thirtyfirst and fix/gloves)
- Gloves for lifting parts out of the powder printers and PolyJet: fix/gloves ae68df4 (AM_DIRTY, postStop clean). The other bare-handed jobs and far hand targets are Gloves #4's (BUG-154, 155).
- Lift, BUG-145: gates clear of the mast on every floor (floor 1's z 4.5 to 6.1; the waterjet moved to the south wall x -1.45), the platform called by its button (wsCallLift), going home by itself (wsLiftGoHome). Live on foot, every trip: mast 43 cm, leaves 50 cm. The forklift with a load up to floors 3 and 2 and back: gap to the platform 0, no jump (fix-electronics-lift-forklift-probe.js).
- Key 'wave' is now the bench-top selective solder machine; new 'testbench'; both on the south wall; panels and cable tray. pcbline live to the end, old save with the mill and SLA enclosure half done finishes both, 0 page errors.
- Layout A measured: fix-electronics-floor2-plan.md, last section.
- Seen, not the lift's: his body drops up to 26 cm for moments while walking on plain Workshop floors (keloGroup against indoorTrip.pos).
- Live: fix-electronics-lift-probe.js, fix-electronics-shared-probe.js with look.cjs (2 to 4 min each).

## Next
1. Jeremiah's answer A or B, then the machines (coordinator: A with the bench-top selective solder machine and a separate test bench, if A). Gloves for lifting parts out of powder. Then test:affected, smoke.
2. Floor 2 at real size (NOTHING built yet). Free floor: x -4.4 (open edge) to 3.85 (lift), z -7.35 to 7.35 = 5.1 x 9.2 m. Everything stands at z < -2: the front half is empty. Drawn now, mm W x H x D: paste 688x1018x616, pnp 875x1081x662, reflow 1375x1031x616, aoi 688x1049x530, wave 1187x1187x616, encbench 1000x1206x437, pcbmill 545x1043x427, laser 688x1001x692. Far too small for the industrial machines they are named after.
   Idea: a real bench-top prototyping line. Keep the machine KEYS (old saves), change name and size. Sizes from web search summaries, no maker's PDF opened by us:
   - PCB mill LPKF ProtoMat S104: 680 x 560 x 800 mm, 95 kg, sheet says W x H x D (lpkfusa datasheet)
   - Reflow LPKF ProtoFlow S4: 555 W x 480 D x 300 H mm, 38 kg (LPKF datasheet)
   - Laser Trotec Speedy 100: about 1000 x 800 x 800 mm, 100 kg (used listings only, NOT the maker)
   - AOI Mirtec MV-3L desktop: 975 W x 1200 D x 595 or 655 H mm, about 160 kg (sellers disagree on height)
   - Wave: Manncorp 16.350 is 1650 x 1150 x 1650 mm, 780 kg; table-top selective ULTIMA TR2 needs 914 x 787 mm of table
   - Still to find: stencil printer, pick and place (ProtoPrint S4 / ProtoPlace S4: nothing found), benches, microscope, soldering station, test instruments
   Order from the lift: incoming parts, PCB mill, paste, place, reflow, AOI/microscope, soldering, assembly, test, storage. 90 cm walkways, mat + wrist strap at every hand bench. Machines over 25 kg stay put.
   Places to change: e2({...}) defs js/electronics.js:227-268, EL_* spots at the top, WORKSHOP_STATIONS.electronics, models in js/machinemodels.js, js/shopvisit.js:33, gloves2.
3. One whole job live per machine, then an old save with an electronics job (pcbline, pcbmill, laser) half done.
4. Merge origin/main, full gates once, send the sha.

## Commands (npm run build:site first)
- MODE=gloves1|gloves2|glovesN node .claude/handoffs/fix-ws-plasma-probes/look.cjs .claude/handoffs/fix-electronics-gloves-probe.js <shots>   (under a minute; EVERY=1e6 inside it: no pictures, set 450 for them)
- same look.cjs with fix-electronics-plan-probe.js: floor 2's machines, sizes and a top view
- ROOT=<site> W=200 H=134 CYCLE_MS=8000 ELMIN=1500 node scripts/live-ws-electronics.cjs sla|pcbline|pcbmill|laser
- Models: PYTHONPATH=<numpy<2 for Python 3.12> blender --python-use-system-env -b --python <script>
- fix-ws-plasma-probes/look.cjs serves _site; run two at once with their own PORT.
