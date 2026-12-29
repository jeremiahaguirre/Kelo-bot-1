// in at NetNode and out again, four ways off: west to the cafe, east, south, north
watch(); const free = () => until(() => keloIsFree() && !(indoorTrip && indoorTrip.active), 120);
for (const to of ['cafe', 'post_office', 'shoreline', 'meadow', 'cafe']) {
  await free(); await directKeloToActivity('cyber'); await until(() => indoorTrip.active, 60); await wait(9000); N('NOTE leaves for ' + to);
  state.isBusy = false; await directKeloToActivity(to); await until(() => !indoorTrip.active, 40); N('NOTE out'); await wait(5000);
}
window.__over = true; return 1;
