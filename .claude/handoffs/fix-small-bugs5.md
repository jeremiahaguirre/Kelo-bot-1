# Handoff: fix/small-bugs5 (Small bugs #5)
Follow GEMINI.md section 3 Blender rules and 4.5 owners.
fix/small-bugs4 + trial/eightythird 41ae8214. For the looks update (trial/eightyfifth). What was done and measured: GEMINI.md section 5, first line. Nearest tests only; full gates, frame time and an old save belong to the joined update.
Left, not cured: BUG-275's step (outside up to 0.42 u higher at x 680, z -265 to -293; the far land's edge runs straight over 60 units, the valley's follows the ground every 24); the far snow at the farm and the plants not looked at; BUG-422's list in fix-small-bugs4.md.
Joining: fix/item-models15 and fix/factory-line12 have their own lines in js/storehouse.js putAwayItems (what he made, js/realplaces.js): keep both, theirs first, `later` after them.
Checks in fix-small-bugs5/: pave.cjs, scooter-hand.cjs, blower.cjs, crate.cjs, belt-all.cjs, each `node <file> <site>`.
