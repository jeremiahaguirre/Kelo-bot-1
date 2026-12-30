// From the plaza at Tower A by his own wish to far places until he has taken a Kuber (it waits on Studio Way: at the kerb, not on the paving)
if (!await enter(false)) return 'never in LA'; await wait(1500); const W = laWorld; state.wallet.balance = 300; let kub9 = 0; setInterval(() => { if (/^Calling a Kuber/.test(state.moodTitle)) kub9 = 1; }, 200);
for (const k of ['wheel', 'arcade', 'beach', 'pierObs']) { await near('skyLounge'); laLifeNow.at = 'skyLounge'; const h = laHere(), p = W.places[k].door; N('SUM to', k, Math.round(Math.hypot(p.x - h.x, p.z - h.z) / 1.6), 'm'); N('SUM came', await laGoTo(k, W), 'Kuber', kub9); if (kub9) break; }
window.__over = true; return 'done';
