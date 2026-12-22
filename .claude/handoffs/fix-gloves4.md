Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/gloves4 (Gloves #6): hands at the welding table (BUG-181), gloves for glass and sheet metal everywhere (BUG-182)
From trial/fortythird 0698f3d + origin/main. No PR, no AI attribution.

## How it works
- Welding rig (js/welding.js): a reach starts from the arm as it was drawn last (weldArmFromDrawn, weldFresh in weldArmsAsDrawn), on the drawn body, not from the resting arm. An arm the rig lets go of goes over to standing or walking joint by joint at WELD_CARRY_RATE (weldArmLetGo). What he holds up (hood, regulator) follows the palm as finally drawn.
- Walking (js/animations.js, KELO_STEP_UP): what a step gives his arms and back is crossfaded over 0.35 s as a walk starts, stops, or a run falls into a stroll in one frame.
- Gloves for a whole job (js/leathergloves.js): gloveJob(names) says whether glass or sheet metal is in it (LEATHER_CUT), gloveJobOn() fetches the cut-resistant pair in the Storehouse, gloveJobDone() at the end; they stay on through other Storehouse trips of the job. Called in js/assembly.js buildNextSubAssembly, js/projects.js buildMegaStage, js/farm.js farmBuildStep (walls, roof). Nothing is saved. He owns none: he asks for them and goes on.

## Measured (probes in .claude/handoffs/fix-gloves4-probes: run.sh <out> "window...;", PB=weld.js or jobs.js with window.JOBK='glaze|dome|roof|quarry', oldsave.cjs, frames.js)
- Gloves' frame cost, bare / leather in turns in one game: the 0.18 ms on Low is not there; the glove code takes 0.03 to 0.10 ms a frame, one bend 0.7 ms.
- One whole weld, 30 frames a second of game clock, most his palm moves in a frame: standing at the table 60 to 16 cm.
