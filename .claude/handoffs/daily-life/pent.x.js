await ensureLaLoaded(); laSetUnlocked(true, 'test');
const LT = penthouseLongTerm(); LT.lt.laLoftUnlocked = true; LT.api.saveLongTerm(LT.lt, window.localStorage); walletEarn(300, 'test', 'test');
['penthouse','officeTower','casting','cafe','foodStalls'].forEach(p => keloDiscover('la', p, p, false));
const V = laVisitPenthouse; let n = 0; const T0 = window.__clock.now; laVisitPenthouse = async W => { n++; window.__notes.push('PENT visit ' + n + ' at ' + worldNow().hour.toFixed(2) + ' health ' + state.health.toFixed(0)); return V(W); };
const A = LA_ACTIVITIES.find(a => a.key === 'downtown:penthouse'); if (A) A.run = W => laVisitPenthouse(W);
setInterval(() => { const B = LA_ACTIVITIES.find(a => a.key === 'downtown:penthouse'); if (B && B.run === V) B.run = W => laVisitPenthouse(W); }, 1000);
window.__notes.push('PENT owned ' + penthouseOwned() + ' ' + laPenthouseOwned() + ' money ' + walletBalance());
laLifeNow.longDay = true; laTripStart('Felt like a day in LA'); return 'gone';
