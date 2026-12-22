Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/new-chores (from main c9539d6). Task: the coordinator's "New chores #1" brief (BUG-38 part B; Jeremiah: "All of them").

Done: chore 1, mowing (js/chores.js, tools/blender/buildings/chore_tools.py -> chore-mower/-snowblower/-shelter.glb, tests/chores.test.js 9/9).
- Function for the chat hook: `mowTheLawn(label)` -> `{ ok, reason }`; reasons: busy, winter, rain, no mower (he writes the Post Office request itself), not ready, short, or a "cannot reach/way blocked" text. He says each one himself. No chat hook yet: only after fix/audit-world has merged.
- Also `choreBringHome(key)` (new machine from the Post Office to the shelter; queued by receiveChoreTool and at load), `choreOnMyOwn()` / `choreChance()` (agent.js free-will list: 9-18 h, at most one a game day, only when a chore is due).
- Live: see the GEMINI.md status line for the numbers. Free will was paused in every live proof.
- Small hooks elsewhere: agent.js (state.chores, receiveItem, free will), storehouse.js (not on a shelf), scatter.js (tuft height), kelo-ik.js (keloReach.walk: hands stay on a pushed machine while he walks).

Next, in order:
1. Read a book. hobbies.js:22 has a "Reading" hobby, but practiceHobby only poses him outdoors, no book, no pages: build the real one at home and call it from practiceHobby when the hobby is Reading. Bookshelf house.js ~383 (house-local x 0.35, back wall), couch seat centre x 2.0, z 0.9, cushion top floorY + 0.67. Sit: keloAction('sit') with keloGroup placed at the seat like interiorSit (interiors.js:627); needs one small branch in scene.js beside the `currentLocKey === 'bed'` one. Real book GLB with turning pages, hands by setKeloReach.
2. Snow. Roads and paths never show snow today (only the terrain's colour changes), so add a snow sheet like buildChoreGround over Main Street's middle 3 strips, Garden Lane, NetNode Lane, Shore Promenade, porch and steps; clear it with the blower (model and bay are ready: CHORE_TOOLS.blower, spin.auger; it has a chute part). Same strip format in state.chores.snow. Cleared = normal walking: wrap inSnow from js/chores.js (seasons.js is Driving #19's; scatter.js wraps functions the same way). NetNode Lane is too narrow to turn in: go straight through. Then the plow question: check which of his vehicles can really carry a blade.
3. Solar panel: house.js:246, 1.8 x 1.4 u at house-local (2.3, -1.2); roof edge at x 4.85, about 5.7 u up. A straight pole from the ground cannot lie on it (computed, not tried): ladder at the east wall + Unger pole brush (6.1 m, 1.7 m closed, 41 cm brush).
4. Dog feeding: not needed (dropPetTreat exists), only if the coordinator says it is missing.

Open findings (not mine to fix, or unverified):
- Sizes come from retailer listings read through search (maker pages are blocked here); mower working length 1.70 m, bar height, battery and shelter are est.
- Unverified: mowing with an adult-size Kelo (?keloadult=1), a real GPU's frame times, motor sound (none yet), the rain and winter refusals live (unit-level only).
- Far valley tiles stayed green in a winter screenshot while the town was white (seen once, not investigated).
- A strip about 1 m wide at the edge of Main Street and the Museum-house gap stay unmown (no room to turn, stove).

Commands (scripts in .claude/handoffs/fix-new-chores-probes/, need NODE_PATH=$(npm root -g) and a built _site):
- node mow.cjs 12 tag "" 300 (full mow, about 4 min; first argument = number of strips, 1 is about 1 min; third argument non-empty = shots), node home.cjs (Post Office to shelter, 35 s), node old.cjs (needs main built in ./main), node mv.cjs out file.glb:cam:target (look at a model; Blender cannot render here, no EGL).
- blender -b --python tools/blender/buildings/chore_tools.py (needs apt python3-numpy), then node scripts/building-footprints.mjs.
