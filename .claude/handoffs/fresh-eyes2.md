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
