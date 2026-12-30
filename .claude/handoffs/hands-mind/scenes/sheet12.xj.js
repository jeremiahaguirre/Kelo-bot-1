// The eight pairs of sheet 12, on the trial before (21ab287a) and now: XJ=<this file> node scripts/all-jobs.cjs --site <_site> --hands 1 --looks 1 --sides 1 --wide 960 --at 1,3,6 --card '<words>' --only '^s12:1 ' --group 1 --jobs 1 --cap 400 --cap2 400 --out <dir>
const c3 = require('./cards3.xj.js'), c4 = require('./cards4.xj.js'), c2 = require('./carry2.xj.js');
// (the second picture: from a, in his own frame, 0 straight before him, + to his left; far u off, up over his feet; looked at: between his hands)
const eye = (o, a, far, up) => ({ ...o, run: `(window.__lookFrom = () => { const V = () => new THREE.Vector3(), p = keloGroup.getWorldPosition(V()), y = keloGroup.rotation.y + ${a}, t = keloLeftHand.getWorldPosition(V()).add(keloRightHand.getWorldPosition(V())).multiplyScalar(0.5).lerp(p.clone().setY(p.y + 1.35), 0.35); return [V().set(p.x + Math.sin(y) * ${far}, p.y + ${up}, p.z + Math.cos(y) * ${far}), t]; }, ${o.run})` });
const S = { 's12:1 saw': c3['x3:bench boards'], 's12:2 weld': c4['x4:dump truck frame'], 's12:3 lemonade': c3['x3:lemonade'],
  's12:4 nuts': { run: "(v => (vehicleService(v), Object.keys(v.service).forEach(k => { v.service[k] = k === 'tires' ? 95 : 20; }), maintServiceLines(v, 'tires').forEach(l => { const L = maintLedgerOf(l.key); L.owned = Math.max(L.owned, l.qty); }), runMachineJob('garage', { vehicle: v, service: 'tires' })))(state.vehicles.find(q => /pickup/i.test(q.name)))" },
  's12:5 flowers': { run: 'arrangeFlowersIn("A glass vase")', day: 200 }, 's12:6 can': { run: '(garden(), waterPlants(pcTargets().slice(0, 4)))', day: 200 },
  's12:7 birdhouse': { run: c3['x3:bench boards'].run.replace(/picnic/g, 'birdhouse') },
  's12:8 easel': { run: c2['cb:1'].run.replace(/const L = \[.*?\]/, 'const L = ["An easel"]') } };
// (EYE='0,3,1.8;1,2,2': the pictures from these places in turn, to find a good one)
const E = { 1: [0.8, 1.7, 1.9], 2: [-1.3, 1.8, 1.75], 3: [0.6, 2.0, 2.1], 4: [1.2, 2.2, 1.5], 5: [0.7, 2.4, 1.6], 6: [0.9, 2.4, 1.7], 7: [0.8, 1.9, 2.2], 8: [0.8, 3, 1.8] };
module.exports = {}; for (const k in S) module.exports[k] = eye(S[k], ...E[k[4]]);
if (process.env.EYE) for (const k in S) module.exports[k].run = `(window.__eyeN = 0, ${eye(S[k], '0', 1, 1).run.replace('() => { const V', `() => { const q = ${JSON.stringify(process.env.EYE.split(';').map(e => e.split(',').map(Number)))}, e = q[window.__eyeN++ % q.length]; const V`).replace('rotation.y + 0', 'rotation.y + e[0]').replace(/\* 1,/g, '* e[1],').replace('p.y + 1,', 'p.y + e[2],').replace('* 1)', '* e[1])')})`;
