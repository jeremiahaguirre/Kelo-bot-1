// The standing crop's edge beside a cut strip, from close by. arg: {crops:[...], views:[...], winter:1, stage}. With ../fix-farm-sheds3/play.cjs (OUT, W, HH, LEVEL)
window.KELO_SOLID_OFF = true; H.hold(); H.farm(); const G = getAnalyticalGroundHeight, F = farmState(), X = farm2State(), hour = (h, d) => { const c = ensureCalendar(); c.startDayOfYear = d; c.epoch = Date.now() - ((h - c.startHour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); }; hour(arg.h || 10, arg.d || 200);
await H.go(arg.wait || 12000); if (arg.winter) { SEASON_SNOW.value = 1; seasonSnowStep = () => {}; } X.herd = [];
let rig = null; exploreCameraUpdate = () => { if (!rig) return false; const s = rig; camera.position.set(...s.E); camera.fov = s.f || 50; camera.near = 0.2; camera.updateProjectionMatrix(); controls.target.set(...s.T); camera.lookAt(...s.T); camera.updateMatrixWorld(true); return true; };
const out = [], f = F.fields[0], at = (x, z, h) => [x, G(x, z) + h, z];
const pic = async (n, v) => { rig = v; await H.go(500); farmRefreshFieldLook(f); window.__draw = true; if (typeof SKY_STATE !== 'undefined') SKY_STATE.envKey = ''; updateEnvironment(); renderer.shadowMap.needsUpdate = true; H.rw(); await H.go(42); H.rw(); await __save((arg.name || '') + n + '.jpg', renderer.domElement.toDataURL('image/jpeg', 0.92)); window.__draw = false; H.draw(false); };
for (const crop of arg.crops) {
  const n = farmStrips(f, 'harvest'), cur = Math.ceil(n / 4), h = (f.z1 - f.z0) / n; Object.assign(f, { crop, soil: 'seeded', g: arg.g || 1, w: 0.02, p: 0, grainM: 14, op: { key: 'harvest', at: Date.now(), n, done: Array.from({ length: n }, (_, i) => (i < cur ? 1 : 0)), cur, prog: 0.4, dir: 1 } });
  farmRefreshFieldLook(f); await H.go(900); farmRefreshFieldLook(f);
  const kx = f.x0 + (f.x1 - f.x0) * 0.4, za = f.z1 - cur * h, zb = za - h;   // the knife's x; the edge south of the strip being cut (x > kx) and of the next one (x < kx)
  const V = { eye7: { E: at(kx - 9, zb + 7, 2.5), T: at(kx - 3, zb, 0.8) }, eye15: { E: at(kx + 14, za + 15, 2.5), T: at(kx + 18, za, 0.8) }, along: { E: at(kx - 30, zb + 4, 2.5), T: at(kx - 12, zb - 1, 1) }, seat: { E: at(kx - 9, zb + h / 2, 6), T: at(kx + 1, zb - 1, 0.5) }, follow: { E: at(kx - 16, zb + h / 2 + 9, 8.5), T: at(kx, zb + 2, 0.8) }, far30: { E: at(kx + 5, za + 30, 6.5), T: at(kx + 8, za, 0.8) }, outer: { E: at(f.x0 - 5, f.z0 + 30, 2.5), T: at(f.x0 + 1, f.z0 + 22, 0.8) }, road: { E: [f.x0 - 9, G(f.x0 - 9, f.z0 + 40) + 4, f.z0 + 40], T: [f.x0 + 12, G(f.x0 + 12, f.z0 + 22) + 0.6, f.z0 + 22], f: 45 } };
  for (const v of arg.views || Object.keys(V)) await pic(`${crop}-${v}`, V[v]);
  out.push(`${crop}: strips ${n}, each ${h.toFixed(1)} u, knife at ${kx.toFixed(1)}`); }
return out.join('\n');
