Branch fix/ws-glass-cnc (from fix/workshop-work 3e263a70). Owner: WS glass+CNC #1. Files: js/glassstudio.js, js/cnc.js and their tests/models.
Jeremiah: "his hands are empty ... you should be able to see his progress" (glass studio, Haas).

Done
- Glass (2779833, c1c832c): real-size hand tools tools/blender/workshop/glass_tools.py -> assets/models/workshop/glass-tools.glb
  (4 ft blowpipe and punty, jacks, paddle, block). Pipe taken from the pipe warmer, in his hands through every step (glassRig:
  each hand's target on the rod's line or a tool's grip, posed in the IK's reach read), jacks/paddle off the tool rack's hooks
  and back, block from its bucket and back, pipe laid on the bench rails, punty fetched and put on the base, crack-off (the
  piece re-hung from its base and eased onto the punty's line), lip opened, set in the annealer with the lid worked by its
  handle; punty and pipe put back in the warmer. The 12 h anneal runs by itself (WS_CYCLES annealer); the piece is lifted out
  in its own stop when he comes back (made again under the closed lid after a reload). Piece: glassPieceMesh, stages
  gather -> bubble -> shaped -> on punty -> lip, real sizes (vase 24 cm), hot colour to clear glass.
  tests/glass-studio-work.test.js 2/2. Live (scratch copy of scripts/live-workshop-work.cjs with a sample dump), vase:
  670 hand samples with reach weight >= 0.5, 10 over 20 cm (max 44.7, at tool-rack arrivals and the end of the jacks
  hands-on cycle), step medians 3.4-7.7 cm, 0 page errors. Lift-out after the anneal not seen live (needs collection).
- Haas (commit after c1c832c): tools/blender/workshop/haas_part.py -> assets/models/workshop/haas-part.glb (150x75x75 mm
  billet with cut-stage nodes, deburring tool, calipers). js/cnc.js haasDef: billet off the wing's bar-stock rack in his
  hands (garageTake), into the vise (garageSetDown), crank, doors by their handles, Cycle Start on the pendant, haasCut with
  stages following the spindle; haasRunning keeps the doors shut and the part progressing while it runs alone and after a
  reload (onBuilt haasBuilt); stop 2: doors open, chips blown, unclamped, onto the table, deburred, measured, lifted out.
  haasCycle (old) kept unchanged for js/additive.js's DED job. tests/cnc-haas-work.test.js 3/3. Live: first stop seen
  (crank 5.5-7.4 cm while clamping, 0 page errors); collection run in progress.

Open
- Glass: a reload during the jacks hands-on cycle (WS_CYCLES glassstudio /^Shaping at the bench/) loses the pipe and piece:
  the stops after it then fail (not handled).
- WS_CYCLES haasvs1/3 collect title says "Opening the doors, blowing the chips off" while the doors are opened in the next
  stop (machines.js, owner #6).
- Station models (glass studio, Haas) draw at about 1/1.6 of real size (authored in metres, placed in units): asked the
  coordinator; not rescaled.
- Routers (js/cnc.js routerPlan ~162/167: sheet and clamps appear): not started.

Commands
- node --test tests/glass-studio-work.test.js tests/cnc-haas-work.test.js
- Blender needs numpy: python3.12 -m pip install --target <scratch>/bpy-site numpy; PYTHONPATH=<scratch>/bpy-site blender -b -P tools/blender/workshop/<name>.py
- npm run build:site; PORT=8964 MAX_MS=620000 node scripts/live-workshop-work.cjs glassstudio <shots>; haasvs1 with CYCLE_MS=20000
