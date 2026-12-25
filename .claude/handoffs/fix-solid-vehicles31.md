# Driving #61 (2026-12-25), branch fix/solid-vehicles31 (from fix/solid-vehicles30 3c5d852). NOT live, no PR
Done: steps 1 and 2 (with the coordinator's extra: pads and the tyre job). Step 3 after its two tries: by hand, but NOT under 3 cm. Not begun: 4 to 7 and the glass extra.
Commits: 34fcfc4b lift; d4fe5b81 grader door; db90a166 pads, wheel's way, balancer, tire changer; b1577797 grader's stops (without it: an error a frame while he gets into the grader, so never take the grader door without it).
## 1. Joined vehicles (join.cjs)
Pickup, combine, KX308, wrecker; High and Low, 12 h and 23 h; 0 page errors. Parts once as he comes near, joins once after he has left, never between (logged every frame). Joined picture against the parts, frames round each change, of 144,000 dots: High 0 to 91, Low up to 442 (thin edges; a finer or plainer list of triangles). Looked at: sheets of noon Low and 23 h High.
## 2. Lift
- Posts 1.4 u further forward (js/garage.js LIFT2), the car's place as before (back: 1.4); arms and pads new (tools/blender/workshop/garage.py lift2). On and off it (m4a): 16 touches 4.5 s 12.5 cm -> 0.
- The pads never touched the truck (13 to 24 cm of air, on main too): now they come up to its frame first (js/garagehall.js hallPadGap, hallLiftTo). Seen in pictures down and up, before the pads' last change (taller by 5 cm, so the arms clear the frame); after it only measured: no arm in the truck.
- Whole tyre job: main c869832b 67 touches, 21.1 s; now 5, 0.1 s, worst 9.2 cm for 0.03 s (wheel off the hub). New: `way` in keloHandoff (a thing comes off straight first), the balancer's hood goes up and back (rotation.x).
- LEFT after its tries: squatting at the tire changer his leg is 6.9 cm in the bead breaker for 1.6 s (counted "seated", not in the totals).
- Whole brake job 0 touches, done, on 34fcfc4b; not played again since. Engine job only to where he leaves the parts washer running (1 touch, 5 cm, 0.0 s), also on 34fcfc4b.
## 3. Grader
Hinge x 0.05, free edge x -0.90, a fixed pane and post behind it, ladder at x -1.02 (further back stands the tyre), rear rail as it was (the shorter door does not reach it), left and right armrests 12 cm shorter. He opens and shuts it from the ladder's top step and pulls it shut inside.
| past 3.5 cm in/seat/out, s | before | now |
|---|---|---|
| flat | 0.50/0.23/0.47 | 0.70/0/0.80 |
| slope 117.5,-62,0.3 | 0.47/0.07/0.43 | 0.70/0/0.87 |
Deepest 12.5 -> 6.9 cm (what li.py printed; its list was cut off). In 3.8 -> 10.5 s, out 3.0 -> 7.4 s: slow, for the coordinator to judge. Palm on it but for one spot on the way in (10 cm off, 16 on the slope). What is left: trunk 6 cm at the steering wheel 0.3 s, thigh at the seat's edge, thigh at the deck's edge. The runs with SKIN dragon and diver gave the very same numbers as without: probably the skin was not worn, do not count them.
## Next
4. Dozer on the slope. 5. BUG-568 posts. 6. Dragon and Diver (check that the skin is really worn), a whole field, old save, build:web. 7. The clip (gpic.cjs is a start). Glass: forceSinglePass on the double-sided see-through window glass, pictures inside and outside the same (as on fix/farm-join2).
## Gates
smoke on the last code: 0 page errors. build:site ran on every step. Affected tests over the whole branch since the merge base ef58a3c8 (run once; files were still being edited while it ran): 3 kinds of failure. Two mine and cured: the grader's door pivot in tests/vehicle-glb.test.js (it moved on purpose) and the grader's triangle budget (tests/vehicle-budget.test.js); after that only those two files were run again on the last model (168 of 168), skin-cab and garage-hall just before it. OPEN, from Driving #60: tests/skin-cab.test.js 'balloon.glb' fails on 3c5d852 as well: with the blast valve's long pull (e1eba6af) seven skins' heads touch it, spark 8.3 cm, ember 7.1, kitbot 4.4, explorer 3, the others under 1. NOT run: build:web, old save, full npm test, frame times.
## Tools (fix-solid-vehicles31/, after fix-solid-vehicles30/setup.sh <scratchpad>)
Paths in them name the old scratchpad: sed it. Blender's numpy here: python 3.12, `pip download --python-version 3.12 --only-binary=:all: "numpy<2"`, unpack, PYTHONPATH and `--python-use-system-env`. cab.sh tag site "vehicle" AT SKIN prints page errors too: read them, "0 touches" hid 243 of them once. tire.sh tag: the whole tyre job, 4 min. gpic.cjs: pictures of getting in and out.
