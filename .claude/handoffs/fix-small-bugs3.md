# Handoff: fix/small-bugs3 (Small bugs #3)
Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/small-bugs3: fix/small-bugs2 87c16ac + trial/eightythird 27fc3ba8. For after the big update, on a yes of its own. Main not merged.
Done (played on LOW and looked at unless said; pictures in fix-small-bugs3/)
- Seen once each, good: the stair rails' posts (BUG-353, stairs.jpg); BUG-360's stars, ice, thought, cafe, meal.
- BUG-363, the push-off (js/vehicles.js BOAT_PUSH, boatPushStart, boatPushPose, boatShoveOff): rowboat (rb.jpg), canoe (cn.jpg), kayak (kk.jpg, one hand). The near hand 0 to 8 cm from the shaft once he has hold of it; the other hand reaches over as the oar comes round and is on it before the shove. The end stays on the dock's edge for the stroke. All three trips out and home true with BUG-382's cure joined (98, 85, 55 s). The canoe's paddle has two grips now (paddleGrips); its built place stays where the GLB wants it (builtPos), or the Blender model is refused.
- BUG-364: solarBringHome's way led over the yard's first bay (SOLAR_HOME_WAY). The exact new lane walked with a pickup in bay 1: ok.
- BUG-367: no fault of the game, a print takes 15 min or more; scripts/all-jobs-list.cjs asked after 11. Asked early he says no; the finished print he fetched.
- BUG-392 (garden: one fruit at a time off its own bed, eatStand in js/kelo-clips.js, js/needs.js), BUG-393 (cafe: ordered by name, mealWanted; bites over the whole meal, cb.jpg), BUG-394 ("Build an okanagan ...").
- The card on a row: back to the dock, bringing it in, back from the lake (was "out onto the lake" to the end).
Already cured in the code, read only, not played: BUG-326 (laHereTitle), 327 (plantAtPanel), 325 (farmGateCross gives the title back), 20 (worldNow in js/vehicles.js). One picture on Low, gone: BUG-253 (ice tiles), 314 (NetNode glow).
Open: one of six whole trips by boat (the rowboat, on its way home) did not get on at (-17.1, 26.1), "held by something moving" (drvLog); I closed the game after a few minutes, not timed, what held it is not known. The same trip after it, on the same code: home in 114 s.
Next, in order
1. The boat still glides backwards into its berth with the oars in, he does nothing (boatTieUp, boatSwingTo).
   And the rowboat's second oar still swings out from the floor to its lock by itself for about a second, up to 2.5 u from his hand, once he is clear of the berth (before, both did).
2. The step in the snow at x 90 to 92, z -8 to -45: the home ground ends at x 90 to 91, the valley's tile is sunk by 0.4 at its first corner inside (js/scene.js siteTileGround), so it lies 10 to 20 cm lower for a metre. Solid world #10's file. BUG-296's dashed line itself was not seen.
3. js/seasons.js snowOffHomeMap: past x -124 / 146 he walks on the drawn snow without sinking (from #2; changing it slows every trip in winter: ask first).
4. Smallest open lines that belong to nobody.
Gates on b2836d4: 3735/3736, both builds, smoke 161 models, 0 page errors, no duplicate names. The one that failed (tests/solid.test.js, one more place in js/vehicles.js that writes his place) is cured after it (boatCarry); its file and the boat tests pass, the full set was not run again.
Not verified: High, frame time, an old save.
Testing: scripts/hot-look.cjs with window.__nodraw=true runs at about 20 fps, drawing at 1.3 (walks then time out and look like bugs). A teleport far away or into a building is no fair start: his drawn body glides after him. He is often busy for a minute after the start: wait for keloIsFree(). Tools: up.sh <port>, run.sh <port> <code>, boatprep.js then boat.sh <port> "A canoe" cn, boatres.sh; S=<folder with p/>.
