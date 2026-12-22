// BUG-180: the welding's stack of empties (pallets taken from their long side) shared with the parts runs: a pallet from it to
// bay 1 with the truck's heading ry, picked up there from its short side after; and back. node --test survey-stack.js
const { it } = require('node:test'); const { loadReal } = require(require('path').join(__dirname, '../../../tests/north-real'));
it('s', async () => { const { run } = loadReal(); console.log(await run(`(async () => { setTimeout = (f, ms) => { if (!ms) Promise.resolve().then(f); return 0; };
 var FM = forkliftModel(), FV = { id: 'fl', name: 'An electric forklift' }; FM.userData.mini.scale.setScalar(1); scene.add(FM); vehicleMeshes.fl = FM; state.vehicles = [FV];
 const S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park, site = workshopSite(), out = []; FM.position.set(C.x, 0.17, C.z); FM.rotation.set(0, C.rotY, 0); workshopTrip.vehicle = FV; workshopTrip.floor = 1;
 const weld = { x: WELD_STUDIO.x - S.x + WELD_SPARES[0].x, z: WELD_STUDIO.z - S.z + WELD_SPARES[0].z }, N = Math.PI / 2, start = flSnap({ x: C.x - S.x, z: C.z - S.z, ry: C.rotY }, flHeading(C.rotY) * Math.PI / 2);
 const src = forkliftPartsSpots({ id: 'b', site: {} }).sources[0], stage = flLoadAt(flPoseForLoad(src, src.ry)), base = weldForkObstacles(), H0 = { ...FL_SIZE.loadHalf }, last = r => r.poses[r.poses.length - 1];
 out.push('bay 1 stage ' + stage.x.toFixed(2) + ',' + stage.z.toFixed(2) + ' half ' + JSON.stringify(H0));
 const leg = async (n, f) => { const t = Date.now(), r = await f(); out.push('  ' + n + ' ' + (r.fail ? 'FAIL ' + r.fail : 'ok ' + flPosesSeconds(r.poses).toFixed(0) + ' s') + ' (' + (Date.now() - t) + ' ms)'); return r; };
 for (const ry of [0, Math.PI, -N]) { out.push('heading ' + ry.toFixed(2)); FL_SIZE.loadHalf = { x: H0.z, z: H0.x }; Object.assign(FL_SIZE.loadHalf, {});
  const pick = flPoseForLoad(weld, N), b = forkliftBackOut(pick, 2.0, base, true); await leg('off the stack', async () => b); if (b.fail) continue;
  const drop = flPoseForLoad(stage, ry), at = flLoadAt(drop); out.push('  stands at ' + at.x.toFixed(2) + ',' + at.z.toFixed(2));
  const a = await leg('to bay 1', () => forkliftLeg(site, last(b), drop, base, true)); const c = await leg('off it', async () => forkliftBackOut(drop, 2.75, base, false));
  if (!c.fail) await leg('home', () => forkliftLeg(site, last(c), start, [...base, { x: at.x, z: at.z, r: 0.96 }], false));
  const p = await leg('back: to it', () => flLegIn(site, start, drop, base)), d = await leg('back: off loaded', async () => forkliftBackOut(drop, 2.0, base, true));
  if (!d.fail) await leg('back: to the stack', () => forkliftLeg(site, last(d), last(b), base, true));
  FL_SIZE.loadHalf = H0;
 }
 return out.join('\\n'); })()`)); });
