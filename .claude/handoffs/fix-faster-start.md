Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/faster-start (Faster start #1, 2026-12-23), game code f274c816, trial/eightyfourth 06fb772e joined; main never merged into it
Cause of BUG-338: the game's own script work, late small files before the town's models, and more shaders before the first picture. Software drawing, 4 cores; NO graphics card, no Windows machine, no real phone measured.
## First picture, ms, medians (scripts/start-probe.cjs NODRAW=1, real shaders, in turns)
| What | main | trial ca6be97d | this branch |
|---|---|---|---|
| High cold, 6 starts (before the last two commits and the join) | 6427 | 10782 | 7315 |
| High cold, 3 starts, everything joined | 5310 | 9741 | 6680 |
| High cold / warm cache, 3 starts | 7641 / 4065 | 9797 / 5786 | 6915 / 4737 |
| Low 390x844, 4 starts | 4729 | 6430 | 5960 |
| Low 1280x720, 5 starts, older step (m5) | 4599 | 6254 | 5790 |
GOAL "not slower than main" NOT reached (one set of three was faster, main scatters 5.6 to 8.8 s). Script work alone (LIGHT=1, 5 starts, older step): High 4541 / 5996 / 5434, Low 3638 / 5010 / 4652.
After the showing (LIGHT=1, 30 s, ONE start each): longest frame 126 -> 88 ms.
## Done
- js/shaderwarm.js: shaders asked for when the world stands, for the lamp count of the last start (localStorage kelo1_start_lamps, new game 15); effects, sky photo and shadows too; models' as they come; one stand-in a material and kind; pictures unpacked beside the game; 4 hidden frames a second.
- Town models first and in before the showing (on the trial post office, storehouse, museum came after it); 6 files at once until then; waits 3.5 s at most.
- Ground heights, road cut, joins, relief, ice, shore: 244 ground and road meshes, 32 drawn surfaces and reliefs, 86 picture files the same to the last bit.
- Street lamps: their glow stuck at another hour when the first lamp was out of view (main too); now follows the hour. This one IS a visible change.
- Checks: affected tests 437 files passed (before the lamp line and the join); after them 68 nearest files 923 pass, 0 fail; smoke 161 models, 0 errors; a save from main loads, 0 errors. Full gates NOT run.
- Pictures trial against branch (scripts/start-pictures.cjs, High and Low, town and Workshop): Workshop same; town only footprints, snow, a snowman and the lamps.
## Next, in order
1. Skins, NOT begun: fix/skins3 12ead159 against trial 3c44fd44, second visit with the Phoenix at 20 Mbit first (11.5 against 7.7 s reported by Skins #11); start-probe has no line speed yet (CDP Network.emulateNetworkConditions). Only the worn skin may load.
2. The rest of the gap: about 20 shaders more than main (each about 0.2 s of processor time in software drawing), signs' lettering, roadLayout, loading bays (roadsCutDrawn works out all normals again). Not tried: preparing only what is in view (26 fewer): a freeze when he turns the camera at once.
3. Not measured: old save's start TIME, an old save made in LA, real download, frames 30 s on Low.
4. 8 oil-change items in the Workshop still come after the showing, as on the trial.
## Commands
`NODRAW=1 AFTER=0 node scripts/start-probe.cjs main=DIR,mine=DIR 5 high` (LIGHT=1 script work only, scatter 0.3 s; WARM=1, SIZE=390x844, STEPS=1, FILES=1, GL=1). Nothing else beside it; compare only starts of one set. `node scripts/start-pictures.cjs A B OUT high town,workshop 12.5,1`
