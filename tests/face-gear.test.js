'use strict';
// What he wears before his face at the lathe and the robot cell (js/facegear.js): the shield is one whole thing at the size of his head and clear of it, his face is
// seen through it, it goes on by the hood's own marks; both posts stand free; the card names it only when he has it on; cut short, it is back on its hook.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const { glb, pieces, together } = require('./glb-pieces.js'), ROOT = path.join(__dirname, '..'), U = 1.6, EAR = 0.1875, read = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
const FILE = 'assets/models/workshop/face-shield.glb', S = glb(FILE, 'face_shield'), HOOD = glb('assets/models/workshop/weld-hood.glb', 'weld_hood');

test('the face shield: every part touches the next, it is as big as his head, and has the hood\'s marks where the hood has them', () => {
  assert.deepEqual(together(pieces(S.meshes)), []); for (const n of ['hood_shell', 'hood_gear']) assert.deepEqual(together(pieces(glb(FILE, n).meshes)), [], n);
  const b = new THREE.Box3(); S.meshes.forEach(m => { for (let i = 0; i < m.p.length; i += 3) b.expandByPoint(new THREE.Vector3(m.p[i], m.p[i + 1], m.p[i + 2])); }); const s = b.getSize(new THREE.Vector3());
  assert.ok(s.x > 0.57 && s.x < 0.62 && s.y > 0.40 && s.y < 0.56, `its size ${s.toArray()}`); assert.ok(b.min.y < -EAR - 0.02, `to under his chin: ${b.min.y}`);
  for (const n of ['hood_strap_mark', 'hood_pad_mark', 'hood_grip_l', 'hood_grip_r']) assert.ok(S.marks[n].distanceTo(HOOD.marks[n]) < 0.001, n);
});

test('his eyes are behind the clear part only, and nothing of it is in his head, down, tipped up and between', () => {
  const head = glb('assets/models/kelo/kelo.glb', 'head').meshes.filter(m => !/antenna/.test(m.name)), N = 90, far = new Float64Array(N * N * 2), v = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
  const at = q => { const r = q.length(); return Math.min(N - 1, Math.floor((q.y / r + 1) / 2 * N)) * N * 2 + Math.min(N * 2 - 1, Math.floor((Math.atan2(q.x, q.z) / Math.PI + 1) * N)); }, P = (m, i) => new THREE.Vector3(m.p[i * 3], m.p[i * 3 + 1] - EAR, m.p[i * 3 + 2]);
  for (const m of head) for (let i = 0; i < m.tri.length; i += 3) { const [A, B, C] = [0, 1, 2].map(q => P(m, m.tri[i + q])); for (let a = 0; a <= 1; a += 0.25) for (let b = 0; a + b <= 1.0001; b += 0.25) { v.set(0, 0, 0).addScaledVector(A, a).addScaledVector(B, b).addScaledVector(C, 1 - a - b); const k = at(v); far[k] = Math.max(far[k], v.length()); } }
  for (const tip of [0, -0.3, -0.7, -1.1, -1.5, -1.75]) { let deep = 0; for (const m of S.meshes) for (let i = 0; i < m.p.length; i += 3) { v.set(m.p[i], m.p[i + 1], m.p[i + 2]); if (/shell|lens/.test(m.name)) v.applyAxisAngle(X, tip); deep = Math.max(deep, far[at(v)] - v.length()); } assert.ok(deep < 0.004, `tipped ${tip}: ${(deep * 100).toFixed(1)} cm in his head`); }
  // straight ahead of each eye, from outside: only the clear visor
  for (const x of [-0.09, 0, 0.09]) for (const y of [-0.06, 0, 0.05]) { const ray = new THREE.Ray(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1)), hit = new Set(); for (const m of S.meshes) for (let i = 0; i < m.tri.length; i += 3) { const T = [0, 1, 2].map(q => v.fromArray(m.p, m.tri[i + q] * 3).clone()), h = ray.intersectTriangle(...T, false, new THREE.Vector3()); if (h && h.z > 0.15) hit.add(m.mat); } assert.deepEqual([...hit], ['shield_clear'], `at ${x}, ${y}`); }
});

// Every text in the game's code that says he has something on, by its line: it may stand only where that thing has really been put on him
test('no card claims gear he does not wear', () => {
  const GEAR = /respirator|dust mask|goggles|safety glasses|didymium|ear (defenders|muffs|protection)|earmuffs|face shield|(welding )?helmet|\bhood\b|hard ?hat|hi-?vis|leather apron/i, ON = /\b(on|down|wearing|worn|lowered)\b/i;
  // (what follows is not on his card: what a thing is called, what he has learnt of it, what the shops sell, how his skins look; and what is put on him first)
  const NOT = /\b(learned|label|ask|re|name|short|text|blurb|wiki|words|why|bio|desc|d|keys?):|^\s*(\/\/|\*)|\/\/ .*$|console\.|showToast/, PUT = [/^\s*(if \((hood|shield)\) (\{ faceGear\.dark = true; )?await faceGearDown)/, /hood \? 'Helmet down\./, /await faceGearOn\(/];
  // (js/welding.js, js/farmweld.js: his hood really goes on there, weldHoodCarry, tests/weld-hood.test.js)
  const bad = [], saying = /'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g;
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => /\.js$/.test(f) && !/^(facegear|weldhood|skins|itemmodels|itemuse|materials|realmodels|softitems|welding|farmweld|weldstudio|weldlook|la[a-z]+)\.js$/.test(f))) read(f).split('\n').forEach((l, i) => {
    if (!GEAR.test(l) || PUT.some(r => r.test(l))) return;
    for (const s of l.match(saying) || []) if (GEAR.test(s) && ON.test(s) && /[a-z] [a-z]/i.test(s) && !NOT.test(l.slice(Math.max(0, l.indexOf(s) - 24), l.indexOf(s)))) bad.push(`${f}:${i + 1} ${s.slice(0, 90)}`);
  });
  assert.deepEqual(bad, []);
});

const { loadBundle } = require('./bundle-sandbox'), { run } = loadBundle();
test('both posts: on their floor beside their machine, free of everything there, his place before them too', () => {
  const r = JSON.parse(run(`JSON.stringify(['gearDed', 'gearLathe', 'gearHall'].map(k => { const d = WORKSHOP_MACHINES[k], of = WORKSHOP_MACHINES[{ gearDed: 'ded', gearLathe: 'woodlathe', gearHall: 'hallmig' }[k]], box = q => { const a = q.at.ry || 0, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [q.at.x, q.at.z, (q.size.w * c + q.size.d * s) / 2, (q.size.w * s + q.size.d * c) / 2]; };
    const same = Object.values(WORKSHOP_MACHINES).filter(q => q !== d && q.at && q.size && (q.floor || 1) === d.floor && (q.building || '') === (d.building || '')), gap = (x, z, hx, hz) => Math.min(...same.map(q => { const b = box(q); return Math.hypot(Math.max(Math.abs(b[0] - x) - b[2] - hx, 0), Math.max(Math.abs(b[1] - z) - b[3] - hz, 0)); }));
    return { k, floor: d.floor === of.floor && (d.building || '') === (of.building || ''), far: Math.hypot(d.at.x - machineStand(of).x, d.at.z - machineStand(of).z), gap: gap(...box(d)), stand: gap(d.stand.x, d.stand.z, 0, 0), before: Math.hypot(d.stand.x - d.at.x - Math.sin(d.at.ry) * GEAR_POST.stand, d.stand.z - d.at.z - Math.cos(d.at.ry) * GEAR_POST.stand) }; }))`));
  for (const q of r) { assert.ok(q.floor, q.k); assert.ok(q.far < (q.k === 'gearHall' ? 5 : 3.2), `${q.k}: ${q.far.toFixed(2)} from where he works`); assert.ok(q.gap > 0.15, `${q.k}: ${q.gap.toFixed(2)} to the next machine`); assert.ok(q.stand > 0.4, `${q.k}: he stands ${q.stand.toFixed(2)} off the next machine`); assert.ok(q.before < 0.01, q.k); }
});

test('on his head only after his hands put it there; cut short it is off him and the Studio\'s own hood is his again', () => {
  const src = read('facegear.js'); assert.match(src, /if \(!supplyOwned\(FACE_GEAR|supplyOwned\(FACE_GEAR\[g\.userData\.gearKind\]\.supply\)/);
  const r = JSON.parse(run(`(() => { const own = weldRig.hood = { visible: false }, W = { visible: true }, M = { visible: true }, built = weldRig.built; weldRig.built = false; Object.assign(faceGear, { kind: 'shield', st: null, own }); faceGear.worn.shield = W; faceGear.move.shield = M; weldRig.hood = W; weldRig.hoodDown = true; const was = faceGearWorn(); faceGearSettle();
    const o = { was, now: faceGearWorn(), off: !W.visible && !M.visible, own: weldRig.hood === own, down: weldRig.hoodDown }; weldRig.hood = null; weldRig.built = built; delete faceGear.worn.shield; delete faceGear.move.shield; return JSON.stringify(o); })()`));
  assert.deepEqual(r, { was: 'shield', now: null, off: true, own: true, down: false });
  // the card: "down" only behind the answer that he has it on, and hung up again on every way out of the lathe's and the cell's work
  assert.match(read('woodshop.js'), /if \(shield\) await faceGearDown\(true, ctx, 'Face shield down'/); assert.equal(read('woodshop.js').split('await faceGearOff(ctx)').length - 1, 2);
  for (const f of ['additive.js', 'garage.js']) assert.match(read(f), /if \(hood\) await faceGearOff\(ctx/, f); assert.match(read('workshopnorth.js'), /if \(hood\) await faceGearOff\(welds\)/);
});
test('the four-post lift up at his chest: its beams are in his way, his way from the machine to the helmet goes round them; low or over his head they are not', () => {
  const r = JSON.parse(run(`(() => { const was = { lift: wnTrip.lift, liftH: wnTrip.liftH }, d = WORKSHOP_MACHINES.lift4, n = h => { wnTrip.lift = 'lift4'; wnTrip.liftH = h; return hallLiftBeamCircles(); }, o = { low: n(0.1).length, up: n(1.7).length, mid: n(1.1), post: d.posts.map(p => [d.at.x + p.x, d.at.z + p.z]), x: d.at.x, z: d.at.z }; wnTrip.lift = 'lift2'; o.other = hallLiftBeamCircles().length; Object.assign(wnTrip, was); return JSON.stringify(o); })()`));
  assert.equal(r.low, 0); assert.equal(r.up, 0); assert.equal(r.other, 0);
  for (const z of new Set(r.post.map(p => p[1]))) for (let x = r.x - 2.3; x < r.x + 2.3; x += 0.1) assert.ok(r.mid.some(c => Math.hypot(c.x - x, c.z - z) < 0.45) || r.post.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.45), `a gap in the beam at ${x.toFixed(1)}`);
  assert.ok(!r.mid.some(c => Math.abs(c.z - r.z) < 3), 'he works beside the runways');
});
test('on the way to it the card says so; "putting on" only before the hook', () => {
  const s = read('facegear.js'); assert.match(s, /ctx\.say\(FACE_GEAR\[kind\]\.go, why\)/); assert.match(s, /ctx\.say\(FACE_GEAR\[F\.kind\]\.back,/); assert.match(s, /state\.moodTitle === \(dir > 0 \? say\.go : say\.back\)\) ctx\.say\(dir > 0 \? say\.on : say\.off/);
});
