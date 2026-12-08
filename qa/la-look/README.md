# LA look and LA fountains: proof (branch fix/std-la-look)

All frames are real 2x: 2560x1600 renderer buffers, captured through CDP and saved as JPEG quality 85. The one exception is look/low/after/home-wide.jpg, which came out at 1280x800 in both Low runs.

## Folders

- **look/<level>/{before,after}**: 7 home and 7 LA views each.
  - Views: street, facade, park, beach, wide, night (22:00), rain.
  - Before = fix/std-la 031886b. After = fix/std-la-look 836676c.
  - Low "after" is the second run, in which each dry view starts dry.
- **fountains/<level>/{before,after}**: the plaza fountain and the park fountain.
  - Views: day, day close-up, evening (21:00), late night (00:30, pump off), rain.
  - Before = a5cedb9. After = afc2ab4.
- **home-flags**: Post Office, cafe and Storehouse roofs, before (0 masts) and after (3 masts). The one home change.
- **logs**: every VIEW line with draw calls, triangles and userData.fx counts, the gate runs and npm test on the trial merge.
- **Scripts**: larig.js, fountainrig.js, flagshots.js, finalset.sh, fountset.sh, gateset.sh, reprove.sh, reprove-high.sh, gateset4.sh. They run with qa/vehicles/dev.js.

## Graphics levels: what "High" really was

Every run marked High in this first set ran at Medium. nextgen-ui.js's 5-second start-up fps check dropped a chosen High to Medium whenever it averaged under 22 fps, and SwiftShader always does. That applies to the "before" runs too.

The fix is on main as 44ba302. The re-proof below shows real High: the rigs set the chosen level back after load and log `LEVEL {"level":"high","shafts":true,"grass":24}`.

So in the two tables just below, the **High rows are Medium** (marked "High*").

## Draw calls in LA, before → after (first set)

| Level | street | facade | park | beach | wide | night | rain |
|---|---|---|---|---|---|---|---|
| Low | 1003→1093 | 603→645 | 1520→1584 | 434→404 | 1022→1056 | 978→1073 | 778→1080 |
| Medium | 1043→1173 | 693→798 | 1792→2092 | 623→606 | 1261→1269 | 976→1105 | 952→1082 |
| High* (ran at Medium) | 1074→1180 | 664→813 | 1775→2019 | 554→604 | 1486→1276 | 967→1248 | 945→1314 |

Home in the same runs: 80–3398 (Low), 142–3436 (Medium), 166–4552 (High*, ran at Medium). LA stays inside home's budget at every level.

## Fountains

Draw calls, before → after, change by −174 to +152 (Low −32..+70, Medium −174..+94, High* −132..+152). An earlier version of this file said −144 to +130; that was wrong.

Drops per fountain in this set: 1560 (Low), 3120 (Medium). The High* run also used 3120 because it ran at Medium. The re-proof shows real High at 3900.

## Re-proof after the review fixes (fix/std-la-look 01a5f96)

Folders: **reproof/<level>/look** (7 LA views) and **reproof/<level>/fountains** (12 views). Logs: logs/reproof/.
- Low and Medium ran on 01a5f96.
- Real High ran on the same code, with the rig re-applying the chosen level.
- The run that was first labelled High ran at Medium again; it is kept only as logs/reproof/high-*.log.

LA draw calls:

| Level | street | facade | park | beach | wide | night | rain |
|---|---|---|---|---|---|---|---|
| Low | 1207 | 668 | 1764 | 456 | 1018 | 1294 | 1060 |
| Medium | 1344 | 814 | 2226 | 580 | 1246 | 1360 | 1244 |
| High (real) | 1352 | 872 | 2298 | 652 | 1288 | 1194 | 1240 |

Home was not re-shot at real High, so there is no real-High home budget to compare these against yet. The highest LA view here (park, 2298) is below the Medium home peak of 3436.

Fountain views: Low 306–1218, Medium 408–1699, High 446–1756 draw calls.

Drops per fountain: 1560 (Low), 3120 (Medium), 3900 (High).

Pump off at 00:30, both fountains, at every level. FON line in logs/reproof/*-fount.log:

    {"hour":0.5,"pumpOn":false,"on":[0,0],"jetsVisible":[false,false]}

The jets run at 11:30, 21:00 and in rain.

The rain frames no longer show dark streaks down the lanes.

## Gates on the head

fix/std-la-look 0bfd5bb merges fix/std-la 4a686be. Trial merge with main 3651cf7 = d95fe1b:
- syntax check clean;
- npm test 212/212 (logs/trial-test-d95fe1b.log);
- build:site ok; build:web ok, with 19 LA scripts in the LA bundle;
- reload, ui, chat, vehicle, haul and basement: page errors none;
- brain test 122/122;
- old save loads (cab built, no page errors).

logs/gateset4.log has these results.

## Gates, first set

Trial merge of 836676c with main db40482:
- npm test 186/186;
- build:site ok, build:web ok;
- reload, ui, chat, vehicle, haul and basement: page errors none;
- brain test 122/122;
- old save loads (cab built, no page errors).

## Not ours

"laState is not defined" (lastore.js:82 initLaStoreUI) appears in every shot run, before and after, including the re-proof.

The park view has a white haze at the right edge. It is in the "before" shots too, so it is not from this branch; its source is not identified.
