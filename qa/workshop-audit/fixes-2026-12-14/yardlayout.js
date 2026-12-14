// Layout experiment for the 4-bay west yard: each vehicle into and out of each bay (others parked), with the
// game's own manoeuvre planner (js/manoeuvre.js manPlan); every pose rechecked with a 0.5 u margin.
const { open } = require('./lib.js');
const LAYOUTS = JSON.parse(process.env.LAYOUTS || 'null') || {
  L1_north: [[3.0, -8.5, Math.PI / 2], [6.2, -8.5, Math.PI / 2], [9.4, -8.5, Math.PI / 2], [12.6, -8.5, Math.PI / 2]],
  L2_south: [[3.0, -8.5, -Math.PI / 2], [6.2, -8.5, -Math.PI / 2], [9.4, -8.5, -Math.PI / 2], [12.6, -8.5, -Math.PI / 2]],
  L4_angled: [[3.5, -8.3, Math.PI / 4], [6.7, -8.3, Math.PI / 4], [9.9, -8.3, Math.PI / 4], [13.1, -8.3, Math.PI / 4]]
};
const NAMES = (process.env.NAMES || 'A pickup truck').split('|');
const EXIT = JSON.parse(process.env.EXIT || '[20.0,-4.6]');
const INFLATE = Number(process.env.INFLATE || 0);
const IN_FROM = JSON.parse(process.env.IN_FROM || 'null');
(async () => {
  const { browser, page, errors } = await open({ w: 800, h: 500 });
  await page.waitForTimeout(15000);
  const r = await page.evaluate(async ({ LAYOUTS, NAMES, EXIT, INFLATE, IN_FROM }) => {
    state.isBusy = true; state.isPracticing = true;
    const out = {};
    const keep = (state.vehicles || []).filter(v => { const t = vehicleTypeFor(v.name); return t && (t.mode === 'water' || t.mode === 'air'); });
    for (const [lname, bays] of Object.entries(LAYOUTS)) {
      for (const name of NAMES) {
        const res = [];
        for (let i = 0; i < bays.length; i++) {
          // the vehicle under test in bay i; the same kind parked in the other bays
          state.vehicles = [...keep, ...bays.map((b, j) => ({ id: 'yv' + NAMES.indexOf(name) + '_' + j, name, kind: (vehicleTypeFor(name) || {}).kind, x: b[0], z: b[1], rotY: b[2], load: 0, fuel: 5, wear: 0 }))];
          if (typeof drvDims !== 'undefined') Object.keys(drvDims).forEach(k => delete drvDims[k]);
          renderVehicles3D();
          const v = state.vehicles.find(x => x.id === 'yv' + NAMES.indexOf(name) + '_' + i), m = vehicleMeshes[v.id];
          if (!m) { res.push({ bay: i, fail: 'no mesh' }); continue; }
          const me = drvSize(v, m);
          state.riding = v.id; state.ridingMode = 'land';
          const b = bays[i];
          const mp = INFLATE ? Object.assign({}, me, { half: me.half + INFLATE, len: me.len + 2 * INFLATE }) : me;
          const outP = manPlan({ x: b[0], z: b[1], h: b[2] + Math.PI / 2 }, { x: EXIT[0], z: EXIT[1], h: Math.PI / 2 }, mp, { tol: 1.0, tolH: 0.5, maxExp: 90000 });
          const fromIn = IN_FROM && Math.hypot(IN_FROM[0] - b[0], IN_FROM[1] - b[1]) < 26 ? { x: IN_FROM[0], z: IN_FROM[1], h: IN_FROM[2] } : { x: EXIT[0], z: EXIT[1], h: -Math.PI / 2 };
          const inP = manPlan(fromIn, { x: b[0], z: b[1], h: b[2] + Math.PI / 2 }, mp, { tol: 0.5, tolH: 0.08, maxExp: 120000 });
          state.riding = null; state.ridingMode = null;
          // recheck with the margin
          const others = drvOtherVehicles(me), M = 0.5;
          const check = traj => {
            if (!traj) return null;
            let hits = 0, first = null;
            traj.forEach((p, k) => {
              const fx = Math.sin(p.h), fz = Math.cos(p.h), px = fz, pz = -fx;
              for (let a = -me.len / 2 - M; a <= me.len / 2 + M + 1e-6; a += 0.4) for (let c = -me.half - M; c <= me.half + M + 1e-6; c += 0.35) {
                const edge = Math.abs(a) > me.len / 2 - 1e-6 || Math.abs(c) > me.half - 1e-6;
                const X = p.x + fx * (a + (me.cx || 0)) + px * c, Z = p.z + fz * (a + (me.cx || 0)) + pz * c;
                let why = null;
                if (!edge && getIslandGroundHeight(X, Z) < WATER_LEVEL + 0.02) why = 'water';
                for (const o of worldObstacles) if (!why && Math.abs(o.x - X) < 12 && Math.abs(o.z - Z) < 12 && obstacleProbe(o, X, Z).d < 0) why = 'obstacle ' + (o.flWhat || '') + ' @' + o.x.toFixed(1) + ',' + o.z.toFixed(1);
                for (const ob of others) if (!why && drvInBox(ob, X, Z, 0)) why = 'parked ' + ob.v.id;
                if (why) { hits++; if (!first) first = [k, why, X.toFixed(1), Z.toFixed(1)]; }
              }
            });
            return { poses: traj.length, hits, first, legs: traj.reduce((s, p, k) => s + (k && p.rev !== traj[k - 1].rev ? 1 : 0), 0) };
          };
          res.push({ bay: i, me: { len: +me.len.toFixed(2), wid: +(2 * me.half).toFixed(2), turnR: +me.turnR.toFixed(2) }, out: outP ? check(outP) : 'NO PLAN', in: inP ? check(inP) : 'NO PLAN' });
        }
        out[lname + ' / ' + name] = res;
      }
    }
    return out;
  }, { LAYOUTS, NAMES, EXIT, INFLATE, IN_FROM });
  for (const [k, v] of Object.entries(r)) console.log(k, JSON.stringify(v));
  console.log('page errors', errors.length);
  await browser.close();
})();
