# Two whole LA days looked at (LA days #1, build trial/update4c 4a44fc9, High, Follow camera, a picture every 8 s)
Day A = seed 7, new to LA, $60. Day B = seed 23, penthouse his, all places known, $2400. 7:00 to 15:29 here (seconds of the game's clock; 0 page errors; $60 -> $803, B not summed). Evening halves: added below when looked at.
How: scenes day.js, run.sh, sheets.cjs in this folder. "seen" = a single picture opened; rows with * were opened by LA days #1 too, the others by its helpers. Live: "live too" is READ in live's code (3d6f65ad1: the same lines), "new" = not in live's code; "?" = not looked up. Live's own days are not played yet.

## A. Mine (LA days #1): cured or being cured on fix/la-days
| day, second | place | what is wrong | live |
|---|---|---|---|
| A 1160, 1592, 7280, 10512; B 240, 3032, 3584, 5616 * | T-junctions (257,60), (257,176), (-146,-149) | pavement lies over half the road and half the zebra, the Kuber drives over it (js/lacity.js laBuildStreets: cut only where a street goes THROUGH) | live too |
| A 1952, 7672; B 14472, 6240 * | every corner | a square of bare soil at the kerb; stripes to a side that has no road; pavement joints drawn over road and stripes | live too |
| A 9664, 12888, 4840; B 9296, 4600 * | Stage 2, backlot | film lamps as hard see-through cones and fans on wall and floor (beamMat, js/lastudio.js) | live too |
| A 6975, B 2850 | bike shop | buys a skateboard, is handed CAR KEYS (js/lashops.js) CURED, not played | live too |
| B 318 to 425 | park trucks | "a bench for his lunch" at 7:10, again on the card after he has eaten; "One fish tacos" CURED, not played | new |
| A 2720, 10544 and every coffee * | Cafe (209,156) | orders at a bare dark wall: no window, no seller | live too |
| A 5848, 4048; B 4952, 7448 * | park steps (-65,281) | sits in the air above the step | new |
| A 11070, 13697; B 445, 2249, 6212, 14726 | (-365,-17) | card "Walking to the Ferris wheel", he goes past it to the pier's end (pier:end, js/lapier.js) | live too |
| A 9041, 11384, 13376, 14392; B 7808, 9556, 12260, 14726, 5480, 5788, 10928 | Coast Street, pier | a Kuber for 45 to 145 m; or 100 to 122 s round the whole town for a place 190 m up the same street | live too (the 42 %), route ? |
| A 1091 | station | "look what I found, LA Station!" half an hour after he came out of it | live too |
| A 5176, 5344 * | bike path | hands beside the cruiser's grips | ? |
| A 11144; B 14952 | pier's end | carousel with grey boxes for horses | ? |
| B 3736, 3896 | Ferris wheel | gondola roof with nothing between it and the tub | ? |
| B 13408 | observation deck | bench without legs (gone or faded: not known) | ? |
| A 9424 | casting | "I practiced all week!", the audition was 40 minutes ago | live too |

## B. For Daily life (fix/daily-life): his choice, cards
| day, second | what |
|---|---|
| A 2720, 3774, 6089, 7310, 8327, 10542 | SIX coffees at the same cafe between 8:30 and 12:52, the last three with water at 75 to 81; B three. LA_ACTIVITIES weights (js/ladowntown.js:1646, js/lacoast.js:2837) know no "had one today": only the last three deeds count (0.1) |
| A 5554, 7123, 10336, 13288, 15251; B 7739, 11180, 12180, 15288 | Coastal Beach Gear five and four times in eight hours, a small thing each time; surf shop, Bright Byte, bike shop twice or three times |
| A arcade 5 times, bank machine 3, park 3 with the same seat and words; B pier's end 4 times (same three lines) | same cause |
| A 12148 to 12265, B 7921, 10836, 13280 | eats with food at 78 to 92 (funnel cake to 95, pretzel to 100) |
| A 8598 to 9010 | second surfing of the day, the same steps and words |
| B 1013 to 1133 | asleep in the penthouse at 7:33, up at 7:00 (laPenthouseTired: the first time he is up there he always sleeps, js/ladowntown.js:868) |
| B 11920 to 12013 | tackle shop: 92 s stiff on one spot, "Look at this reel" about five times |
| B 8759 to 8940 | "one cruiser for an hour", back after six game minutes |
| B 8140, 11000, 7807, 14726 | Kuber card "about 1s", then 15; "about 29" then 68 (js/lalife.js:805): MINE if you do not want it |

## C. For Camera (fix/camera-out)
| day, second | place | what |
|---|---|---|
| A 11840 *, 6712 *, 7048 | Bright Byte, Star Lane, Beach Gear | table or shelf faded, everything on it left hanging in the air |
| A 14760 *, 15136 *, 8632; B 10400, 1176 | surf shop, penthouse kitchen | counter faded, screen and card reader left; cupboards faded, handles, sink and hob left |
| A 9432 *; B 9160, 6592, 7184; A 13496 * | casting, costume, surf shop, arcade | walls or ceiling away: the town and sky over the room |
| A 12752 *; B 9112, 4424 | costume, casting | chair faded but for its foot; film camera without its tripod |
| B 11768, 944 | towers | 3 to 4 s of sky and towers, he is not in the picture |
| B 10512 | Tower B lift (223,-99) | sunk to the hips in the lift's floor in one picture (camera or lift: not known) |
| A 7880, 11408; B 6528, 3392, 6304, 10704, 12888, 14888 | street, pier | post or a passer-by's back right before the lens, he is hidden |
| B 13376, 14904 | ice cream, pier | whole picture pink through the parasol, a yellow veil |
| B 352 to 416, 1912, 5712 | park, pier stands | lens behind his back as he eats, the food never seen |

## D. For Hands (fix/hands-mind5)
| day, second | what |
|---|---|
| A 7824 *, 1648, 1712 | tacos' tray between his hands, neither touches it; corn dog lies loose |
| A 11568, 11608 | surf shop: T-shirt before his chest, both arms hang |
| A 12616, 8160 | casting: the paper stands between his hands |
| A 8936, 15048 | "Taking off the leash": hand on the sand, not at his ankle |
| B 4240, 6040, 6208 | what he bought vanishes from his hands at the shop's door (into his bag, js/lashops.js laShopLeave), no movement to be seen |

## E. Looks, after update 4 (LA-LOOKS)
Nobody behind any shop's till; arcade nearly black; grey plain behind park and Station Street; straight edges in the shallows; mirror images of boats beside them; people's arms with a gap; Kuber's windscreen glare.


# The evenings, 15:30 to midnight (played on READY 1's build 9493072, so without fix/daily-life b82b445; seeds as above; 0 page errors, 10 and 17 jumps (rides and the train's change of world), 55 and 61 long stands, 0 let through)
All 102 sheets looked at by four helpers, "*": opened by LA days #1 too. Live: not looked up yet. Note for what follows: the scene day.js forbids the way home before 22:00 (in play he goes after six to nine things), so energy 0 in the evening is partly the scene's doing.
## A2. Mine
| day, second | place | what | state |
|---|---|---|---|
| A 27268, 30428; B 27260 * | station end of the footbridge | hall's light a hand over his hat: floor, ceiling and his legs burnt white | cured in code (js/lashops.js laHallLightFrame), play running |
| A 27292 to 27356, 28340, 30532; B 27356 to 27420 * | the train at night | no light in it, strips dull | being measured |
| A 18180, 24916, 26676 * | Coast Street (-138,-9) | let out by the Kuber for the pier he walks face-first into the studio wall, then "another way" | being measured |
| A 20524 to 20548 * | roller coaster | cars are closed blocks, he sticks out of the lid | new model wired in, play running |
| A 17604, 18692, 21340, 22940; B 20108 | (109,-73), (107,-29), (70,-156) | the Kuber waits with half its width on the pavement | open |
| A 23468, 26604 | (110,241) to (110,308) | walks past the pick-up place to the end of the pavement and back | open |
| A 24276, 25148, 29180; B 24148, 24412 * | Sunset walk (-88,-173), (-89,-147), cafe's tables | streets nearly black | open (looks) |
| A 27852, 27204 | bedroom at home; stairs in the station | sits in the air over the bed; stairs faded to bits (C) | open |
| A 21100; B 15724 * | Ferris wheel | gondola faded, its bar left hanging | to C, the bar is one drawing for all sixteen |
| B 20188 to 20332 | beach | swims in jacket and backpack | open |
| A 20836; B 18560, 21148 | bike path | "Setting the saddle to my height" when he brings it back | open |
## B2. Daily life
| day, second | what |
|---|---|
| A 27388 * log | energy 0 from 21:28, still films, coaster; collapses on the crossing at the Valley station |
| A 27452 to 28453 | home 22:13, LA again by train at 22:44 to buy the penthouse, home at midnight |
| B 22989 to 27452 | water 29 down to 5, never a drink, eats crepe, cake, salad and pretzel meanwhile |
| A 20:02 to 21:42 | tacos four times, pretzel twice, with food at 94 to 100 |
| A 15:57 on | Sky Lounge four times in four hours; B Sunset Threads, Bright Byte, Casa Luz three times each, the wheel twice in 16 minutes |
| A 24732, 25412 | "all afternoon" at 20:44, gulls and whales at 23:44 |
| B 23:03 | asphalt plant and Gold Vein Ridge in the dark, no work there |
| B 29212 | his new 3D printer is in his hands no more, five minutes before a shut Workshop door, then "Set up his 3D printer" with empty hands |
## C2. Camera
Tower doors: only roofs and sky (A 17356, 28492, 29380; B 16964, 19036, 24884). Kuber's roof over half the picture as he gets out (B 17508, 19684). Wall from inside (B 18676). Pier Tackle: walls gone (A 26820).
## E2. Looks
Home's yard lamps as hard yellow wedges (A 27532, 27860; B 27652, 30316). Wheel's lit rim as flat cream bands (B 22252). Rug stiff like a board. Arcade's screens one plain colour. White blank boards that shine at night.
