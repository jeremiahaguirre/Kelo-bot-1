// Kelo-bot-1 — js/farmpump.js
// Loaded after farmcoop.js. The well's pump house and what he does in it (assets/models/farm/pumphouse.glb, tools/blender/farm/pumphouse.py): its door, the gauge, the four levers of the
// drip (one a plot, along the pipe is open), the heat lamp against frost; he turns a plot's lever and sets the timer. Metres in the house's own frame, +z its front.
const FARM_PUMP = {
  hw: 1.5, hd: 1.5, in: 1.4, floor: 0.25, see: 9, door: { x: -0.45, z: 1.5, swing: 1.65, near: 2.3 }, step: { x: 0, z: 2.55 }, sill: { x: 0, z: 1.0 }, back: { x: -0.1, z: -0.25 },
  valves: { x: [-0.28, -0.10, 0.08, 0.26], y: 1.14, z: -1.138, lever: 0.10, pipe: 1.32 }, stand: { x: 0.08, z: -0.75 }, timer: { x: -1.33, y: 1.40, z: -0.52, stand: [-0.98, -0.42] },
  gauge: { x: 0.47, y: 0.88 }, heat: { x: -0.72, y: 1.72, z: -0.92 }
};
const farmPump = { door: 0, turn: [], p: 0.55, t: 0, n: 0 };
const farmPumpV = (x, y, z, o = new THREE.Vector3()) => { const q = farmInAt('well', x, z); return o.set(q.x, farmBuildingMeshes.well.position.y + FARM_PUMP.floor + y * FARM_U, q.z); };
function farmPumpMade() { const g = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.well, b = farmBuiltAt('well'); return Boolean(g && g.userData.glb && b && b.stage === 'done') && g; }
function farmPumpSolids() {
      const g = farmBuildingMeshes.well, sc = farmBarnSolidsHave('well'), L = sc && sc.userData.solids; if (!g || !g.userData.glb || !L) return null; const f = farmInFlip('well');
      return L.map(([x, z, hw, hd, wall]) => ({ x: g.position.x + f * x * FARM_U, z: g.position.z + f * z * FARM_U, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, pump: true, low: !wall }));
    }
function farmPumpOpen() { return Boolean(farmPumpMade()) && farmObstacleList.some(o => o.pump); }
function farmPumpFloorAt(x, z) {
      const g = farmPumpMade(); if (!g) return null; const p = farmInLocal('well', { x, z }, {});
      return Math.abs(p.x) < FARM_PUMP.hw && Math.abs(p.z) <= FARM_PUMP.hd ? g.position.y + FARM_PUMP.floor : null;
    }
// In and out by its door (the farm's own squares are wider than that). null: neither end is in it
function farmPumpWay(from, to) {
      if (state.riding || !farmPumpOpen()) return null;
      const C = FARM_PUMP, a = farmInLocal('well', from, {}), b = farmInLocal('well', to, {}), at = q => farmInAt('well', q.x, q.z), home = q => Math.abs(q.x) < C.hw && Math.abs(q.z) < C.hd + 0.3, ha = home(a), hb = home(b); if (!ha && !hb) return null;
      currentPathPartial = false; if (ha && hb) return [...(Math.hypot(a.x - b.x, a.z - b.z) < 0.6 ? [] : [at(C.back)]), { x: to.x, z: to.z }];   // (a step back, clear of the pump on its block)
      const s = at(C.step);
      return hb ? [...farmPathInside(from, s), at(C.sill), { x: to.x, z: to.z }] : [at(C.sill), s, ...farmPathInside(s, to)];
    }
// The inside apart from the outside, each joined; the levers and the needle go with the inside and turn
function farmPumpDress(g) {
      const inside = new THREE.Group(), outside = new THREE.Group(), join = q => { q.children.forEach(o => { for (const k of ['piece', 'glb', 'shade', 'boards']) delete o.userData[k]; }); farmJoin(q); }; inside.name = 'farmPump:inside'; outside.name = 'farmPump:outside';
      g.children.slice().forEach(o => { if (!o.isMesh) return; const n = (o.material.name || ''); if (/^own\./.test(n)) farmOwnColour(o.material); if (/^own\.pane/.test(n)) { farmPane(o.material, 0.25); o.castShadow = false; } if (/^own\.lens/.test(n)) g.userData.bulb = o.material; (/^fit__/.test(o.userData.piece || '') || /^walls__trimin/.test(o.userData.piece || '') ? inside : outside).add(o); });
      join(inside); join(outside); const D = g.userData.doors || {}; g.userData.levers = [];
      for (const [k, d] of Object.entries(D)) { join(d); if (k === 'main') { d.userData.solidDoor = d.userData.fadeWhole = true; continue; } d.userData.solidDoor = false; d.userData.solidPass = 'a lever under his hand'; d.children.forEach(o => { o.userData.solidPass = 'a lever under his hand'; }); inside.add(d); const i = /^lever(\d)$/.exec(k); if (i) g.userData.levers[+i[1]] = d; }
      inside.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.castLocked = o.userData.fcamKeep = true; } }); g.userData.odd = inside.children.filter(o => o.isMesh && (/^own\./.test(o.material.name) || ['copper', 'rubber'].includes(o.material.userData.surfaceKey))); g.add(outside, inside); g.userData.inside = inside;
    }
const farmPumpTurn = (o, a, x, y) => { const c = Math.cos(a), s = Math.sin(a), X = x * FARM_U, Y = (y + FARM_PUMP.floor / FARM_U) * FARM_U; o.rotation.z = a; o.position.set(X - (c * X - s * Y), Y - (s * X + c * Y), 0); };
const farmPumpValve = p => Math.max(0, farm2Veg().findIndex(q => q.id === p.id)) % 4;
const farmPumpFrost = () => Boolean(farmDayInfo(farmDayNow()).frozen);
function farmPumpFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return; const g = farmPumpMade(), C = farmPump, S = FARM_PUMP; if (!g || !g.userData.inside) return;
      if (farmFar('well', C, C.hand || C.door > 0)) return;
      const dt = Math.min(0.1, Math.max(0, (now - (C.t || now)) / 1000)), L = farmInLocal('well', camera.position, {}), out = Math.hypot(Math.max(0, Math.abs(L.x) - S.hw), Math.max(0, Math.abs(L.z) - S.hd)), show = out < S.see; C.t = now; farmInShow(g.userData.inside, show); farmInOdd(g.userData.odd, out);
      if (C.solid !== farmBarnSolidsHave('well')) { C.solid = farmBarnSolidsHave('well'); farmBuildingObstacles(); }
      const him = farmInLocal('well', state.botPos, {}), D = S.door, near = (typeof fcamInFarmDoor === 'function' && fcamInFarmDoor('well', 0, 1.5)) || !state.riding && Math.abs(him.x) < 1.2 && Math.abs(him.z - 1.5) < D.near, was = C.door, swing = C.door = Math.max(0, Math.min(1, C.door + (near ? dt : -dt) * 2.2)), leaf = (g.userData.doors || {}).main;
      if (leaf && (was !== swing || !C.set)) { C.set = true; const a = -farmLifeSmooth(swing) * D.swing, c = Math.cos(a), n = Math.sin(a), hx = D.x * FARM_U, hz = D.z * FARM_U; leaf.rotation.y = a; leaf.position.set(hx - (c * hx + n * hz), 0, hz - (-n * hx + c * hz)); if (typeof solidLookAll === 'function') { leaf.updateMatrixWorld(); for (const o of leaf.children) if (solid.recs.has(o)) solidLookAll(o); } }
      const heIn = Math.abs(him.x) < S.hw && Math.abs(him.z) < S.hd; if (!show && !heIn) return;   // (its window is half a metre: from 9 m off nothing of the inside is to be made out)
      if (!C.hand && C.n > 0 && C.n-- && !heIn && out > 0) return; C.n = 12;                      // (nobody in there: looked at every twelfth picture)
      const X = farm2State(), veg = farm2Veg(); let any = false; g.userData.levers.forEach((o, i) => { const p = veg[i], open = Boolean(p && X.irrigating[p.id]); any = any || open; const k = C.hand && C.hand.i === i ? C.hand.k : open ? 1 : 0; if (C.turn[i] !== k) { C.turn[i] = k; farmPumpTurn(o, (1 - k) * Math.PI / 2, S.valves.x[i], S.valves.y); } });
      // (the needle: between the switch's 40 and 60 psi of 100 while water runs, still at the top when none does)
      const nd = g.userData.doors.needle, to = any ? 0.5 + 0.07 * Math.sin(now / 5200) : 0.58; C.p += (to - C.p) * Math.min(1, dt * 1.5); if (nd) farmPumpTurn(nd, (135 - 270 * C.p) * Math.PI / 180, S.gauge.x, S.gauge.y);
      const cold = farmPumpFrost(), dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, inside = out === 0 && camera.position.y < g.position.y + 2.7 * FARM_U; if (g.userData.bulb) { g.userData.bulb.emissive.setHex(0xff4a22); g.userData.bulb.emissiveIntensity = cold ? 2.4 : 0; }
      if (inside || heIn) { if (!farmHouse.lamp) { const P = FARM_HOUSE.lamp; farmHouse.lamp = new THREE.PointLight(P.colour, 0, P.distance * FARM_U, P.decay); scene.add(farmHouse.lamp); }   // (the house's own lamp: he is never in both)
        const lamp = farmHouse.lamp, red = cold && dark > 0.4; farmPumpV(...(red ? [S.heat.x, S.heat.y - 0.12, S.heat.z] : [0.55, 1.75, 0.55]), lamp.position); lamp.color.setHex(red ? 0xff7a4a : cold ? 0xf2dcd0 : 0xe4ecf2); lamp.intensity = red ? 9 : 14 * (1 - dark); lamp.visible = lamp.intensity > 0.01; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmPumpFrame);

// --- His work in it: a plot's lever a quarter round, one hand on the pipe; the gauge read; the drip's timer set
const farmPumpSpot = (x, z, dx, dz) => { const f = farmInFlip('well'); return { ...farmInAt('well', x, z), face: Math.atan2(f * dx, f * dz) }; };
async function farmPumpHands(ms, keys, each = null) {
      const c = keloClock(), L = new THREE.Vector3(), R = new THREE.Vector3(), A = new THREE.Vector3(), at = (j, o) => { const k = Math.min(1, c() / ms); let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= k) i++; const a = keys[i], b = keys[i + 1]; if (!a[j] || !b[j]) return null; farmPumpV(...a[j], o); return o.lerp(farmPumpV(...b[j], A), farmLifeSmooth((k - a[0]) / (b[0] - a[0] || 1))); }, tip = each && each.tip;
      const hand = () => ({ l: at(1, L), r: (tip && tip(Math.min(1, c() / ms), R)) || at(2, R) }); setKeloReach(hand, ms + 4000, { held: true });
      try { while (c() < ms) { await keloNextFrame(); if (each) each(Math.min(1, c() / ms)); if (state.riding) return false; } } finally { clearKeloReach(hand); } return true;
    }
async function farmPumpIrrigate(p, on) {
      const X = farm2State(), S = FARM_PUMP, V = S.valves, i = farmPumpValve(p), x = V.x[i], name = p.name.toLowerCase(); farmSay(on ? 'Going to open the drip' : 'Going to close the drip', '💧', `To the pump house, for the ${name}.`);
      if (!(await farm2StandAt(farmPumpSpot(S.stand.x, S.stand.z, 0, -1)))) return farmRouteWait('reaching the pump house');
      farmSay(on ? 'Opening the drip' : 'Closing the drip', '💧', on ? `The ${name} is down to ${Math.round(p.m * 100)}% soil moisture: valve open, the pump kicks on, 40 L a minute through the filter to the drip tape.` : `The ${name} is wet enough (${Math.round(p.m * 100)}%): valve closed.`);
      const from = on ? 0 : 1, k = f => { const q = farmLifeSmooth((f - 0.38) / 0.3); return on ? q : 1 - q; }, tip = (q, o) => { const a = (1 - q) * Math.PI / 2; return farmPumpV(x + Math.sin(a) * V.lever, V.y - Math.cos(a) * V.lever, V.z + 0.03, o); }, away = [0.24, 1.0, -0.86], left = [-0.24, 1.0, -0.86], pipe = [Math.min(-0.05, x - 0.09), V.pipe, -1.17];
      const A = new THREE.Vector3(), step = f => { farmPump.hand = { i, k: f < 0.38 ? from : k(f) }; }; step.tip = (f, o) => { const h = f < 0.3 ? farmLifeSmooth(f / 0.3) : f < 0.76 ? 1 : 1 - farmLifeSmooth((f - 0.76) / 0.24); tip(f < 0.38 ? from : k(f), o); return h < 1 ? o.lerp(farmPumpV(...away, A), 1 - h) : o; };
      try { if (!(await farmPumpHands(Math.max(6500, jobMinutesMs(0.6)), [[0, left, away], [0.26, pipe, away], [0.8, pipe, away], [1, left, away]], step))) return false; X.irrigating[p.id] = on; } finally { farmPump.hand = null; }
      const T = S.timer; if (!(await farm2StandAt(farmPumpSpot(...T.stand, -1, -0.35)))) return true; farmSay('Setting the drip timer', '⏲️', on ? `The ${name}: an hour in the morning and one in the evening.` : `The ${name} off the timer.`);
      const by = z => [T.x + 0.035, T.y - 0.005, T.z + z], rest = [-1.12, 1.05, -0.16], l = [-1.1, 1.0, -0.62]; await farmPumpHands(Math.max(4200, jobMinutesMs(0.3)), [[0, l, rest], [0.25, l, [T.x + 0.09, T.y, T.z]], [0.35, l, by(-0.08)], [0.45, l, [T.x + 0.08, T.y, T.z - 0.02]], [0.55, l, by(0.04)], [0.65, l, [T.x + 0.08, T.y - 0.02, T.z + 0.02]], [0.75, l, [T.x + 0.04, T.y - 0.045, T.z]], [1, l, rest]]);
      return true;
    }
// The follow camera's room in it (js/followcam.js)
function farmPumpViewBox(p) {
      const g = p && typeof farmSite === 'function' && farmSite() && farmPumpMade(); if (!g) return null; const S = FARM_PUMP, q = farmInLocal('well', p, {}), y0 = g.position.y + S.floor; if (Math.abs(q.x) > S.in || Math.abs(q.z) > S.in || p.y < y0 - 1 || p.y > y0 + 2.2 * FARM_U) return null;
      const m = S.in - 0.1, a = farmInAt('well', -m, -m), b = farmInAt('well', m, m); return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y0, y1: y0 + 2.15 * FARM_U };
    }
