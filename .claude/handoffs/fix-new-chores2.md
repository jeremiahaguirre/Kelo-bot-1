Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/new-chores2 (from fix/new-chores 5359ad9, main 472826c merged in). Task: "New chores #2" (BUG-38 part B; Jeremiah: "All of them"). No PR.

Done:
- 53e9213 Mower and battery: his arms were CROSSED on the bar (keloLeftArm hangs at local -x, js/kelo-body.js buildArm(-1)); the grips are swapped, with a test. Not in fix/new-chores 5359ad9.
- Mowing, full 12 strips live with that fix: ok, hands max 9.8 cm from the bar over 10052 frames (median 4.8), 0 page errors. Before the fix: max 22.5 cm, 0.5% of frames over 20.
- Refusals live: winter and rain refuse with the right words, nothing moves (refuse.cjs 60 / 200 rain).
- fd420c8 Reading: js/reading.js, chore-book.glb, `read` act in kelo-clips.js, seat branch in scene.js, house.js bookshelf collider = three circles of its real depth. Live with 1 leaf turned: ok, book back on the shelf, 0 page errors, hands median 3.4 cm from the open book. practiceHobby calls it for a reading hobby.
- 6106382 Snow: js/snowwork.js, chore-snowshovel.glb. Blower route live (battery, Main Street x3, Garden Lane, promenade, NetNode Lane, home): ok in about 2 min real, 0% of frames in snow while it runs, hands max 19.5 cm from the bar, 0 page errors. Shovel at the front steps live: ok, hands max 13.9 cm.

Chat hooks (js names; Bug fixes world+chat owns the words), each returns { ok, reason }:
- mowTheLawn(label): busy, winter, rain, no mower, not ready, short, or a "cannot reach / way blocked" text.
- readABook(label): busy, not ready, called away, or such a text.
- clearTheSnow(label): busy, no snow, no snow blower, not ready, clear, or such a text.

Next:
1. Solar panel: house.js `solar1`, 1.8 x 1.4 u at house-local (2.3, -1.2), on the flat roof. Plan (not built): a 20 ft extension ladder (3.05 m shut) at the east wall, foot about 1.4 u out from the roof edge at local x 4.85 (free lawn there), he climbs, stands on a rung and scrubs with a 1.7 m brush pole (41 cm brush) in both hands. Models go in tools/blender/buildings/chore_handtools.py; hang both on the yard shelter's outside. No climbing act exists in kelo-clips.js (searched "climb", "ladder"). Post Office request through choreAskForTool. Dirt on the panel that wears off as he scrubs. Not in rain, snow or dark. Clone the CHORE_TOOLS pattern only for pushed machines.
2. Run both snow parts in one go ("both" in snow.cjs), and reading for its full 10 leaves.
3. (Affected tests at 8140717: one failure, building-footprints did not know the two hand tools; list extended, that file passes since.) Full gates once: npm test, build:site, build:web, smoke, old save from main.

Open findings, unverified:
- readABook laying the book down when his way back is blocked, a reload half way through any chore, adult-size Kelo (?keloadult=1): written, never run live.
- Main Street's side margins and the promenade's outer edge stay snowed: the blower clears three passes and one.
- The snow blower's own motor sound: none yet. Snow lies on the drawn streets only within x -24.4 to 19.6.
- "Stuck in deep snow!" (seasons.js) still overwrites his chore title and bubble while he wades to the shelter; seasons.js is fix/snow-turnback's.
- Shovel standing on the porch was not looked at in a picture.

Commands (scripts in .claude/handoffs/fix-new-chores-probes/, need NODE_PATH=$(npm root -g), a built _site and a shots/ folder beside them):
- node mow.cjs 12 tag "" 300; node refuse.cjs 60; node refuse.cjs 200 rain; node read.cjs 1 tag; node snow.cjs shovel 99 tag 75; node snow.cjs blower 99 tag 260; node lane.cjs (free width of Garden Lane).
- blender -b --python tools/blender/buildings/chore_handtools.py (needs apt python3-numpy), then node scripts/building-footprints.mjs.
