Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-next (Workshop work #20). Code head b40ae869 + scripts; main 52bdf63d and fix/workshop-oil f4800f57 merged in. No attribution lines, no PR.
Given to the coordinator for the trial: b13342e8 (full gates on a clean checkout: 3126 pass, 0 fail, 0 skipped; both builds; smoke 154 / 0; save from main e21c593 loads).
After it on the branch, not in full gates (affected: 138 files passed on b40ae869): the wood bench's model (BUG-193), BUG-206.
Done
- BUG-192 / 197: js/assembly.js assemblyStepAct says for every step where, with what and how; sayPlace / sayStep set the card at every step. js/metalbench.js: notcher, chop saw, tube on the band saw, grinder in the vise,
  safety glasses. Welding steps: assemblyWeldStep at the rig, the piece carried to the build. tests/build-steps.test.js asks all 209 steps.
  Live (free will paused, one step alone, times cut): notch, chop, tube saw, grinder, guitar saw and press, drone soldering, one weld with the step after it; hands 0.2 cm at work; most 20.7 cm for a moment (grinder), 18.9 (guitar body).
- Garage hall frame cost: js/oilchange.js oilStillOn (one still copy while no job runs). Against main e21c593, before the new main was merged: High 10.6 / 10.3 ms, Low 8.8 / 8.5; main against itself 9.6 / 9.1.
- The two benches, against main 52bdf63d, in turns: High 21.6 / 23.2 ms (780 / 788 draws), Low 17.3 / 17.3 (627 / 618).
- BUG-193: assets/models/workshop/work-bench.glb (tools/blender/workshop/work_bench.py); a guitar or drone lies on the bench's top (it was 7.5 cm inside it).
- BUG-206: seen live on b13342e8 (hoist to x 11.3, the excavator at x -4, an engine pulled out of the empty bay 4); now overhauled in the frame, live up to the parts washer.
Next, in order
1. Full gates on a clean checkout of the branch head once main or a new trial is merged in; send the sha.
2. BUG-193, the arc: keloWeldTipGlow (js/kelo-body.js 906) is a flat blue ball; a glow sprite as in js/welding.js weldGlowTexture. Skins own the file: ask first. The building steps no longer use it (they weld at the rig).
3. Contact sheets of all floors, day 12.5 and night 22, with the machines drawn (fix-workshop-oil.md, Next 1), then a short list of suggestions to the coordinator. Build nothing from it.
4. Oil change: "Service counter reset" one frame at 21.7 cm (js/oilchange.js / js/garage.js), over the 20 cm rule.
Open
- The tubes he cut and notched stay on the wood bench; the welding takes its tubes from the stock (as his other welds do).
- A tree fort's boards are cut at the bench now, no longer at the tree: not run live. Steps at the build with a hand tool: movement and tool tested, only the wrench step seen live.
- A reload in the middle of the merged hydraulics or track job, a tracked machine's brake job, the second half of the in-frame engine job (new liners in): not run live.
- The in-frame job's hands go to the machine's side at his place, not to a modelled engine.
- The drill press and the band saw on the steel bench are still drawn from plain shapes (js/benchtools.js benchMachinesBuild); wood-drillpress.glb and wood-bandsaw.glb are floor machines.
- Read, not measured: models loaded by wshGlb / woodGlb with materials outside WOOD_GLB_MATS are drawn too dark (no KELO_LINEAR_COLORS); js/metalbench.js metalMat shows the cure.
Commands
- node scripts/live-build-step.cjs <out prefix> ultralight notch 0 6 9    (PACE=0.12 MAX=70 SITE=_site; a weld needs MAX=250)
- SERVICE=engine|tires|hydraulics node scripts/live-oil.cjs "An excavator"
- node scripts/perf-hall-ab.cjs <main site> _site high|fast 5; node scripts/perf-bench-ab.cjs <main site> _site high|fast    (alone)
- Blender's glTF export needs numpy: tools/blender/workshop/README.md
Workshop #22, parked for BUG-230 (fix/weld-look); trial/fiftyfifth merged in, no gates yet
- BUG-227, measured: go-kart notching (scripts/live-build-step.cjs gokart notch 0): only the left hand, at the grinder's side handle as he lifts it: 20.6 cm with the step sped up 8 times, 17.4 at true pace, 15 steady: the grinder lies too deep on the bench. TRY='METAL_BENCH.grinder.p[2]=-0.05': 17.3 sped up. Next: lie it further forward still, or the left hand joins once it is up; lift time in seconds, not a share of the step.
- Oil change: 21.5 cm in one frame, arms only two thirds of the way (reach share 0.66), before he touches the jug; none over 20 once it is in his hands. The card says "Service counter reset" while he carries the jug back: oilJugFill jugBack needs its own line (js/oilchange.js, Workshop #21: agree).
