Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/gloves3 (Gloves #5): hands without jumps (BUG-162), the printers' doors (BUG-163), leather work gloves outdoors
From trial/thirtysixth d73e178f + origin/main. No PR, no AI attribution.

## How it works
- Hands (js/kelo-ik.js, js/animations.js, js/kelo-clips.js, js/humanize.js): keloIkPartWay moves the palm in a straight line to its target with the elbow turning one way (the shoulder's slerp went round the other side); KELO_CALM_TOP caps arm and back speed while he works standing inside; a walking step's arms and back run on 0.35 s after it stops (KELO_STEP_UP); a one-shot cut short by the next one fades out (keloClip.shotWas); a new sentence goes on with his talking hands.
- Printers (js/machinemodels.js mmOpenBody, mmDoor; js/additive.js amDoor, amDoorSet): SLS, DMLS, EBM, binder have a chamber with a hinged door, the PolyJet a lid, the MJF a bay with its build unit in it, always in sight. He stands beside the handle, lets go of a wide door out of his reach, holds the piece in one arm as he shuts it (carriedObject.userData.armHold). A door left open is shut before the next print.
- Leather gloves (js/leathergloves.js, LEATHER_GLOVE in js/workgloves.js, tools/blender/items/models/leather-gloves.py): GLOVE_PLACES = two stands in the Storehouse (leather, and cut-resistant for glass and sheet metal), one by the snow shovel, one by the quarry crusher. On as he fetches the tool, off as he brings it back (gloveInStore in js/basements.js goIndoors), else gloveHomeFirst (before a machine job or LA, or 20 s idle). leatherKindFor(name) says which tool wants which.
- weldgloves.js wgRides: a worn glove follows his hand as it is and is bent anew only when a finger or the wrist moves.
- Garage hall: glovesG2 by the service pit; the pit's oil change uses the near side of the machine (the far side has no way); gloveAt refuses when he never reached the stand.

## Measured (30 frames a second of game clock, .claude/handoffs/fix-gloves3-probes, run.sh <out> <mode>; PB=<probe> PRE="window...;")
- Most his palm moves in a frame: oil change in the hall 63 to 17 cm, SLS 47 to 17, tyres 30 to 17; palms at the part when he takes or sets it down 1 to 14 cm.
- Whole jobs true, 0 page errors: SLS, DMLS, EBM, binder, MJF, PolyJet, tyres, engine, oil (pickup on the lift, dump truck over the pit), hydraulics (dump truck), plasma sheet then the weld at the table. Outdoors, on and off: shovel, axe, post driver, glass panels, snow shovelling.
- Old save (main b54418f): a half-done garage oil change goes on to its end, 0 page errors.
- Frame (frames.js, script ms mean, bare / leather): High 1.49 / 1.50, Fast 1.26 / 1.44 (draw 10.0 / 8.2). Before wgRides: 1.3 / 2.6 (median).

## Not done, not verified
- Quarry: gloves on, drilling, crusher started, gloves off run live (called one after the other); no whole shift with blast and hauling.
- After fix/item-models7 merges, one live run each (asked by Item models #8): the pallet truck's grips, and two tools at once at the Storehouse belt.
- Greenhouse and dome glazing on the build pad: no Storehouse visit there, so still bare-handed. Hay is moved by tractor: nothing by hand is shown.
- Hands jump 30 to 60 cm in one frame between steps at the welding table (weldRig switching on and off); the same on d73e178f. New bug, for the welding owner.
- An excavator cannot get to the hall without a low-loader (not run); the hall was run with the dump truck.
