# fix/la-surf10 (Surf #10)
Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/la-surf10, from fix/la-surf9 173f8a9a. No pull request. Not live: main (dced52f8, and 7646c03f) has no surf code at all, so none of these flaws is in the live game.

Cured
- The pale straight strip in the shallows: the surf's patch and the flat sea (both seen through, both at one height) lay over each other by 0.4 u at the surf's north end (s 142), the water laid on twice. Now 1 cm (LA_SURF.rim).
- The thin line and wedge that were left there: the last corner of the finer water round him (js/lasurf.js laSurfGeometry) was cut the wrong way, up to 23.5 % of the piece lay twice; and his rings lifted the patch off the flat sea at the rim (js/lasurfmark.js kMarkRead fades before it). A test adds up the triangles.
- White water ended along the coast in a dead straight edge beside him: not thinned out with the wave's height (shader and laSurfWater alike).
- The leash is a soft cord (js/lasurfmark.js laSurfLeashStep): 22 points, falls, floats, lies on the deck, trails in the wake. 0.07 to 0.10 ms a frame in node with the drawing's numbers.
- He got off the board standing ON the water, and the board rose to his hand by itself: laSurferKeys copies its poses, "his feet on the bed" was written into a copy. The same at the end of bodysurfing (that one not looked at in a picture).
- The lens stays clear of a breaking wave that comes over it from behind (laSurferLensFloor); drops close before the lens are no white discs any more.

Measured
- OPEN, over the limit: he walks down the sand to the sea in the player's own view (scripts/la-surf-carry-cost.cjs, picture, ms, main dced52f8 then this branch): Low 149.7 / 155.4 (+3.8 %), Balanced 299.6 / 330.4 and, the other way round, 301.5 / 354.5 (+10 to +18 %), High 416.2 / 420.7 (+1.1 %), all with NOTHING in his arms. One build after the other, not in turns, so give or take several %; the fixed views in turns (la-surf-perf.cjs) say +1.3 % on Balanced. Not found out: what of it is the surf and what else differs between the branch and main.
- Carrying the board against empty arms, same build: Low -0.1, Balanced +2.3 and -5.8, High -0.2 %; the scripts of a frame -4 to -0.2 %, once -7: within the noise, it costs nothing to see.
- Beach against main (fixed views, software GL): Low -0.6 %, Balanced +1.3 %, High -0.7 % (the same build twice: -2.3, -0.1, -0.4). Riding against him alone in the sea +7.4, +5.9, +5.2 %; against him on the sand +15.4, +10.1, +10.3 % (his own body, board and marks in the picture). The leash: within the noise. Measured before the corner and ring cures (no more triangles since).
- 27 other skins, carrying and one wave (PART=quick, half a minute each on the game's own way in), worst: Copper 3.6 cm (trunk, riding), Nebula Violet 3.6, Twirl 3.6, Autumn Maple, Hollywood Noir, Nebula 3.5, Aegis, Clockwork 3.4: stiff hems of coats, robes and skirts that reach into the deck as he crouches; not to be seen from outside in the pictures (three-worst-skins.jpg). Carrying 3.1 to 3.6 (Copper, Pacific Surfer, Carbon Stealth, Aegis, Arctic Rescue, Explorer, Kitbot, Sunflower): a leg through the board for 0.4 s only as the check turns him round on the spot (traced on Pacific Surfer only). The rest 1.2 to 2.8. 0 page errors on all 27. Classic by the same check 2.2, as in Surf #9's long one.
- Classic, whole water part: hand 2.9 and forearm 2.4 cm in the board for 3 frames and 1 as he takes it to wade out (allowed: 2).
- riding-19h-12h-levels.jpg: in order on High, Balanced, Low. In the game he takes no wave after 18.5 h; at 19 h he was kept out by the check (LATE=1). The sun's glare at 19 h is bright on High and Balanced (not touched).
- surf.mp4, 51.2 s, 1280x720, sha256 6ee234f89f04179474f6d2dfc79f79d820711e58ad45cedad5cce4c02861546a: 0 to 3.6 and the drying are Surf #9's; all in the water is new (the ride and the fall were filmed before the last cures of the rim and the foam's end, which are far from there; the wading out before the corner's). no-line-paddling-out.jpg: the moment of the old thin line.
- Affected 18 of 18 files (base fix/la-surf9), smoke 168 models, 0 page errors, 0 local 4xx, build:web built.

Not cured, small: the leash is suddenly there as he gets on and gone as he stands beside the board; hems as above.
Not checked: full npm test; stops, reload and old save again after these changes; bodysurfing's end in a picture; the other skins' way out of the water.

Commands: PART=quick SKIN=<id> node scripts/la-surf-solid.cjs <site>. SKINS=a,b START=lineup SKILL=5 node scripts/la-surf-ride.cjs <site> <out>. LATE=1, EACH=<js> there. scripts/la-surf-carry-cost.cjs <level> <site..>.
