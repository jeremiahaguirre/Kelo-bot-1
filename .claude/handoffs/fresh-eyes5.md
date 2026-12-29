# Camera and cards #12 (2026-12-29), on fix/fresh-eyes5. READ FIRST. For whoever comes next

From fix/fresh-eyes4b 9a0e6a772 with fix/whole-roads 885261b6 and trial/update4c b4f2dd9 merged in (no conflicts). Tools, pictures: .claude/handoffs/fresh-eyes5b/ (fresh-eyes5/ and fresh-eyes6/ are older, of other machines).

## Done
| | cause | cure | measured |
|---|---|---|---|
| chopping, splitting, digging, raking | straight behind him; his hands come out at each stroke, so the rule "hidden for 2 s" never asked for a side | fcamToolSide (js/followcam.js): any clip of mode 'dig' has a side, the same from stroke to stroke | chop, dig, plant scene: hands behind his back 247 -> 9 s |
| packing, hay probe, sinks, broom, scraper | the same, later or never | the same rule where a job puts both hands before him (setKeloReach) for 0.6 s | pack, hay, sink scene: 42 -> 2.4 s |
| he chopped the air | js/naturefade.js thinned the whole tree as soon as its crown was over him | the tree he works at keeps trunk and limbs | seen, chop-after.jpg |
| Sky Lounge seat | the lens reckoned with a chair that would fade; his does not | fcamSightLine knows it, so the lens goes round to his side | 7.0 -> 0.6 s, seat solid |
| farm doors: milk house, packing shed, cooler, sheds, hen house, farmhouse, pump house | the way out by the door after him was for the town only; the lens stood in the wall | fcamTownRoom has the farm's rooms, fcamInFarmDoor keeps the door open for it, the cooler's door too | milk house 5.6 -> 0.7 s in the wall; packing shed and cooler 4.6 -> 0.5 s |
| a road lamp stood black right before him 14 s | lamps are one row, one could not fade | KELO_ROWS for the lamps (js/roads.js) | played, seen gone (same spot, before and after) |
| the reeds' heads hung in the air | stems and heads are two things | fcamFadeKin | played, seen |
| orchard: a tree before the lens | trees are one row | KELO_ROWS, the same number in every part (js/farm2view.js) | played: head hidden 1.8 -> 0.5 s, tree seen fading; at the picking itself he is seen from the side |
| 21:20 to 22:00: a black shape on black grass | dusk gone, moon low: nothing lit | LOOK.dark (js/look.js), at home only | played, seen readable at 21:33 |

## Written, plays without new faults, but the fault itself did NOT come up in the old build either when I played it: not proven
- the lens out of the town's houses (fcamHouseAt); what fades right before the lens leaves no tint (FCAM_VEIL); NetNode's and the cafe's floor stays while the lens is inside (interiorCloseFrame, with a unit test); scooter dock's sign post (fcamPost).
  Where they came in the days: finds.md 14284, 13338, 10612, 9924 (seed 7).

The farmhouse meal: played and looked at up to the cooking at the stove (hands seen); the EATING was not reached yet.

## Tools
- `node dumpjobs.cjs <site> jobs.json`, then `node mkjobs.cjs jobs.json out.x.js <prep> <cap s> "farm2:pack fruit" ...`: any jobs of the job list for --do of scripts/play-check.cjs, with JOB lines (seconds hidden by clip).
- lounge.la.js: put lens.lib.js and la.lib.js of fresh-eyes4b/ before it.
