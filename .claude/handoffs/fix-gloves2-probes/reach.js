// Where his hands have to go at each north building station, from where he stands (cm; out: from his middle, up: over his feet, in: behind the front of the machine)
for (let i = 0; i < 100 && !(typeof wnBuilt !== 'undefined' && wnBuilt); i++) { if (typeof buildWorkshopNorth === 'function') try { buildWorkshopNorth(); } catch (e) {} await wait(100); }
await wait(2500); const c = v => +(v / 1.6 * 100).toFixed(0), out = {};
for (const k of ['sls', 'dmls', 'ebm', 'binder', 'mjf', 'polyjet', 'lom', 'depowder', 'beadblast', 'furnace', 'edm', 'waterjet', 'ded', 'mjfstation', 'haasvs1']) {
  const d = WORKSHOP_MACHINES[k], m = d.building === 'north' ? northMachineModel(k) : wsModels[k]; if (!m) { out[k] = 'no model ' + d.building; continue; }
  const inner = m.userData.inner || m, u = inner.userData; m.updateWorldMatrix(true, true); const s = machineStand(d), dx = s.x - d.at.x, dz = s.z - d.at.z, L = Math.hypot(dx, dz), ax = dx / L, az = dz / L;
  const G = m.parent, W2 = new THREE.Matrix4(); let grp = m; while (grp.parent && grp.parent !== scene) grp = grp.parent;
  const b = new THREE.Box3().setFromObject(m), at = (v) => { const q = inner.localToWorld(v.clone()), l = m.getWorldPosition(V(0, 0, 0)); const f = (q.x - l.x) * ax + (q.z - l.z) * az; return `out ${c(L - f)} up ${c(q.y - l.y)} in ${c(d.size.d / 2 - f)}`; };
  const r = out[k] = { floor: d.floor, stand: c(L - d.size.d / 2), size: [d.size.w, d.size.h, d.size.d].map(c).join('x'), scale: inner.getWorldScale(V(0, 0, 0)).toArray().map(r2).join(), kids: Object.keys(u).slice(0, 14).join(',') };
  if (AM_OUT[k]) r.part = at(amOutAt(k, u)); if (AM_PORTS[k]) r.port = at(V(...AM_PORTS[k][0])); if (u.plate) r.plate = at(V(u.plate.x || 0, u.plate.y || 0, u.plate.z || 0));
  const l = m.getWorldPosition(V(0, 0, 0)), y = 1.3; const eye = l.clone().add(V(ax * (L + 1.6) - az * 1.6, 2.3, az * (L + 1.6) + ax * 1.6)); await shootW('st-' + k, eye, l.clone().add(V(ax * d.size.d / 2, 1.1, az * d.size.d / 2)), 50, 480, 360);
}
return out;
