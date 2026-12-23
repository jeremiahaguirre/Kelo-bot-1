Follow GEMINI.md section 3 and 4.5 owners.
# fix/faster-start3 (Faster start #3, 2026-12-23), on trial/eightyfourth 45d19cf8; software drawing, 4 cores; NO graphics card, NO real phone measured
## Result for part 1 (BUG-416)
41ae8214 + js/chunks.js of 0047910d against main 9535305d, the same walk, 0 to 30 s after the showing, 4 + 4 starts, script work only, own work a frame (mean):
| | main | part 1 | |
|---|---|---|---|
| High | 13.59 (15.1 12.2 14.3 12.8) | 12.46 (12.9 13.0 12.9 11.0) | -8.4 % |
| fast 390x844 | 8.18 (8.6 7.7 8.0 8.4) | 7.99 (7.6 8.7 7.9 7.8) | -2.3 % |
Windows 0-5 / 5-15 / 15-30 s: High +12.2 / -0.9 / -18.7 %, fast -0.2 / +0.6 / -5.2 %.
- The old "12 %" compared different days: left alone he does something else in every start, also with the same dice. Compare only with ROUTE= or standing.
- Without 0047910d (a2adc25e) fast was +5.5 % on the first snow-free walk (its way back differed between starts).
- Still dearer on High in the first 5 s: hooks +1.3 ms (shapes sent ahead 0.40, shadow and picture joins 0.5, drive ground 0.2), picture +0.9.
## For part 2
- 440ca336be24cd11bb73efccab46b364caa40996 (js/shaderwarm.js, one line): the arc's light (KELO_ARC) is on him and the welding corner before the first compile. Late shaders on High 31 -> 23 in 18 s, at the showing 137 -> 140 (1 start each). First picture not later (3 + 3 starts, medians 25.0 / 23.9 s with real shaders in software). 19 affected test files pass. Seen at noon and night: same look, not pixel for pixel (he breathes, snow falls). High only; fast not looked at.
## Tried and NOT pushed
- vsMapFrame 0.25 ms on foot (js/vehiclesolid.js, owners agreed only if the first drive's longest frame does not grow): 8 + 8 first drives begun 20 s after the start, High, longest frame: before 31 28 27 32 27 29 30 32, after 34 38 27 33 28 29 45 33 ms. The map is less often complete by then. Condition not met. (At 8 s, map empty on both: 25 30 27 / 34 28 32, so the scatter is large.)
- solidYardFrame 0.5 ms (js/solid.js, owner's condition: a round under about 1 s): first round in town 2.2 -> 3.8 s, the next 0.4 -> 1.3 s. Not met. Farm not measured.
## Open
1. Late shaders left (23): oilStill 4 (1.7 s), weld hood, gun, crane, vise 5 (1.3 to 6 s), pictureBatches about 6 (14 s), meadowRocks 1, sheets made and gone (fin:*, town_lamp_metal, nothing in the scene wears them) about 5. Main has 17.
2. The first 5 s on High (above).
3. 5 shaders at the first quarter turn in the Workshop: not looked at.
4. The start with the skins (fix/skins4) and the last 1.0 s of the start: not begun, see fix-faster-start2.md.
5. BUG-453 (he wades at z 8 beside clear ground at z 7.6): not mine.
## Tools (scripts/)
start-windows.cjs: own work in windows, part by part, counts by top child; ROUTE='5,2 18,7.2 5,2 -9,-4.6' (he stops at 15,7: the later points are never reached, on both alike). late-shaders.cjs: shaders after the showing and what for. first-drive.cjs: longest frames of a drive begun so many seconds after the start. Starts scatter by 4 ms a frame: 4 in turns, one browser alone.
