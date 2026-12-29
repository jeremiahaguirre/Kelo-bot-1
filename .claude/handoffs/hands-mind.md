# Hands and mind #1 (2026-12-29), on fix/hands-mind. READ FIRST. For whoever comes next

From trial/update4c 7fc15cfd9 (contains b25687ca7). Finds: Camera #10, .claude/handoffs/fresh-eyes.md on origin/fix/fresh-eyes3b (BUG-689 to 692).
"Played" = run in the game and looked at in pictures or in the log. Everything else is code only and says so. Live = main 3d6f65ad1, looked up in the code.

## What was done
| find | cause | cure | played? | live has it |
|---|---|---|---|---|
| 689 garden food | the thing was there but wrong: carrot 57 cm long beside his fists, peach 4.7 cm; the movement went to a plate at his hip; his back to the lens | js/bites.js: peach, tomato, carrot, blueberries as real-size Blender models, whole and after every bite; one fist (userData.fist, js/animations.js); new movements eatStand, eatLong, eatPalm; one piece (blueberries two), 35 to 60 s | yes, all four; peach by the follow camera | yes |
| 689 LA stall food, Storehouse snacks | the same movement | the same eatStand and one-fist rule | NO | yes |
| 689 blush | at every touch the brush was laid down and picked up | brush and wipe in his fist (laMakeupFist, laMakeupPose); hand raised a little after the pictures | yes, but for that last raise | yes |
| 689 drinking at the lake | crouched 60 s, nothing to his mouth, card "Getting a drink" | drinkScoop, card "Drinking from the lake", 24 s | yes, at the new spot too (sheet 2) | yes |
| 689 taking a print off | 59 s with empty hands | the scraper of the bench (print-scraper.glb), taken and put back | yes, the step by itself | yes |
| 689 felling, splitting | fetchFromStorehouse gave up without a word while a visit indoors was still on | interiorVisitOver (he comes out first); no axe in hand, no felling | begun at NetNode: he came out, fetched the axe, chopped with it (sheet 2); cut off after 150 s, splitting NOT seen | yes |
| 689 casting concrete | any "shovel" could be the snow shovel; it dug through all four steps | jobToolName, TOOL_NEEDS.dig leave the snow shovel out; three steps by hand, the card says so | NO | yes |
| 690a shovel card | digAt wrote its card over a walk to somewhere else, again and again | said and written once, no card; no wish to dig while he waits for it | yes | yes |
| 690a others | read through every job that walks and then asks (script, not a proof) | the grain dryer's propane is looked up before he sets off | NO | not looked up |
| 690b NetNode's door | any busy second while he sat inside counted as "done": out after 1.5 s, nowhere to go | he sits (150 s at the most) until his target moves; then steps aside from the door; thinks in his chair or at a quiet spot | yes | yes |
| 690c viewpoints | on West Road, Pass Road; a painting spot on the bypass | moved beside them | NO (test) | yes |
| 690d cards | nobody took the card down | idleCardTick: "At the lakeshore"; "Out of the basket for a moment" | first yes, balloon NO | yes |
| 691 cafe paving | the ground there lay at -0.19 to -0.25, the lake at -0.18 | siteNaturalHeight: a bank at -0.10 along the promenade, x -27 to -5 | yes, two pictures: the paving is dry (sheet 2); the cafe's tables and door step not looked at closely | yes |
| 691 e-scooter plug | choreGo waited 8 s before "as near as he gets" counted, and he stood upright | 2 s (every chore) | cause timed, cure NOT replayed | yes |
| 691 gold vein | there was none; the green lumps are meadow shrubs | js/goldvein.js, gold-vein.glb, its face to him | yes | the card has other words there |
| 692 steam | balls of six sides, unlit | steamPuff (js/plantmodels.js): LA's stalls, chimney, espresso, stove, Workshop exhaust; darker at night | LA's stalls at noon: no discs any more, but the soft steam itself could NOT be made out in four pictures; the other four places NO | yes |

## 1. Changed but NOT played. One line each, with the command
PLAY = `node scripts/play-check.cjs --size 480x300 --mode follow --level balanced --day 200 --hour 11 --seed 7 --big --every 2 --game 200 --out <dir> --do ` ; JOBS = `node scripts/all-jobs.cjs --hands 1 --jobs 1 --cap 600 --out <dir> --only `
- LA stall food on the new movement and in one fist: JOBS `'^la:'` with `--la 1` (look for the cards "Eating ...", "Drinking ...")
- Storehouse snack: JOBS `'^do:eatStoredFood$'` (seen on the build before the new movement only)
- splitting the wood with the axe: JOBS `'^shape:chop a tree$'`
- casting concrete, three steps by hand and one with the shovel: JOBS `'^do:makerCastRun$'`
- the scooter plugged in without standing about: PLAY `.claude/handoffs/hands-mind/scenes/plug.x.js` (10 s of standing before the cure)
- the west meadow and Pass Road beside the road: PLAY `"put(-40,4); return doReadyDeed(pbLookRound(GOAL_SPOTS[2]))"`, and GOAL_SPOTS[4] from put(50,-40)
- the balloon stop's card: JOBS `'^do:flyBalloon$'`
- the dryer's propane: JOBS `'^farm2:unload, dry and mill$'`
- the soft steam: LA PLAY `scenes/steam.x.js` (move the lens nearer, and try the evening); chimney, espresso, garden stove, Workshop exhaust: no scene made
- setting up a print, his hands at the printer now: JOBS `'^do:printSomething$'`
- the blush after the hand was raised: PLAY `scenes/blush.x.js` with `--from 87 --game 106 --every 0.8`

## 2. The ladder's end through the pickup (36 s, seed 23): NOT begun
js/solarwork.js SOLAR_HOME_WAY turns at (20, -6.3); facing west its rear end reaches x 22, the pickup stands at (24.2, -4.6) in farm.json. Idea, not tried: turn at about (19.6, -7.9).
Play: PLAY `"return solarBringHome()"` with `--save farm.json` (the farm save on origin/fix/fresh-eyes3b).

## 3. Cards of hand work not seen yet: 83 of 114
The survey got through 71 of 116 jobs at home and 5 of LA and the farm. To go on: `node scripts/all-jobs.cjs --hands 1 --jobs 1 --group 4 --la 1 --cap 300 --cap2 301 --only '^(la:|farm2:)' --out <dir>`,
then `node scripts/hands-table.cjs <dir>` (EMPTY and OFF first) and `node scripts/hands-cards.cjs --write <dir>`.
- additive.js: Digging the part out of the build unit
- agent.js: Welding a stand-in for the ${thing}
- assembly.js: Writing the bill of materials ; Welding: 
- bom.js: Packing tape (mold edges) ; Sanding sealer (aerosol)
- coderequests.js: Writing to the person who codes his world
- companions.js: Playing with ${n}
- cratepad.js: Unpacking the crate of ${c.what}
- earthworks.js: Digging the side ditch
- electronics.js: Writing the firmware ; Scraping the enclosure off the bed ; Screwing the lid shut
- emptypallets.js: Making room in parking bay 1
- farm.js: Digging the drainage ditches
- farm2.js: Planting the orchard ; Planting the orchard: row ${r + 1} of ${T.rows}
- farm2year.js: Feeding the cows ; Feeding hay by hand ; Filling the hen feeder ; Grinding layer mash ; Treating ${a.name} ; Packing eggs ; Picking the ${C.label.toLowerCase()} ; Washing and packing ; Pruning the ${crop} trees
- farmcoop.js: Scraping the droppings board ; Filling the drinker
- farmdata.js: Packing table and roller conveyor 4 m
- farmhouselife.js: Washing his hands in the mudroom ; Having a shower ; Writing up the farm papers ; Reading in the chair by the window
- farmmilk.js: Filling the bottles ; Reading the tank
- farmpack.js: Washing the harvest
- farmsheds.js: Sweeping the workshop ; Sharpening the mower blades ; Greasing the ${name}
- farmweld.js: Welding the cracked gate hinge
- fueldepot.js: Filling the fuel trailer ; Filling a can with ${fuel} ; Pouring ${fuel} into the ${fuelPlain(v)}
- heavygoods.js: Making room at the Post Office
- itemuse.js: Making a little fire on the beach
- knowhow.js: Stargazing through the telescope
- lacoast.js: Playing an arcade game ; Waxing the surfboard
- ladowntown.js: Making a coffee in his kitchen ; Having a coffee at Café Solana
- landscape.js: Digging out a little hollow
- lastudio.js: Reading the casting notices ; Brushing on blush ; Sticking on a star ; Wiping off the make-up
- mining.js: Filling in an old hole ; Jackhammering through rock ; Digging at ${placeLabel}
- needs.js: Drinking from the lake
- orders.js: Packing: ${short}
- plantcare.js: Filling the watering can at the tap ; Watering his plants ; Watering ${t.label} ; Feeding his plants with ${pcFeedOf(fert).label}
- plants.js: Feeding cold aggregate ; Pouring the concrete
- projects.js: Sawing logs into rough boards ; Sawing the pieces to length ; Measuring and squaring it ; Sanding it smooth
- quarry.js: Drilling and blasting
- reading.js: Reading on the couch
- shopmaker.js: Wiping it dry ; Shovelling ready-mix into the form ; Making ${o.dish} for ${o.for}
- snowwork.js: Shovelling the path
- trips.js: Digging with the excavator
- weather.js: Drilling a test hole in the ice
- woodshop.js: Sawing to the line ; Sanding the edges ; Making ${wsWhat(pr.name)} in the woodshop
- workshop.js: Welding: ${title}
- workshopnorth.js: Grinding out the frame crack

## 4. The rest
- "Stands with the chair between his legs" (5860 s, seed 7): did not come again; sitting down, getting up and a visit cut off while he sat down were looked at, all clean. The filmed day cannot be replayed on this trial, it drifts.
- The e-scooter red ghost on its side (new game, seed 7, 2160 s): not looked at. Its kickstand is there and comes down when it is parked.
- GEMINI.md and .claude/tasks.md are not changed on this branch.

## Finds, not mine, no number
- "Servicing the silo dust collectors": 114 s of the drill movement with nothing in his hands (js/plants.js, Every job #3).
- The meadow's shrubs look like smooth green lumps from close by (js/meadowlife.js, not looked into).

## Tools
scripts/hands-page.js (all-jobs --hands 1: what is in his hands under every card), scripts/hands-table.cjs, scripts/hands-cards.cjs with hands-cards.json, tests/hands-cards.test.js.

## Tests at the end
- Affected tests against trial/update4c, on the final code (398 files and tests/hands-cards.test.js; bundle-load and guard-names among them): 4024 of 4024. The full npm test was NOT run.
- build:site, build:web good. Smoke: 173 models, 0 page errors, 0 missing files.
- Old save: the filmed farm save (farm.json) on the trial and on this build: 0 page errors on both; wallet, 116 tools, 25 vehicles, 14 farm buildings, 3 fields kept, the same on both. It is a save from Camera #10's build, not one made on live.
- Whole frames against the trial (perf-same.cjs): High, town, on the rail: 0.0 % (+/- 0.8) and -0.5 % (+/- 1.3), one run each way round. Low, town: -2.0 % (+/- 1.2). A first High run with him walking freely said +2.3 % (+/- 2.3). LA not measured.
