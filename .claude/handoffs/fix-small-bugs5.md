# Handoff: fix/small-bugs5 (Small bugs #5)
Follow GEMINI.md section 3 Blender rules and 4.5 owners.
fix/small-bugs4 + trial/eightythird 41ae8214. For the looks update (trial/eightyfifth). What was done and measured: GEMINI.md section 5, first line. Nearest tests only; full gates, frame time and an old save belong to the joined update.
Left, not cured: BUG-275's step (outside up to 0.42 u higher at x 680, z -265 to -293; the far land's edge runs straight over 60 units, the valley's follows the ground every 24); the far snow at the farm and the plants not looked at; BUG-422's list in fix-small-bugs4.md.
Joining: fix/item-models15 and fix/factory-line12 have their own lines in js/storehouse.js putAwayItems (what he made, js/realplaces.js): keep both, theirs first, `later` after them.
Checks in fix-small-bugs5/: pave.cjs, scooter-hand.cjs, blower.cjs, crate.cjs, belt-all.cjs, each `node <file> <site>`.
After the looks update's sha 0902301d: e7f59936 alone is for update 3 (BUG-238; the same lines applied and played on trial/eightyfourth 45d19cf8). Looked at there: BUG-271 two Jet Fusion jobs in a row, both done; BUG-326 LA bank, 2 s from arriving to the machine; BUG-327 concrete plant, hands at the panel throughout, 187 s; BUG-367 was the checker's (39d39d5d). BUG-366 cured there by ca6be97d (not replayed by me), BUG-395 by bd25a5cf in this branch (not replayed).
