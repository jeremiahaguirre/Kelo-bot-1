// node haul.cjs <site> <out prefix> <x,z> ... : the haul from each start, at the same time
const { spawn } = require('child_process'), fs = require('fs'), R = require('path').join(__dirname, '..', '..', '..') + '/', P = require(R + 'scripts/solid-parts-vehicles.cjs').v7.arg, D = R + '.claude/handoffs/fix-solid-vehicles-probes/';
const [site, out, ...at] = process.argv.slice(2);
at.forEach((a, i) => { const f = fs.openSync(`${out}${i}.txt`, 'w'); spawn('node', [D + 'probe.cjs', site, D + 'haul.play', '480'], { stdio: ['ignore', f, f], env: { ...process.env, ARG: JSON.stringify({ fleet: P.fleet, ll: P.ll, from: [...a.split(',').map(Number), -1.53], to: P.to, secs: 520 }) } }); });
