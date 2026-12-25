// An old save with animals, money, crops half grown and a field half ploughed (he sits in the tractor in the row): for fix-farm-houses3/play.cjs on live's _site; prints localStorage as one line of JSON
window.KELO_SOLID_OFF = true; const F = farmState(), X = farm2State(); H.farm(); H.hold();
Object.assign(ensureCalendar(), { epoch: Date.now(), startHour: 9, startDayOfYear: 170 });
for (const k in FARM_SUPPLIES) F.stock[k] = Math.max(F.stock[k] || 0, 5000); for (const k in FARM_IMPLEMENTS) F.owned[k] = true; farmRenderImplements(); for (const k in FARM_MACHINES) { const v = farmMachineOf(k); if (v) { v.fuel = 95; v.wear = 0; } }
for (const q of ['farmtractor', 'farmbigtractor', 'combine', 'graintruck', 'farmcompact']) state.knowHow[q] = state.knowHow[q] || { at: Date.now(), done: true, learned: true };
X.startedAt = X.startedAt || Date.now(); X.herd = []; for (let i = 0; i < 10; i++) X.herd.push(farm2NewAnimal(i % 2 ? 'beef' : 'dairy')); for (let i = 0; i < 2; i++) { const q = farm2NewAnimal(i ? 'beef' : 'dairy'); q.calf = true; q.kg = 50 + 40 * i; q.dam = X.herd[i].id; X.herd.push(q); } X.herd[2].sick = 'lameness';
X.flock.n = 47; X.flock.nestEggs = 13; farm2StoreAdd('eggs', 60); F.stock.layerfeed = 321; X.hay.round = 9; X.hay.square = 31; walletAdd(state.wallet, 1234, 'farm', 'grain sold'); F.earnings = 1234; F.bins = { corn: { t: 6.5, m: 14 }, wheat: { t: 3.2, m: 13 } }; F.lastDay = farmDayNow();
F.fields.forEach((f, i) => Object.assign(f, i < 2 ? { soil: 'seeded', crop: f.planned, g: 0.5 - i * 0.15, w: 0.1, yp: 0.95, fertYear: F.seasonYear, grainM: null } : { soil: 'stubble' })); farm2Refresh3D(true);
const f = F.fields[2]; H.start(() => farm2Locked(() => farmWorkField(f, 'plough'))); const ok = await H.until(() => f.op && (f.op.done || []).length >= 3 || !H.running(), 1500000);
await H.go(4000); if (!H.running()) return 'STOPPED ' + JSON.stringify(H.result()); savePersistentBrainStateNow(); return 'SAVE' + JSON.stringify({ ...localStorage });
