// the list of the penthouse's rooms opened and every room gone to (needs the visit code: js/shopvisit.js, js/visitlist.js); play with --ui --big
await ensureLaLoaded(); await laKitsReady(); laPenthouseOwned = () => true; await enter(false); await wait(1500);
N('NOTE ready', laPhVisitReady(), Boolean(LA_PH_KIT.parts), laTrip.inLA, Boolean(laWorld && laWorld.penthouse), Boolean(laWorld?.penthouse?.terrace)); await until(laPhVisitReady, 40); N('NOTE ready', laPhVisitReady());
shopVisitOpenChooser(); await wait(1500); N('NOTE list', document.getElementById('svChooser').innerText.replace(/\n+/g, ' | ').slice(0, 900)); await wait(4000);
const t0 = performance.now(); laPhVisitGeo(); N('NOTE geo ms', (performance.now() - t0).toFixed(0));
shopVisitStart('great', 'great'); await wait(3000);
for (const r of LA_PH_ROOMS) { svGoToTarget(svTargets().find(t => t.key === r.id)); await wait(3500); const v = shopVisit; N('NOTE at', r.id, 'floor', v.floor, 'here', JSON.stringify(svPlace().areaAt(v.x, v.z, svFloorY(v.floor) + 0.2)), 'free', svFree(v.x, v.z, v.floor)); await wait(500); }
window.__over = true; return 'done';
