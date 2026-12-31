H.hold(); H.free = false; farmFieldWorkable = () => ({ ok: true }); const F = farmState(), log = {}; const key = arg.op, imp = FARM_OPS[key].impl;
{ const cal = ensureCalendar(); cal.startDayOfYear = 172; cal.epoch = Date.now() - ((9 - cal.startHour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); }
const v = (key === 'plough' || key === 'disc') && farmMachineOf('bigtractor') || farmMachineOf('tractor'); await H.until(() => farmImplMeshes[imp] && vehicleMeshes[v.id], 60000); await H.go(4000); F.hitch = null;
const f = F.fields.find(q => q.use !== 'orchard'); f.soil = { plough: 'stubble', disc: 'ploughed', seed: 'harrowed' }[key]; f.crop = key === 'seed' ? 'wheat' : null; f.op = null; if (key === 'seed') F.stock = F.stock || {};
const cp = farmCouplingPoint(imp, v), h = farmImplFacing(imp); v.x = cp.x; v.z = cp.z; v.rotY = h - Math.PI / 2; const type = vehicleTypeFor(v.name); state.riding = v.id; state.ridingSpeed = type.speed; state.ridingMode = type.mode; state.botPos = { x: v.x, z: v.z }; state.targetPos = { ...state.botPos }; state.botRotY = h; renderVehicles3D(); await H.go(1500);
if (arg.k) window.farmFastFactor = arg.k;
H.start(() => farmWorkField(f, key)); const t0 = C.now, ev = log.ev = []; let w = null, hi = null;
while (H.running() && C.now - t0 < 1500000) { await H.go(100); const T = Math.round((C.now - t0) / 1000), i = F.hitch && F.hitch.impl || null; if (i !== hi) { ev.push(['hitch', T, i]); hi = i; } if (farmImplState.working !== w) { w = farmImplState.working; ev.push([w ? 'in' : 'out', T]); } }
log.total = Math.round((C.now - t0) / 1000); log.result = H.result(); log.soil = f.soil; log.n = f.op && f.op.n; return log;
