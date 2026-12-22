Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/new-chores3 (from fix/new-chores2 d4f1e6d6, which waits for its trial). Task: "New chores #3" (BUG-38 part B). No PR.

Done:
- fix/new-chores2: main merged in, full gates, one full reading, snow in one go. js/agent.js: a running chore is a real job for the busy watchdog, and he is not free.
- js/solarwork.js, chore-ladder.glb, chore-brushpole.glb, chore-hosereel.glb (tools/blender/buildings/chore_handtools.py). cleanTheSolarPanels(label) -> { ok, reason }: busy, frost, rain, dark, no ladder, not ready, clean, or a "way blocked" / "cannot reach" text. Rain or dark while he washes: he comes down, puts all away, returns that reason; the washed cells are kept.
- The body on the ladder: solarStand() branch in js/scene.js, feet by solarPutFeet (after his pose; js/kelo-ik.js untouched), exempt from the pop smoothing in js/motion.js.
- Chat: js/conversation.js chatChore for mowing, reading, snow, solar.

How it is measured: hands to the point they hold, in cm, after the reach has settled; feet to the rung they stand on. Wash: ladder and pole held within 25 cm (worst while the ladder leans over; the rest within 20), feet within 8. Taking hold of a thing starts from wherever his hands were, so those frames read 30 to 60.

Open, unverified:
- Rain or dark starting half way up: written, not run live. A reload half way: the kit is back on its wall (or at the Post Office).
- The ladder on his shoulder is not checked against lampposts and parked things on Main Street; it has no collider while carried or leaning.
- Adult-size Kelo (?keloadult=1) on the ladder. The hose's length is not limited, the coil does not get smaller. No sound of its own.
- From fix-new-chores2.md: laying the book down when his way back is blocked; Main Street's side margins stay snowed.

Commands (.claude/handoffs/fix-new-chores-probes/; NODE_PATH=$(npm root -g), a shots/ folder beside them, SITE=<_site>):
- DAY=200 node solar.cjs wash tag 150; DAY=200 node solar.cjs bring tag 140 (NOSHOT=1 for numbers without pictures: a picture freezes a frame); node ask.cjs (chat asks and refusals); MAX=250 node read.cjs 10 tag; node obs.cjs (what stands where the ladder leans).
