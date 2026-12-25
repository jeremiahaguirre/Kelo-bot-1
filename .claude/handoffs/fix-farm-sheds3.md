# Handoff: Farm sheds #3 (2026-12-25), branch fix/farm-sheds3 (from fix/farm-sheds2 42fedab7; main not merged in)
The machine shed only; the milk house is the next machine's. No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-sheds3.
## Done
1. FRAME TIME beside 0518f2e1 (N/perf-shed.cjs, 240 frames, 2 copies of each, nothing else running), under 2 % everywhere:
   | spot | High | Low | draws High | triangles High |
   | yard | +1.2 % (copies -1.3, +3.8; the base's own -2.4, +2.5) | +1.6 % | 503 -> 502 | 664k -> 679k |
   | hall | -7.3 % (-8.3, -6.4) | -7.0 % | 590 -> 324 | 614k -> 641k |
   Measured before the last small changes (straw a little thicker, FARM_SHED.gun.at, farmShedStand); not again after them.
   What cost it, found by counting draws by mesh: the overhead doors were drawn twice (farmApplyBuildingLook showed the sections again beside the joined shut door, 11 shadows more), and from inside the whole yard was drawn. Now the hall is a room for js/roomsight.js (farmShedSight), as the barn is; sprites (smoke, 153 draws) are asked there too, for every room.
2. The dark dashes: the outer sheets behind the white lining came through. Seen by hiding them: gone. They are not drawn from inside now.
3. Seven windows had holes without frame or glass (window() in shed.py was never called), the man door no leaf from outside: both there now. Farm green, slate roof. Chaff: fine pale blades from one tile in the floor's own draw (straw_tile.webp, farmShedDirt), thick along the walls and at the mills, little in the drive ways.
4. Found by the way: he stood at the stone mill with his hands still, now and then, stuck 46 cm short of the flour bin. farmShedStand takes the last step itself; 3 of 3 runs good (0.2 cm median).
5. The bench: 4.7 cm brush gone (0 arm touches in 94 m).
6. Checked: old saves made on 0518f2e1 (shed done, and shed at half its walls): load, 0 page errors, he sweeps. Saved with the tractor inside: it stands in its bay, door shut, and is greased again. Stages frame to done (dusk, snow). Tractor, big tractor, combine, grain truck out to a field and home on both builds: all arrive; same times but the big tractor home 39 s against 33. Dragon sweeps, Ice King fills the mill: palms 0.2 cm median (pictures looked at, touches of their wings and spikes NOT counted).
## Checks at the end
test:affected against 0518f2e1: 97 files passed. smoke: 0 page errors, 0 local 4xx. build:site, build:web good. No full npm test (as ordered).
solid-check: sweep, sharpen, grease, mill, empty and tractor in the bay: 0 touches in 492 m, 0 arm touches, 0 page errors.
## Open
- West site: only the unit test turns the hall's room both ways. The browser harness leaves the ground of the east farm there, its pictures are no use; no player has a west farm (js/sitemigrate.js).
- By day the lamp's light follows him (one real light): the far end of the hall is dimmer.
- WELDING is still not made. Then the milk house, packing shed, hay shed.
## Commands (S=<scratch>: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json, exported)
- REPL=<folder> keeps play.cjs or perf-shed.cjs open: a .js file put there runs in the page, its answer beside it as .out; window.SHOTS([...]) takes pictures after shots.play.js. A new look in 10 s, not 100.
- ways.play.js, inside1/inside2.play.js (THEN=), stages.play.js, oldsave1/oldsave2.play.js: what each needs is in its first line
- picture sheet for Jeremiah: N/shed.jpg (High; the first twelve before and now, then his six jobs; "04 now" was taken with him, and so the lamp, nearer the mills)
