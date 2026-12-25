// Every crop at a stage, from his eye height, the follow camera and the road. arg: {crops:[...], stages:[...], views:[...], name}. With ../fix-farm-sheds3/play.cjs (OUT, W, HH, LEVEL)
window.KELO_SOLID_OFF = true; H.hold(); H.farm(); const G = getAnalyticalGroundHeight, F = farmState(), X = farm2State(), hour = (h, d) => { const c = ensureCalendar(); c.startDayOfYear = d; c.epoch = Date.now() - ((h - c.startHour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); }; hour(arg.h || 10, arg.d || 200);
await H.go(arg.wait || 12000); if (winter) { SEASON_SNOW.value = 1; seasonSnowStep = () => {}; } X.herd = []; FARM2_LAYOUT.plots.forEach(L => { if (!X.plots.some(p => p.id === L.id)) { const p = farmNewField(L.id, L.name, farm2RectWorld(L)); p.use = 'vegetable'; p.planned = p.plan = L.crop; p.w = 0.02; X.plots.push(p); } });
let rig = null; exploreCameraUpdate = () => { if (!rig) return false; const s = rig; camera.position.set(...s.E); camera.fov = s.f || 50; camera.near = 0.2; camera.updateProjectionMatrix(); controls.target.set(...s.T); camera.lookAt(...s.T); camera.updateMatrixWorld(true); return true; };
const winter = arg.winter; const out = [], ST = { sprout: 0.16, leafy: 0.38, flower: 0.6, head: 0.62, turning: 0.88, ripe: 1 };
const views = f => { const x = f.x0 + (f.x1 - f.x0) * 0.4, small = f.z1 - f.z0 < 60, z = f.z1 - (small ? 4 : 10); return { eye: { E: [x, G(x, z) + 2.5, z], T: [x + 5, G(x + 5, z - 12) + 0.4, z - 12] }, follow: { E: [x, G(x, z) + 6.5, z + 6], T: [x + 2, G(x, z - 8) + 1, z - 8] }, road: { E: [x - 25, G(x - 25, f.z1 + 30) + 4, f.z1 + 30], T: [x + 5, G(x, f.z1 - 12), f.z1 - 14], f: 45 } }; };
const pic = async (n, v) => { rig = v; await H.go(500); window.__draw = true; if (typeof SKY_STATE !== 'undefined') SKY_STATE.envKey = ''; updateEnvironment(); renderer.shadowMap.needsUpdate = true; H.rw(); await H.go(42); H.rw(); await __save((arg.name || '') + n + '.jpg', renderer.domElement.toDataURL('image/jpeg', 0.92)); window.__draw = false; H.draw(false); };
for (const crop of arg.crops) { const C = FARM_CROPS[crop], veg = C.use && C.use !== 'grain', f = veg ? (crop === 'hay' ? F.fields[0] : X.plots.find(p => p.plan === crop)) : F.fields[0];
  if (!f) { out.push(crop + ' no field ' + X.plots.map(p => p.id)); continue; }
  for (const s of arg.stages) { const look = C.stages.find(q => q[2] === s); if (!look && !['stubble', 'ploughed', 'cut'].includes(s)) continue;
    Object.assign(f, { crop, soil: 'seeded', g: look ? Math.min(1, s === 'ripe' ? 1 : look[0] + 0.08) : 1, w: 0.02, p: 0, op: null, grainM: 14 });
    if (s === 'stubble' || s === 'ploughed') Object.assign(f, { soil: s, crop: null, g: 0 });
    if (s === 'cut') { const k = veg ? (crop === 'hay' ? 'mow' : 'dig') : 'harvest', n = farmStrips(f, k); f.op = { key: k, at: Date.now(), n, done: Array.from({ length: n }, (_, i) => (i < n / 4 ? 1 : 0)), cur: Math.ceil(n / 4), prog: 0.4, dir: 1 }; }
    farmRefreshFieldLook(f); await H.go(900); farmRefreshFieldLook(f); const V = views(f);
    for (const v of arg.views || ['eye', 'follow', 'road']) await pic(`${crop}-${s}-${v}`, V[v]); }
  Object.assign(f, { op: null }); out.push(`${crop} on ${f.id} ${(f.x1 - f.x0).toFixed(0)}x${(f.z1 - f.z0).toFixed(0)} strips ${farmStrips(f, 'harvest')}`); }
return out.join('\n');
