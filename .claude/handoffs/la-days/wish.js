// By his own wish: far places (a Kuber or not, which way it drives), the park's truck and its words, the end of the pier and its card, as he does them himself
if (!await enter(false)) return 'never in LA'; await wait(1500); const W = laWorld; state.wallet.balance = 300; state.fullness = 40; state.hydration = 40;
const go = async (from, key) => { const a = LA_ACTIVITIES.find(q => q.key === key), p = W.places[a.place].door; if (from) await near(from); laLifeNow.at = from || laLifeNow.at; const h = laHere(), n0 = state.wallet.balance; N('SUM', key, 'from', from || 'here', 'straight', Math.round(Math.hypot(p.x - h.x, p.z - h.z) / 1.6), 'm'); await a.run(W); N('SUM done', key, 'paid', (n0 - state.wallet.balance).toFixed(2)); };
for (const [f, k] of [['cafe', 'coast:bikeRental'], ['cafe', 'city:parkTrucks'], ['park', 'pier:end']]) await go(f, k).catch(e => N('SUM fail', k, e && e.message));
window.__over = true; return 'done';
