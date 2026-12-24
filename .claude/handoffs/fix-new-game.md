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

## A new game from the very start (seed 7, free will on, all he asks for sent within a minute), code of aec55d45
RUNNING, see the end of this file.
