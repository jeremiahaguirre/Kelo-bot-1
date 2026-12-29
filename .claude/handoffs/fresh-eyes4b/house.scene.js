// home to the couch, up again and out, then to bed
watch(); const free = () => until(() => keloIsFree() && !(indoorTrip && indoorTrip.active), 60), go = async k => { await free(); state.isBusy = false; N('NOTE to ' + k); await directKeloToActivity(k); };
put(-6, 8);
for (const [k, s] of [['couch', 20], ['garden', 12], ['bed', 20], ['cafe', 12]]) { await go(k); await wait(s * 1000); }
window.__over = true; return 1;
