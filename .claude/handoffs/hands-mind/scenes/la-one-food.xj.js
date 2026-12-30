// plays with the one food or thing asked for
const only = (list, i, call) => `(async () => { walletEarn(3000, 'test', 'test'); if (typeof laLifeNow !== 'undefined') laLifeNow.arrivedInAct = false; const L = ${list}, all = L.slice(); L.splice(0, L.length, ...all.filter((q, n) => n === ${i})); try { await ${call}; return 'done'; } finally { L.splice(0, L.length, ...all); } })()`;
const M = {};
['cone', 'mint', 'float'].forEach((n, i) => { M['xl:ice ' + n] = { prep: 'la', run: only('laWorld.shops.iceCream.catalog', i, 'laEatIceCream(laWorld)') }; });
[0, 1, 2, 3].forEach(i => { M['xl:stall ' + i] = { prep: 'la', run: only('laWorld.stalls', i, 'laSnack(laWorld)') }; });
[0, 1, 2].forEach(i => { M['xl:truck ' + i] = { prep: 'la', run: only('laWorld.parkTrucks', i, 'laParkFood(laWorld)') }; });

M['xl:cafe'] = { prep: 'la', run: "(async () => { walletEarn(3000,'test','test'); await laCoffee(laWorld); return 'done'; })()" };
M['xl:casting'] = { prep: 'la', run: "(async () => { const a = LA_ACTIVITIES.find(q => q.key === 'studio:act'); await a.run(laWorld); return 'done'; })()" };
M['xl:kitchen'] = { prep: 'la', run: "(async () => { const a = LA_ACTIVITIES.find(q => q.key === 'downtown:penthouse'); await a.run(laWorld); return 'done'; })()" };
module.exports = M;
