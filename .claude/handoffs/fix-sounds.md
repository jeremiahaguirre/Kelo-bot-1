# fix/sounds: the world is heard again (Sounds #1, 2026-12-22)

On fix/floors2 bed4208 + main. All sounds are synthesised; no recordings are shipped or loaded.

## What changed
- BUG-139: the running parts kept a GainNode where its `.gain` was needed, so every world-sound update threw. The same mistake was on all eight running parts and in the fade for mute and hidden tab. Fixed; tests/sound.test.js runs the whole tick on fake nodes that throw like real ones.
- One output (js/pastimes.js `keloAudioOut`): world, music, hums, barks, till, arcade. World volume, 35% while he speaks, 0 when muted or hidden (the audio is then suspended), straight up to 0.7 and bent over above, so it cannot clip.
- js/soundwork.js: 8 running voices and 12 for blows, made once and reused; loudest first; distance, left/right, walls (620 Hz low pass, 0.45 through one wall, 0.22 through two). A running sound must be asked for again within 0.7 s or it runs down.
- js/soundwatch.js: 50 running sounds and 25 blows, and what starts them. It reads the game's state or goes round a function (`machineStep`, `fuelPumpWait`, `projectSawStack`, `woodHandsWork`, `hallLiftTo`, `truckTip`, `splitStroke`); no owner's file was edited for it, except one line in js/lacoast.js (where a firework bursts).
- Voice (from fix/std-vfx-sound): a line is let finish, one waits, nothing said in a hidden tab, its own volume slider, bubbles cut between words (`clipSaid`).
- Blast: dust drifts and settles (24 s), rock sinks in the rubble, fired after his warning; heard after the sound's travel time. LA fireworks no longer culled in view.

## Measured (dBFS; scripts/sound-lab.cjs, OfflineAudioContext)
- Running sounds at the source: RMS -30 (crusher, helicopter) to -46 (pan). Mixes, RMS / peak: quarry with a blast -28.9 / -11.1; workshop, all round him -30.8 / -15.9; storm on gravel -38.5 / -26.0; dump truck in a storm -32.6 / -18.7; LA street -34.2 / -20.5; every sound there is at once -23.8 / -3.5 (no clipping).
- A mill: -36.4 at 0 u, -41.3 at 5, -45.1 at 10, -51.7 at 20, -70.2 at 40, silent at 60; through a wall at 5 u -51.4. Muted, hidden, volume 0: silent. While he speaks: 9.1 dB down.
- Real game (scripts/live-sound.cjs): crusher and screens, blast, engine, roll door, drill, LA cars and rides heard; silent after the crusher stopped; 0 page errors.
- Cost: game thread 0.006 ms a tick (ten a second) with nothing on, 0.032 ms with 12 sounds and blows, 0.0005 ms a frame; no node made after the first tick (600 ticks of coming and going). Audio thread: about 11% of one core of this container with all 8 voices, blows and steps, under 1% with the weather only.

## Not checked
- Nobody has listened. The browser's own speech cannot be measured here, so "nothing louder than his voice" rests on the levels above and the duck.
- Live: only the sounds named above; the others are tested by table and by their trigger, not each seen in a real job.

## Left out of the old branches, and why
- Recordings, js/sfxfiles.js and assets/audio/sfx: licence not verified; no loader was made either.
- Vehicle dust and exhaust: fix/floors2 has made the dust anew; the exhaust marker is for the old built models.
- Garage and plasma arc light and sparks, real gravity for chips, welding rig idle cost, concrete chute: owners' files (Workshop, Electronics, js/plants.js), and much changed since.
- Rain speeds, chimney smoke, flags, snowman and campfire, old props, fx tags: no sound in them; partly done anew on main.
- The blast's own flash light still joins and leaves the scene (its materials are compiled again): a light kept at 0 costs every frame, for Performance to weigh.

## Still silent
Songbirds, gulls, crickets; LA shop doors and Kuber doors; the low-loader's winch and ramps; mixer drum by itself; indoor taps; thunder (there is none in the game).

## Gates (2026-12-22, once, on f5f4249: this branch with main merged in)
npm test 2825 pass, 0 fail; site and mobile builds; smoke 148 models, 0 page errors, 0 local 4xx (main: 148); a save made on main loads, state the same, 0 page errors.
