# fix/std-la-coast proof shots and probes

Merged to main as c30e8a2 (in 6091509). Shots are 1280x800 off-screen renders. The black sky in some of them is the snapshot camera, not the game.

- before-73347a8 / after-9a35199 (e1-e6): the waterline sawtooth fixed by shore-anchored ground columns; the line across the sea removed by the seabed out to the sea's edge (e3); the north hills skirt (e4-e6).
- south-before-a6753e6 / south-after-73347a8 (c1-c3, web build): the south ground skirt and rock groin, seen from the chase camera, the pier end and a low view south.
- south-dev-before / south-dev-after (s1-s3): the same south edge on the dev page.
- north-cut (n1, n2): the old straight cut at the north edge (n2 is unusable: its camera ended up inside a hill).
- walk-proof-a5e7716: daylight shots taken during the live walk proof.

probes/: the Playwright probe scripts (coast4.js is the full live walk; navcheck.js and navcheck2.js check the walking network; south*.js, edges.js, lowgroin.js and seaLine.js take the shots and measurements). They run with laprobe.js: `KELO_ROOT=<repo> PORT=<port> OUT=<dir> node laprobe.js <probe>`.
