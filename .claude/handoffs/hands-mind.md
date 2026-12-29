# Hands and mind #2 (2026-12-29), on fix/hands-mind2 (trial/update4c merged in; #1 inside). READ FIRST; #1's own handoff follows below

STOPPED at the context limit. Points 1 to 3 are only PARTLY done, 4 and most of 5 NOT begun. Not ready to be joined.

## Seen in pictures and cured
| what | cause | cure | seen after the cure? |
|---|---|---|---|
| Food models could be missing at the moment he wanted them (bread proven; the garden's food goes the same way in the code) | js/realmodels.js forgot a file the moment it was loaded when 14 others were on show | one asked for in the last 2 minutes is kept (REAL_MODEL_FRESH_MS) | yes, bread |
| Storehouse bread: the whole loaf at his belt | only small things were eaten in the fist | a slice, bite after bite (bread-slice-bites.glb, js/needs.js eatPieces); peach, tomato, carrot, blueberries out of the Storehouse the same way (code only) | yes, bread |
| Casting concrete: NO form, NO concrete, the piece lay behind him | never made | cast-kit.glb: four form sides off a stack, barrow with fresh concrete, he faces the barrow and tips to the form (js/shopmaker.js castYardReady, castSetForm); the form stays until it is cured | form and shovelling yes; carrying the sides, patting, smoothing, the form afterwards NO (cut at 700 s) |
| Setting up a print | he was turned to the south whatever way his bench stood | facePrinter | yes, at the bench (build the station first: the prepared state of all-jobs has none, that list is Every job #3's) |
| Farm stand: 2 m beside it, empty hands | nothing to do there | stand-crate.glb: he lifts the crate onto the counter, takes it down at the end | PARTLY: the crate yes, but then 140 s of the machine movement with his hands off the goods. OPEN. Idea: take up and set straight the five bags on the counter, one after the other |
| Treating a sick cow: 148 s, empty hands | nothing | vet-syringe.glb in his fist | measured in his hand 149 of 149 s; the cow hides it in every picture |
| Reeds and stones through the promenade | placed by the shore's line, which runs over the paving | offShorePaving (js/scene.js, js/realism.js) | a scan of 11 places at home finds no green instanced plant on paving; NOT looked at in a picture; LA NOT scanned |

## Seen, nothing to cure
Splitting wood (axe in his hands 119 of 119 s), LA: tacos, lemonade, salad, mint cup, pretzel, coffee at Solana, arcade, waxing, blush. Farm: hen feeder, bottling, grading, shower, wash, papers, reading. Sheets 3 and 4.
The balloon: only the preflight card was seen, 4 s, not the stop's card.

## The axe (coordinator's question a)
It is in his hands all the time and he swings it (122 of 122 s measured, close pictures). The Follow view does hide it: it stands right behind him. Turning him does not help: tried by standing him beside the trunk, the lens swings behind his back again about 1 s after he stands still (js/followcam.js fcamBehind). Taken out again.
What would do it: a side for chopping in fcamWorkSide, as welding has. That is Camera #11's file, not touched.

## NOT done
- Point 1: scooter plug, the two viewpoints, the balloon stop's card, the dryer's propane (the job ended at the stand without needing it).
- Point 2c: steam in the shade and at night, chimney, espresso, stove, Workshop.
- Point 3: 70 of 114 cards not seen yet (`node -e` over scripts/hands-cards.json). Farm jobs cut at 250 s before their card: FeedCattle, Prune apple, Pick apple, drain; not played: coop:muck, coop:tend, milk:wash, milk:check, pack:rotate, shed:sweep, shed:sharpen, shed:grease. Give them --cap 700.
- Point 4: ladder, scooter's red ghost. Point 5: old save, frame times.

## The tool
`node scripts/all-jobs.cjs --hands 1 --looks 1 --jobs 1 --group 1 --cap2 700 --out <dir> --only '<jobs>'`: under every card pictures at 2, 6 and 15 s, left as Follow has him, right his hands from close by; words in looks.txt (scripts/hands-look.js).
hands-table's EMPTY is a question, not an answer: a big thing under his hands (vat, arcade machine, basin) is not counted. Look at the picture.

## Finds, no number
- Grading and packing: a red fruit seems to stick in his lower leg (one picture, sheet 4), not looked into.

## Tests
Affected tests: 3 failed (casting, sick cow, the card list). Mended. The whole affected set again on the final code: 128 test files, all passed. build:site and build:web good; smoke: 173 models, 0 page errors, 0 missing files. Full npm test NOT run.


---

