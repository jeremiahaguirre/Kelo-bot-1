H.hold(); H.farm(); H.put(0, 11); await H.go(3000); await H.until(() => farmHouseOpen() && farmHouse.group, 60000);
farm2StoreAdd('eggs', 5); farm2StoreAdd('potato', 20); farmState().flour = 20; state.fullness = 50; farmHouseLog().boots = true;
// (without the hold)
await H.start(() => farm2Locked(farmHouseMeal)); await H.until(() => farmLife.pose, 600000);
const from = { ...state.botPos }, tgt = { ...state.targetPos }, who = {}, when = []; let v = { ...state.botPos }; const t0 = C.now;
const note = (d, x, z) => { const s = new Error().stack.split('\n').slice(3, 8).map(l => l.trim().split(' ')[1]).join(' < '); who[s] = +((who[s] || 0) + d).toFixed(3); if (when.length < 6) when.push([Math.round((C.now - t0) / 1000), +x.toFixed(2), +z.toFixed(2), state.isWalking, JSON.stringify(state.targetPos), state.currentLocKey, state.moodTitle]); };
const wrap = o => { const w = {}; for (const k of ['x', 'z']) Object.defineProperty(w, k, { enumerable: true, get: () => v[k], set: q => { const d = Math.abs(q - v[k]); v[k] = q; if (d > 1e-6) note(d, v.x, v.z); } }); return w; };
let cur = wrap(); Object.defineProperty(state, 'botPos', { configurable: true, enumerable: true, get: () => cur, set: q => { const d = Math.hypot(q.x - v.x, q.z - v.z); v = { ...q }; if (d > 1e-6) note(d, v.x, v.z); } });
await H.until(() => !farmLife.pose || /back|boots/i.test(state.moodTitle || ''), 700000); return { sat: Math.round((C.now - t0) / 1000), from, tgt, to: { ...v }, who, when };
