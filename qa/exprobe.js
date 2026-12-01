module.exports = async (page, h) => {
  await page.waitForTimeout(4000);
  await h.ev(() => { trySetHour(11.5); state.isPracticing = true; if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); } });
  console.log(await h.ev(() => {
    state.riding = null; state.vehicles.splice(0); renderVehicles3D();
    ['A dump truck'].forEach(n => { state.toolInventory.push(n); registerVehicle(n); });
    state.toolInventory.push('An excavator'); const v = registerVehicle('An excavator'); renderVehicles3D(); window.__v = v;
    return JSON.stringify(state.vehicles.map(o => [o.kind, o.x, o.z, o.rotY]));
  }));
  const r = h.ev(() => driveVehicle(window.__v, { x: 60, z: -150.5 }, 'out').then(() => 'done')).then(x => console.log('RESULT', x));
  for (let i = 0; i < 30; i++) { await h.wait(8000); console.log(await h.ev(() => JSON.stringify([+window.__v.x.toFixed(1), +window.__v.z.toFixed(1), +state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1), !!state.riding, !!manState.traj, drvLog.slice(-4).map(e => e.what + (e.why ? ':' + e.why : ''))]))); }
};
