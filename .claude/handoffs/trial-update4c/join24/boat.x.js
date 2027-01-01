// a boat's trip to the lake, every card with the clock, where he and the boat are: ours 113 s, live 62 (rowboat)
const one = k => ({ day: 200, hour: 9, run: `(async () => { const T = window.__clock, t0 = T.now, P = [], s = () => Math.round((T.now - t0) / 100) / 10; let c0 = '', r0 = null; const b = state.vehicles.find(v => new RegExp('${k}', 'i').test(v.name + ' ' + v.kind));
 const at = () => { const p = state.botPos; return 'he ' + [p.x.toFixed(1), p.z.toFixed(1)] + ' boat ' + (b ? [b.x.toFixed(1), b.z.toFixed(1), (b.rotY || 0).toFixed(2)] : '-'); };
 let last = '', still = 0; const I = setInterval(() => { const c = String(state.moodTitle || '') + '|' + String(state.microPose || '') + '|' + String(state.riding ? 'aboard' : ''), a = at(); if (c !== c0) { c0 = c; P.push(s() + ' ' + c.slice(0, 90) + ' ' + a); } else if (a === last) { if (++still === 6) P.push(s() + ' (still for 3 s) ' + a); } else still = 0; last = a; }, 500);
 const r = await takeTrip('${k}', 'lake'); clearInterval(I); return s() + ' ' + JSON.stringify(r) + '\\n' + P.join('\\n'); })()` });
module.exports = { 'try:rowboat': one('rowboat'), 'try:kayak': one('kayak') };
