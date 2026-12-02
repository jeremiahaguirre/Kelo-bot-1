// Aircraft cockpits: preflight walk-around, then mid-flight: the panel screen kind/size, the stick deflection,
// which hand is on what; a cockpit shot; then the flight finishes
const RUNS = [['helicopter', 'A helicopter', { x: 60, z: -128 }], ['balloon', 'A hot-air balloon', { x: 10, z: -20 }], ['plane', 'A home-built ultralight airplane', null]];
module.exports = async (page, h) => {
  await h.wait(6000);
  await h.ev(() => { trySetHour(11.5); if (typeof windOverride !== 'undefined') windOverride = 'calm'; window.FLY_PREWARM_MS = 60; if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); }
    if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); } });
  for (let i = 0; i < 120 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  for (const [k, name, to] of RUNS) {
    if (only.length && !only.includes(k)) continue;
    await h.ev(([k, name, to]) => {
      state.riding = null; state.vehicles.splice(0); renderVehicles3D(); state.toolInventory.push(name); const v = registerVehicle(name); v.fuel = 90; renderVehicles3D(); window.__v = v;
      if (k === 'plane') { const site = { ...workshopAssemblyBay(1), inWorkshop: true }, start = hangarExitFor(site), u = planeRunwayDir(site); Object.assign(v, { x: start.x, z: start.z, rotY: Math.atan2(u.x, u.z) - Math.PI / 2 }); renderVehicles3D(); window.__fly = flyPlaneCircuit(v, start, u).then(() => 'done'); }
      state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos }; state.isBusy = true; state.isPracticing = true;
      if (k !== 'plane') window.__fly = driveVehicle(v, to, 'test').then(r => r === false ? 'refused' : 'done');
      window.__flyRes = null; window.__fly.then(r => { window.__flyRes = r; });
    }, [k, name, to]);
    // wait until he is up (riding, more than 8 up)
    let up = false;
    for (let i = 0; i < 300 && !up; i++) { await h.wait(2000); up = await h.ev(() => { const m = vehicleMeshes[window.__v.id]; return !!(state.riding && m && (m.userData.alt || 0) > 8 && m.userData.cab && m.userData.cab.root) || !!window.__flyRes; }); }
    const mid = await h.ev(() => { const m = vehicleMeshes[window.__v.id], cab = m && m.userData.cab; if (!cab || !cab.root) return { cab: false, res: window.__flyRes };
      const st = cab.ctrls.find(c => c.id === 'stick');
      return { screen: cab.screen && cab.screen.kind, size: cab.screen && [cab.screen.canvas.width, cab.screen.canvas.height], stick: st ? [+st.pivot.rotation.x.toFixed(2), +st.pivot.rotation.z.toFixed(2)] : null, ctrls: cab.ctrls.map(c => c.id + ':' + c.hand), hands: cab.hand, alt: +(m.userData.alt || 0).toFixed(1), read: airInstr.get(window.__v.id) && Object.fromEntries(Object.entries(airInstr.get(window.__v.id)).map(([a, b]) => [a, typeof b === 'number' ? +b.toFixed(2) : b])) }; });
    console.log('MID', k, JSON.stringify(mid));
    if (mid.screen !== undefined && mid.cab !== false) {
      await h.ev(() => { const m = vehicleMeshes[state.riding], root = m.userData.cab.root; root.updateMatrixWorld(true);
        state.cameraMode = 'none'; controls.minDistance = 0.05; controls.maxPolarAngle = Math.PI;
        window.__lock = { root, a: new THREE.Vector3(0.05, 1.2, 0.1), b: new THREE.Vector3(0.9, 0.85, 0.12) };
        if (!window.__lockHook) { window.__lockHook = true; keloEveryFrame(() => { const L = window.__lock; if (!L) return; controls.minDistance = 0.05; camera.near = 0.03; camera.fov = 62; camera.updateProjectionMatrix(); L.root.updateMatrixWorld(true); const f = L.root.localToWorld(L.a.clone()), t = L.root.localToWorld(L.b.clone()); camera.position.copy(f); controls.target.copy(t); camera.lookAt(t); }); } });
      await h.wait(2500); await h.shot(`cockpit-${k}`);
      await h.ev(() => { window.__lock = null; state.cameraMode = 'follow'; });
    }
    for (let i = 0; i < 400 && !(await h.ev(() => window.__flyRes)); i++) await h.wait(2000);
    console.log('END', k, JSON.stringify(await h.ev(() => ({ res: window.__flyRes, preflight: flyLog.filter(e => e.what === 'preflight').length, log: flyLog.slice(-3).map(e => e.what) }))));
  }
};
