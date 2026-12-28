# Handoff: Farm sheds #8 (2026-12-25), branch fix/farm-sheds8 = fix/farm-sheds7 + fix/farm-join3 (ddffe0b2)
No AI lines in commits, no pull request. H = .claude/handoffs/fix-farm-sheds8. Points 0, 1, 2 done; 3 to 6 NOT begun; 7 done for what is here. Main not merged in.
## Done
0. fix/farm-join3 merged (GEMINI.md and scripts/solid-parts-out.cjs by hand: both sides' parts kept, 191 parts load).
1. WELD (js/farmweld.js). Causes of the touches: farmWeldGo said "there" 0.8 m short, so he pulled his gloves on beside where they lay and welded a metre from the table; the torch lay on his left (cuff through his chest); aimed at once while the wrist still turned. Now: he walks that bit in checked steps, stands with the seam before his right shoulder, the torch lies on his right (weldRig.away.gunRest, only in the shed), farmWeldAim comes down onto the seam.
   - Gas and wire: the Welding Studio's own stock (farmWeldPlan, useWeldSupplies), one weld's worth a weld; without it groundworkReady asks at the Post Office (new option `job` in js/groundwork.js: no hood or gloves asked for), again at most every 4 minutes.
   - Led away in the middle (moved over 0.6 units, or riding) he stops: FARM_WELD_LEFT.
   - The mended hinge stays on the bench till he is 12 m off (it went from under his hands). H/weld.jpg.
   - West site: checked in the code: farmMigrateSave (js/sitemigrate.js) moves a west farm to the east at every load; the survey refuses west ("too steep a climb for the lane"). The weld stays switched off there.
2. FRAME TIME: the corner's still things joined (farmWeldStill): hook, hood and torch 12 draws -> 3, gloves joined too; the cracked hinge (4 draws) only within 12 m of the camera.
## Measured
- shedweld: 0 touches, 39 m walked, the job "done" (seeds 7, 21, 33; after the joining seed 7). Torch to seam median 0.5 cm, 95 % 0.6 (was 3.6); left palm 0.2 / 0.4.
- Stock 8 -> 7 and 6 -> 5 after a weld; empty: 2 requests, no more the second time; second task in mid weld: arc, hood, gloves, hinge back, one weld's stock used; reload in mid weld: all back, the weld is due again, no stock used.
- Frame time beside ddffe0b2 (the joined farm WITHOUT sheds7 and sheds8; not 019a944), 2 to 3 copies. Shed: Low summer +0.8 %, winter -1.2 %; High summer +1.7 %, winter -0.6 %. Hay yard: Low winter -3.7 %, High winter -1.4 % (an earlier shorter run read +2.7 %); summer, before the joining, Low +0.2 %, High -0.3 %. One copy differs from the next by up to 4 %: read the mean, not one copy.
- test:affected --base ddffe0b2: 68 files passed. Smoke: 168 real models, 0 page errors, 0 local 4xx. build:site and build:web built.
## Open, in this order
3. The pen's heap of hay: `tuft('tool__heap', ...)` in tools/blender/farm/hayshed.py lines 90 to 93 is a smooth 11-sided lathe with 110 blades: that is the lens. Used by js/farmhay.js farmHayPiece('heap') (line ~112, grows by scale). js/farmpack.js has a 'heap' of its own (vegetables). Why it looks greenish and see-through I did not look into.
4. Feeding by hand, farm2FeedReview. 5. Snow on the grain bins' cones, porch steps. 6. Old save with a farm; one with half the sheds built.
- Before the first weld no gloves lie on the table (farmWeldGlovesKeep makes them only in the first weld): seen in the picture.
- The Studio's own torch rest (WELD_GUN_REST) is on his left there too: whether his cuff goes through his chest in the Studio was not looked at.
- Not checked: other skins welding; the weld in the evening; the weld on Balanced.
## Commands (S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; npm run build:site)
- NODRAW=1 S=$S node $H/play.cjs _site $H/weld.play.js '{}' ; $H/weldcut.play.js '{"mode":"empty|whole|task"}' ; reload: THEN=$H/weldreload.play.js and '{"mode":"reload"}'. About 40 s each.
- Pictures: W=960 HH=540 LEVEL=high OUT=$S/x node $H/play.cjs _site $H/weldpic.play.js '{"shots":[["name","mood starts with"|"END",ms,["him"|"seam"|"bead",angle,distance,height,look up,fov]]]}'
- JOBS=1 LOG=1 node scripts/solid-check.cjs shedweld : must say "done" (it needs the gas and wire the part gives him).
- [DAY=20] SAVE=$S/farm.json node $H/perf-farm.cjs <base>/_site,_site x fast|high shedin|hayyard 200 3 : over 2 minutes, in the background, nothing else running.
