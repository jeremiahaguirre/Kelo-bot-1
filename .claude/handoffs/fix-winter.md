Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/winter (Winter #1). Merged: origin/main 29c4f99, trial/fortyseventh 29288d7.

Done
- BUG-187 (73baec50, full gates 3063/3063): snow is as deep as drawn (js/seasons.js snowRoofs, snowSlabs, snowBareAt, inSnow, inDeepSnow); the slope at its edges (snowStepFrame, about 10 us a frame); a job is not turned round (snowWalkAwaited, snowOnDeliberateWalk); a walk's clock runs at his wading pace (snowWalkClock, js/postoffice.js).
- BUG-207: the VS-3 bay is in js/matterstate.js matterDryBoxes. By test only, not seen live.
- BUG-209: js/scene.js hallFloorAt. Live, north hangar: samples under the floor 210 of 448 -> 3 of 452 (the 3 are at the threshold); garage hall 0 of 220, on a rerun 1 of 206 (at the threshold).
- After those two: 4 shards of affected tests, 2777 of 2779 pass; the 2 failures (one test, its suite) fixed with a typeof guard and that test rerun. The full npm test has NOT run since 73baec50.

Next, in order
1. BUG-210 snowshoes and skis (not started). Today snowGear() (js/seasons.js) only asks whether he owns them. The coordinator: he sits down, puts them on and takes them off at the door, short, and hangs them up; old saves keep them. Pointers: worn on the ankles like the skates (js/kelo-body.js buildKeloSkateBoots, setKeloSkates; js/weather.js about 685 to 735 puts them on); a place by the door like js/leathergloves.js glovePlacesBuild and gloveAtPlace; models assets/models/items/snowshoes.glb, cross-country-skis.glb. Keep owning (askForSnowGear, seasonSummaryForAI, explore) apart from wearing (snowWalkFactor, snowDepthFor). To decide: doors other than his own, getting into a vehicle with them on, leaving by another door.
2. Live legs not done: shopping, deliveries, drives, bare hands and clothes. Broken-off jobs were only read (js/machines.js about 915, js/projects.js 1146).
3. Every roofed place dry (hangar, north floors, greenhouse, Post Office, cafe, NetNode, boathouse), and Ways on foot's planner against his ice.
4. A whole winter day without a break on the final build, with sleep and shopping; then an old summer save and a deep-snow save, full gates, READY.

Open, unverified
- Snowshoes tested live only in the house and the bay. Farm buildings by unit test only.
- Standing still in deep snow he is on top of it (js/scene.js standing branches have no sink); walking he sinks 28 cm.
- Item models #11 tests a pallet truck in deep snow and may ask. Ways on foot #1 has BUG-211 and got the paces.

Commands (npm run build:site first; each leg about 1 to 2 min)
- Feet: ONLY=house,cafe node .claude/handoffs/fix-winter/feet.cjs $PWD/_site ['A pair of snowshoes'] (SUMMER=1 to compare; low samples on furniture and stairs are the ray, not sinking)
- Legs: node .claude/handoffs/fix-winter/day.cjs $PWD/_site eat|work|north|snow|sleep|free [ms]
- Saves: [SUMMER=1] node .claude/handoffs/fix-winter/oldsave.cjs <main's _site> $PWD/_site
