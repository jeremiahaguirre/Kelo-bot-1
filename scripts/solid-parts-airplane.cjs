// His home-built airplane (PLANE-1), for scripts/solid-check.cjs: out of bay 1 by hand and back in, with what a grown game has standing there.
const planebay = async ({ step, arg, wait, free, own }) => {
  readyToOperate = () => true; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {};
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
  await free(); buildWorkshop3D();
  for (const n of arg.fleet || []) { if (!state.vehicles.find(o => o.name === n)) { state.toolInventory.push(n); registerVehicle(n); } }
  const bom = bomFromTemplate('ultralight'); bom.subs.forEach(s => { s.built = true; (s.steps || []).forEach(q => { q.done = true; }); });
  const p = { id: 'plane-live', bom, status: 'complete', progress: {}, fuelGal: 10, createdAt: 1 }; (state.buildProjects = state.buildProjects || []).push(p);
  pilotTrained = () => true; state.knowHow = Object.assign(state.knowHow || {}, { airplane: { at: 1 } });
  const site = siteFor(p); await step('finished: ' + JSON.stringify({ x: site.x, z: site.z, r: site.rotY, bay: site.bay }), async () => String(finishBuild(p.id)), 5000);
  const b = builtAirplane(); if (!b) return; const v = b.v; v.fuel = 100; renderVehicles3D(); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100);
  state.vehicles.forEach(o => { o.fuel = 100; }); await wait(15000); await free();
  // (at work while he does it, as js/assembly.js marks him: no other job of his begins on the way)
  const work = f => own(async () => { state.isPracticing = true; try { return await f(); } finally { state.isPracticing = false; } });
  const near = (state.vehicles || []).filter(o => o !== v && Math.abs(o.x - 33) < 14 && o.z > -26 && o.z < 12).map(o => `${o.name.slice(0, 22)} ${o.x.toFixed(1)},${o.z.toFixed(1)}`);
  const pose = () => `${v.x.toFixed(1)}, ${v.z.toFixed(1)}, ${(v.rotY || 0).toFixed(2)}`;
  await step('there stand: ' + near.join(' | '), async () => pose(), 1000);
  // (what holds it: where, how high, and what is drawn there)
  const held = to => { const hit = smFree(v, [to], ['kelo']); if (!hit) return 'free'; if (!hit.at) { const L = []; vsMoversNear(to.x, to.z, 14, L); return 'held by ' + hit.name + ' ' + hit.id + ' depth ' + hit.depth + ' of ' + JSON.stringify(L.map(o => [o.name, o.id, o.r && o.r.o && (o.r.o.name || o.r.o.parent.name || o.r.o.parent.parent.name), o.boxes && o.boxes.map(b => [b.x, b.z, b.hl, b.hw, b.y0, b.y1].map(q => +q.toFixed(2)))])).slice(0, 1500); } const [x, z] = hit.at, y0 = vehicleMeshes[v.id].position.y, l = [];
    for (const r of vsRecsOver(x - 0.2, z - 0.2, x + 0.2, z + 0.2, y0)) { const n = []; for (let q = r.o; q && q !== scene && n.length < 4; q = q.parent) if (q.name) n.push(q.name); l.push(`${n.join('<') || r.o.type} y ${(r.b[1] - y0).toFixed(2)}..${(r.b[4] - y0).toFixed(2)} x ${r.b[0].toFixed(1)}..${r.b[3].toFixed(1)} z ${r.b[2].toFixed(1)}..${r.b[5].toFixed(1)}`); }
    return `held at ${hit.at.map(q => +q.toFixed(2))} depth ${(hit.depth || 0).toFixed(2)}: ${l.join(' ; ')}`; };
  // (all that is drawn in the strip its wings sweep on the way out)
  await step('in the strip: ' + (() => { const l = new Set(); for (const r of vsRecsOver(site.x - 8.1, site.z - 7, site.x + 8.1, -1, 0)) { if (r.b[3] - r.b[0] > 12 || r.b[1] > 3.2) continue; const n = []; for (let q = r.o; q && q !== scene; q = q.parent) if (q.name) n.push(q.name); l.add(`${n.at(-1) || r.o.type} x ${r.b[0].toFixed(1)}..${r.b[3].toFixed(1)} z ${r.b[2].toFixed(1)}..${r.b[5].toFixed(1)} y ${r.b[1].toFixed(1)}..${r.b[4].toFixed(1)}`); } return [...l].join(' ; '); })(), async () => true, 1000);
  if (arg.look) { const m = vehicleMeshes[v.id], from = { x: m.position.x, z: m.position.z, h: m.rotation.y + Math.PI / 2 }, P = vsPieces(v, from), l = [];
    for (let z = 2; z <= 18; z += 2) for (const x of [30.4, 34, 38, 44, 50, 56]) { const seen = new Set(); let bad = 0; for (let k = 0; k < 24; k++) { const B = smSetDown(P, from, { x, z, h: k * Math.PI / 12 }).map(o => o.boxes).flat(), D = vsInDrawn(B); if (D.max > 0) { bad++; seen.add(D.at.map(q => Math.round(q)).join(',')); } } l.push(`${x},${z}: ${bad} ${[...seen].slice(0, 3)}`); }
    await step('ZZ ' + l.join(' | '), async () => true, 1000); }
  const out = hangarExitFor(site);
  await step('the way out', async () => held({ ...out, rotY: v.rotY }) + ' || from there round: ' + [1, 2, 3, 4].map(k => smFree(v, [{ ...out, rotY: v.rotY + k * Math.PI / 4 }], ['kelo'])).map(h => (h ? h.name + ' ' + (h.at || '') : 'free')).join(' / '), 1000);
  await step('the way made free', () => work(async () => (window.__dn = [], (dn => { drvNote = function (w, e) { window.__dn.push(w + String(JSON.stringify(e)).slice(0, 160)); return dn.apply(this, arguments); }; })(drvNote), String(await planeClearWay(v, { x: v.x, z: v.z }, out))) + ' ' + state.speechBubble + window.__dn.slice(0, 8).join(' ') + ' ' + state.vehicles.filter(o => o !== v && Math.abs(o.x - 33) < 20 && o.z > -26 && o.z < 26).map(o => `${o.name.slice(0, 22)} ${o.x.toFixed(1)},${o.z.toFixed(1)}`).join(' | ')), 600000);
  await step('pushed out', () => work(async () => `${await pushPlane(v, out, 'Pushing his airplane out of the hangar')} ${pose()} ${String(state.speechBubble).slice(0, 90)} ${Math.abs(v.z - out.z) > 0.1 ? held({ ...out, rotY: v.rotY }) : ''}`), 300000);
  await step('swung round', () => work(async () => `${await turnPlaneTo(v, (site.rotY || 0) + Math.PI, 'Turning his airplane around')} ${pose()}`), 300000);
  await step('and round again', () => work(async () => `${await turnPlaneTo(v, site.rotY || 0, 'Turning his airplane around')} ${pose()}`), 300000);
  await step('pushed back in', () => work(async () => `${await pushPlane(v, { x: site.x, z: site.z }, 'Pushing his airplane back into the hangar')} ${pose()} ${String(state.speechBubble).slice(0, 90)}`), 300000);
};
// His airplane's trip on its trailer (js/planehaul.js), in pieces that can be played side by side. arg: from, to; loaded: begins at the
// trailer's parking place with the airplane and its wings tied down; until: the step it stops before
const planehaul = async ({ step, arg, wait, free, own, S }) => {
  readyToOperate = () => true; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {}; pilotTrained = () => true; flyBuiltAirplane = async () => false;
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
  if (arg.la) state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: { at: 1 } });
  await free(); buildWorkshop3D();
  const bom = bomFromTemplate('ultralight'); bom.subs.forEach(s => { s.built = true; (s.steps || []).forEach(q => { q.done = true; }); });
  const p = { id: 'plane-live', bom, status: 'complete', progress: {}, fuelGal: 10, createdAt: 1 }; (state.buildProjects = state.buildProjects || []).push(p); siteFor(p);
  for (let i = 0; i < 40 && !planeTripV(); i++) { finishBuild(p.id); await wait(300); }
  const v = planeTripV(), Y = PLANE_YARD[arg.from], S0 = planeSite(arg.from); Object.assign(v, { x: S0.x, z: S0.z, rotY: S0.rotY }); p.site = S0;
  const have = (id, name, o) => { const q = Object.assign({ id, name, kind: vehicleTypeFor(name).kind, load: 0, fuel: 100, wear: 0 }, o); state.vehicles.push(q); return q; }, r = Y.front > 0 ? 0 : Math.PI;
  const tr = have('tr-live', 'An aircraft trailer with a winch and wing racks', { x: Y.park[0], z: Y.park[1], rotY: r }), tow = have('tow-live', 'A pickup truck with a tow hitch', { x: Y.park[0] + Y.front * 13.5, z: Y.park[1], rotY: r });
  renderVehicles3D(); for (let i = 0; i < 150 && !(planeRoot(v) && planeRoot(v).userData.glbModel && vehicleMeshes[tr.id] && vehicleMeshes[tr.id].userData.rack_L1 && vehicleMeshes[tr.id].userData.glbModel !== undefined); i++) { renderVehicles3D(); await wait(100); }
  const t = planeTripNow(); state.botPos = { x: Y.park[0] + 2, z: Y.park[1] - 5 };
  if (arg.loaded) {
    const w = planeYardAt(arg.from, 0), T = tripStateNow(), one = { L: true, R: true }; Object.assign(tr, { x: w.x, z: w.z, rotY: w.b }); Object.assign(tow, { x: w.tx, z: w.tz, rotY: w.th - Math.PI / 2 });
    T.hitch = { tow: tow.id, trailer: tr.id, home: { x: w.tx, z: w.tz, rotY: w.b } }; T.loads[tr.id] = v.id;
    Object.assign(t, { wings: { L: 'trailer', R: 'trailer' }, body: 'trailer', bodyX: PLANE_HAUL.on, prop: 1, how: { ramp: 0, jack: 0, racks: { L1: 1, L2: 1, R1: 1, R2: 1 }, chocks: one, straps: { gear_L: true, gear_R: true, tail: true, wing_L1: true, wing_L2: true, wing_R1: true, wing_R2: true } } });
    state.botPos = { x: tow.x - 4, z: tow.z - 4 };
  }
  state.targetPos = { ...state.botPos }; renderVehicles3D(); await wait(1500); await free();
  const keys = [], run = async () => { state.isPracticing = true; try { return await planeHaul(arg.to, async k => { keys.push(k); S.step = k; if (k.startsWith(arg.until || '-')) throw new Error('until'); }); } catch (e) { if (e.message !== 'until') throw e; return true; } finally { state.isPracticing = false; } };
  await step(`${arg.from} to ${arg.to}${arg.loaded ? ', loaded' : ''}`, () => own(async () => `${await run()} ${keys.join(' ')}`), 1500000);
};
// Finished in a bay (arg.bay) with no trailer about: out by the bay's own door, off from the field, down, taxied home and back into the bay
// (BUG-410: from the big hangar's bays it took off inside the building). Never off the ground under or in a hangar's roof
const planefly = async ({ step, arg, wait, free, own }) => {
  readyToOperate = () => true; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {}; pilotTrained = () => true;
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
  await free(); buildWorkshop3D();
  const bom = bomFromTemplate('ultralight'); bom.subs.forEach(s => { s.built = true; (s.steps || []).forEach(q => { q.done = true; }); });
  const p = { id: 'plane-live', bom, status: 'complete', progress: {}, fuelGal: 10, createdAt: 1 }; (state.buildProjects = state.buildProjects || []).push(p);
  // (the site as the bay gives it: bays before it are taken by builds)
  const taken = []; for (let n = 0; n < 4 && siteFor(p).bay !== arg.bay; n++) { const q = { id: 'taken' + n, bom: JSON.parse(JSON.stringify(bom)), status: 'building', progress: {}, site: p.site, createdAt: 2 }; taken.push(q); state.buildProjects.push(q); delete p.site; }
  const site = siteFor(p); state.buildProjects = state.buildProjects.filter(q => !taken.includes(q));
  for (let i = 0; i < 40 && !builtAirplane(); i++) { finishBuild(p.id); await wait(300); }
  const v = builtAirplane().v; v.fuel = 100; Object.assign(v, { x: site.x, z: site.z, rotY: site.rotY }); renderVehicles3D(); await wait(15000); await free();
  let high = 0, under = 0, off = null, low = null; const halls = [NORTH_HANGAR, GARAGE_HALL, WORKSHOP_HANGAR, NORTH_BUILDING];
  keloFrameHooks.push({ fn: () => { const m = vehicleMeshes[v.id]; if (!m || state.riding !== v.id) return; const q = m.position, up = q.y - getIslandGroundHeight(q.x, q.z); high = Math.max(high, up); if (up > 0.5) { if (!off) off = [+q.x.toFixed(1), +q.z.toFixed(1)]; for (const b of halls) if (Math.abs(q.x - b.x) < b.w / 2 + 8 && Math.abs(q.z - b.z) < b.d / 2 + 8 && up < 26) { under++; const h = [+up.toFixed(1), +q.x.toFixed(1), +q.z.toFixed(1)]; if (!low || h[0] < low[0]) low = h; } } } });
  await step(`bay ${arg.bay}: ${JSON.stringify([site.x, site.z, site.rotY, site.door && site.door.facing])}`, () => own(async () => { const r = await flyBuiltAirplane('the check'); return `${r} off the ground at ${off}, up to ${high.toFixed(0)}, frames beside or over a hall under 26 u ${under}, lowest ${low}, stands at ${v.x.toFixed(1)}, ${v.z.toFixed(1)}`; }), 900000);
};
const HAUL = (from, to) => { const o = { play: planehaul, extra: true, game: 1500 }; return { [`planehaul-${from}-a`]: { ...o, arg: { from, to, la: true, until: 'road' } }, [`planehaul-${from}-b`]: { ...o, arg: { from, to, la: true, loaded: true } } }; };
module.exports = {
  planefly1: { play: planefly, arg: { bay: 1 }, extra: true, game: 1000 }, planefly3: { play: planefly, arg: { bay: 3 }, extra: true, game: 1000 }, planefly4: { play: planefly, arg: { bay: 4 }, extra: true, game: 1000 },
  ...HAUL('ws', 'north'), ...HAUL('north', 'ws'),
  planebay: { play: planebay, arg: {}, extra: true, game: 700 },
  planelook: { play: planebay, arg: { look: true }, extra: true, game: 40 },
  planebayfull: { play: planebay, arg: { fleet: ['A pickup truck', 'Dump truck', 'Boat trailer', 'Rowboat', 'Farm tractor', 'Mountain bike'] }, extra: true, game: 700 }
};
