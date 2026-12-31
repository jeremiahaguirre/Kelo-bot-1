// BUG-769: at the car dealer the lounge and the shop in one visit, his stock-still leg counted; the place at rest after it, asked by chat he goes at once all the same
if (!await enter(false)) return 'never in LA'; await wait(1500); const W = laWorld; state.wallet.balance = 300; state.fullness = 70; state.hydration = 70; const rnd0 = Math.random; let doors = 0; const door0 = laAnimateDoor; laAnimateDoor = (...a) => { doors++; return door0(...a); };
const act = k => LA_ACTIVITIES.find(a => a.key === k), rests = () => ['motors:lounge', 'shop:motors'].map(k => laFresh(act(k))).join('/');
for (const k of ['shop:motors', 'motors:lounge']) { laState().last = {}; await near('motors'); laLifeNow.at = 'motors'; laLifeNow.did.length = 0; doors = 0; const t0 = Date.now(); let q = null; const iv = setInterval(() => { const p = rnd(), c = state.moodTitle; if (c !== q) { q = c; N('SUM', k, Math.round((Date.now() - t0) / 1000) + ' s', c, p); } }, 200);
  const n = laWantsToo; laWantsToo = (a, w) => { const r = Math.random; Math.random = () => 0; try { return n(a, w); } finally { Math.random = r; } }; await act(k).run(W); laWantsToo = n; laNoteDid(k); clearInterval(iv);
  N('SUM', k, 'over after', Math.round((Date.now() - t0) / 1000), 's, doors', doors, 'did', laLifeNow.did.join(' '), 'fresh', rests(), 'more', String(laMoreHere('motors', W)), 'at', rnd()); }
const picks = {}; for (let i = 0; i < 500; i++) { const k = laPickActivity(W).key; picks[k] = (picks[k] || 0) + 1; } N('SUM 500 picks', JSON.stringify(picks));
await near('cafe'); laLifeNow.at = 'cafe'; await say('go to pacific motors'); N('SUM asked', await rode('motors', 400), state.moodTitle); await wait(15000); N('SUM then', state.moodTitle, laLifeNow.did.join(' '));
window.__over = true; return 'done';
