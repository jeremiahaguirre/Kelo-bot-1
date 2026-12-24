# fix/world-looks2 (World looks #2, from fix/world-looks b86d1628 with fix/small-bugs5 a34c42d2 merged)

## Done
- BUG-404, 275: small bugs' tile and edge kept, ours dropped; TOWN_SNOW_HEM kept. x 90 and x 680 looked at once on Medium and High: no line. In the merge: our Blender stair rail stays (their code-made posts and tests/stair-rail.test.js are gone), their snowFar replaces ours.
- LOOK-4: the mirror draws his house and, of the outside, what is behind a window it looks out of (js/house.js houseMirrorThings); no matrix pass, no shadow pass; a still picture is renewed every 8th time. CPU per picture with GL switched off, 14 views, Medium: mostly 5 to 6 ms before, 1.3 to 2 ms after; 89 to 150 calls before, 73 to 102 after. With Kelo's surroundings through the east window (about 400 calls) it stays 7 to 8 ms. Pixels equal in 12 of 14 views; the other two differ by up to 1800 of them, hairlines at wall seams in the one looked at.
  THE 2 % LIMIT IS NOT PROVEN: 1.5 ms every 2nd frame is more than 2 % of a 60 fps frame while he moves in front of it. No real graphics card here.
- LOOK-5: js/signlamps.js, tools/blender/buildings/sign_lamps.py: goosenecks (Workshop, north yard), bar lights (under eaves, the shops), flood lamps with colliders (plant signs). On with the street lamps; no engine lights. 11 draw calls more at night, 8 by day; frame time within noise (software GL). The quarry's sign got posts and colliders; it and QUARRY OFFICE looked at (High, quarry stage set by hand). READY-MIX, HOT MIX, TRADE COUNTER, PACKING SHED, MILK HOUSE are in the table, not looked at.
- LOOK-1: alpha to coverage on leaf cards, Medium and High (js/scatter.js). Software frame 2027 -> 2073 ms on Medium (one run).
- LOOK-2: vehicle dust and plant plumes thin out before what is behind them (js/look.js lookSoftPuff), Medium and High. Chimney and welding smoke unchanged.
- LOOK-3: light beam at the glass furnace while its door is up (js/glassstudio.js). Staged by hand, not seen in a real glass job.
- BUG-403 watched walking once: sinks about 0.5 u, prints. BUG-453: no sinking on the promenade (z 6 to 7.9); from z 8 on is the snowy beach, wider than 1.2 u, and there he sinks.
- LA street at night: the lamps' pool is twice as wide and lies on the pavement too (js/lacity.js). Looked at on Low and High.

- BUG-463 (asked by Hands and items #6): the lake's morning mist fades at its edges and within 4 to 8 u of the vehicle he rides (js/realism.js). Staged picture at 7 h, before and after, without a boat; not watched rowing.

## Not done here
- BUG-324 and 345: already cured in trial/eightyfifth (wsBayLampFrame, hallLampFrame; found in code, not looked at). Not cured twice.
- Seen: winter ground at noon looks grey-brown, not white. Not looked into.
- Frame time of LOOK-1 to 3 on three levels; an old save was not loaded.

## Sheet
.claude/handoffs/fix-world-looks2/sheet.jpg. The furnace and mirror rows show the new build only; the leaf and dust "before" is the new build with the change switched off.

## Tools
scripts/looks-rig.cjs now sets controls.target too: before, the mirror could be dark in its pictures.

## Tests
Affected set against b86d1628: 431 files, 1 failure (the furnace's light cone counted in the furnace's size). Cured: the cone hangs on the furnace only while its door is up. The 56 files the changes after that run reach: 504 of 504. The 431 were not run again; no full npm test.
