// node scripts/skin-poses-check.cjs <poses.json> [skin ids]: poses taken in the running game (scripts/skin-play.cjs, POSES=<file>) put on every skin's own file:
// does any part of him float or a joint come open (tests/skin-attach.js), and what goes over 1 cm deeper into another part of him than it does on Classic (tests/skin-fit.js)
const fs = require('fs'), { rig, floating } = require('../tests/skin-attach.js'), { skinRig } = require('../tests/skin-fit.js');
const P = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), G = rig(), F = skinRig(), ids = process.argv[3] ? process.argv[3].split(',') : G.run('KELO_SKINS.map(s => s.id)');
const keys = JSON.parse(F.run('JSON.stringify(KELO_JOINTS.map(j => j[0]))')), poses = Object.fromEntries(P.map(p => [p[0], Object.fromEntries(p[1].map((r, k) => [keys[k], r.map(x => x * 180 / Math.PI)]))]));
F.ctx.__poses = JSON.stringify(P); F.run('var LIVE = JSON.parse(__poses)'); const clips = id => JSON.parse(F.run(`JSON.stringify(clipOf('${id}', LIVE))`)), base = Object.fromEntries(clips('classic').map(c => [c.what, c.cm]));
for (const id of ids) {
  const L = floating(G.figure(id), poses), deep = clips(id).filter(c => c.cm > (base[c.what] || 0) + 1);
  console.log(id.padEnd(16), L.length ? 'FLOATS ' + L.slice(0, 4).map(f => `${f.pose}: ${f.part} on ${f.on}`).join('; ') : `attached in ${P.length} poses`, '|', deep.slice(0, 5).map(c => `${c.what} ${c.cm} (${c.pose})`).join(', ') || 'clear');
}
