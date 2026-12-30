// (after cost.js and la-check/lib.js) He is put before one place of LA after another and walks a few steps there: the camera's cost where the things round him are new to it
await enter(false); const PL = Object.keys(laWorld.places).filter(k => laWorld.places[k].node || laWorld.places[k].door); N('SUM places', PL.length); await wait(1500); window.__cost('station');
for (const id of PL) { await near(id); await wait(2500); if (PL.indexOf(id) % 12 === 11) window.__cost('to ' + id); } window.__cost('end'); window.__over = true; return 'done';
