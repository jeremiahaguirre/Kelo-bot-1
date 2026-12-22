// The forklift: MODE=sheet: a 1.2 x 1.0 m sheet of 10-gauge steel (32 kg, across the forks: a 4 x 4 ft one cannot be turned in the aisle) from parking bay 1 to the plasma table's front;
// MODE=pallet: an empty pallet off the stack in the racking to the welding studio (the game's own weldPalletReady).
// Per frame: how far the truck, he and the pallet move, and the pallet on the forks.
const SHEET = { w: 1.2, d: 1.0, t: 0.0034, material: 'steel', across: true };
for (let i = 0; i < 60 && !keloIsFree(); i++) await wait(100);
inSnow = () => false; const MODE = window.MODE || 'sheet', R = { MODE, big: [], says: [], pj: 0, slide: 0, tj: 0 };
if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift').charge = 90; } state.knowHow = state.knowHow || {}; state.knowHow.forklift = 100;
await wait(1500);
const v = theForklift(); if (!v) return 'no forklift'; v.charge = 90;
const loc = (x, z) => ({ x, z }), D = WORKSHOP_MACHINES.plasma, SP = flSheetSpec(SHEET), over = SP.back0 + 2 * SP.halfL - FL_SIZE.load;   // (how far the sheet reaches past the load's middle)
const sheetPlan = async (site, v2) => {
  const mesh = vehicleMeshes[v2.id], here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y }, start = flSnap(here, flHeading(here.ry) * Math.PI / 2); wsContentsCache.t = -1e9;
  const base = wsObstacles(1), src = forkliftPartsSpots({ id: 'x', bom: { name: 'x' }, site: {} }).sources.find(q => q.where === 'parking bay 1');
  const pick = flPoseForLoad(src, src.ry);
  let drop = null, at = null; const out = [];
  const leg = async (n, f) => { const q = await f; if (q.fail) out.push(n + ': ' + q.fail); return q; };
  const a = await leg('to bay', forkliftLeg(site, start, pick, base, false)); if (a.fail) return { fail: out[0] };
  const b = await leg('out', forkliftBackOut(pick, 2.0, base, true)); if (b.fail) return { fail: out[0] };
  let c = { fail: 1 };   // (as near the table's front as the truck gets)
  for (let gap = 0.2; gap < 1.3 && c.fail; gap += 0.25) for (const dx of [0.3, -0.2]) { if (!c.fail) break; drop = flPoseForLoad(loc(D.at.x + dx, D.at.z + D.size.d / 2 + gap + over), Math.PI / 2); at = flLoadAt(drop); c = await leg('to table, gap ' + r2(gap) + ' x ' + dx, forkliftLeg(site, b.poses[b.poses.length - 1], drop, base, true)); }
  R.tried = out; if (c.fail) return { fail: out[out.length - 1] };
  const e = await leg('off', forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, base, false)); if (e.fail) return { fail: out[0] };
  const h = await leg('home', forkliftLeg(site, e.poses[e.poses.length - 1], start, [...base, { x: at.x, z: at.z, r: 1.1, contents: true }], false)); if (h.fail) return { fail: out[0] };
  R.plan = { drop: [r2(at.x), r2(at.z)], gap: r2(at.z - over - (D.at.z + D.size.d / 2)), steps: c.poses.length };
  return { start, here, stage: flLoadAt(pick), from: 'parking bay 1', drop: at, place: 'his Workshop', sheet: flSheetSpec(SHEET), legs: [
    { kind: 'drive', poses: [here, ...a.poses], loaded: false, say: 'To the steel in parking bay 1' }, { kind: 'lift' }, { kind: 'back', poses: b.poses, loaded: true, say: 'Backing out with the steel' },
    { kind: 'drive', poses: c.poses, loaded: true, say: 'The steel to the plasma table' }, { kind: 'lower', what: 'steel sheet' }, { kind: 'back', poses: e.poses, loaded: false, say: 'Backing away' }, { kind: 'drive', poses: h.poses, loaded: false, say: 'Back to the charger' }] };
};
const restore = MODE === 'sheet' ? flUseSheet(flSheetSpec(SHEET)) : () => {};
if (MODE === 'pallet') { const s = weldSetupState(); s.palletGone = true; if (weldRig.pallet) { weldRig.group.remove(weldRig.pallet); weldRig.pallet = null; } }
let done = null; const t0 = performance.now(), nap = () => wait(5);
(MODE === 'sheet' ? forkliftCarryBuildParts(null, { name: 'steel sheet' }, sheetPlan, { what: 'steel sheet', title: 'The steel to the plasma table' }) : weldPalletReady()).then(r => done = r === undefined ? 'undefined' : r, e => done = 'threw ' + e.message);
let lk = null, lt = null, lp = null, n = 0, shots = {};
while (done === null && performance.now() - t0 < 400000) {
  await keloNextFrame(); n++; const say = state.moodTitle; if (R.says[R.says.length - 1] !== say) R.says.push(say);
  const k = keloGroup.getWorldPosition(V(0, 0, 0)), m = vehicleMeshes[v.id], t = m.position.clone(), pl = workshopTrip.forkliftPallet || (weldRig.spares && weldRig.spares[1]) || null;
  if (lk) { const d = lk.distanceTo(k); if (d > 0.6) R.big.push([say, 'he', r2(d)]); } lk = k; if (lt) { R.tj = Math.max(R.tj, r2(lt.distanceTo(t))); } lt = t;
  if (pl && pl.parent) { const w = pl.getWorldPosition(V(0, 0, 0)), on = m.userData.load && pl.parent === m.userData.load; if (lp && lp.pl === pl) { const d = lp.w.distanceTo(w); if (!on && !lp.on) R.pj = Math.max(R.pj, r2(d)); } lp = { pl, w, on }; }
  if (/table|racking|Studio|spare|Setting|Lowering|empty/i.test(say)) { shots[say] = (shots[say] || 0) + 1; if (shots[say] === 60) await shootW('fork-' + MODE + '-' + Object.keys(shots).length, V(t.x - 4, t.y + 4.2, t.z + 5.5), V(t.x, t.y + 1, t.z - 1), 55); }
}
restore(); R.done = done; R.s = r2((performance.now() - t0) / 1000); R.fps = r2(n / R.s); R.said = state.speechBubble; return R;
