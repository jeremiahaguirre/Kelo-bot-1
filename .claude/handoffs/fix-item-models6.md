Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models6 (Item models #6; on top of fix/item-models5 ad494f3b)
## Done here (full gates NOT run on this branch; npm run test:affected not run either, only the tests named below)
- BUG-123: with a long tool he steps 0.95 u aside from the Storehouse belt, still facing it, before he turns (js/basements.js asrsTakeJob, ASRS_STEP_ASIDE). longtrip.cjs, 1.7 m rake: roof beam 0 frames (was 4), door edge still 1 frame. A step straight back is worse: it puts the head into the beam.
- BUG-126, part: keloCarryBand (js/animations.js): a thing much narrower at his palms' height is gripped there. House plant 17 and 19 cm standing (was 21), 9 and 12 walking; the lamp 13 to 14, hen 4 to 5. tests/kelo-hold-band.test.js.
- The held-item sweep (sweep.cjs, 3 shards) has NOT been run after this change (stopped half way): run it first, keloCarryBand reaches every held thing.
## Next, in order
1. BUG-123: the last frame at the door edge (rake's low end 30 cm up, at 8.4,-11.7, keloLong.ground 0.49, turning into the doorway).
2. BUG-125: real weights, read through a web search 2026-12-22 (search summaries, the pages themselves not opened):
   - Fire hydrant: 143 to 209 kg whole (american-usa.com, Mark 73-5 and B-62-B); Mueller's nozzle section alone under 34 kg.
   - Oak barrel, 53 gal, empty: about 50 kg (whiskyadvocate.com, 110 lb; gwkent.com lists 69 lb).
   - Net wrap roll 48 in x 9,840 ft: 32 to 33 kg (tractorsupply.com 71.1 lb, messicks.com 73.2 lb).
   - Wheelie bin 240 L: 10 to 16 kg empty, 1.07 x 0.58 x 0.74 m, 200 mm wheels (testvalley.gov.uk, ajproducts.co.uk). Ours is 1.05 x 0.59 x 0.77 m: right size.
   Plan, not started: (a) wheelie bin as a sixth tool in PUSH_TOOLS (js/pushtools.js): own GLB from tools/blender/buildings/push_tools.py, grip about 0.98 m up, axle 0.10, tilt about -0.45, never on a shelf (keptOnItsWheels). (b) a hand truck, also a push tool, always his, with the heavy thing as its cargo (pushCargo is barrow only now) for hydrant, barrel and net wrap; one table of weights; setCarriedObject must refuse them as it does wheeled tools. Every way in needs it: receiveItem (waits at the Post Office like PUSH_POST), putAwayItems and fetchFromStorehouse (js/storehouse.js). With a forklift the crate pad can take them (poCrateLabel, js/cratepad.js).
3. BUG-126: the hydrant's 46 cm step at pick-up is still there; it goes away with the hand truck.
4. BUG-104: loadingBayRun still has no caller.
5. BUG-132: the post driver has no model (a grey ball on a cone).
6. BUG-133: waterPlants (js/plantcare.js) takes the can out of nowhere; holdJobTool(PC_CAN_RE) first, as plantSeeds does.
7. BUG-134: a far job walks to the Storehouse once per tool (well foundation 529 s): he takes all it needs in one go, on his belt, in his hands or in the barrow.
8. Re-measure the watering can's far hand: 27 cm in 12 of about 690 looks, but livejob.cjs samples a big model's triangles thinly, so the figure may be too high.
9. Not numbered yet: setting off from sweeping, the push broom dips up to 47 cm into the ground and comes 21 cm into the ball round his helmet (unit replay, 'stops' in tests/long-tools-kelo.js; 44 cm before ad494f3b too).
Lesson: check for jumps at 1 to 2 times speed. At 4 to 5 times I took real snaps of the tool (up to 93 cm) for slow frames.
## Commands
`export NODE_PATH=$(npm root -g)`; `npm run build:site`; scripts/item-probes: livejob.cjs, longtrip.cjs, sweep.cjs (3 shards), usage on their top lines. Run few at once: slow frames look like jumps.
