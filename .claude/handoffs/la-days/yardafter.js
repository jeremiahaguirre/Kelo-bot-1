// By train to LA and home again by day, then before the row of parked machines: are they drawn, where they stood? (js/homeaway.js, js/vehicleparked.js leave them alone in LA)
const row = () => Object.keys(vehicleMeshes).filter(k => vehicleMeshes[k] && vehicleMeshes[k].visible).map(k => { const p = vehicleMeshes[k].position; return k + ' ' + p.x.toFixed(1) + ',' + p.z.toFixed(1); }).sort().join('; ');
put(60, -148); await wait(4000); const a = row(); N('ROW before', a);
if (!await enter(false)) return 'never in LA'; await wait(1500); await near('station'); laTripReturn(); await until(() => laTrip.phase === 'home' && !laTrip.busy, 900);
put(60, -148); await wait(8000); const b = row(); N('ROW after', b); N('SUM row the same', a === b); window.__over = true; return 'home';
