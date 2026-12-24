# trial/eightysixth, the third update (Update 3 #1, 2026-12-24)
Base trial/eightyfourth 45d19cf8. NOT live. No AI lines in commits; push only here.
## Joined, in this order
1. trial/eightythird 9cdbb785 (it takes ce952a98 drvWayRound out again; it came back, cured, with step 9).
2. fix/farm-work7 0d682f8d.
3. fix/world-looks2 1492b531 (brings fix/world-looks, fix/small-bugs5, 7e938e95, 356f0a8c). siteTileEdgeNormals is out, TOWN_SNOW_HEM is in.
4. Cherry-picked: 440ca336, 164eee5e. Already in: a15a782d (as 7ddadeb3). 1bd559a3 came with fix/solid-vehicles8.
5. fix/solid-vehicles8 458949e6. Clash js/solarwork.js: SOLAR_HOME_WAY kept, it holds the other side's two points and two before them.
6. fix/hands-items5 c1582a56. Clash js/vehicles.js: both cured BUG-363 (boats). Kept: fix/small-bugs5's BOAT_PUSH, boatDrawIn (tests/boat-push.test.js). Left out: e0f64e28's boatClose, the oars trailed along the hull. scripts/pop-check.cjs: small bugs' version.
7. fix/solid-world10 3a09d1fc.
Never in: b335b064, 710093b3 whole, vsMapFrame 0.25 / solidYardFrame.
8. fix/hands-items6 878a50f5. Clashes: js/skills.js (both named the vehicle he practises on: one skillNounFor, the scooter shares the bike's skill, old levels stay), js/farmmodels.js (the same rule twice for the grain truck, one kept).
9. fix/solid-vehicles9 26d8a416. js/driving.js is its whole file: git had silently dropped the one call of drvWayRound (part 1 had reverted it). Not for bike and scooter.
Join clash cured here: scripts/solid-check.cjs LEVEL asks levelOf (tests/graphics-level-names.test.js).
## Still to come
fix/solid-world11, fix/farm-work8, LA, speed; trial/eightyfifth last. The shas come from the coordinator.
