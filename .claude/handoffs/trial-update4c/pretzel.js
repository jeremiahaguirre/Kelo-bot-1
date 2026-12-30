// The three stalls on the pier one after the other: he buys, goes to the rail and eats it there (BUG found by join #18: a bench stood where he should eat the pretzel)
if (!await enter(false)) return 'never in LA'; const W = laWorld; walletEarn(500, 'test', 'test'); await near('wheel'); await wait(1000);
for (const [k, f] of [['pretzel', laPierPretzels], ['lemonade', laPierLemonade]]) { const t = Date.now(); let r = 'ok'; try { await f(W); } catch (e) { r = String(e && e.message || e); } N('SUM', k, r, rnd(), Math.round((Date.now() - t) / 1000) + ' s', 'food', Math.round(state.fullness), 'holds', carriedObject ? carriedObject.userData.itemName || 'a thing' : 'nothing'); }
window.__over = true; return 'done';
