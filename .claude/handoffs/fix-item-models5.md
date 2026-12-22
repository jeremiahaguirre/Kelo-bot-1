Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models5 (Item models #5 and #6 ; holds fix/item-models4, main merged at 377a50de)
## Gates on dfa94468
npm test 2836 pass, 0 fail, 0 skipped; syntax, no duplicate names, both builds, smoke 150 models / 0 errors; old save from main loads, 0 errors, big-build progress, road and things kept (LA not checked).
## Live jobs, start to finish (scripts/item-probes/livejob.cjs; standing work 15 times shorter, rendering off, free will paused)
farm (well foundation), pour, plant, dig, fill, haul (2 barrow trips): all finish and the tools are put back. Haul measured at 1.5 times speed: hands at most 20 cm off the grips. At 4 to 5 times speed the probe also lists 'jumps' right after a slow frame: he only covers that frame's distance.
## Fixed on the way
- Garden tap: he could not get away from it (js/plantcare.js PC_TAP_SIDE), so a planting far out never finished; the can is set under the tap and taken up by hand.
- Concrete path: all seven fixed spots lie under town buildings; now the open ground nearest his batch plant (js/plants.js).
- A tool he never reached the Storehouse for popped into his hands; now he sets off again up to three times, else it stays on its shelf (storehouseDoorReached).
- Bulk goods of a big build left the Storehouse in his arms (storeTakeOut). The bull float is held by its pole. A long tool no longer whips straight as he lifts it off the belt.
- BUG-135 (main too): as he set off from digging or raking, or stopped, a long tool whipped round and back for a frame (up to 1.5 m at its end): it was lined up on his two palms while they were still close together. js/longtools.js KELO_LONG_FIX and KELO_LONG_LIFT; tests/long-tools.test.js 'stops'. Live at real speed, 12 tools (scripts/item-probes/toolsnap.cjs): ends move at most 27 cm in a 60th of a second, the pickaxe apart (measured on ad494f3b, before the lift cap).
## Open
- The pickaxe's strike itself is 66 to 79 cm a frame at its point (0.16 s, js/kelo-clips.js 'pick'), the same on main: a fast swing, not a flip.
- Setting off from sweeping, the push broom dips up to 47 cm into the ground (main 44).
- A farm job far out is 3 walks of about 2.5 min for two tools (529 s for the well), then two walks to put them back: could take both tools in one trip.
- A post driver has no model: a grey ball on a cone. waterPlants still takes the can from nowhere (it is not fetched).
