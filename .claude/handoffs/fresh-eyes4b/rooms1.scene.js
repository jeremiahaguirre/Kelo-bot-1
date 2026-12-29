// in and out of the cafe, the Post Office, then home to the couch and out
watch(); const free = () => until(() => keloIsFree() && !(indoorTrip && indoorTrip.active), 60), go = async k => { await free(); state.isBusy = false; N('NOTE to ' + k); await directKeloToActivity(k); };
put(2, 7);
for (const [k, s] of [['cafe', 25], ['post_office', 25], ['couch', 22], ['garden', 14]]) { await go(k); await wait(s * 1000); }
window.__over = true; return 1;
