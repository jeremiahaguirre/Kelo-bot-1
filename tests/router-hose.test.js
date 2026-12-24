'use strict';
// The routers' dust hose (js/routerhose.js): closed at both ends wherever the gantry stands, from the cuff on the gantry's pipe to the port over the
// table, round all the way; and floor 4's pipes from the collector's inlet to each port, under the roof and clear of the columns.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox'), { read, shapes } = require('./machine-attach'), THREE = require('../node_modules/three');
const DIR = path.join(__dirname, '../assets/models/workshop/machines'), KEYS = ['altmill', 'avid4896', 'avid60120', 'shopsaber', 'laguna'];
const { machineContext } = require('../scripts/machine-marks.cjs'), { runInCtx, loadScript } = require('./harness');
const { run } = loadBundle(), ctx = machineContext();   // (the pipes in the whole game; the hose with the real three.js)
loadScript(ctx, 'js/machinelooks.js'); loadScript(ctx, 'js/routerhose.js');
const AT = JSON.parse(run(`JSON.stringify(Object.fromEntries(Object.keys(NORTH_ROUTER_KEYS).map(k => [k, { at: WORKSHOP_MACHINES[k].at, floor: WORKSHOP_MACHINES[k].floor }])))`));
const points = (file, re) => { const R = read(path.join(DIR, file + '.glb')), P = []; R.updateMatrixWorld(true); R.traverse(o => { if (re.test(o.name)) (o.prims || []).forEach(q => { for (let i = 0; i < q.P.length; i += 3) P.push(new THREE.Vector3(q.P[i], q.P[i + 1], q.P[i + 2]).applyMatrix4(o.matrixWorld)); }); }); return P; };

describe('the routers\' dust hose', () => {
  const rest = points('routerkit', /^hose__/), flat = JSON.stringify(rest.flatMap(p => p.toArray()));
  for (const k of KEYS) it(k + ': it ends in the cuff on the gantry and in the port, wherever the gantry stands', () => {
    // (the cuff in the file: its top ring, metres from the spot; the code's cuff has to be inside it)
    const top = Math.max(...points(k, /^carriage__/).map(p => p.y)), ring = points(k, /^carriage__/).filter(p => p.y > top - 0.004), mid = ring.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(ring.length);
    const q = JSON.parse(runInCtx(ctx, `(() => {
      const d = Object.assign(WORKSHOP_MACHINES['${k}'], ${JSON.stringify(AT[k])}), m = d.model(), F = m.userData.frame, u = m.userData, P = ${flat};
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P), 3));
      const kit = routerKit, look = mlFile, par = new THREE.Group(); par.add(m); m.position.set(d.at.x, 0, d.at.z); m.rotation.y = d.at.ry; u.machineKey = u.look = '${k}';
      routerKit = p => (p === 'hose' ? [new THREE.Mesh(g, new THREE.MeshBasicMaterial())] : []); mlFile = () => ({ scene: true });
      const ok = routerHoseStand(m, d), out = [], c = new THREE.Vector3(), box = new THREE.Vector3(); routerKit = kit; mlFile = look;
      const toSpot = v => { par.updateMatrixWorld(true); const w = F.localToWorld(v.clone()).sub(new THREE.Vector3(d.at.x, 0, d.at.z)), a = d.at.ry; return [(w.x * Math.cos(a) - w.z * Math.sin(a)) / 1.6, w.y / 1.6, (w.x * Math.sin(a) + w.z * Math.cos(a)) / 1.6]; };
      const A = u.hose.mesh.geometry.attributes.position, end = t => { const s = []; for (let i = 0; i < P.length / 3; i++) if (Math.abs(P[i * 3 + 1] - t) < 1e-4) s.push(new THREE.Vector3().fromBufferAttribute(A, i)); const e = s.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(s.length); return { e, r: Math.max(...s.map(p => p.distanceTo(e))) }; };
      routerHead(u, 0, 0); const home = u.gantry.position.x;
      for (const x of [-9, -0.6, 0.12, 0.7, 9]) for (const z of [-9, 0, 9]) {
        routerHead(u, x, z, 0);
        const lo = end(0), hi = end(1); let low = 9; for (let i = 0; i < A.count; i++) low = Math.min(low, A.getY(i));
        out.push({ cuff: toSpot(lo.e.clone().sub(new THREE.Vector3(u.gantry.position.x, 0, u.carriage.position.z))), port: toSpot(hi.e), r: [lo.r, hi.r], low });
      }
      return JSON.stringify({ ok, out, side: routerPortSide(d), P: ROUTER_PORT, bad: Array.from(A.array).some(v => !Number.isFinite(v)) });
    })()`));
    assert.ok(q.ok && !q.bad);
    q.out.forEach(o => {
      assert.ok(Math.hypot(o.cuff[0] - mid.x, o.cuff[2] - mid.z) < 0.004, `off the cuff's middle: ${o.cuff} / ${mid.toArray()}`);
      assert.ok(o.cuff[1] < top - 0.01 && o.cuff[1] > top - 0.09, `in the cuff: ${o.cuff[1]} of ${top}`);
      assert.ok(Math.abs(o.port[0] - q.P.x) < 1e-3 && Math.abs(o.port[2] - q.side) < 1e-3 && o.port[1] > q.P.mouth && o.port[1] < q.P.mouth + 0.09, `port ${o.port}`);
      o.r.forEach(r => assert.ok(r > 0.028 && r < 0.0375, 'round: ' + r));
      assert.ok(o.low > top - 0.09, 'over the beam: ' + o.low);
    });
  });
  it('floor 4\'s pipes: from the collector\'s inlet, under the roof, clear of the columns, down to all four ports', () => {
    const q = JSON.parse(run('JSON.stringify({ runs: routerDuctRuns(), cols: northBuildingColumns(), B: NORTH_BUILDING, C: WORKSHOP_MACHINES.dust.at, IN: ROUTER_DUCT_IN, P: ROUTER_PORT, on: northMachinesOn(4).filter(d => NORTH_ROUTER_KEYS[d.key]).map(d => [d.key, routerSpotToFloor(d, ROUTER_PORT.x, routerPortSide(d))]) })'));
    const inlet = points('dust', /^body__(duct|dark)__/).filter(p => p.y > 1.49 && Math.hypot(p.x - q.IN[0], p.z - q.IN[2]) < 0.09);
    assert.ok(inlet.length > 10 && Math.abs(Math.max(...inlet.map(p => p.y)) - q.IN[1]) < 0.02, 'the inlet is where the pipe comes down');
    assert.equal(q.on.length, 4);
    q.on.forEach(([k, p]) => { const r = q.runs.find(x => x.key === k), e = r.pts[r.pts.length - 1]; assert.ok(Math.hypot(e[0] - p.x, e[2] - p.z) < 1e-6 && Math.abs(e[1] - q.P.top * 1.6) < 1e-6, k); });
    q.runs.forEach(({ pts, r }) => pts.forEach((p, i) => {
      assert.ok(p[1] + r < q.B.h - q.B.floors[3] - 0.3, 'under the roof');
      if (!i) return; const a = pts[i - 1];
      for (let f = 0; f <= 1; f += 0.02) q.cols.forEach(([x, z]) => assert.ok(Math.hypot(a[0] + (p[0] - a[0]) * f - x, a[2] + (p[2] - a[2]) * f - z) > r + 0.2, `a column at ${x}, ${z}`));
    }));
  });
  it('the port is in one piece, hose and vacuum too', () => { const S = shapes(read(path.join(DIR, 'routerkit.glb'))); assert.ok(S.length > 5); });
});
