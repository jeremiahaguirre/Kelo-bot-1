module.exports = async (page, h) => {
  await page.waitForTimeout(4000);
  await h.ev(() => { trySetHour(11.5); state.isPracticing = true; if (!window.__wf) { window.__wf = waitForArrival; waitForArrival = (ms, ...a) => window.__wf((ms || 60000) * 8, ...a); } });
  await h.ev(() => {
    state.riding = null; state.vehicles.splice(0); renderVehicles3D();
    state.toolInventory.push('A dump truck'); const t = registerVehicle('A dump truck'); t.fuel = 50;
    state.toolInventory.push('An excavator'); const v = registerVehicle('An excavator'); v.fuel = 80; renderVehicles3D(); window.__v = v;
    state.botPos = { x: v.x - 3, z: v.z - 7 }; state.targetPos = { ...state.botPos };
    window.__tp = []; let tp = state.targetPos;
    Object.defineProperty(state, 'targetPos', { configurable: true, get: () => tp, set: x => { tp = x; if (x && x.z > -130) window.__tp.push([+x.x.toFixed(1), +x.z.toFixed(1), (new Error().stack || '').split('\n').slice(2, 7).map(s => s.trim().replace(/http:\/\/localhost:\d+\//, '')).join(' | ')]); } });
    window.__ps = []; const of = findPath; findPath = function (a, b, ...r) { const p = of.call(this, a, b, ...r); if (window.__ps.length < 6 && b && Math.abs(b.z + 161) < 3) window.__ps.push([a.x.toFixed(1), a.z.toFixed(1), b.x.toFixed(1), b.z.toFixed(1), p ? p.length : null, p && p.slice(-1)[0] && [p.slice(-1)[0].x.toFixed(1), p.slice(-1)[0].z.toFixed(1)]]); return p; };
    driveVehicle(v, { x: 60, z: -150.5 }, 'out');
  });
  for (let i = 0; i < 8; i++) { await h.wait(6000); console.log(await h.ev(() => JSON.stringify([+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1), state.targetPos, window.__tp.slice(0, 3), window.__ps]))); }
};
