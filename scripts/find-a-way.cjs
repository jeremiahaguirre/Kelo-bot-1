// BUG-656 played in the browser: something is put across his way on foot, and the same job must go on to its end (js/findaway.js).
//   npm run build:site && node scripts/find-a-way.cjs --out <dir> [--play outside|doorway|stairs|goes|shut] [--game 600] [--size 480x300]
// Runs scripts/play-check.cjs (its pictures: LOOK AT THEM) with one of the plays below and prints what came of it:
// done: the job came to its end; blocked: seconds he stood held; notes: each other card text, with its second; put: how far he moved most in one look (0.1 s).
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path'), A = { play: 'outside', game: '600', size: '480x300', every: '5' };
for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
if (!A.out) { console.error('--out <dir> is missing'); process.exit(2); }
const WATCH = `state.placesNoticed = new Proxy(state.placesNoticed || {}, { get: (o, k) => o[k] || (typeof k === 'string' && k !== 'toJSON' ? 1 : undefined) }); travelTo = async p => { state.targetPos = { x: p.x, z: p.z }; return waitForArrival(150000); };   // (on foot, and nothing new to go and look at)
  while (state.isBusy || state.isPracticing) await wait(200);
  const T0 = Date.now(), N = [], W = { held: 0, step: 0 }; let last = '', at = { ...state.botPos };
  const wall = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.6, d), new THREE.MeshStandardMaterial({ color: 0xb5482f })); m.position.set(x, getIslandGroundHeight(x, z) + 1.3, z); m.name = 'test wall'; scene.add(m); return m; };
  const eye = setInterval(() => { const p = state.botPos; W.step = Math.max(W.step, Math.hypot(p.x - at.x, p.z - at.z)); at = { ...p }; if (wayOut.on || indoorTrip.anew) W.held += 0.1; if (state.moodTitle !== last) { last = state.moodTitle; N.push(Math.round((Date.now() - T0) / 1000) + ' ' + last); } }, 100);
  const end = r => { clearInterval(eye); localStorage.setItem('find-a-way', JSON.stringify({ done: r, secs: Math.round((Date.now() - T0) / 1000), held: +W.held.toFixed(1), step: +W.step.toFixed(2), notes: N })); };
  const S = WORKSHOP_SITE, door = { x: S.x + WS_DOORS.person.x, z: S.z + S.d / 2 }, home = { x: HOUSE.x, z: HOUSE.z + HOUSE.d / 2 + 3.4 };
  const job = async () => { state.isBusy = true; try { return await runWorkshopVisit({ title: 'Checking the bench', stops: [{ floor: FLOOR, stand: SPOT, act: async ctx => { await wait(3000); return 'worked'; } }] }); } finally { state.isBusy = false; } };`;
const PLAYS = {
  outside: ['1', 'machineStand(workshopMachinesOn(FLOOR)[0])', `put(home.x, home.z); await wait(1500); const m = { x: (home.x + door.x) / 2, z: (home.z + door.z) / 2 }, a = Math.abs(door.x - home.x) > Math.abs(door.z - home.z); wall(m.x, m.z, a ? 0.4 : 14, a ? 14 : 0.4); end(await job());`],
  doorway: ['1', 'machineStand(workshopMachinesOn(FLOOR)[0])', `put(door.x, door.z + 6); await wait(1500); const t = setInterval(() => { if (indoorTrip.active) { clearInterval(t); wall(door.x, door.z, 3, 0.3); } }, 50); end(await job());`],
  stairs: ['2', 'machineStand(workshopMachinesOn(FLOOR)[0])', `put(door.x, door.z + 5); await wait(1500); const t = setInterval(() => { if (/stairs/.test(state.moodTitle)) { clearInterval(t); const p = siteToWorld(indoorTrip.site, wsStairWaypoints(1, 2)[2].x, wsStairWaypoints(1, 2)[2].z, 0), w = wall(p.x, p.z, 2.4, 0.3); w.position.y += 1.5; w.scale.y = 2; } }, 50); end(await job());`],
  goes: ['1', 'machineStand(workshopMachinesOn(FLOOR)[0])', `put(door.x, door.z + 9); await wait(1500); const L = [[0, 4.5, 9, 0.3], [-4.5, 2.2, 0.3, 4.8], [4.5, 2.2, 0.3, 4.8]].map(q => wall(door.x + q[0], door.z + q[1], q[2], q[3])); setTimeout(() => L.forEach(w => scene.remove(w)), 20000); end(await job());`],
  shut: ['1', 'machineStand(workshopMachinesOn(FLOOR)[0])', `put(door.x, door.z + 9); await wait(1500); const L = [[0, 4.5, 9, 0.3], [-4.5, 2.2, 0.3, 4.8], [4.5, 2.2, 0.3, 4.8]].map(q => wall(door.x + q[0], door.z + q[1], q[2], q[3])); setTimeout(() => L.forEach(w => scene.remove(w)), 120000); end(await job());`]
};
const P = PLAYS[A.play]; if (!P) { console.error('no play ' + A.play); process.exit(2); }
fs.mkdirSync(A.out, { recursive: true }); const file = path.join(A.out, 'do.js'), keep = path.join(A.out, 'save.json');
fs.writeFileSync(file, WATCH.replace('SPOT', P[1]).replaceAll('FLOOR', P[0]) + '\n' + P[2]);
const r = spawnSync(process.execPath, [path.join(__dirname, 'play-check.cjs'), '--out', A.out, '--do', file, '--game', A.game, '--every', A.every, '--size', A.size, '--keep', keep, '--day', '200', '--hour', '11'], { stdio: ['ignore', 'ignore', 'inherit'] });
const got = fs.existsSync(keep) && JSON.parse(fs.readFileSync(keep))['find-a-way']; console.log(A.play, got || 'NOT AT ITS END', 'exit ' + r.status);
