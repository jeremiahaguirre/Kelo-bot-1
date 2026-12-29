'use strict';
// The oil change things cost next to nothing while nobody uses them (js/oilchange.js oilStillOn): one still copy, a piece a material
// and one shadow, with every triangle and colour of the real things; the real ones are back the moment a job begins.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run } = loadReal();
run(`stillKit = () => { const hall = new THREE.Group(), root = new THREE.Group(); root.position.set(0, 1, 0); hall.add(root); oilStill = null; oilJob = null; trackJob = null; wnTrip.active = false;
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x114422 : 0xaa2200, roughness: 0.5, metalness: 0.1 })); m.position.x = i * 2; m.castShadow = true; root.add(m); if (i % 2) m.material.defines = { ...m.material.defines, KELO_LINEAR_COLORS: '' }; if (i === 11) m.visible = false; }
  oilKit = { root }; return hall; };`);
const J = s => JSON.parse(run(`JSON.stringify((() => { ${s} })())`));

describe('the oil change things at rest', () => {
  it('eleven boxes are one piece and one shadow, all their triangles there, the hidden one not', () => {
    const r = J(`stillKit(); oilStillOn(); return { real: oilKit.root.visible, c: oilStill.g.children.map(m => [m.castShadow, m.geometry.index.count / 3, !!m.material.vertexColors, m.material.colorWrite]), box: new THREE.Box3().setFromObject(oilStill.g) }`);
    assert.equal(r.real, false);
    assert.deepEqual(r.c, [[false, 132, true, true], [true, 132, false, false]]);
    assert.ok(Math.abs(r.box.max[0] - 20.5) < 1e-6 && Math.abs(r.box.min[1] - 0.5) < 1e-6, JSON.stringify(r.box));
  });
  it('a loaded model\'s linear colour is written as the sRGB the shader reads', () => {
    const c = J(`stillKit(); oilStillOn(); const a = oilStill.g.children[0].geometry.attributes.color; return [[a.getX(0), a.getY(0)], [a.getX(24), a.getY(24)]]`);
    assert.ok(Math.abs(c[0][0] - 0xaa / 255) < 1e-6);
    assert.ok(Math.abs(c[1][1] - (1.055 * Math.pow(0x44 / 255, 1 / 2.4) - 0.055)) < 1e-5);
  });
  it('BUG-646: thrown away and made anew, its shaders are kept first (thrown away while the driver is at them, the picture stood still for seconds)', () => {
    const r = J(`stillKit(); oilStillOn(); const log = [], had = [typeof shaderWarmKeepNew === 'undefined' ? undefined : shaderWarmKeepNew, renderer]; let first = true;
      oilStill.g.children.forEach(q => { const d = q.material.dispose; q.material.dispose = function () { log.push('gone'); return d.call(this); }; }); oilStill.look = 'other';
      globalThis.shaderWarmKeepNew = () => { log.push('kept'); renderer = had[1]; };   // (then made anew at once, as without a picture)
      renderer = { info: { programs: [] } };
      try { oilStillOn(); } finally { globalThis.shaderWarmKeepNew = had[0]; renderer = had[1]; } return log;`);
    assert.equal(r[0], 'kept'); assert.ok(r.includes('gone') && r.lastIndexOf('kept') < r.indexOf('gone'), r.join());
  });
  it('gone when a visit to the hall begins, not made during one, made anew when something stands elsewhere', () => {
    const r = J(`stillKit(); oilStillOn(); const a = oilStill.g; oilStillOff(); const o = [a.visible, oilKit.root.visible]; wnTrip.active = true; oilStillOn(); o.push(a.visible); wnTrip.active = false; oilStillOn(); o.push(oilStill.g === a, a.visible); oilStillOff(); oilKit.root.children[0].position.x = -5; oilStillOn(); o.push(oilStill.g === a, a.parent === null, oilStill.g.visible); return o`);
    assert.deepEqual(r, [false, true, false, true, true, false, true, true]);
  });
  it('each point keeps its own roughness and metal, and another graphics level (another look of a material) makes it anew', () => {
    const r = J(`stillKit(); oilKit.root.children[1].material.roughness = 0.9; oilStillOn(); const a = oilStill.g, q = a.children[0], rm = q.geometry.attributes.rm; const o = [a.children.length, +rm.getX(0).toFixed(3), +rm.getX(24).toFixed(3), +rm.getY(0).toFixed(3), q.material !== oilKit.root.children[0].material];
      oilStillOn(); o.push(oilStill.g === a); oilKit.root.children[0].material.normalMap = new THREE.Texture(); oilStillOn(); o.push(oilStill.g === a, oilStill.g.visible, oilStill.g.children.length); return o`);
    assert.deepEqual(r, [2, 0.5, 0.9, 0.1, true, true, false, true, 3]);
  });
  it('a shape laid out anew (its surface at real size, js/surfaces.js surfaceFitMesh) makes it anew; one-sided things stay one-sided', () => {
    const r = J(`stillKit(); oilStillOn(); const a = oilStill.g; const b = oilKit.root.children[0], q = b.geometry.clone(); q.attributes.uv.setXY(0, 7, 9); b.geometry = q; oilStillOn(); const o = [oilStill.g === a, oilStill.g.children[0].geometry.attributes.uv.getX(0)];
      oilKit.root.children[1].material.side = THREE.DoubleSide; oilStillOn(); o.push(oilStill.g.children.filter(m => !m.castShadow).map(m => [m.material.side, m.geometry.index.count / 3])); return o`);
    assert.deepEqual(r, [false, 7, [[0, 120], [2, 12]]]);
  });
});

describe('the oil change things made while he plays', () => {
  it('first drawn joined: hidden till then, and shown as they are at once when a visit or a job begins', async () => {
    const r = JSON.parse(await run(`(async () => { const keep = { renderer, oilKitMake, oilPanAsLeft }; let ready = null;
      const rest = async n => { for (let i = 0; i < n; i++) await Promise.resolve(); }, out = [];
      const fresh = () => { stillKit(); const k = oilKit; oilKit = null; oilKitLoading = null; oilUnseen = false; oilStillBusy = null; oilKitMake = async () => k; oilPanAsLeft = () => {}; return k; };
      renderer = { getRenderTarget: () => null, setRenderTarget() {}, compileAsync: () => new Promise(q => { ready = q; }) };
      try {
        let k = fresh(); const p = oilKitBuild(); await rest(8); await p; await rest(40);
        out.push(['joined, its shader not ready', k.root.visible, Boolean(oilStill && oilStill.g.visible)]); ready(); await rest(20);
        out.push(['ready', k.root.visible, oilStill.g.visible, oilUnseen, oilStill.g.children.map(q => q.geometry.index.count / 3)]); oilStillOff(); out.push(['a visit', k.root.visible, oilStill.g.visible]);
        k = fresh(); await oilKitBuild(); await rest(40); oilStillOff(); out.push(['needed before it is ready', k.root.visible, oilStill.g.visible]); wnTrip.active = true; ready(); await rest(20); out.push(['and its shader comes during the visit', k.root.visible, oilStill.g.visible]); wnTrip.active = false;
        k = fresh(); wnTrip.active = true; await oilKitBuild(); await rest(40); out.push(['made during a visit', k.root.visible, Boolean(oilStill)]); wnTrip.active = false;
      } finally { renderer = keep.renderer; oilKitMake = keep.oilKitMake; oilPanAsLeft = keep.oilPanAsLeft; oilKitLoading = null; oilUnseen = false; }
      return JSON.stringify(out); })()`));
    assert.deepEqual(r, [['joined, its shader not ready', false, false], ['ready', false, true, false, [132, 132]], ['a visit', true, false], ['needed before it is ready', true, false], ['and its shader comes during the visit', true, false], ['made during a visit', true, false]]);
  });
});

describe('the oil change things made while he plays', () => {
  it('first drawn joined: hidden till then, and shown as they are at once when a visit or a job begins', async () => {
    const r = JSON.parse(await run(`(async () => { const keep = { renderer, oilKitMake, oilPanAsLeft }; let ready = null;
      const rest = async n => { for (let i = 0; i < n; i++) await Promise.resolve(); }, out = [];
      const fresh = () => { stillKit(); const k = oilKit; oilKit = null; oilKitLoading = null; oilUnseen = false; oilStillBusy = null; oilKitMake = async () => k; oilPanAsLeft = () => {}; return k; };
      renderer = { getRenderTarget: () => null, setRenderTarget() {}, compileAsync: () => new Promise(q => { ready = q; }) };
      try {
        let k = fresh(); const p = oilKitBuild(); await rest(8); await p; await rest(40);
        out.push(['joined, its shader not ready', k.root.visible, Boolean(oilStill && oilStill.g.visible)]); ready(); await rest(20);
        out.push(['ready', k.root.visible, oilStill.g.visible, oilUnseen]); oilStillOff(); out.push(['a visit', k.root.visible, oilStill.g.visible]);
        k = fresh(); await oilKitBuild(); await rest(40); oilStillOff(); out.push(['needed before it is ready', k.root.visible, oilStill.g.visible]); wnTrip.active = true; ready(); await rest(20); out.push(['and its shader comes during the visit', k.root.visible, oilStill.g.visible]); wnTrip.active = false;
        k = fresh(); wnTrip.active = true; await oilKitBuild(); await rest(40); out.push(['made during a visit', k.root.visible, Boolean(oilStill)]); wnTrip.active = false;
      } finally { renderer = keep.renderer; oilKitMake = keep.oilKitMake; oilPanAsLeft = keep.oilPanAsLeft; oilKitLoading = null; oilUnseen = false; }
      return JSON.stringify(out); })()`));
    assert.deepEqual(r, [['joined, its shader not ready', false, false], ['ready', false, true, false], ['a visit', true, false], ['needed before it is ready', true, false], ['and its shader comes during the visit', true, false], ['made during a visit', true, false]]);
  });
});
