const { it } = require('node:test'); const { loadReal } = require('/home/user/Kelo-bot-1/tests/north-real');
it('s', async () => { const { run } = loadReal(); console.log(await run(`(async () => { setTimeout = (f, ms) => { if (!ms) Promise.resolve().then(f); return 0; };
 var FM = forkliftModel(), FV = { id: 'fl', name: 'An electric forklift' }; FM.userData.mini.scale.setScalar(1); scene.add(FM); vehicleMeshes.fl = FM; state.vehicles = [FV];
 const S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park, site = workshopSite(), out = []; FM.position.set(C.x, 0.17, C.z); FM.rotation.set(0, C.rotY, 0); workshopTrip.vehicle = FV; workshopTrip.floor = 1;
 const l = o => o && [+(o.x - S.x).toFixed(1), +(o.z - S.z).toFixed(1), o.w, o.d];
 out.push('bays', JSON.stringify([1,2].map(i => { const b = workshopAssemblyBay(i); return [l(b), l(b.outside)]; })), JSON.stringify(northBuildingPD().map(p => p.key + p.floor)));
 const o0 = forkliftPartsSpots;
 const tr = async (n, f) => { let r; const t = Date.now(); try { r = await f(); } catch (e) { r = { fail: 'THROW ' + e.message }; } out.push('  ' + n + ' ' + (r.fail ? 'FAIL ' + r.fail : 'ok ' + r.legs.filter(q => q.poses).reduce((t, q) => t + flPosesSeconds(q.poses), 0).toFixed(0) + 's') + ' (' + (Date.now() - t) + 'ms)'); };
 for (const [x, z] of ${process.env.C || '[[-10,-4.5]]'}) for (const ry of [-Math.PI/2]) { out.push(x + ',' + z + ' ' + ry.toFixed(1)); forkliftPartsSpots = p => ({ ...o0(p), sources: [{ x, z, ry, where: 'parking bay 1' }] });
  const p1 = { id: 'b', site: { x: workshopAssemblyBay(1).x, z: workshopAssemblyBay(1).z } };
  await tr('bay1', () => forkliftPartsPlan(site, FV, p1)); 
  for (const k of ['A1', 'E3', 'P4']) await tr(k, () => forkliftNorthBuildingPlan(site, FV, k, 'x'));
  await tr('down E3', () => forkliftNorthDownPlan(site, FV, 'E3', 'x'));
  { const b = flUseSheet({}); await tr('R1 sheet', () => forkliftNorthBuildingPlan(site, FV, 'R1', 'x')); b(); }
  { const b = flUseLoad('big casting for the gantry mill'); await tr('down A1 casting', () => forkliftNorthDownPlan(site, FV, 'A1', 'casting')); b(); } 
  await tr('haul', () => { const b = workshopAssemblyBay(3); return forkliftHaulPlan(site, FV, { id: 'h', site: { x: b.x, z: b.z } }); });
  // with the stack in the way of everything else
  const w0 = wsObstacles; wsObstacles = f => (f === 1 ? [...w0(f), { x, z, r: 0.96, contents: true, what: 'the empties' }] : w0(f));
  for (const i of [0, 1]) await tr('rack ' + i + ' to hangar', () => flStorePlan(site, FV, flRackPlace(i), flHangarPlace(), null, 'x'));
  await tr('hangar to rack', () => flStorePlan(site, FV, flHangarPlace(), flRackPlace(0), null, 'x'));
  await tr('lift pick', () => forkliftPalletPickPlan(site, FV, flHangarPlace(), {}));
  { const B = workshopHangarBays('parking')[0]; await tr('bay1 heavy pick', () => forkliftPalletPickPlan(site, FV, { x: B.x - S.x, z: B.z - S.z }, { ry: [-Math.PI / 2] })); }
  wsObstacles = w0;
 }
 return out.join('\\n'); })()`)); });
