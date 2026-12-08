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
- **Scripts**: larig.js, fountainrig.js, flagshots.js, finalset.sh, fountset.sh, gateset.sh. They run with qa/vehicles/dev.js.

## Draw calls in LA, before → after

| Level | street | facade | park | beach | wide | night | rain |
|---|---|---|---|---|---|---|---|
| Low | 1003→1093 | 603→645 | 1520→1584 | 434→404 | 1022→1056 | 978→1073 | 778→1080 |
| Medium | 1043→1173 | 693→798 | 1792→2092 | 623→606 | 1261→1269 | 976→1105 | 952→1082 |
| High | 1074→1180 | 664→813 | 1775→2019 | 554→604 | 1486→1276 | 967→1248 | 945→1314 |

Home in the same runs: 80–3398 (Low), 142–3436 (Medium), 166–4552 (High). LA stays inside home's budget at every level.

## Fountains

Draw calls, before → after, change by -144 to +130. The fountain views run 306–1590 at every level.

Drops per fountain: 1560 (Low), 3120 (Medium). The High run also used 3120; the full 3900 for High is fixed in 05aa67f, which was not re-shot.

## Gates

Trial merge of 836676c with main db40482:
- npm test 186/186;
- build:site ok, build:web ok;
- reload, ui, chat, vehicle, haul and basement: page errors none;
- brain test 122/122;
- old save loads (cab built, no page errors).

## Not ours

"laState is not defined" (lastore.js:82 initLaStoreUI) appears in every run, before and after.
