// BUG-180: a standing stack of empties on the floor under the wing's racking, beside the welding's spares. node --test survey-rack.js
// Env C='[[x,z],...]' local places. Each: clear of the welding's stack and the uprights? there, off with one, to bay 1, home; and back again
const { it } = require('node:test'); const { loadReal } = require(require('path').join(__dirname, '../../../tests/north-real'));
it('s', async () => { const { run } = loadReal(); console.log(await run(`(async () => { setTimeout = (f, ms) => { if (!ms) Promise.resolve().then(f); return 0; };
 var FM = forkliftModel(), FV = { id: 'fl', name: 'An electric forklift' }; FM.userData.mini.scale.setScalar(1); scene.add(FM); vehicleMeshes.fl = FM; state.vehicles = [FV];
 const S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park, site = workshopSite(), out = [], R = WS_WING.spots.rack; FM.position.set(C.x, 0.17, C.z); FM.rotation.set(0, C.rotY, 0); workshopTrip.vehicle = FV; workshopTrip.floor = 1;
 const weld = { x: WELD_STUDIO.x - S.x + WELD_SPARES[0].x, z: WELD_STUDIO.z - S.z + WELD_SPARES[0].z }, ry = Math.PI / 2;
 const f2 = q => [+q.x.toFixed(2), +q.z.toFixed(2)]; const wl = flLoadAt(flPoseForLoad(weld, ry));
 out.push('rack posts x ' + (R.x - R.w / 2) + ' to ' + (R.x + R.w / 2) + ' z ' + R.z + ', weld stack ' + f2(weld) + ' grid ' + f2(wl) + ', pallet ' + FL_PALLET.w * 1.5 + ' wide ' + FL_PALLET.l * 1.5 + ' long, bay 1 ' + f2(flLoadAt(flPoseForLoad(forkliftPartsSpots({ id: 'b', site: {} }).sources[0], -Math.PI / 2))));
 const src = forkliftPartsSpots({ id: 'b', site: {} }).sources[0];
 for (const [x, z] of ${process.env.C || '[[-5.9,-14.7],[-5.75,-14.7],[-5.6,-14.7]]'}) { const t0 = Date.now(), base = weldForkObstacles(), pick = flPoseForLoad({ x, z }, ry), at = flLoadAt(pick), hw = FL_PALLET.w * 0.75;
  out.push('place ' + f2(at) + ': to the west post ' + (at.x - hw - (R.x - R.w / 2 + 0.06)).toFixed(2) + ', to the welding stack ' + (Math.abs(at.x - weld.x) - 2 * hw).toFixed(2));
  const start = flSnap({ x: C.x - S.x, z: C.z - S.z, ry: C.rotY }, flHeading(C.rotY) * Math.PI / 2), leg = async (n, f) => { const r = await f(); out.push('  ' + n + ' ' + (r.fail ? 'FAIL ' + r.fail : 'ok ' + flPosesSeconds(r.poses).toFixed(0) + ' s')); return r; };
  const a = await leg('to it', () => flLegIn(site, start, pick, base)); const b = await leg('off with it', async () => forkliftBackOut(pick, 2.0, base, true)); if (b.fail) continue;
  const drop = flPoseForLoad(src, src.ry), off = b.poses[b.poses.length - 1];
  await leg('to bay 1', () => forkliftLeg(site, off, drop, base, true)); const c = await leg('off bay 1', async () => forkliftBackOut(drop, 2.75, base, false)); if (c.fail) continue;
  const e = c.poses[c.poses.length - 1], stage = flLoadAt(drop), set = [...base, { x: stage.x, z: stage.z, r: FL_SIZE.loadHalf.x }];
  await leg('home', () => forkliftLeg(site, e, start, set, false));
  const d = forkliftBackOut(drop, 2.0, base, true); await leg('off bay 1 loaded', async () => d); if (d.fail) continue;
  await leg('back to the stack', () => forkliftLeg(site, d.poses[d.poses.length - 1], b.poses[b.poses.length - 1], base, true));
  out.push('  ' + (Date.now() - t0) + ' ms');
 }
 return out.join('\\n'); })()`)); });
