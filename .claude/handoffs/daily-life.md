# fix/daily-life (Daily life #1, #2, #3): his whole day
## NEXT: BUG-769, not begun (LA: one visit, everything wanted there; LA's pastimes in the repeat count)
Read from the log of N42 (seed 42, 1eef7f76), no cure tried, causes NOT traced in the code. On foot 258 min (live 122): 219 of them on one LA trip, 8:52 to 20:41 (live's Kelo did not go); at home about 37. Of the 219 some 96 are slow cards counted as "foot" (in shops, on the Ferris wheel 10, auditions, looking round); the beach cruiser (9) counts as foot too; "Walking to ..." is 80.
14 times back at a place within the hour, film work not counted; the ways there 12 to 13 min together:
- Pacific Motors: 9:27 lounge, 9:40 shop, 10:23 lounge; 14:49 shop, 15:38 lounge
- Surfside Bike & Skate Rental: 12:44 shop, 13:19 ride; 18:47 ride, 19:29 shop, 19:39 ride
- Pacific Surf Co.: 10:06 surfboard, 10:44 shop; 15:21 surfboard, 15:59 shop
- Ferris wheel: 12:56 only out along the pier, 13:28 ride. Bright Byte 10:58, 11:24. Casa Luz 9:34, 10:29
- Boardwalk Ice Cream 11:06, 11:42; 15:56, 16:45. Coastal Beach Gear 19:15, 20:02
**What the cards show:** at one place there are up to three kinds of card: "In <shop>", "Sitting in the lounge at ..." and the ride or board ("Riding a beach cruiser", "Renting a surfboard"). Each seems to rest by itself, so he comes back for the next one. Wanted: all he wants there in one visit, then the place rests.
**The count has no LA in it:** scripts/day-table.mjs PAST names only pastimes at home, so N42's 7 repeats are home only. In that day: Pacific Motors lounge 9:27, 10:23, 12:25, 15:38, 19:50; Ferris wheel rides 13:28, 15:48, 18:56, 20:07; cruiser 13:19, 18:47, 19:39; coffee 9:22, 14:28, 16:28, 19:56; Oceanfront Park 12:30, 16:34, 17:38.
Film work is no detour: five castings (9:02, 9:44, 11:55, 13:44, 17:09); gate, casting, costume on, set, costume off.

## START HERE (Daily life #6, 2026-12-30, branch fix/daily-life3 on fix/daily-life2 ca5edf551)
**Cured, each played in a short scene (causes read in the code):**
- Toy spade: every job that asked for /shovel|spade/ took the "Sand bucket and spade". js/jobtools.js jobSnowTool, js/mining.js TOOL_NEEDS.dig, js/itemuse.js: a toy is a toy. No digging or rowing in the dark of his own accord (diggingChance, EASY_WORK).
- Evening (js/readydeeds.js): easyBook (his own book on the sofa, js/reading.js, once in 3 h from 19:00), one long rest on the sofa (EASY_SOFA_MS), seated he sits it out till three ideas have come together, back to the same seat only within 3 min; js/needs.js earlyNightDue: every seat rested, night, not in bed since 20:00: to bed. A nap at 19:14 to 19:34 was "his night" before.
- 0.46 u step: he walked through the middle of his OWN HOLE and heap (dig sites, x over 76). js/mining.js digWayRounds, js/scene.js digsOnFoot, roundDigs, digsCross: on foot he goes round, only in his own way-finding; with no way round he goes through. hole.x.js: steepest frame 0.25 to 0.38 before, 0.12 to 0.15 after; into it, out of it and through a closed ring of holes: arrives.
- Umbrella (js/weather.js): it came into his hand out of the air, broken ("A broken umbrella" is not in isBrokenItem's words) or not, and shrank away after. Now a whole one, off its shelf within 45 u and back by hand; the rain rests 3 h once enjoyed. rain.x.js: nothing vanished.
- Farm, free time: 12.3 s after each of 40 "own ideas" (live: 8 ideas), the life timer runs 6 to 17 s whatever he has just finished. js/agent.js scheduleNextOrganicImpulse(true) after an idea: 2 to 5 s.
**Evening 20:54 to 23:40 from the save (seed 7, eve.sh):** book 21:10, NetNode, sofa 22:16, bed 22:55, same pastime within 3 h 1, 0 page errors.
**READY 25d32853 (joined by #18), then READY 4c3d49fa** (evening; gates since: 74 of 74 test files, both builds, smoke; live's six saves on f5cddc0c). Author stays jeremiahaguirre whatever a hook asks (GEMINI.md 4.4).
- LA: short of money he makes a full day of it and looks for work where he has not been (js/lalife.js laPickActivity, longDay); his own penthouse rests 3 h (laFresh). pent.x.js: 2 visits by 14:03.
- Evening: easyHome (cook, pet, friend, fire, music, if his), easyBook 48 leaves, on with it after an hour when everything rests; READY_DEEDS "round"; js/loopguard.js: he thinks on 2 to 5 s after any job.
| new game, seed 7, 17:00 to 0:55 (ev17.sh) | V3 aeb04293 | V4 28268d3e (0d91eeff) | live (Join #18) |
|---|---|---|---|
| free / busy, min | 34 / 163 | 32 / 157 | 39 / 138 |
| same pastime within 3 h, reading and sitting counted | 13 | 18 | 38 |
| NetNode / bed | 9 / 21:13 | 7 / 21:30 | 44 / none |
| stale cards | 17 s | 26 s | 1829 s |
V4 reads twice (V3 six times). Of its 18: 7 sits (four are one sit by the lake in pieces, 19:27 to 19:40), 7 small places after bed (pit, vein, wind sock, garden, flowers), once more after 44 to 58 min. The table counts reading and sitting since 0d91eeff; the 2 repeats first told for V3 were wrong.
| whole day, seed 7, unanswered, 7:00 to 23:40 | N7 28268d3e | L7 live dd79b23dd |
|---|---|---|
| standing free, min | 20 | 70 |
| same pastime within 3 h / NetNode | 10 / 5 | 103 / 101 |
| money at the end / stale cards | $586 / 4, 13 s | $0 / 310, 3266 s |
N7: slept 2, 0 page errors, 0 let through; longest sit 349 s of the clock (lake, 20:46).
| farm day 110, seed 23, 7:00 to 23:31 (cut by the 2 h limit, nine minutes before its end) | N23 28268d3e | L23 live dd79b23dd |
|---|---|---|
| standing free, min | 19 (never 40 s at a time) | 17 |
| same pastime within 3 h / NetNode | 1 / 6 | 11 / 15 |
| money at the end (from 200000) / stale cards | $199899 / 5, 21 s | $199266 / 58, 506 s |
N23: all three fields ploughed and disced, two seeded; 0 page errors up to there.
1eef7f76: up again after bed (or every seat rested, from 19:00) he learns a new machine at NetNode, 30 min of the clock from one sitting to the next (js/readydeeds.js easyStudy), before the places of longest ago; day-table.mjs: back on the same seat within 3 min is one sit (V4 14, N7 9 by it).
| on 1eef7f76 | V5 evening 17:00 to 0:51 | live | N42 seed 42, 7:00 to 23:40 | L42 live |
|---|---|---|---|---|
| standing free / busy, min | 20 / 172 | 39 / 138 | 15 / 225 | 66 / 302 |
| same pastime within 3 h / NetNode | 6 / 12 | 38 / 44 | 7 / 5 | 115 / 98 |
| same job begun again / on foot, min | not noted / 42 | not noted | 5 / 258 | 58 / 122 |
| money at the end / bed | $0 / 21:24 | bed: none | $340 / 21:34 | $0 / none |
| stale cards | 7, 21 s | 1829 s | 5, 16 s | 313, 3216 s |
Both 0 page errors. N42: LA from 8:46 to 20:41 (most of the walking; see NEXT); all 7 repeats after 22:50, 46 to 59 min after the first; one stand of 131 s on his sofa.
**Gates on 1eef7f76:** affected tests 27 of 27 files (since 0d91eeff; the steps before it 27/27 and 74/74), both builds, smoke 0 errors, live's six saves nothing lost, 0 page errors, 11 of 11 machines clear. Full npm test NOT run.
**Frame times, 1eef7f76, 12 h, summer, script time (scripts/perf-same.cjs, 300 frames, nothing beside it; his brain is off in that measure), new build slower (+) or quicker (-), one number for each order:**
| against | High town | High farm | Low town | Low farm |
|---|---|---|---|---|
| live | -5.1, -6.2 % | -1.4, -1.1 % | -2.8, -3.8 % | +0.4, -0.7 % |
| ca5edf551 (this branch's start) | -1.4, -1.1 % | -2.4, +1.4 % | -0.1, +0.1 % | 0.0, +0.1 % |
| trial/update4c 75f69b7f (other work in it that is not here) | +5.0, +1.8 % | +0.5, -0.1 % | +2.1, +0.2 % | +3.6, -0.1 % |
No place slower than live beyond the spread. Beside the trial the orders disagree; High town is on the slower side in both. This branch's own start is no quicker, so it does not come from the daily life work. Measure the joined build.
**Not done / open:** easyHome (cook, pet, friend, fire, music) and the dock with a boat: tested, not played; the hour before midnight still repeats small places once.
seed7-evening-now.json is seed7-evening.json with its times moved to the player's clock (they lay 7 h ahead: every rest and his last sleep in the future; the old one proves nothing about rests).

## Before (Daily life #5, 2026-12-30, branch fix/daily-life2 from trial cfc8b6c)
Game code b9583eb: READY given 2026-12-30. Gates on 4ee8a8c (base cfc8b6c): 545 test files, 1 red (tests/airplane-exit.test.js expected a helicopter for 40 u, 8 s on foot; the test now flies 400 u, passes, only that file run again); build:site, build:web, smoke good; live's six saves: nothing lost, 0 page errors, 11 of 11 machines clear.
**Cured (BUG-749), causes read in the rows and the code:** order board only picked when an order can go (js/orders.js vorderToDo); penthouse waits for the next morning (js/lapenthouse.js penthouseTripFrom); e-scooter only when quicker or once in 3 h, cable under 50 % (js/vehicles.js rideWorthIt, js/escooter.js SCOOTER_PLUG_UNDER); a balloon or boat trip rests however it ends; three seats, cafe once in 3 h, back to the same seat when called up (js/readydeeds.js easySeat); one bed a night (js/needs.js sleptTonight), a nap by day no longer cancels it; 15 min at most at NetNode on end; home from a full LA day 19:30 to 21:00; "running", "dug" count as done (js/outcomes.js); forklift: down off and up onto the seat at the CNC bed (js/forklift.js, played both ways: bed.x.js); LA: what comes to nothing is not picked again and again (js/lalife.js laCameToNothing; he stood 10 h at the food stalls without money, day P7).
| whole days, unanswered | Q7 (b9583eb) | L7 live dd79b23dd | Q23 farm (b9583eb) | L23 live |
|---|---|---|---|---|
| standing free, min | 43 | 70 | 27 | 17 |
| pastime within 3 h / NetNode | 6 (sofa) / 5 | 103 / 101 | 3 (sofa) / 6 | 11 / 15 |
| scooter plugged / stale cards | 3 / 3, 9 s | 15 / 310, 3266 s | 2 / 2, 7 s | 16 / 58, 506 s |
| money at the end (from 0 / 200000) | $453 | $0 | $199817 | $199266 |
O7 and P7 are the two seed 7 days before Q7 (95 min free; stuck in LA): not to be measured by.
**LA (point 6):** Q7 left 8:46, home about 19:10 (worn out). Trial join with fix/la-days2 fd8b875: js/lalife.js clean, GEMINI.md conflicts; 157 of 157 in six test files on it, not played.
**Open, not cured:** he digs with the toy "Sand bucket and spade" from LA, 3 times from 21:14 to 22:31 (Q7); the sofa again after 23 and 7 min when all else rests; on foot up 0.46 u in one frame at (79.3,-34.9) and (81.8,-35.2) to the east fields (O23 and Q23, second 20794, and 29766), for Find a way, its session is gone; NetNode sitting of 1191 s (looks up 7 things); 451 s at the jackhammer from one spot (Join #17's rows).
**Do next:** the week 7, 23, 42, then frame times in town and on the farm. day.sh runs a day (OUT=<scratch>).

## Daily life #4 (2026-12-30; done or overtaken where START HERE says so)
Game code 8b62612. In it: trial/update4c d1f1576, fix/driving-last2 035d09ef, fix/la-days 4548f5ad. No READY given yet.
**Goal (coordinator):** seeds 7 and 23, letters UNANSWERED: standing free under 60 min, never still over about 20 min, no pastime within 3 h, money and work not behind live's.
**Do next:** 1) read n7 and n23 (both whole days on 8b62612, started 08:0x UTC, SCRATCH/runs, may be lost with this machine: day.sh here plays them again). 2) The full gates on the final sha with NOTHING edited meanwhile (round.sh of trial-update4c, base d1f1576): the only round so far was on 3e5f8d8 with files changed under it: 2 tests red, both cured; builds, smoke, six old saves good. 3) READY C1 with one sha. 4) The week (7, 23, 42), frame times, READY C.
**Point 0, north field, CURED and played** (one play each): with the drill still on from the south field its end caught the parked combine by 0.1 u, he tried the same line for 50 min. Now field to field beside the yard goes by the planned way (js/farmshunt.js farmAlongYard, farmToolDrive), then the road's edge on the fields' side; farmGo ends to and fro on one spot after 90 s. Joined with driving-last2: drill 8 of 8 strips, plough 6 (of 25), disc 7 (of 9). It came with update 4 (straight on, BUG-563), not with this branch. seed3.x.js, plough.x.js, disc.x.js play it.
**Point 1, nobody answers:** full day in LA till 18 to 21 h (js/lalife.js dayOver), garden beds, lake walk, balloon field, six machines a sitting, easyWork before he sits (js/readydeeds.js), 10 min at the lake then the cafe.
| whole days, unanswered, one each | d7 (b1eb681) | k7 (80888d2, only till 20:42) | d23 farm (c268d84) | live 7 / farm |
|---|---|---|---|---|
| standing free, min | 55 | 16 | 25 | 65 / 16 |
| pastime within 3 h / NetNode | 0 / 6 | 0 / 4 | 14 / 9 | 92, 90 / 8, 15 |
| money at the end | $4854 | $978.50 | $200098 | $0 / $199048 |
| slept | 1 | 0 | 3 | 0 / not looked up |
Cured after them, NOT played: film parts rest 3 h (ten in d7, seven in k7; probably not always written down, now at the audition), his bench x4, cafe in the rain x5, second LA trip 9 min after the first, need and bed over a shut way.
**BUG-737:** k7 stood before the garden from 20:42 to the end. In his way: a street lamp 0.54 u from the garden's pin; the pin is moved. Why js/findaway.js never let go is NOT known: Driving #78 (session_014qc4kLkJySH9KauNeyEuGb) owns that. spots.x.js lists his places that are blocked: flowers stand 1 (-28.8, 3.3) has 0.1 u of room, not looked into.
**LA day (BUG-713):** in d7 he drank, ate, came home worn out about 19:30, one trip. In d23 the second trip (cured, not played).
**Not done:** the "same job begun again" line in day-table.mjs counts the scooter's plug and the gloves too: read only the real jobs.

## Daily life #3 to #4 (done or overtaken where the part above says so)
Tip: game code a72a799 = B + the cures below + trial/update4c deda77c (js/lalife.js merged by hand). On it only: LA tests, bundle-load, guard-names (451 of 451), build:site. FULL GATES NOT RUN since B. B is on trial as a step, not the end.
**The measure (coordinator, from Jeremiah's wish):** seed 7 AND 23, letters UNANSWERED: standing free under 60 min a day, never still for more than about 20 min at a time, no pastime again within three hours, money and what he gets done not behind live's.
**Do, in this order**
0. FIRST, A CIRCLE THAT LOOKS LIKE WORK: farm day 110 unanswered on build B (uf-rows.txt): he sets about seeding the north field again and again, at 16:52, 17:34, 19:04, 19:38, 21:00, 21:21 and 21:47, each time some 360 to 880 s of riding, then "At his farm", and at it again: 52 min of the clock. Live (vuf) does it once, 19:29, 8 min. Not known: why each try ends, whether the field was ever finished, whether it is mine or trial f4a9931's (play the same on trial alone: b/trial). Seen on neither day: a card for seeding the middle field. The day answered by Daily life #2 (bfa) did not have it. day-table.mjs does not count such a thing: add "the same job begun again" to it.
1. Work that needs nobody and nothing asked for, so that he does not sit: garden, trees, gathering, digging and prospecting, quarry and forest, repairs, cleaning, snow or lawn, practice, selling what he has (tradeCounterOnMyOwn), arcade, the dog, LA. In runAutonomousLifeTick (js/agent.js) most of these stand behind small chances or a missing tool; he sits in js/readydeeds.js takeItEasy as soon as pbSubjects is empty. Idea, not begun: before he sits, takeItEasy goes through what canTryKey allows with no chance in between, and sits 10 min of the clock (20 of his) at most, then not again for an hour. In a new game he owns next to nothing (seed 7: 2 or 3 things all day): look first at which of these really go with empty hands. Nothing from nowhere, his own will stays.
2. merge fix/la-days' READY 2 (same file js/lalife.js), then one LA day of your own with evening: thirst, tiredness, the way home, no circles. NOTHING of the LA choice below has been watched in LA but the earning trip.
3. Replay seed 7 and 23 unanswered (day.sh, two at a time, each a command of its own with a two-hour limit: seed 7 35 to 45 min, the farm about 105), live's are in vu7 and vuf. 4. The week (7, 23, 42), ours and live. 5. The gates (trial-update4c/round.sh), frame times, READY C.
**Written after B, tested, not in the gates:** easyRead (three machines a sitting at NetNode), readyAllRest (no whim takes up what he did longest ago), takingEasyTick puts the card right, laShortOfMoney (under $30: LA, work first), longDay (14 to 19 things there when nothing waits at home), laWants (under 40 water or food first), laTimeForHome (health under 30, or 21:30), laPenthouseWeight at night, penthouseTrip only 7:00 to 18:00. BUG-713 is laWants, laTimeForHome and penthouseTrip.
**x7: seed 7 unanswered with both cures (build = the commit "With everything at rest ...", without LA's thirst rules and without deda77c):** same pastime within 3 h 1 (90 min: B 10, live 92), NetNode 9, stale cards 22 s, slept 21:30, 0 page errors, $39.50 at the end (live $0), things 5 (live 2). STILL A FAULT: standing free 261 min, 243 of them by the lake, longest 28 min of the clock at a time (56 of his). Point 1 is the work.
**Known, open:** the 14 vanished things went to Hands #7; the farmhouse night at 21:26 broken off after 2 s; "gulls riding the wind" said at 23:44 (js/lacoast.js 1150); a kit orphaned in an old save before the cure stays shut.

## READY B (Daily life #3, 2026-12-30): game code c178459 (trial/update4c f4a9931 in); after it only scripts and notes
Gates on c178459: affected tests 589 of 589 files (base f4a9931), both builds, smoke 0 errors, live's six old saves nothing lost, 0 page errors, 11 of 11 machines clear. Town, script time a frame beside trial, both ways round: High +1.0 % (+/- 1.3) and +1.7 % (+/- 3.4), Low -0.9 % (+/- 1.5) and -1.0 % (+/- 1.1). Full npm test NOT run.
CORRECTION: every "0 things held that no step names" below, and in the two short plays, proves nothing: held-page.js was blind (Hands #6). The repaired file is in since the commit after c178459.
- Mail (played: 9 pieces with a crate on the pad: one trip takes 8, no walk for the papers alone, they come once the pad is free). Cause READ in the code and reproduced as its parts, NOT seen in b7a itself (its log is gone): papers of a board line machine were taken first, could not be opened while something stood on the pad, and that ended the trip. Now js/postoffice.js mailCanTake / mailToTake: he goes only for what he can take, takes all of it (three a trip before), what will not open rests an hour of his day. Also: the list of a kit in the post was thrown out after 12 newer letters and the kit could never be opened (js/agent.js); a kit already orphaned so in an old save stays shut.
- Survey kit (played, two stretches): lies by the line between stretches (js/roadworks.js rwKeepsOut), comes in when staking is over, waits, or from 21:00; laid beside the end of the stretch, not at the far end of the runway (600 u and back each time).
- One plan (tested, NOT seen in play): state.workshop.plan, js/machines.js wsPlanOpen; js/paintstudio.js paintFromHobby. Printing and shop maker had one plan already (read).
- LA (tested, NOT played): js/lalife.js laFresh, state.la.last: three hours rest, seldom the same day, no food over 75; no sleep in the penthouse before noon unless tired; tackle shop lines, cruiser words. From section B of fix/la-days finds.md; LA days #1 cures the rest there.
- Two short plays, answered (cs7-sum.txt 7:00 to 9:56, csf-sum.txt 7:00 to 9:46): mail 5 of 5 ok, 16 answers, 0 not taken, no pastime twice within 3 h, stale cards 3 s and 0 s, 0 page errors. The welding card reads "Planning to weld a geodesic arch (needs to read up on it)".
## Whole days, letters UNANSWERED (one day of each: chance is in every number)
| seed 7, 7:00 to 23:40 | B (c178459) u7 | live vu7 | w7 (first cure) |
|---|---|---|---|
| NetNode / same pastime within 3 h | 10 / 10 | 90 / 92 | 8 / 28 |
| standing free / on foot, min | 297 / 57 | 65 / 125 | 239 / 79 |
| cards over things over | 4, 11 s | 294, 3034 s | 9, 30 s |
| slept / money at the end | 1 / $0 | 0 / $0 | 1 / $127.50 |
FAULT of B: five hours sitting by the lake with nothing asked for coming. Cured after it (js/readydeeds.js easyRead, readyAllRest; js/lalife.js laShortOfMoney, longDay): three machines read up on a sitting, LA to earn under $30 (played: 8:40 to 9:40, $127.50), a full day there when nothing waits at home, no old pastime from longest ago as a whim. The last three NOT yet measured (x7 runs).
Farm day 110 (uf, build B): standing free 15 min, riding 234, all three fields ploughed and disced; CORRECTED: seeding was NOT done with, see point 0 on top; NetNode 5, stale cards 0, 0 page errors. 14 things "vanished" (repaired held-page.js: firewood, shovel, telescope, "could not set it down"): for Hands #6, whose session is gone. Open: 21:26 "Staying the night on the farm" broken off after 2 s by a tidy-up's throwing away, then to bed at home at 21:33 (cause guessed, not found).
| farm day 110, 7:00 to 23:40, unanswered | ours B (uf) | live (vuf) |
|---|---|---|
| standing free / on foot / riding, min | 15 / 121 / 234 | 16 / 93 / 240 |
| north field seeded | begun 7 times, 52 min | once, 8 min |
| same pastime within 3 h / NetNode | 3 / 5 | 8 / 15 |
| cards over things over | 0 | 45, 399 s |
| money (from 200000) | 198448.50 | 199048 (an office shift, a shop website) |
| vanished from his hands / page errors | 14 / 0 | 6 / 0 |
Next (old list): whole days unanswered ours, live the same, table; the week; an LA day; READY C. Setup: live's build from origin/main, trial-update4c/round.sh for the gates; OUT=<scratch> bash daily-life/day.sh <site> <name> <seed> 30000 (seed 23: DAY=110 FARM=farm-year-110.json).

**READY A = 5aaa30f** (cf926ed + trial/update4c adfa68c81), reported to the coordinator 2026-12-29: two mornings played (7:00 to 10:06, seeds 7 and 23), affected tests 682 files passed, bundle-load and guard-names 6/6, both builds, smoke 0 errors. Not run for A: live's old saves, frame times, a whole day.

## Daily life #2: written after A, played only as said here
- Rest rule (js/loopguard.js): PURSUIT_REST_MS 90 min of the clock = 3 h of his day; PASTIMES (story, boat, balloon, stars, wade, ice, snowman, fire); practice and trip of one vehicle share `ride:<kind>`. Deeds and "Looking round ..." rest by place (js/readydeeds.js READY_REST), a thought an hour. With everything at rest and nothing to do: takeItEasy (sits by the lake, free; in rain or frost the cafe).
- One sitting at NetNode (js/loopguard.js netLater, netListGo): a look-up thought of while NetNode rests goes on netList (this session only), done one after another in the chair or when three hours are over. At once: agendaWorking (task in hand), netAtOnce (buttons, visitors, trips, farm), ten minutes after a visitor's message (netVisitorAsked). Every look-up asks netLater first and returns false (photoBrowse 0) when listed. NOT behind it: researchBuild, learnToFly, researchTransport, refpGatherAtNetNode (parts of a job in hand).
- Welding: weldPlanOpen (js/workshop.js): while an unwelded piece is in state.pendingBuilds he thinks up no new one; the card says "Planning to weld X (needs ...)".
- Bed: nightBedDue (js/needs.js): from 21:30, once a night (state.sleptAt), however full the battery. Cause before: only under 65 %, and small pleasures kept it over that. NOT yet seen in play.
- Cards: idleCardTick after 1.5 s, also in the chair and with something in his hands; the campfire story names no fire where none burns; no "Going to NetNode" in the chair there.
- Tool: `--answer 1` (hours of his day) presses the real Send button, sendRoadworkList, sendBomList; table lines: NetNode visits, same pastime within 3 h, answered, slept, stale cards. daily-life/day.sh; daily-life/farm-year-110.json = the farm save with its year running, day 110 (made by farm-year.x.js).
- Tests: tests/rest-rule.test.js (new), tests/pastime-rest.test.js (now three hours). Affected tests run on 8e76e05: see the gate line under Next.

Played (answered after half an hour of his day): seed 7, 7:00 to 9:59: NetNode 3, no pastime twice within 3 h, 22 letters answered, 0 stale cards, 0 page errors, the gas cylinder brought to the welder. READY A the same hours, unanswered: NetNode 19, 14 pastimes again within 3 h. Farm year, 7:00 to 8:25: cows fed, milk bottled, eggs packed, the south field ploughed: he farms by himself.

### Whole day, seed 7, letters answered after an hour of his day (site of the commit "He takes it easy ...", 7:00 to 23:40); full: daily-life/b7a-*.txt
NetNode 7 (Daily life #1's unanswered day before: 86, live 113); no pastime twice within 3 h; welded two pieces to the end (one 21:30 to 21:53, the Mushroom Dome 22:18 to 22:40); slept once, 21:53; built on the ultralight airplane, staked the runway; 46 letters answered; standing free 34 min, on foot 143 min; stale cards 2 (13 s); 0 page errors, 0 things held that no step names. The earlier days were unanswered, so only the NetNode number and the repeats may be set beside it, with care.
Found there: "A survey kit ... arrived at pickup!" stood 117 min over real staking (cured in js/roadworks.js rwWalkWith after the run, NOT played); mail tried 17 times for nothing (2586 u walked; 20 answers were not taken, cause not looked for: perhaps the post office was full); the survey kit goes back to the Storehouse after every one of 8 sections.

### Whole day, the farm with its year running, day 110, answered (same site); full: daily-life/bfa-*.txt
He farms by himself: all three fields ploughed, disced, fertilized and seeded in the one day; cows fed, milk, eggs, a parcel run to the lighthouse site, one LA trip with the penthouse. NetNode 3; slept 15:07, 18:10 (LA) and 22:03; welding under way only as a plan (wire, gas, gloves asked for in the evening); 15 of 15 letters answered; standing free 13 min; 0 stale cards; 0 page errors; 0 things held that no step names; 255 min of riding. Rowed twice in the day (7:01, 19:22); the balloon once, it crashed. Not compared with live yet.

## Next, in this order
Gates on 8e76e05 (all but the last fixes were played in the two days above): affected tests: all passed but one (takeItEasy was not in the every-job list; added since, its tests pass; the whole set not run again after that list-only change), both builds, smoke 0 errors. Played days used the build before the staking card and the five small fixes. GEMINI.md and tasks.md are not touched by this branch: the coordinator keeps the state there.
1. Mail tried 17 times for nothing and 20 answers not taken on seed 7 (post office full?). 2. The same two days unanswered. 3. Live (origin/main) the same four. 4. Every other make-something plan as one plan (paint, print, project). 5. held-page.js over the days, the week (7, 23, 42), an LA day. 6. The closing gates, then READY B.

# Daily life #1 (before)
From fix/hands-mind4 f9b24344a + trial/update4c 5e82dd92d (8118d6c93). Brief: the table, BUG-706, 704, 705, practice hops, proof, closing gates.

## The tool
`node scripts/play-check.cjs ... --diary` writes his day down line by line (scripts/day-page.js); `node scripts/day-table.mjs <dir> [--rows]` makes the numbers or the table (from, to, what he picked, cards, how it ended, seconds standing free / at work or busy / on foot / riding).
A whole day without pictures: --every as long as --game (30000 = 7:00 to 23:40). About 9 s of game a real second with two browsers: near an hour a day. Exact calls: daily-life/day.sh (seed 7: la-on.x.js; seed 23: --save fresh-eyes3b/farm.json). Live: `git worktree add` of origin/main, build:site there.
In the table "busy" also counts standing inside NetNode or the cafe with nothing to do: read the card.

## Done
1. cf926ed: he sat 150 s at NetNode under "Off to the lakeshore" / "Lost in thought" EACH time he had been there. Cause, an update 4 fault (2a217df, INTERIOR_SITS): the free queue starts nothing while he is indoors, and he only gets up once his target moves. Now he gets up when something is due elsewhere (js/agent.js freeJobElsewhere, js/interiors.js interiorShouldLeave), and does look-ups and thinking that are due in his chair. Test fails without it. NOT yet played in a whole day.
2. cf926ed: practice in the air 60 u or more, on wheels a real place (practicePlace) or none (js/skills.js). Tested as code, NOT played.

## Seen, not cured (seed 7, morning; causes read in the code unless marked)
- NetNode again and again: every free roll of `browse`, and 13 kinds of look-up (researchJob, projects, knowhow, machines, paintstudio, photobrowse, refpaint, shopkeeping, shopmaker, assembly, seasons, conversation, upgrades) each walk there alone. js/loopguard.js pursuitDone rests hobbies and vehicles for 30 min only, not NetNode, not the deeds (js/readydeeds.js), not the overlook/ridge. Live does it too (15 times to 9:05, trial 10).
  Plan, one rule: what he has just done rests for hours (a name per pastime and per place); a look-up he thinks of between two sittings goes on a list, and the next sitting does the list one after another in the chair (freeJobInChair is the way in). Careful: researchJob and others return false when not done, callers must not take "later" for a failure. What a visitor asks, or the task in hand waits for, goes at once.
- Welding: a new game has no wire, gas or gear and nobody answers his letters in a run, so it cannot be done; yet js/agent.js generateProceduralDecision (`builds`, 12 %) plans a NEW piece each time, which piles up in state.pendingBuilds, and applyDecision puts up "Planning to weld ...". weldingReady (js/welding.js) asks over a 4 min gate, and a researchJob that fell because he was busy waits for the next loud time. Plan: while one piece waits for supplies no new one is thought of; the card names what is missing once. Not checked yet whether supplies that do come get welded.
- `vorder` false 12 or 13 times in two hours (harmless, 0 s).
- Farm (seed 23): agenda farm:main or farmseason decides (js/agenda.js agendaNextTask); cause not found.
- Cards (BUG-705): not begun. idleCardTick (js/readydeeds.js) takes finished "...ing" cards down after 2 s only when he is free, still, with nothing in his hands and off a trip.

## Next
Read the tables of the four baseline days (below), then the farm, the rest rule, the welding rule, the cards; then the proof days, the week (seeds 7, 23, 42), gates. Nothing of the closing list has run except six test files (24/24).

## Asked for by the coordinator (2026-12-29)
- Play each day TWICE: letters unanswered, and answered about an hour of game time (1800 s of the clock) after he wrote them, by the game's own ways: the owner's Send button in the Post Office list (`.deliver-request-btn` with data-req-id, js/main.js submitPerspective, which posts it with postMail), `sendRoadworkList(id)` for joblist letters (js/roadworks.js), `sendBomList(id)` for bomlist ones (js/assembly.js). An option of play-check (say --answer 1) is still TO WRITE. The four baseline days are all UNANSWERED: they cannot show whether he welds or farms once wire, gas and gear come.
- A piece he cannot make waits as ONE plan; no new one of the same kind is thought up while it waits.
- Camera #12's whole days, by number (reported by the coordinator, not measured here; finds.md on origin/fix/fresh-eyes5 ad22ed85c, table at its end): seed 7 sets off to NetNode 71 times from 11:55 on and never goes to bed; seed 23 sleeps 16:26 and 23:06, 5 game minutes each; six rowboat trips and three balloon flights in 90 game minutes in the evening, no farm work all day; welding planned 18 times by 14:20. Live, seed 7 to 14:20: 88 stands, 8004 s (trial 80, 7496 s). So also: why he never goes to bed, and boat and balloon belong under the rest rule.

## Baseline seed 7, whole day, letters unanswered (site of 8118d6c93, BEFORE cf926ed; live 6355c5ebf); full: daily-life/a7-*.txt, l7-*.txt
| 7:00 to 23:40 | trial | live |
|---|---|---|
| standing free / busy or indoors, min | 27 / 367 | 64 / 302 |
| on foot, min (u) | 96 (31832) | 126 (39120) |
| came to NetNode | 86 | 113 |
| `browse` picked, ok / not | 92 / 41 | 117 / 46 |
| welding thought of (welded: made 0 both) | 14 | 19 |
| campfire story | 7 | 22 |
| e-scooter practice | 15 (3 not done) | 15 |
| page errors | 0 | 0 |
One day of each: chance is in every number. The NetNode round, welding thought of and never done, and the campfire story over and over are LIVE's too; only the sitting on (busy or indoors 367 against 302) is worse than live, cured by cf926ed, not yet measured again.
"asked for" in these four runs is NOT measured: the logger read state.requests, his letters are in state.requestsToUser (cured in scripts/day-page.js after the runs). "Stood free 40 s" counts only standing with no busy flag under one card.

## Baseline seed 23 (farm save), only 7:00 to 16:15: both runs were STOPPED by the 2 h limit of a background command, not finished; letters unanswered
| 7:00 to 16:15 | trial | live |
|---|---|---|
| standing free / busy or indoors, min | 12 / 104 | 11 / 155 (61 of it one LA office shift) |
| on foot, min (u) / riding, min | 103 (29728) / 58 | 76 (22215) / 35 |
| practice (`skill`) ok / not | 34 / 1 (74 min) | 19 / 6 (34 min) |
| came to NetNode | 17 | 9 |
| farm work | none | none (it handed over a farm order, 20 hay, at 7:02 and 12:22) |
| page errors | 0 | 0 |
Another day on each: live took shifts and film work in LA, the trial did not. Files: daily-life/a23-*.txt, l23-*.txt.

## Why no farm work on seed 23 (read in the code and the save, NOT proven by a run)
farm.json holds NO farm task: its only open tasks are the LA penthouse and a coastal unwind. Farm work comes from the agenda kinds farmseason and farmmixed, made only when the plan's last step is done (js/farm.js 2415, js/farm2.js 295) or by a year already running (2031, farm2year.js 260). scripts/all-jobs-list.cjs prepare('farm') sets the buildings done and the fields to stubble without that step. So it is a fault of the TEST SAVE, on live as well, and says nothing about a player's farm.
Next: make the save anew with `farmStartSeason('The farm is built: now the first crop'); farm2StartYear('The mixed farm is set up: now its first year');` after the preparation, in both sites, and play the day again. Only then is it known whether he farms. (Day 200 of the year: look first at what the season has to do then.)
Run each day as a command of its own: a whole one took about 50 min with two at a time.
