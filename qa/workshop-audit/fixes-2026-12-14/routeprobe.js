const { open } = require('./lib.js');
(async () => { const { browser, page, errors } = await open({ w: 600, h: 400 }); await page.waitForTimeout(15000);
  console.log(await page.evaluate(() => {
    state.vehicles = (state.vehicles || []).filter(v => { const t = vehicleTypeFor(v.name); return t && (t.mode === 'water' || t.mode === 'air'); });
    state.belongings.push({ name: 'A pickup truck', category: 'vehicle' }); const v = registerVehicle('A pickup truck'); renderVehicles3D();
    state.riding = v.id; state.ridingMode = 'land';
    const out = {};
    for (const [k, from, to] of [['bay->PO', { x: v.x, z: v.z }, { x: 13, z: 7.5 }], ['bay->lane', { x: v.x, z: v.z }, { x: 22.5, z: -4.6 }], ['lane->PO', { x: 22.5, z: -4.6 }, { x: 13, z: 7.5 }], ['PO->bay', { x: 13, z: 7.5 }, { x: v.x, z: v.z }]]) {
      let p = null; try { p = drvFindPath(from, to); } catch (e) { p = String(e); }
      out[k] = Array.isArray(p) ? { n: p.length, end: p.length ? [+p[p.length - 1].x.toFixed(1), +p[p.length - 1].z.toFixed(1)] : null, pts: p.filter((_, i) => i % Math.max(1, Math.floor(p.length / 8)) === 0).map(q => [+q.x.toFixed(1), +q.z.toFixed(1)]) } : p;
    }
    state.riding = null;
    return JSON.stringify(out);
  })); console.log('errors', errors.length); await browser.close(); })();
