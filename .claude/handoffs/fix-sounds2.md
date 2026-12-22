# fix/sounds2: birds, crickets, doors, clips to listen to (Sounds #2, 2026-12-22)

From fix/sounds 1573bc3. All sounds are made from tones and noise; no recordings are shipped or loaded.

## Clips for Jeremiah (fix-sounds2/, 12 s mp3 each)
1-quarry-blast, 2-workshop, 3-truck-in-storm, 4-footsteps (wood, gravel, snow, grass, 3 s each), 5-la-street, 6-summer-evening.
Taken off the running game's last audio node at its own level: `npm run build:site && node scripts/record-clips.cjs <folder> [name]`. The script sets each scene (season, weather, which machines run, what is under his foot); his voice is not in them.

## New sounds, and what starts them (js/soundwatch.js)
- Songbirds: one bird of a real flock (js/wildlife.js) that has settled, by day. Robin, chickadee and meadowlark sing in spring and summer, most at dawn; chickadee and jay call all year; seldom in rain and strong wind. No birds in the valley (feature off): no song.
- Crickets: dusk to dawn in summer, fainter in autumn, none in rain or winter; fixed places in the grass, the three nearest are heard; one is still for 7 s when he walks within 5 u.
- LA: gulls (one line in js/lacoast.js: W.gulls), shop doors (latch, rollers of a sliding one, shut), the Kuber's door.
- Low-loader: winch while its cable is out, ramps (hydraulics), their ends on the ground.
- Soft steps louder (snow +10 dB, sand +8, grass +6, gravel +5, stone +4): they could hardly be heard next to wood.
- A sound the look round starts ends within about 0.3 s of its cause (before: 0.7 s).

## Fixed on the way
- BUG-146: not the light (js/shaderwarm.js holds the count of lights; measured unchanged over two blasts) but the blast's own materials, thrown away after each blast. One set is kept and used again (js/blasting.js blastFxKit), its shaders made as he sets out with the charge. At the second blast it now makes no shader of its own; the first still makes one for the rocks' shadow.
- js/wildlife.js: the animals' hour, night and rain were worked out once, at the build, and never again (wildEnvAt = 1e9): birds built at night sat asleep all day. One line; not numbered yet.

- His hum and sigh (js/humanize.js) were as loud from across the valley as beside him: now by distance and walls.

## Still silent, and why
Indoor taps: nothing in the game turns one on (searched js/: the only tap that runs is the garden's, which is heard). Mixer drum by itself; thunder (there is none).

## Cost
- Audio thread, % of one core of this container, fix/sounds -> now (`scripts/sound-lab.cjs --cost`): nothing on 0.51 -> 0.24, 2 machines 1.68 -> 1.13, 3 cars 2.15 -> 1.50, 8 machines 4.75 -> 3.62, 8 machines in a storm with blows and steps 6.37 -> 4.55. Unused tones and silent weather are taken off the output, and a machine 38 dB under the loudest one gets no voice.
- Frames, main before fix/sounds against this branch, side by side, same seed, main-thread ms a frame, median, sound on (`scripts/sound-frames.cjs`; GL draws counted, not made; the page had 2 browsers on 4 cores, so p95 swings by 30% from run to run):
  High: quarry 7.0 / 7.2, Workshop 67.5 / 65.3, LA 25.3 / 23.8 (order swapped: 17.7 / 17.5). Low: quarry 6.8 / 6.9, LA 17.2 / 17.5 (swapped: 16.5 / 16.5), Workshop 37.4 / 35.8 (an earlier run drew twice as much in one of the two and is not counted).
- Sound on against muted in this branch: within the same noise (main, with hardly any sound, shows the same gap).
- The look round, ten times a second on High: 0.1 ms in LA, 0.2 ms on a summer night; at most 1.5 ms while crickets take their places (two a look).

## Not checked
- Nobody has listened. Bird, gull and cricket calls are made from memory of the real ones, not compared with recordings.
- Real GL frame times on a graphics card (this container has none). The low-loader and the Kuber's door were moved by their own functions, not in a whole trip. Autumn crickets by table only.

## Gates (2026-12-22, once, on f5093e0: this branch with main merged in)
npm test 2830 pass, 0 fail; syntax; no duplicate names; site and mobile builds; smoke 148 models, 0 page errors, 0 local 4xx; a save made on main loads, state the same, 0 page errors.
