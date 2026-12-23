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
});
