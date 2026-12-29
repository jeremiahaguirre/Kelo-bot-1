// the woodshop's other touches: one line a run of frames: what, title, how, doing, he, yaw, first and last time, deepest
const run = `(async () => { const S = window.__solid, old = new Map(), R = []; let last = null; const f = v => +v.toFixed(2);
  const I = setInterval(() => { for (const [key, h] of S.hits) { const was = old.get(h) || 0; if (h.ms <= was) continue; old.set(h, h.ms); const n = performance.now() / 1000, k = keloGroup.position, id = [h.what.slice(0, 40), h.part, h.how].join('|'), pos = [k.x, k.z, keloGroup.rotation.y % 6.283].map(f).join(',') + (indoorTrip.path ? ' walks' : ' stands') + (carriedObject ? ' carries ' + (carriedObject.name || '') : '') + ' box ' + (h.thing || []).map(f).join(',') ;
    if (last && last.id === id && n - last.t1 < 0.4) { last.t1 = f(n); last.deep = Math.max(last.deep, f(h.deep)); last.to = pos; } else R.push(last = { id, title: String(state.moodTitle).slice(0, 40), t0: f(n), t1: f(n), deep: f(h.deep), from: pos }); } }, 34);
  let r = await runMachineJob('woodshop', { make: 'A handmade cherry wall shelf' }); clearInterval(I); return JSON.stringify({ ok: true, r, R: R.slice(0, 60) }); })()`;
module.exports = { 'tr:wood': { run } };
