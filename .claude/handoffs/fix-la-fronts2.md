Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-fronts2 (LA shop fronts #2: BUG-218, BUG-178), from trial/fiftieth. Code head 877b1692; main merged at 7a2db1a2 (holds trial/fiftyfourth). NOT READY: see Next 1 to 3.

## Done
- BUG-218 (js/lafronts.js laFrRooms, laFrRoomLit, laFrSpill, LA_FR_ROOMS): nine shops lit from inside while open (four Hollywood, arcade, four beach shops), a dim night light when shut, light on the pavement (the four Hollywood fronts only). No real light added: light worked out in the shader of the room's own things. Called from js/lamap.js after laDressAllSteps. Casa Luz has lit fanlights.
- Opening hours are NEW and chosen by me (LA_FR_ROOMS hours, e.g. Sunset Threads 10 to 22); on his own he does not go shopping in a shut shop (js/lashops.js laShopActivity). Jeremiah has not been asked.
- BUG-178 (js/lashops.js laRoomLightEase): Sunset Threads at 21:00, brightness of the picture as he goes in: 18 to 53 in one frame before; now 65 to 73 over 1.5 s, and down as slowly. Light count unchanged.
- Sunset Threads without its front wall (js/latrain.js laMergeStaticSteps): fixed, with a test; the coordinator has it on main's code as fix/la-front-wall 14b868a2. scripts/la-fronts.cjs now fails if a joined piece lies outside the city: old build 11, this one 0 on Low, Medium, High.
- Seen on 877b1692's code, 21:00: four fronts and the street, Low, Medium, High, 0 errors.
- Clean checkout of 877b1692: syntax, duplicate names, both builds, smoke 0 page errors. npm test was STOPPED at the start, no result.

Measured BEFORE main was merged (81e01e31 or older, against trial/fiftieth):
- Arrival trip train to LA, into Sunset Threads, and home, Low and High, drawing left out (--nodraw): 0 errors; no freeze found that trial/fiftieth does not have, within the noise. Frames over 100 ms exist in both. It ran before the shader was made cheaper (81e01e31) too.
- Frame time 21:00, software renderer: High -1.7 to +2.2%; Low, after the cheaper shader, Bright Byte -11.5%, Sunset Threads -0.4% (that one's old build may have lacked its wall); Casa Luz -0.5% and Star Lane +3.1% only with the dearer shader. Noise about 10%.
- Affected tests against main passed (354 files) before the last commits; after them only the LA test files.

## Next
1. npm ci && npm test on a clean checkout (about 10 min or more).
2. Save made in LA on main: MAIN=<_site of main> SITE=<_site here> node .claude/handoffs/fix-la-fronts/lasave.cjs (not run on this branch).
3. Trip and frame cost once more on the merged code (main now has js/twins.js): commands below. Then READY with the sha.
4. The rest of the LA street at night, one sheet, worst first, for the coordinator: node scripts/la-look.cjs _site high <out> 21 all (not begun). Seen in passing: street lamps on Hollywood are plain white balls on Low and white blobs on Medium/High and throw little light on the pavement; Bright Byte's upper blue band is a flat bright board; the beach shops have no light on the pavement.

## Open findings
- Coming home, the home shaders are sometimes made again in the tunnel (frames of 150 to 350 ms): only when the plant's burner lamp (js/plantsite.js:186) is lit then, 17 lamps instead of 16. The same on trial/fiftieth. For Performance #6; not yet reported.
- Never measured: a real GPU; frame time on Medium or by day.
- Two picture runs side by side start slowly (one took 229 s): give them 280 s.

## Commands (npm run build:site first; keep a copy of _site per build)
- Pictures: node scripts/la-fronts.cjs <site> <fast|balanced|high> <out> 13,21 all front,glass,door,street 0
- Going in: node .claude/handoffs/fix-la-fronts2/room.cjs <site> high <out> 21
- Trip: cp .claude/handoffs/fix-la-fronts2/trip.cjs scripts/_trip.cjs; node scripts/_trip.cjs --site <site> --graphics fast --nodraw --out x.json [--there-only --shop sunsetThreads]; delete the copy after. cmp.py compares (its folder is written in it).
- Frame cost: SHOPS=brightByte node .claude/handoffs/fix-la-fronts/alt.cjs <A> <B> fast 21 31 (absolute paths)
- Picture for Jeremiah: .claude/handoffs/fix-la-fronts2/before-after.jpg (21:00 and 13:00, before and after)
