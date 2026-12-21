Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/la-interiors (LA interiors #4) — handoff
Head: `git log -1 origin/fix/la-interiors` (077f2162 + this handoff). origin/main 173299c2 merged at 077f2162 (GEMINI.md conflict: both lists kept). Proofs: branch qa-results-la-interiors 5cbdeab5 (qa/la-interiors/, README "LA interiors #4").

## Done
- 0: ledger reruns, newest line, 0 page errors: PS longboard -420 (slots 4->3), PS rental -18 (3->3), B&S skateboard -85 (6->5), cruiser rental -12 (rack 4->4).
- 439388f: Blender CC0 real-size models (assets/models/items): makeup-brush 0.17 m, blush-palette 0.11x0.045, star-sticker-sheet A7, makeup-wipes 0.19x0.12x0.035, makeup-wipe, casting-board 2.52x1.30 m, waiting-chair (0.43 m seat), casting-table 6 ft 1.83x0.76x0.74, camcorder-tripod 1.53 m.
- b8a8a7c/6e04fc0/3c2747f (js/lastudio.js): make-up at the mirror done by him (laMakeupOn: brush taken, dipped, each cheek, put back; star off the sticker sheet; badge/visor off the counter onto him; laMakeupOff: wipe takes the blush off, star/props laid back; laHandsReady before each hand-off). Casting office: board with every role's notice in reach, he unpins his (his sides), keeps it, lays it flat on the casting table (laOfficeProps, laNoticesTidy). Holders laKeep (not merged before the GLB loads).
- Tests: la-costume-table 7/7, la-casting-office 3/3, building-models updated. Live: mk-roxy, mk-ship, au all 0 errors (numbers in the qa README).
- Full npm test on 3c2747f (before the main merge): 1256 tests, 1248 pass, 0 fail, 8 skipped. After the merge only syntax + test:affected (20 files) ran.

## Next
1. Cruiser saddle (now ours, coordinator 12-16): seated on the 0.80 m saddle, hands on bars, feet on pedals following the crank, hip-to-saddle gap <= 2 cm, test + close side shot. May change laWalkLocal and the ride pose. Notes: origin/fix/la-ride .claude/handoffs/fix-la-ride.md (do not merge that branch). Measure with shop.cjs `<tag> <port> balanced sb-rental bikeRental rentbike` (prints "ride" json: gap_m, pelvisFromSaddleXZ_m).
2. Kuber night shot with the UI hidden (the light rides on the Kuber car).
3. Full gates on the merged head (kelo-test-gates): npm ci; syntax loop; npm test (main had 1371); build:site; build:web; npm run smoke; old save from main's build. Then report "ready".
4. Optional: an au shot of the paper on the table (au-2 fired after he walked off; numbers prove it).

## Waits on (outside LA files, reported to the coordinator, not changed)
- Globe/vase hold (sl3): he walks off before the pick-up ease ends (globe attached but 1.23 m up, 0.71 m from his hand at 2.25 s): js/kelo-handoff.js keloHandoffBusy only holds him until attach. Settled hold puts a small thing's middle on the hand pivot (half below the fist): js/animations.js keloHoldInHands small branch. Casa Luz front shot shows the vase at knee height beside him. Kelo machine.

## Open findings
- Free will still runs during QA (bike practice, welding lesson moods) alongside the called routine.
- Make-up proofs used QA calls (laMakeup/laCostumeReturn direct), not a full audition->shoot day.

Commands: npm run test:affected; node --test tests/la-costume-table.test.js tests/la-casting-office.test.js; KELO_SITE_DIR=<dir> npm run build:site; node qa/la-interiors/shop.cjs <site> <tag> <port> balanced <roleIdx> <costumeIdx> makeup | <tag> <port> balanced x casting audition; NOSHOT=1 for clean samples; blender needs apt-get install -y python3-numpy.
