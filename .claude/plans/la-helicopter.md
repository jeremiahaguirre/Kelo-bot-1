# The penthouse's helicopter after Jeremiah's drawing A-402 (BUG-726, fix/la-helicopter)

Jeremiah, 2026-12-30, with the drawing: "Here is the usable futuristic helicopter he gets with the penthouse on the heli pad, ask me context if you need to".
Drawing: `docs/design/la/la-penthouse-helicopter-A402.jpg` on `design/map-plan`. The pad: A-401, `.claude/plans/la-penthouse.md`.

## Fixed by him
- Usable: he really goes up in it. It stands on the penthouse's helipad and comes WITH the penthouse: part of the $1,500, no price of its own.
- It looks like the drawing (the sheet's name: Aero-X190 Apex).
- 2026-12-30, asked whether only over LA or also between LA and home: "No this isn't the heli for his home world and make it autonomous. So he can enjoy the luxury in the cabin. The helicopter for the home world stays the same." So: LA ONLY; it FLIES ITSELF, nobody in the cockpit; he rides in the CABIN and enjoys it; the home helicopter (js/gearmodels.js helicopterModel, js/flight.js at home) is not touched, in looks or in use.

- 2026-12-30: "Don't forget to use blender": outside, cockpit and cabin are Blender models by script. Follow shows the whole helicopter from behind (BUG-729); Eyes stays as it is; the cabin is one of the rooms of the penthouse's visit list.

## Decided by the coordinator, told to Jeremiah
- From the pad over LA and back to the same pad. Whoever owns the penthouse in an old save gets it too. Before the purchase it is not his to use. The cockpit is built as drawn, its two seats stay empty, the instruments work by themselves.

## What the sheet shows
| part | on the sheet |
|---|---|
| Body | sapphire blue carbon with gold trim, pointed nose, smoked canopy, faceted sides, side sills with blue lights |
| Rotor | five blades with gold tips, open gold-bronze hub under a dark cap |
| Tail | shrouded tail rotor with gold hub, raked fin, tailplane with end plates |
| Doors | gull-wing door to the cabin, swings up |
| Gear | retractable, twin wheels at the nose, main wheels in the side stubs |
| Cockpit | two seats, instrument panel, centre console |
| Cabin | four quilted ivory armchairs facing over a black and gold marble table, navy carpet with gold lines, fluted walnut, starlight ceiling, at the back a washroom, a wardrobe and luggage |
| Figures | rotor 15.3 m, length 15.9 m, 2 crew and 4 guests, take-off weight 3,650 kg (pad 3,800 kg), cruise 190 kt, range 480 nm |

## Where the sheet contradicts itself (decide so)
- In the side view the rotor measures about 13 m if the length is 15.9 m; the cabin plan's scale bar would make the cabin longer than the whole helicopter; the height is unreadable (about 5 m in the side view's proportions). The written 15.3 and 15.9 m lead, the pictures give the proportions, real seats and Kelo's own size give the cabin.
- The pad must carry the whole 15.3 m rotor disc and leave him room to walk round: LA penthouse #1 builds it for that.

## What there is (read in the code)
- At home a two-seat helicopter of Robinson R22 size (js/gearmodels.js helicopterModel, assets/models/vehicles/helicopter.glb), flown by js/flight.js: landing spots, climbs over what is in the way, preflight in js/aircockpit.js, doors in js/cabdoors.js, seat and controls in js/kelo-cab.js. All of it knows the home map only.
- LA lies 12,000 units off in the same world (js/latrip.js LA_ORIGIN), joined to home by the train's tunnel. The space between is empty.

## Order
1. Model by Blender script (`kelo-blender-model`): outside, cockpit, cabin, doors, rotors, gear as parts that move; levels of detail; measuring test, nothing floating. Sheet for Jeremiah: the drawing's own view beside the game's, side view, cabin, cockpit.
2. On the pad: tied down, lights, looked at from the street, terrace and roof. 3. He walks up the roof's stair, the gull-wing door swings up, he steps in, sits down in an armchair, belts himself; the door closes, the rotor starts, it lifts off, gear up, tour, gear down, lands on the pad; the rotor stands still before he gets out. Rotors never through anything, nobody near them turning. In the cabin: looks out of the windows, leans back, a drink from the table, starlight ceiling by night; what he holds and does matches the card.
4. Its own way over LA: the beach and pier, downtown, the studio lot, the hills, not the same tour each time. Clear of towers, sky bridges, palms, wheel, coaster and the train; it never shows the map's empty edges. Camera: in the cabin with him and from outside, no jumps. It lands nowhere but on its pad. An own flight script for LA; js/flight.js at home stays as it is.
5. His own wish for a flight (goals, daily habits), short job time, card says what he does. Chat and Places. 6. Old saves, a reload in the air, frame times Low to High beside the build before.

Not tied to update 4. Going live only on his own yes.

## Jeremiah's own words to LA helicopter #2 (2026-12-30, word for word; his marked pictures: marked-1 to 3.jpg on fix/la-helicopter 8c32344ac)
1. marked-1.jpg: "White circle, I want the nose to look the same" (nose tip and chin); "Red circle, need the landing gear detail and gear up space mechanism with landing lights on the gear"; "Fix yellow circle to design perfectly" (shield foot, blade with blue lamps, vents, the shield's lower edge); "Green circle I want this light cluster majorly improved". A blue circle round the canopy, no words to it.
2. marked-2.jpg: "Green circle, I need better contour and turbine intake and exhaust" (rear of the roof fairing); "Red circle improve to mache design, check angles" (blue lamp panels behind the door, wedge over the main wheels).
3. marked-3.jpg (lamp cluster enlarged): "Orange is lights, red is the light housing" (orange: the long lens and both round ones; red: the gold and black round them).
4. No picture: "Match the shape of the nose".
All built and shown on sheet 2 (4ebfa6404); his answer to it is open.

## Jeremiah, 2026-12-31
"Make the textures and materials look better for the helicopter, specifically the exterior"
Measure: photographs of real lacquered VIP helicopters and his drawing. The outline and the eight circles stay.

## Jeremiah 2026-12-31 on the new outside
On its new outside (progress-6, fix/la-helicopter5 d1794bee) 2026-12-31, "Is the new blue paint going the way you want?": "Yes but fix the engine intake in the front it looks like it goes into the frame". The paint stays. The mouth of both engines is to be whole: a closed round lip, the full fan free in a short duct, no roof fairing in front of it, the pod held off the roof by a splitter lip or foot.
Then: "And tint the windows better": dark smoked glass on all windows (canopy, side windows, doors, small ones), one even tint, sky and horizon mirrored, dark edge and seal; from inside he still sees out well; same tint on Low and Medium.
On his blue circle round the canopy (to LA helicopter #2, as it reports, 2026-12-31): "That is to mache up the sleek windshield design": the windshield as drawn, one dark smoked sweep from the hood over the roof with long soft light streaks and a slim dark edge, no upright bars showing through, no folds; the gold plate flush.
On the new intake and the tinted windows (5e766dfdf, 2026-12-31), "Do the engine intake and the tinted windows look right to you now?": "Yes but make the intake instead of chrome colorful titanium": lip and duct in heat-coloured titanium (straw gold, violet, blue, shifting with the angle, satin), exhaust rings to match.
On the titanium intake and exhaust (3abdcd2f2, titanium-7.jpg, 2026-12-31): "Yes": keep it.

## View "Inside" (BUG-773)
Jeremiah 2026-12-31: "For the helicopters and train allow for a another camera view inside with Kelo as well as the others". Camera out #8 builds one shared view (fix/camera-inside, one table: vehicle, cabin box, lens spots, glass walls). This helicopter's machine: cabin closed and right from every side, two or three lens spots named in metres from the cabin's middle; culling of outside trim must hold for this view and Eyes.
