module.exports = async (page, h) => {
  await h.wait(6000);
  await h.ev(() => { trySetHour(11.5); if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); }
    if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); } });
  for (let i = 0; i < 120 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  await h.ev(() => {
    state.vehicles.splice(0); renderVehicles3D(); state.toolInventory.push('A crawler bulldozer with a six-way blade'); const v = registerVehicle('A crawler bulldozer with a six-way blade'); v.fuel = 80; window.__v = v;
    vehicleService(v).oil = 85; maintService(v).oilLevel = 0.6; maintService(v).hours = 251.3;
    state.isBusy = true; state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
    window.__seq = []; window.__lv = []; window.__iv = setInterval(() => { const c = typeof carriedObject !== 'undefined' && carriedObject ? carriedObject.name : '-'; const last = window.__seq[window.__seq.length - 1]; const t = state.moodTitle; if (!last || last[0] !== t || last[1] !== c) window.__seq.push([t, c]); window.__lv.push(+((maintService(v).oilLevel || 0)).toFixed(2)); }, 300);
    window.__done = garageHallVisit(v, 'oil', garageHallBays().find(b => b.key === 'g2'), {}).then(r => { window.__res = String(r); });
  });
  let shotA = false, shotB = false;
  for (let i = 0; i < 600; i++) {
    await h.wait(1500);
    const st = await h.ev(() => ({ res: window.__res, t: state.moodTitle || '' }));
    if (!shotA && /Old oil draining/.test(st.t)) { shotA = true; await h.ev(() => { const v = window.__v, m = vehicleMeshes[v.id]; state.cameraMode = 'none'; camera.position.set(m.position.x + 5, m.position.y + 1.2, m.position.z + 5); controls.target.set(m.position.x, m.position.y, m.position.z); controls.update(); }); await h.wait(800); await h.shot('oil-drain'); await h.ev(() => { state.cameraMode = 'follow'; }); }
    if (!shotB && /Refilling/.test(st.t)) { shotB = true; await h.ev(() => { const v = window.__v, m = vehicleMeshes[v.id]; state.cameraMode = 'none'; camera.position.set(m.position.x + 6, m.position.y + 4.5, m.position.z + 6); controls.target.set(m.position.x, m.position.y + 1.8, m.position.z); controls.update(); }); await h.wait(800); await h.shot('oil-refill'); await h.ev(() => { state.cameraMode = 'follow'; }); }
    if (st.res) break;
  }
  console.log('OIL', JSON.stringify(await h.ev(() => { clearInterval(window.__iv); const v = window.__v, L = window.__lv; return { res: window.__res, levelBefore: L[0], levelMin: Math.min(...L), levelAfter: L[L.length - 1], oilWear: vehicleService(v).oil, steps: window.__seq.map(s => s[0].slice(0, 46) + ' | ' + s[1]).slice(0, 40), log: maintLog.slice(-3), props: scene.children.filter(o => /^oil-change/.test(o.name)).length }; })));
};
