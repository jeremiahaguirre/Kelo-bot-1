'use strict';

// The Haas GM-2-5AX (key 'taurus'; js/machinemodels.js taurusModel, js/cnc.js its job): its bridge spans the short side of the table and
// travels along the length, at real size; every step of the job moves smoothly; the cutter's end is in the metal while it mills, never
// deeper than the cut, and the bridge keeps to its rails.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('the GM-2-5AX at its real size', () => {
  const { run } = loadReal();
  it('5.74 x 3.63 x 3.48 m, a 3.66 x 1.83 m table along its length, 1.905 m between the columns', () => {
    const r = JSON.parse(run(`JSON.stringify((() => { const m = taurusModel(), b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()); return [s.x, s.z, s.y, b.min.y].map(v => +(v / 1.6).toFixed(3)).concat(GM2.tableL, GM2.tableD, GM2.between); })())`));
    [5.74, 3.63, 3.48].forEach((v, i) => assert.ok(Math.abs(r[i] - v) < 0.012, `outside ${r.slice(0, 3)} m`));
    assert.ok(Math.abs(r[3]) < 0.001, 'stands on the floor');
    assert.deepEqual(r.slice(4), [3.66, 1.83, 1.905]);
  });
  it('the job: no jump in any moving part, the cutter in the metal and no deeper than the cut, up again before it moves off', async () => {
    const r = JSON.parse(await run(`(async () => {
      const said = [], rows = [], m = taurusModel(), u = m.userData, P = new THREE.Vector3(), box = new THREE.Box3();
      machineStep = async (c, title, ms, anim) => { said.push(title); if (anim) for (let i = 0, n = Math.round(ms / 16); i <= n; i++) { anim(i / n, i / n * ms / 1000); m.updateMatrixWorld(true);
        P.set(0, -0.16 * 1.6, 0); u.cutter.localToWorld(P); box.setFromObject(u.work.children[0]); rows.push([said.length, i / n, P.x, P.y, P.z, u.gantry.position.x, box.max.y, box.min.x, box.max.x]); } return true; };
      writeCam = async () => {}; useWorkshopSupply = () => {}; northJibClampCasting = async () => true; wsSpray = () => {};
      await WORKSHOP_MACHINES.taurus.plan({ make: 'a ship propeller' }).stops[0].act({ model: m, say() {}, world: () => ({ x: 0, y: 0, z: 0 }) });
      return JSON.stringify({ said, rows, half: GM2.L / 2 * 1.6, deep: GM2.deep / 2 * 1.6 });
    })()`));
    const mill = r.said.findIndex(t => /^Milling /.test(t)) + 1, cm = v => v / 1.6 * 100;
    let at = "", jump = 0, deep = 0, air = 0, n = 0;
    r.rows.forEach((q, i) => {
      const p = r.rows[i - 1]; if (p) { const j = cm(Math.hypot(q[2] - p[2], q[3] - p[3], q[4] - p[4])); if (j > jump) { jump = j; at = q.slice(0, 5).concat(p.slice(0, 5)).map(v => +v.toFixed(3)).join(" "); } }
      assert.ok(Math.abs(q[5]) + r.deep <= r.half + 0.001, 'the bridge on its rails');
      const over = cm(q[3] - q[6]); deep = Math.min(deep, over);
      if (q[0] === mill && q[1] > 0.13 && q[1] < 0.87) { n++; air = Math.max(air, over); }
    });
    assert.ok(n > 400 && jump < 5, `no jump: ${jump.toFixed(1)} cm a frame at most, ${at}`);
    assert.ok(air < 0.1 && deep > -0.1, `the cutter's end on the metal as it is cut: ${air.toFixed(2)} cm over, ${deep.toFixed(2)} in it`);
  });
  it('the Blender casting: uncovered by the cutter where it has been, all milled at the end, the cutter never in the finished metal', async () => {
    const fs = require('node:fs'), path = require('node:path'), { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const b = fs.readFileSync(path.join(__dirname, '../assets/models/workshop/machines/castings.glb')), L = loadReal();
    L.ctx.__file = (await new Promise((ok, no) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, no))).scene;
    const r = JSON.parse(L.run(`JSON.stringify((() => { gmShapes(__file); wsSpray = () => {}; const out = {};
      for (const form of ['propeller', 'bar']) { workshopState().gmForm = form; const m = taurusModel(), u = m.userData, metal = u.work.children[0], D = metal.userData, P = D.cut.geometry.attributes.position, tip = new THREE.Vector3(), rows = [];
        const box = new THREE.Box3().setFromObject(D.raw), s = box.getSize(new THREE.Vector3());
        for (let i = 0; i <= 200; i++) { gmMillAt(m, i / 200, 0); m.updateMatrixWorld(true); tip.set(0, -0.16 * 1.6, 0); u.cutter.localToWorld(tip); metal.worldToLocal(tip); tip.divideScalar(1.6);
          let top = -1; for (let q = 0; q < P.count; q++) if (Math.hypot(P.getX(q) - tip.x, P.getZ(q) - tip.z) < 0.05) top = Math.max(top, P.getY(q));
          rows.push([i / 200, tip.y - top, top, D.raw.geometry.drawRange.count, D.cut.geometry.drawRange.count]); }
        out[form] = { rows, raw: GM_SHAPES[form].raw.keys.length * 3, cut: GM_SHAPES[form].cut.keys.length * 3, size: [s.x, s.y, s.z].map(v => v / 1.6), C: GM_CASTING, was: [gmMetal('propeller', 1).userData.cut.visible, gmMetal('propeller', 1).userData.raw.visible] }; }
      return out; })())`));
    for (const f of ['propeller', 'bar']) {
      const { rows, raw, cut, size, C } = r[f], on = rows.filter(q => q[0] > 0.13 && q[0] < 0.87 && q[2] >= 0);
      assert.ok(on.length > 40 && on.every(q => q[1] > -0.004), f + ': the cutter not in the finished metal: ' + Math.min(...on.map(q => q[1])));
      assert.ok(on.map(q => q[1]).sort((a, b) => a - b)[on.length >> 1] < 0.03, f + ': and near it: ' + on.map(q => q[1]).sort((a, b) => a - b)[on.length >> 1]);
      assert.deepEqual([rows[0][3], rows[0][4], rows.at(-1)[3], rows.at(-1)[4]], [raw, 0, 0, cut], f + ': as cast at first, all milled at last');
      rows.forEach((q, i) => i && assert.ok(q[3] <= rows[i - 1][3] && q[4] >= rows[i - 1][4], 'never cast again'));
      assert.ok(size[2] <= C.d + 0.03 && size[0] <= C.w + 0.03, f + ' ' + size);
      assert.deepEqual(r[f].was, [true, false]);
    }
  });
  it('what it made is called after what it is, in an older save too, and the old name still counts as his work', () => {
    const r = JSON.parse(run(`JSON.stringify((() => { const s = gmNewWords({ belongings: [{ name: 'A Taurus-machined bronze ship propeller' }], itemDesigns: { 'a taurus-machined bronze ship propeller': { a: 1 } }, workshop: { cycles: [{ key: 'taurus', product: 'A Taurus-machined aluminium wing spar' }] }, log: ['Milled it on the Taurus'] });
      return { s, made: WORKSHOP_MACHINES.taurus.products, re: ['A Taurus-machined bronze ship propeller', ...WORKSHOP_MACHINES.taurus.products].map(n => MADE_THING_RE.test(n)), fl: ['Taurus-machined bronze ship propeller', 'gantry-milled bronze ship propeller'].map(n => Boolean(flSkidLoad(n))), forms: [...WORKSHOP_MACHINES.taurus.products, 'A gantry-milled steel beam'].map(gmFormOf) }; })())`));
    assert.deepEqual(r.s, { belongings: [{ name: 'A gantry-milled bronze ship propeller' }], itemDesigns: { 'a gantry-milled bronze ship propeller': { a: 1 } }, workshop: { cycles: [{ key: 'taurus', product: 'A gantry-milled aluminium wing spar' }] }, log: ['Milled it on the GM-2-5AX'] });
    assert.ok(r.made.every(n => !/taurus/i.test(n))); assert.deepEqual(r.re, [true, true, true]); assert.deepEqual(r.fl, [true, true]); assert.deepEqual(r.forms, ['propeller', 'bar', 'bar']);
  });
});
