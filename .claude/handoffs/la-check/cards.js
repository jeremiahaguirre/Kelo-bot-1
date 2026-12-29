// 5: the cards of an audition with its costume, a shop, the swim and the Sky Lounge, one after the other
await enter(false); const W = laWorld; state.wallet.balance = 200; keloHasDiscovered = () => true; laKuberRide = async () => false; laShoot = async () => null;
{ let n = 0; while (n < 60 && laSurfDay(worldNow(), { strength: 0 }, 0) < LA_SURF.day[0] + 0.62 * (LA_SURF.day[1] - LA_SURF.day[0])) { ensureCalendar().epoch -= WORLD_DAY_MS; n++; } }
for (const k of ['studio:act', 'shop:sunsetThreads', 'coast:beach', 'downtown:skyLounge', 'coast:iceCream']) { const a = LA_ACTIVITIES.find(q => q.key === k); await near(a.place); laLifeNow.at = a.place; laLifeNow.inAct = true; laLifeNow.arrivedInAct = true; N('NOTE does', k); await a.run(W); }
window.__over = true; return 'done';
