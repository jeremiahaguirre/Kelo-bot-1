// the Museum and out, and the Storehouse
watch(); const free = () => until(() => keloIsFree() && !(indoorTrip && indoorTrip.active), 60), go = async k => { await free(); state.isBusy = false; N('NOTE to ' + k); await directKeloToActivity(k); };
put(12, -4);
for (const [k, s] of [['museum', 40], ['meadow', 12]]) { await go(k); await wait(s * 1000); }
await free(); N('NOTE storehouse'); if (typeof storehouseDoorReached === 'function') { state.targetPos = { x: 8.4, z: -8.5 }; await wait(12000); } await go('shoreline'); await wait(8000);
window.__over = true; return 1;
