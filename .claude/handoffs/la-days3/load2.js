// A save made in LA on another build: his money with the book, his trip, until he does something in LA again
await wait(3000); let ph = ''; const t0 = Date.now(); for (let i = 0; i < 1500; i++) { const p = laTrip.phase + ' ' + (laLifeNow.at || '') + ' ' + state.wallet.balance.toFixed(2); if (p !== ph) { ph = p; N('SUM', p, state.moodTitle, rnd()); } if (laLifeNow.inAct && laLifeNow.arrivedInAct) break; await wait(200); }
N('SUM book', state.wallet.ledger.slice(0, 4).map(l => l.amount + ' ' + (l.what || l.label || l.source)).join('; ')); window.__over = true; return 'played on';
