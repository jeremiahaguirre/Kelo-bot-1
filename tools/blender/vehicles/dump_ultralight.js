// Dump the drawn ultralight's parts (sub-assembly, order, transform, geometry) for tools/blender/vehicles/ultralight.py
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('http://localhost:' + (process.env.PORT || 8765) + '/index.html');
  await p.waitForFunction(() => typeof BUILD_MODELS !== 'undefined' && typeof THREE !== 'undefined', null, { timeout: 90000 });
  await p.waitForTimeout(2000);
  const data = await p.evaluate(() => {
    const fn = BUILD_MODELS.ultralight.vglbOriginal || BUILD_MODELS.ultralight;
    const root = fn();
    const r4 = v => Math.round(v * 1e5) / 1e5;
    const ser = o => {
      const out = { kind: o.isMesh ? 'mesh' : 'group', matrix: o.matrix.elements.map(r4), children: o.children.map(ser) };
      if (o.isMesh) {
        const g = o.geometry, m = o.material;
        out.geo = g.type; out.params = {};
        Object.entries(g.parameters || {}).forEach(([k, v]) => { if (typeof v === 'number' || typeof v === 'boolean') out.params[k] = v; });
        const pos = g.attributes.position.array; out.pos = Array.from(pos, r4);
        out.index = g.index ? Array.from(g.index.array) : null;
        out.color = m.color ? m.color.getHex() : 0xffffff; out.metal = m.metalness || 0; out.rough = m.roughness == null ? 0.5 : m.roughness;
        out.emissive = m.emissive ? m.emissive.getHex() : 0; out.transparent = !!m.transparent; out.opacity = m.opacity;
        out.fabric = !!o.userData.fabric; out.trim = !!o.userData.trim; out.wire = !!m.wireframe;
      }
      return out;
    };
    root.updateMatrixWorld(true);
    const parts = {};
    Object.entries(root.userData.parts).forEach(([sub, list]) => { parts[sub] = list.map(ser); });
    return { parts, seat: root.userData.seat, propIndex: root.userData.parts.engine.indexOf(root.userData.prop) };
  });
  fs.writeFileSync(process.argv[2] || 'tools/blender/vehicles/ultralight_parts.json', JSON.stringify(data));
  console.log(Object.entries(data.parts).map(([k, v]) => k + ':' + v.length).join(' '), 'prop at engine', data.propIndex, (fs.statSync(process.argv[2] || 'tools/blender/vehicles/ultralight_parts.json').size / 1024 | 0) + ' KB');
  await b.close();
})();
