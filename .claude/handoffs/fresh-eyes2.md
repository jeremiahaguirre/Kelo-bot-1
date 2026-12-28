Follow GEMINI.md sections 3 to 5. fix/fresh-eyes2 (Fresh eyes #3, 2026-12-28), trial/update4c f7d83bc00 is in. No PR. Pictures and tools: fresh-eyes2/. The finds of Fresh eyes #2 are below.

# Fresh eyes #3: what was cured
| find | cause | cure | replayed |
|---|---|---|---|
| BUG-650 surf shop door | the test tool: scripts/play-check.cjs left out the matrix update with the drawing, so doors he opened stood shut for js/solid.js until the next picture. Not the game | the tool updates the matrices. In the game (js/lalife.js laTurnBack, js/solid.js solidWayOutSteps): held up in LA he turns back over free ground to the streets, gives the outing up on his card, leaves that place alone for 10 minutes and goes on; to the station by the other way. Nothing lets him through while there is a free way. ONLY shut in on every side (all the ground he can reach gone over, looked at twice, 5 s apart) is he let out over the shortest way: console warning "Shut in at", solidShut.log, and a touch in the solid check | regular outing 5 of 5 to its end, seeds 7 11 23 31 61 (before the turning back was written; it was never held). Wall before he goes in: turned back, no let-out (wall-turns-back.jpg). Wall behind him, wider than the doorway: let out, warned (shut-in-let-out.jpg), through a display window beside the door, the shortest way; solid check: 2 touches, 0.37 s and 0.17 s, up to 12.5 cm |
| BUG-649 balloon by the lake | not new: js/flight.js and js/wind.js are the same on main, and main played the same way lands by the lake. The wind is nearly always west, his field is in the west | above cruise height the wind turns with the height (flyWindAt); he picks the height that brings him nearest, changes of height have a price (flyBalloonMiss); lands on the field itself; elsewhere card and diary say where; he fetches it when the wind allows (flyBalloonFetchFrame) | final code: his own outing twice out and home (seeds 11, 31: balloon-outing.jpg), fetched twice by himself from (54,17) and (28.6,20.6) after a strong wind dropped (balloon-fetched.jpg), the climb every 0.45 s, no jump (balloon-climb.jpg). Simulated over the real wind with roofs under him: 75 of 75 out and 75 of 75 home; before 0 of 135 home |
| BUG-651 green sheet | main's northern lights: one flat plane 140 x 22 at (12,44,-95) (js/longterm-world.js). Update 4 has curtains on the far sky already | the curtains had hard bright wedges where they folded back over themselves: gone | main at 7:36, this branch at 7:36 and 8:20, Medium, winter, several places (green-sheet-live-and-now.jpg). His exact spot is guessed from the video's description |
| BUG-648 "hard and white" | the words did not know the thickness; under thin ice the water went on rippling | three kinds of words by thickness (ICE_SAY); no waves or foam under ice (waterStill, js/realism.js), thin ice a little denser | first look at the ice played; pictures at 1, 8 and 23 cm (thin-ice-before-after.jpg) |
| snow in NetNode | 36 bare points of js/realism.js seasonPts, squares, not kept out of roofs | soft dots, none under a roof | same play before and after (netnode-snow-before-after.jpg) |
| LA and the museum | see js/lastudio.js, lamap.js, ladowntown.js, lashops.js laSignDay, signlamps.js | posts before the film posters gone; the station board has how the train runs and a map; cloth parasols; light words on dark boards shine a little by day; a weaker lamp on the museum's cream board | signs-before-after.jpg |
| found on the way: hop | a flying basket jumped 0.5 to 0.8 u in a frame over the edge of a floor (his house) | airFloor, js/vehicles.js | same flight again, no jump |

Standing up on the board (standing-up.jpg): looked at every 0.65 s, once to a fall and climbing back; two whole rides at skill 1 and 6. Nothing to cure seen: hands, knees, stand, spray at the tail, the wave breaks behind him.

Tests: affected tests against f7d83bc00 on 165b1edb: one failed (tests/sign-lamps.test.js, it reads the lamp table by place), all others passed; cured by the order of the table, that file and every test naming signlamps passes; the whole affected set was not run again after that. Smoke 0 page errors, build good.

NOT done, not proven:
- A landing "elsewhere" with the final code: only its card, in a test. He did not have to in any play. The fetching was played with its 4 minute wait shortened.
- The other way to the station after being held up: only in a test.
- Observation deck, Cafe Solana: easier to read, still not bright. LA's signs at night not looked at after the change.
- For Camera and cards (js/followcam.js, not touched): NetNode's roof when he rows; the Workshop's wall at the balloon's landing by the lake (he lands there no more); on main he was out of the picture as he got out of the balloon; the balloon fades as he climbs out (-100,-62).
- Low and High not looked at for the sky and the ice, only Medium.

## Older finds made with play-check that may be ghosts
play-check drew only its pictures, without updating the matrices between them, from 929fcc8e (2026-12-25) to a99b859e (2026-12-28). In that time a door, a vehicle or anything else that moved stood for js/solid.js, and for the follow camera's own rays, where it stood in the last picture. scripts/solid-check.cjs, all-jobs.cjs and all-jobs-follow.cjs update them: their finds stand.
Play these again before curing them:
- BUG-650, all three plays (this one is settled: ghost).
- Fresh eyes #1 and #2: "LA streets, the part ended with him standing at the station".
- Fresh eyes #2: practising that ends after one short run (excavator, e-scooter, wrecker).
- For the camera's owner, because the lens asks the same matrices: BUG-647 (the excavator fades as he climbs out), the milk house's door leaf filling the screen, the blue feed mixer gone behind the tractor, the balloon fading. These are guesses from the cause, none was played again.
NOT a ghost: "la place:park by Kuber", something in the way at (11944,204) (update4-touches.md): it is from all-jobs.cjs.

Tools: wall-shut-in.js, wall-free-way.js, balloon-fetch.js (AT: where the balloon stands) for --do of play-check; wall-solid-check.js as EVAL of solid-check with the part lado-coast-pacificSurf, LA=1. look.cjs (still pictures from fixed places, home or --la; a black patch in LA's sky there is the tool, the sky stands round the game's own camera), balloon.js and surf-regular.js for --do of play-check (FROM: true from the lake, false an outing; BLOCK: true puts the wall up).

# Fresh eyes #2: the finds
Follow GEMINI.md sections 3 to 5. fix/fresh-eyes2 (Fresh eyes #2, 2026-12-28), on trial/update4c b5b86e1ae. No game code changed, no PR. Pictures and tools: fresh-eyes2/.

Played with scripts/play-check.cjs, follow camera, 480x300, Balanced. In the day pieces the calendar ran 3 times as fast (his steps did not). "Farm save" = made once with prepare('farm') of scripts/all-jobs-list.cjs. Live = main 7834a9b11. "Camera branch" = fix/fresh-eyes 717f77f0.

## Grade 1
| place, moment | what is wrong | seen | live |
|---|---|---|---|
| Excavator, (91,-164) and (84,-162) | climbing out, the whole machine fades and he hangs in the air (excavator-in-the-air.jpg) | farm save, 12:00, seed 7, at 108, 110 and 128 s; at 108 s on the camera branch too | not compared: his day went another way |
| Lake in winter, (-3.6,8.9) | card "Looking at the frozen lake", he says "turned hard and white", and it is open water (frozen-lake.jpg). js/weather.js: iceThicknessCm gives 1 cm on 22 December, applyIceLook draws that dark and nearly clear, firstLookAtIce speaks at any thickness | new game, 12:00, seed 23, at 122 s | weather.js is the same there; not played |
| Balloon, farm save | "Parking the hot air balloon at its bay" ends on the ground by the lake, (38..64, 15..28), not on its field (-100,-62); cause not looked for (balloon.jpg) | 4 plays of 4: 8:00 seed 11 three times (one on the camera branch), 20:18 | not compared |
| the same, getting out | he is not in the picture at all at 348 and 360 s (update 4); at 348 s on the camera branch, 4.3 s off picture in that whole run, 3.2 on update 4 | 8:00, seed 11 | not compared |
| LA, Pacific Surf Co. door, (11760.6,77.2) and (11761.3,77.2) | he stops in the open doorway, "something solid in the way" (solidTripEnd; the thing has no name), and stands there to the end of the run (surf-shop-door.jpg) | 3 plays of 5: twice going in, once coming out. All three were by my own fresh-eyes2/surf.js or a variant; the part lado-coast-pacificSurf went through. So it MAY be my script: look at that first | not played |

## Grade 2, worth curing
- Rowing out and in: the roof of NetNode fills up to half the picture (rowing-roof.jpg). Live the same; camera branch the same. At 22:41 a white glare fills the left half.
- Balloon landing and starting at (54,17): the Workshop's wall fills nearly half (balloon.jpg). Camera branch the same.
- Snowflakes in the room at NetNode, white squares before the monitor and over the floor (snow-in-the-room.jpg), in 4 winter plays. The building is in MATTER_DRY (js/matterstate.js), so perhaps they fall outside between the lens and him: not measured.
- "Delivering: Farm order: 20x hay": nothing in his hands on the way, at the post office a small white paper before the pigeonholes. js/orders.js vorderDeliverAndFulfil is the same in live.
- Cards ahead of him, as BUG-629: "Reading how to build a wind chime" from (71,-138) to the desk, 150 u; "Looking up how to travel on snow" from (127,-68); "Unplugging the e-scooter" from the desk.
- Cards behind: "Preflight walk-around" for 25 s AFTER landing, up to 12 u from the balloon; "Bringing the board back" while he leaves the surf shop without it.
- LA acting job: "Rehearsing the scene" he stands with his back to us for 152 s; in the resets he stands behind the film camera or its stand, once for 68 s hardly to be seen (la.jpg).
- LA, Cafe Solana: white parasols with black spots like a cow's hide. Live the same (la.jpg).
- Train to LA at 141 s: bare brown ground and no train for under 3 s; at 160 s one picture of only a wall. Live was run but its pictures were not looked at.
- Wind sock (-37.5,3.9): it hangs among trees and he watches it past a trunk.
- He eats peaches outside in the snow at 22:30 beside green plants; his bedroom windows glow cream from inside at night. Seen once each; live not compared.
- "Thinking about the 3D printer" 60 s with it in his arms.

## Signs (signs.jpg)
Workshops: scripts/sign-census.cjs, 144 signs: none held by nothing, none unlit. The museum's sign is by its count partly behind the roof's edge; from the front it reads well. Machine screens were black in its pictures: not judged.
- Museum at night: the board glows white and its words are nearly gone.
- LA studio, "THE LAST ORCHARD" (11898,166) and "KELO AND THE STARS" (12024,166): a post stands across the words.
- LA station "TIMES - MAP" (12286,136): a white board with that title and no times or map.
- Hard to read, dark on dark: "OBSERVATION DECK" (11701,-21), "CAFE SOLANA" (12212,156), "HATS & CAPS" (12228,-200), "AUDIO" (12031,-200). "SERVICE" (12216,212) is behind a palm from where I looked.
- Read well by day and night: Storehouse, Post Office, NetNode, Disposal Pit, Concrete & Asphalt, Weighbridge, Washout, Packing Shed, Farm Stand, Milk House, Vehicle Yard, Pick-up, Garage Hall, North Yard, Hangar 2.
NOT judged, my tool stood behind them or their building was not drawn: the quarry's three by day, fuel depot, "NO SMOKING", "KEEP CLEAR", "LANE", and in LA the beach shops' and lifeguard towers', the stage numbers, Pacific Savings Bank, Pacific Motors, E-mobility. LA's signs at night: not looked at.

## The second-grade list of Fresh eyes #1
Seen again: the preflight and e-scooter cards; the yo-yo at (4.3,13.9), 176 s in the lake at 7:00 (summer save; from the log, no picture looked at); dark until about 8:40 in December; the grey patch by the Vehicle Yard sign; practising that ends after one short run (excavator, e-scooter, wrecker). The surf card's empty quotes: not seen, my runs hide the cards. NOT looked at: lathe texts, eggs, packing shed way, rolling the grain, helmet on the floor, the ride past the Workshop. Worth curing first: cards ahead of him, the yo-yo in the water.

## Watched and right
Going to bed, 150 s of sleep and getting up (both games); surfing once from rack to rack (carry, wax, leash, paddle, white water on his belly, back: board and water together); a jacket tried on in Sunset Threads and worn out of the shop; train, ticket and station; coffee; digging, Storehouse, gloves.
NOT done: a day in one piece (14 pieces of 6 minutes from 5:12 to 22:12, many with the same start); farm chores (his own will chose none); standing up on the board, so also what the board does to the wave; LA's streets by his own choice (the part stood still); whether he visibly eats at the food stalls.

## Tools in fresh-eyes2/
signs-near.cjs <site> <out> <setup.js> <hour> [box] [part/of] [la]: signs from near, on sheets; ONLY=words picks some. For LA give the box 6000,20000,-9000,9000. It still takes the wrong side of some. farm-and-quarry.js (its setup), surf.js (for --do of play-check).
