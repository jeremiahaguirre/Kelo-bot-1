Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/small-bugs2 (Small bugs #2): fix/small-bugs 25b8c121 + trial/eightythird c51195b8 + cf27786 (cherry-picked, the boat's trailer). For after the big update, on a yes of its own. Main not merged.
Done (seen live on LOW unless said; pictures in fix-small-bugs2/)
- Gates of the branch as first joined (c564ad2): 3686/3686, both builds, smoke 161 models, 0 page errors. A save of main edce313 loads on 1656589 with 0 page errors.
- Full gates on 53444d4: 3698/3699, both builds, smoke 161 models, 0 page errors; the one that failed (doReadyDeed missing in scripts/all-jobs-list.cjs) is cured after it and passes alone.
- BUG-286: the windbreak bank 946d5dd6 is reverted (fix/farm-work3's way wins); its test line on stubble belongs to BUG-285 and stays.
- BUG-360: js/readydeeds.js, one closed list (11 deeds, 4 welds) and doReadyDeed; js/procbrain.js and generateProceduralDecision only take deeds from it, "Thinking about X", or a weld that says so. Pins on the old map moved: disposal_pit to (0, -35), east_cliff = SITE.overlook. "Send Kelo-1 here" goes there and looks (it started a weld). Welds say they go to his Museum, where they always went. Skills are named after the vehicle. Eating has lines of its own. Seen: lake (sitting, standing), flowers, garden, pit, wind sock, overlook, vein. Not seen: cafe, stars, ice, a meal, a thought.
- BUG-356: js/trips.js tripUpTheMountain, tripWalkUp. Whole trips there and back in game seconds: bike 218, pickup 215, helicopter 110. In snow no bike; a truck without snowshoes goes "to the foot of the mountain". Excavator: not offered.
- BUG-353 stair posts (js/railway.js railStairPosts): test only, NOT looked at (needs the LA expansion on). BUG-363: a tree 5 game minutes + 5 a load (was 20 + 25; the table said 10 + 15 and was not used).
Next, in order
1. The snowmobile's trip is NOT cured: from its yard bay (24.2, -4.6) in winter it stops "stuck" / "stuck-at-edge" near (23, -6) or (14, -10). Small obstacles (radius -0.25) stand at (23, -8), (24, -10), (21, -7). In summer the pickup leaves the same bay. Not known: whether main has it, what the obstacles are. The ride up the slope itself was never played. He now says he turned back; before, the trip counted as done. js/driving.js is Driving #36's: ask first.
2. The pickup in bay (31.95, -4.6) once turned back with "no-room-to-turn".
3. BUG-363, the push-off (js/vehicles.js boatShoveOff; #36 agreed it is ours): he sits 2 m from the boards, facing out, so it is an oar against the dock's edge, not a hand. Measure oarL/oarR of rowboat and canoe first; let the boat glide out of the push (boatSwingTo starts from rest by itself).
4. Then the smallest open lines of the bug list that belong to nobody: name them to the coordinator before you begin.
Open findings
- js/seasons.js snowOffHomeMap ends at x -120 and 146, z -232: in winter he does not sink into the drawn snow at the quarry, the plants, the farm or the slopes. Cured only for the trip's own question.
- js/mining.js clamps digging to the old map's box; replays of ideas from an AI (decisionFromAIMemory) keep the places the AI named.
- Driving #36 pushed d6b813eb on fix/solid-vehicles6 (js/trips.js canDriveWay, js/vehicles.js returnVehicleHome, travelTo): not joined here.
Not measured: frame time. An old save after 1656589 was not loaded again.
Commands: PORT=7802 LEVEL=low node scripts/hot-look.cjs <site> &  then, in the page, Object.defineProperty(window,"__still",{get:()=>false,set(){}}): without it the game stands still between requests.
fix-small-bugs2/deed.sh <key> <dx> <dz> plays a deed; trip.sh <port> "<vehicle>" <x> <z> <day> plays a whole trip up the mountain (x 0 = its own bay).
