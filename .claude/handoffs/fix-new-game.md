Follow GEMINI.md section 3 and 4.5. No PR, no AI attribution.
Branch fix/new-game (New game #1), from trial/eightysixth 18a3fc3f with fix/line-delivery2 2e110fee merged in. Not live. 07d5fddd was sent early for the trial.

## BUG-512 (fix/line-delivery2 calls it BUG-499): shut in his house. Cured, live 8c6d6d21 has it
- Cause: his pet dog. At night, in rain and at the early afternoon nap it lies on its rug, in the only way out from beside his bed; still for 240 frames js/solid.js took it for furniture. Asked on live at the fault: no way from (-10.27,-16.34), (-9.90,-14.45), (-7.08,-15.65); without the dog's 11 squares every one open.
- Cure: userData.solidLiving (pet, robot friend) is left out of the index; companionMakesWay, companionStandClear, companionWaitPace (js/companions.js, js/motion.js): it gets up and keeps clear, 1.91 u between their middles at the nearest (one morning measured; 0.38 before).
- Net: js/solid.js solidShutIn, asked by walkGiveUp('no-path'): no way out with the drawn squares but one without: the map round him made anew once, shut in still he is let through (solid.loose) until 6 u away; console line and solidShut.log (stood: what was moved near him). Seen working in a run of the faulty player only.
- Proof: 12.33 clock h in one go, 2 sleeps, 0 walks given up (code of 07d5fddd before the slow step). night.js: old build locked in on the 2nd morning, new one out.
- A plain reload frees him on live (reload.js with a save stored while shut in).

## BUG-513 (there BUG-500): what he could not bring home. Live has the first two too
- Hand truck: js/pushroute.js gave his body less room beside drawn things than the last check asks for; beside the snowmobile's winter place (24.2,-4.6) every step was taken back. PUSH_ROUTE.body. Same start (steel.js with JAM = 1): live and old build never home, new 60 s. A truck he cannot get behind he pulls round to him (pushPullWay): unit test only.
- Forklift: by road it stood back to front in its bay and had no way out. forkliftHomeByHangar for every way home; saved ones put right unseen (forkliftStandRight). fork.js: live stuck on the 2nd trip, new 4 of 4. It no longer counts as plugged in at the site.
- Three failed tries, then other work and later again: heavyTried, pushHomeFails, MEGA_HAUL_TRIES. Forklift short of the pallet backs out and tries once more. Unit tests only: neither came up with the repaired player.

## TESTING, learned
income.cjs (fix-line-delivery2) emptied S.frame, the checker's step that updates every place: open doors stayed shut to js/solid.js. Its logs from before 07e1b98a do not count, the first BUG-513 log among them. Repaired in both folders. A second "shut in" (summer, 2.54 h) was only that; the door change made for it is taken back.

## Checked
test:affected --base 18a3fc3f: 453 files passed. No full npm test, no build:web, no smoke, no frame time measured, no pictures looked at.

## Commands (npm run build:site first; folder .claude/handoffs/fix-new-game)
- node long.cjs <_site> @night.js|@fork.js|@steel.js|@idle.js|@../fix-line-delivery2/newgame0.js <clock h> <out> (HOUR, DAY, SAVE, STOPS; stops at the fault and answers questions)
- TRACE=1 [DAY=200] node income.cjs <_site> 14 7 give (a new game from the start; ASK, HALT, STEPS)

## BUG-514 (new, live has it): in winter he never got out of a hole he dug
His hole lies below the lake's level, js/weather.js iceStepBlocked took it for the unchecked ice and took every step back: winter run, (-17.3,-33.0) from 7.16 h to the end at 14 h, 1168 cards "Could not get to". dig.js: live and old build shut in at the first dig in winter (summer not), new build walks out. Not shut in by drawn things, so the net of BUG-512 does not see it.

## A new game from the very start (seed 7, free will on, all he asks for sent within a minute), 14 clock h each, code of aec55d45, before BUG-514's cure, 0 page errors
| clock h | winter | summer |
|---|---|---|
| forklift sent | 0.02 | 0.43 |
| steel home | 0.85 | 0.48 |
| first welded piece into the Museum | 1.43 | 0.78 |
| oven (1st) asked / in place | 0.08 / 2.99 | 0.93 / 5.80 |
| placer (2nd) asked / in place | 3.55 / 6.25 | never asked |
| DEK (3rd) asked | 6.32 | - |
| walks given up in 14 h | 2 | 26 |
Sixth machine and first board: NOT reached, not known. No $ earned, 0 orders done. state.workshop.jobs stayed 0 though he welded; not looked at why.
Over 30 min: winter the lighthouse's 1,530 bags and 1,750 blocks (about 1.7 of the first 5 h: real progress), then his own hole (BUG-514). Summer: lighthouse tower 2.3 h by its card, and the telescope below.

## Open, in this order
1. Summer after 5.8 h: he fetches the brass telescope, sets it up in the meadow and puts it back about 143 times to 14 h, and never asks for the placer. Agenda: "Learn the night sky" waits for a new day. Cause not looked at.
2. Both runs again from 0 with the cure of BUG-514 (about 70 min for 14 h; more hours for the sixth machine: about 2.2 h a machine in newgame0.js).
3. test:affected was run before BUG-514's cure; after it only the tests that name ice, digs and the lake.
