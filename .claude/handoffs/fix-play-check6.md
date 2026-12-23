# Play check #6: handoff (2026-12-23, 19:45 UTC)

Branch `fix/play-check6`. Task: play the jobs that drive or ride again with the corrected clock, trial/eightythird against main, before part 1 goes live.

## Result
No job I played that finishes on main (25111ca) is lost on the newest trial. Most jobs were played once; the tables below give every run.

Cured here, all with a test, on the trial already unless said otherwise:
- BUG-381 the snowmobile never left its bay: its riding mode 'snow' was unknown to `drvRiding()` (js/driving.js). tests/snowmobile-way.test.js
- BUG-388 a survey stake held the bulldozer grading a new farm (js/farmland.js `farmStakeFrame`, `farmStakeSpots`). tests/farm-stakes.test.js
- BUG-388 the lane: dump truck in the grader's place (js/farm.js `farmLandStep`). No test of its own, played once (1768 s).
- An implement or header lays a stake flat too: tested, not yet seen in the game.
- The checker (scripts/all-jobs*.cjs): when he is free in LA; no farm machines on bare land; post driver, orchard tools and a survey in the prepared farm.

BUG-417 (tedding, "parking the field machine"): failed 1 of 1 on cbe1370, fine 2 of 2 on 54b44a86 (523 s, 462 s; main 461 s). No change of mine.

## Fail on both builds, so not lost, still open
- do:solarBringHome "way blocked"; farm:field harvest "reaching the header"; farm2:SprayOrchard apple; farmland:lane on the west site (a farm I set up by hand).
- trip:snowmobile says true on both but turns round near (43,-7); the mountain place is (50,-16).

## Slower on the trial than on main
- The compact farm tractor circles about 185 s between the implement rows before it goes home. Orchard spray (field) 989 s against 586: 102 s taking the sprayer back and 226 s parking, neither of which main's job shows. Cultivate 985 against 612 and dig 956 against 684 use the same tractor; the cause there was not looked at.
  Repeat: `farmCompact.js` here. Reading, not proven: `drvWideLeg` picks the way round the row now west, now east after every manoeuvre. Belongs to the owner of js/driving.js; Driving #36's session is inactive, my message to it was not delivered.
- The snowmobile's ride out and home: 159 s against 61 s.

## Seen, not followed up
- Putting the tedder back: within 0.3 s it went from (364.3,-134.1) behind the tractor to its place (368.8,-130.8), a quarter turn round. Looks like a jump.
- The snowmobile on its trailer cannot be played as a trip on either build: no day of the year (every 8th on the trial, every 40th on main) has snow a truck gets to but none in the yard.

## Not checked
farmland:clear and drain; the whole fence (days of work; the last 1.5 % is the same on both, 1724 and 1725 s); full `npm test`; frame times; old saves with stakes; main for sky lounge and office shift and for most LA jobs (they finish on the trial side).

## Tools here
`follow.cjs`: copy it to `scripts/` and run `node scripts/follow.cjs --site <_site> --out <dir> --key <job> --day 140 --prep farm --cap 1800 --step 2000`; `--runfile x.js` plays a script instead of a job. It prints as it goes, with what holds him (NOTE lines).
`haul.js` snowmobile out and home (day 20), `laDay.js` the whole LA day, `farmbFence.js` last stretch of fence (prep farmbare), `farmCompact.js` the circling (prep farm).

## Every run, in order
Builds: main 25111ca; trial cbe1370; fix, fix2, fix3, new: the trial with my changes at that hour (new is the latest). Names with a number are repeats. Runs named applePick (first), land_*, stake_* and the first bare_* used a prepared state that was corrected later.

| job | build | gives back | game s |
|---|---|---|---|
| farm_field_spray | trial | true | 452.4 |
| haul | trial | from 31.9,-4.6 / to the road end false at 30.8,-5.4 short 256.5 19s /  | 18.6 |
| farm_field_disc | trial | true | 515.3 |
| do_solarBringHome2 | trial | {\"ok\":false,\"reason\":\"way blocked\"} | 31.7 |
| farm_field_cultivate | trial | still at it | 900 |
| do_solarBringHome | main | {\"ok\":false,\"reason\":\"way blocked\"} | 24.7 |
| haul | main | from 31.9,-4.6 / to the road end true at -169.5,-164.8 short 0.5 35s / | 61 |
| haul2 | trial | from 31.9,-4.6 / to the road end false at 30.8,-5.4 short 256.5 19s /  | 18.6 |
| farm_field_dig | trial | still at it | 900 |
| farm_field_orchardspray | trial | still at it | 900 |
| farm_field_cultivate | main | true | 612 |
| farm_field_seed | trial | true | 386.2 |
| farm_field_cultivate2 | trial | true | 985.4 |
| farm_field_harvest | trial | {\"type\":\"time\",\"label\":\"reaching the header\",\"retry\":true,\" | 50.5 |
| farm2_Pick_apple | trial | {\"type\":\"delivery\",\"label\":\"the orchard ladder and picking bags | 0 |
| farm2_Prune_apple | trial | {\"type\":\"delivery\",\"label\":\"the pruning shears and loppers\"} | 0 |
| farm2_FeedCattle | trial | true | 733.7 |
| own_getStuckInSnow | trial | undefined | 3.5 |
| farmland_grade | trial | {\"type\":\"time\",\"label\":\"crossing the site\",\"retry\":true,\"un | 559.3 |
| farm_field_harvest2 | trial | {\"type\":\"time\",\"label\":\"reaching the header\",\"retry\":true,\" | 50.5 |
| farm2_SprayOrchard_apple | trial | {\"type\":\"time\",\"label\":\"a clear approach to the field\",\"retry | 467.3 |
| farm_field_harvest | main | {\"type\":\"time\",\"label\":\"reaching the header\",\"retry\":true,\" | 25 |
| applePick | trial | still at it | 1800 |
| farmland_grade2 | trial | {\"type\":\"time\",\"label\":\"crossing the site\",\"retry\":true,\"un | 559.3 |
| applePrune | trial | true kg 0 picked 0 pruned undefined | 1646 |
| farm2_SprayOrchard_apple2 | trial | {\"type\":\"time\",\"label\":\"a clear approach to the field\",\"retry | 467.3 |
| applePick2 | trial | true kg 0 picked 192 pruned undefined | 1377.3 |
| farmland_grade3 | trial | {\"type\":\"time\",\"label\":\"crossing the site\",\"retry\":true,\"un | 559.3 |
| farmland_grade | main | still at it | 1800 |
| farm2_SprayOrchard_apple | main | {\"type\":\"time\",\"label\":\"a clear run across the field\",\"retry\ | 205.6 |
| applePick | main | true kg 0 picked 192 pruned undefined | 1277.7 |
| farm_field_dig2 | trial | true | 955.8 |
| stake_grade | fix | {\"type\":\"time\",\"label\":\"crossing the site\",\"retry\":true,\"un | 821 |
| farm_field_dig | main | true | 684.1 |
| farm_field_orchardspray2 | trial | true | 988.9 |
| la_shop_motors | fix | done | 188.6 |
| la_motors_lounge | fix | done | 253.1 |
| la_shop_bikeRental | fix | done | 202.3 |
| bare_grade | main | {\"type\":\"time\",\"label\":\"crossing the site\",\"retry\":true,\"un | 2475.5 |
| bare_lane | fix | {\"type\":\"time\",\"label\":\"reaching the lane\",\"retry\":true,\"un | 298.6 |
| bare_grade | fix | ERROR TypeError: Cannot read properties of undefined (reading 'find')\ | 2884.4 |
| la_coast_wheel | fix | done | 331.2 |
| disc | fix2 | true | 515.3 |
| la_coast_coaster | fix | done | 174.9 |
| la_coast_carousel | fix | done | 154.6 |
| la_coast_bikeRental | fix | done | 354.4 |
| la_motors_lounge | main | done | 245.2 |
| la_stroll | fix | done | 124.3 |
| bare_fence | fix2 | {\"type\":\"delivery\",\"label\":\"the fence post driver\"} | 0 |
| la_shop_sunsetThreads | fix | done | 264.6 |
| west_lane | fix3 | {\"type\":\"time\",\"label\":\"reaching the lane\",\"retry\":true,\"un | 90.2 |
| la_shop_brightByte | fix | done | 253.8 |
| bare_lane | fix2 | true | 1768.1 |
| west_lane | main | {\"type\":\"time\",\"label\":\"reaching the lane\",\"retry\":true,\"un | 409.4 |
| bare_fence | fix3 | still at it | 4000 |
| day | new | phase home at 1117s free true then Back home / Putting away 5 things f | 1125.7 |
| bare_lane | main | {\"type\":\"time\",\"label\":\"reaching the lane\",\"retry\":true,\"un | 2806.4 |
| la_shop_casaLuz | fix | done | 223.2 |
| fence_end | new | true fenced 1 | 1724.4 |
| fence_1000 | main | still at it | 1000 |
| la_shop_starLane | fix | done | 198.3 |
| fence_end | main | true fenced 1 | 1725 |
| la_shop_pacificSurf | fix | done | 177.7 |
| la_shop_beachGear | fix | done | 185.4 |
| la_pier_obs | fix | done | 156.8 |
| la_coast_arcade | fix | done | 325.6 |
| la_coast_foodStalls | fix | done | 320.1 |
| la_coast_pierPretzels | fix | done | 144.5 |
| la_coast_pierLemonade | fix | done | 124.3 |
| la_coast_pierTackle | fix | done | 155 |
| applePrune | main | true kg 0 picked 0 pruned undefined | 1496.1 |
| la_coast_iceCream | fix | done | 129.3 |
| la_coast_pacificSurf | fix | done | 462.5 |
| la_studio_star | fix | not there | 0 |
| la_coast_beach | fix | still at it | 900 |
| la_studio_act | fix | still at it | 900 |
| la_star_earned | new | place true  ran undefined arrived true | 67.5 |
| day | main | phase home at 2792s free true then Putting away 2 things / Checking in | 2823.7 |
| la_star_earned | main | place true  ran undefined arrived true | 67.4 |
| la_studio_star2 | new | not there | 0 |
| la_studio_star | main | not there | 0 |
| la_downtown_penthouse | fix | still at it | 900 |
| la_city_bank | fix | done | 88.7 |
| la_city_cafe | fix | done | 353.1 |
| la_city_park | fix | done | 566.9 |
| la_downtown_skyLounge | fix | still at it | 900 |
| la_pier_end | fix | done | 435.4 |
| la_city_officeTower | fix | still at it | 900 |
| long_beach | new | done | 1165.2 |
| long_act | new | true | 1232.5 |
| long_beach | main | done | 1150.8 |
| long_pent | new | done | 933.6 |
| long_act | main | true | 1233.6 |
| SprayOrchard | fix | {\"type\":\"time\",\"label\":\"a clear approach to the field\",\"retry | 447.1 |
| long_pent | main | done | 932.6 |
| farm_field_orchardspray | main | true | 586.2 |
| long_lounge | new | done | 928.3 |
| farm_field_fertilize | trial | true | 471.1 |
| farm_field_mow | trial | true | 513.7 |
| farm_field_ted | trial | {\"type\":\"time\",\"label\":\"parking the field machine\",\"retry\":t | 497.1 |
| farm_field_rake | trial | true | 557 |
| farm_field_balesq | trial | true | 453 |
| farm_field_bale | trial | true | 606.1 |
| farm_field_plough | trial | true | 605.5 |
| long_office | new | true | 3719.6 |
| ted | main | true | 460.9 |
| tedx | new | true | 461.9 |
| ted | new | true | 522.9 |