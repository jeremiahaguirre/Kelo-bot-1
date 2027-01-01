// where the time goes in "sell a calf" (948 s, live 356): every card, every word of the farm's log, with the clock; the entry itself is the list's own
module.exports = { 'try:calf': { prep: 'farm', run: `(async () => { const T = window.__clock, t0 = T.now, P = [], s = () => Math.round((T.now - t0) / 1000); let c0 = ''; const fl = farmLog; farmLog = x => { P.push(s() + ' LOG ' + x); return fl(x); };
 const I = setInterval(() => { const c = String(state.moodTitle || ''), p = state.botPos; if (c !== c0) { c0 = c; P.push(s() + ' ' + c.slice(0, 80) + ' ' + [Math.round(p.x), Math.round(p.z)] + (state.riding ? ' riding' : '')); } }, 500);
 const a = farm2State().herd[0]; const r = await farm2SellCalf(a); clearInterval(I); return s() + ' ' + JSON.stringify(r) + '\\n' + P.join('\\n'); })()` } };
