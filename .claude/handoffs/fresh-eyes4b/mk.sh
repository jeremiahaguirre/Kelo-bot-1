#!/bin/bash
# lens.lib.js before every scene: <name>.scene.js -> <name>.x.js (for --do of scripts/play-check.cjs)
cd "$(dirname "$0")"; for f in *.scene.js; do cat lens.lib.js $f > ${f%.scene.js}.x.js; done
for f in *.fly.js; do cat lens.lib.js fly.lib.js $f > ${f%.fly.js}.x.js; done
for f in *.la.js; do cat lens.lib.js la.lib.js $f > ${f%.la.js}.x.js; done
