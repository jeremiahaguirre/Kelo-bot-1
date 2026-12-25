# Handoff: Farm sheds #7 (2026-12-25), branch fix/farm-sheds7 (from fix/farm-sheds6 019a944; main not merged in)
No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-sheds7. Points 1, 2 done; 3 nearly; 4 not begun; 5 plays on the east site, with open ends.
## Done
1. HAY SHED. The upper roof sheet cast (single-sided: throws nothing), the under side did not; now the other way round. Stones gone. Its parts are in building order (braces, bolts and plates hung in the air before).
   Other roofs, N/roofshade.play.js (rays to the sun against what casts; it sees the shade plates too): machine shed, coop 0 points; packing shed leaked through its gables, closed; the milk house got the same plates.
2. N/hay.jpg: before | now, day and evening, with hay, three jobs by day.
3. SNOW ON ROOFS, new: js/farmsnow.js (one blanket a building from its own roof sheets, one draw, winter only): house, porch, barn, sheds, coop. N/winter.jpg.
5. WELD, new: js/farmweld.js, chore 'shed:weld' every 18 days, only once he knows weld_mig. weldRig.away moves the Welding Studio's table to the shed (weldLocal, syncWeldRig, weldHookRest, sparks); the Studio's setup is kept in weldSetup.awayWas and given back. Hinge: tool__hinge, tool__hingecrack in shed_in.py (built by shed.py, stored in workshop.glb). N/weld.jpg.
## Measured
- Hay shed floor, sun through the roof at 11 h: 19 of 26 covered points before, 0 now (9, 16, 18 h too).
- Weld, east: about 95 s from taking the hinge to the end; torch to seam median 0.6 cm (95 % 3.6), left palm 0.2 (0.4), hood hand 1.1 (8.0); hood down and gloves on in every arc frame; 0 page errors.
- West site: bale list, fork, one packing job ran to the end, 0 page errors.
- Frame time beside 019a944, summer, 200 frames, 2 copies: hay yard High +1.0 %, Low +1.8 %; in the machine shed High -0.4 %, Low +2.6 %.
- test:affected --base 019a944: 57 files passed, BEFORE the last weld changes (bead, west guard, tests/farm-weld.test.js); after them only farm-weld ran (3 of 3).
## Open, in this order
a. WEST SITE WELD IS WRONG: torch 8.7 m from the seam (hands too), cause not found. The chore is therefore not offered there (js/farmsheds.js farmShedChores); take the guard out once cured.
b. Low in the machine shed +2.6 %, over the 2 % limit: about 4 more draws (hook, hood, torch, gloves of farmWeldMake). Join them, or show them only close by.
c. Weld touches: 3, not 0 (1.1 s, worst 9.9 cm); one is a glove against something, the others not looked into. `JOBS=1 node scripts/solid-check.cjs shedweld`.
d. The bead kept on the hinge (farmWeldBeadKeep) was rewritten; not looked at close up. The hinge was not seen lying on the bench in the last pictures (the camera's view or a fault: look).
e. The welder's gas and wire are not used up or asked for; hood and gloves count as the corner's own. Ask the coordinator if that is right by the supplies rule.
f. West probe job: never seen to its end (cut off by my clock twice, the last run ended in an error I did not trace).
g. Point 4 whole: feeding by hand with the walk to the pen, farm2FeedReview.
## Not checked
- Winter frame time (the snow blankets draw only then); the cut-short weld and a reload in its middle, live; old save; other skins; the weld in the evening.
- 'well' (pump house): 3 to 5 points near its edge see the sun through the roof; packing shed 2 inside at 16 h (window?); milk house's front wall line. The farmhouse porch was not checked by itself.
- In the roof stage of the hay shed the upper sheets come one step before the under side: no roof shade for that step. Sign and tools appear at "done".
## Commands (export S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; apt-get install python3-numpy; npm run build:site)
- NODRAW=1 node $N/play.cjs _site $N/weld.play.js '{}' (SITEID=west); pictures: LEVEL=high OUT=$S/x ... '{"n":4,"gap":2600,"shots":[["Welding","him",0,48,0.75,2.4]]}'. About 60 to 100 s each.
- NODRAW=1 LEVEL=high node $N/play.cjs _site $N/roofshade.play.js '{"hours":[11],"keys":["shed"]}'; stages: $N/stages.play.js; one building a browser, or it takes over 2 minutes.
- SAVE=$S/farm.json node $N/perf-farm.cjs <base>/_site,_site x high|fast hayyard,shedin 200 2 (nothing else running)
