'use strict';

// "Visit the Workshop" (js/shopvisit.js), checked against what is built (Jeremiah, 2026-12-15: "make sure
// to check and update the visit the shop menu"). Every place you can be in has a choice: the Workshop's
// hangar, wing and floors 1-3, the north building's four floors (js/workshopnorth.js NORTH_BUILDING) and
// the north yard's garage hall and big hangar. Each choice lands on its own floor, in that area, on a free
// spot, facing machines; every machine is listed in the area it stands in; the notes name what is there;
// the stairs and lifts reach every floor of their building, on foot from where you land.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const realBoxes = require('./real-boxes');

function load() {
  const { run, ctx } = loadBundle();
  realBoxes(ctx);
  // (no 3D here: the targets' boxes are not needed, their places and floors are)
  run(`wsGroup = wsGroup || { position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, userData: {} }; svUpdateBoxes = () => {}; shopVisit.geo = null; svGeo();`);
  return run;
}

describe('Visit the Workshop: the chooser matches what is built', () => {
  it('has a choice for every building and floor, and every area the visit can name', () => {
    const run = load();
    const r = JSON.parse(run(`JSON.stringify({
      keys: SV_AREAS.map(a => a.key),
      floors: Object.fromEntries(SV_AREAS.map(a => [a.key, a.floor])),
      blds: [...new Set(SV_AREAS.map(a => a.bld))],
      northFloors: NORTH_BUILDING.floors.length,
      starts: Object.keys(svGeo().starts),
      // (a spot in each north yard hall: the HUD names where Kelo-1 is every half second)
      hallAt: svAreaAt(GARAGE_HALL.x, GARAGE_HALL.z, WORKSHOP_PAD_Y + 0.4),
      hangar2At: svAreaAt(NORTH_HANGAR.x, NORTH_HANGAR.z, WORKSHOP_PAD_Y + 0.4),
      n4At: svAreaAt(NORTH_BUILDING.x + 5, NORTH_BUILDING.z, WORKSHOP_PAD_Y + NORTH_BUILDING.floors[3] + 0.4)
    })`));
    assert.equal(r.northFloors, 4, 'the north building has four floors');
    for (const k of ['hangar', 'wing', 'f1', 'f2', 'f3', 'n1', 'n2', 'n3', 'n4', 'hall', 'hangar2']) {
      assert.ok(r.keys.includes(k), `a choice for ${k}`);
      assert.ok(r.starts.includes(k), `${k} has a place it lands`);
    }
    assert.deepEqual([r.floors.n1, r.floors.n2, r.floors.n3, r.floors.n4], [11, 12, 13, 14]);
    assert.deepEqual(r.blds.sort(), ['hall', 'hangar2', 'north', 'shop']);
    assert.equal(r.hallAt && r.hallAt.key, 'hall');
    assert.equal(r.hangar2At && r.hangar2At.key, 'hangar2');
    assert.deepEqual(r.n4At && [r.n4At.key, r.n4At.floor], ['n4', 14]);
  });

  it('lists every machine in the area it stands in, on its own floor', () => {
    const run = load();
    const r = JSON.parse(run(`(() => {
      const keys = SV_AREAS.map(a => a.key), bad = [];
      const t = svTargets();
      Object.values(WORKSHOP_MACHINES).filter(d => d.at && (!d.building || d.building === 'north')).forEach(d => {
        const x = t.find(o => o.key === d.key);
        if (!x) { bad.push(d.key + ': not listed'); return; }
        const a = SV_AREAS.find(ar => ar.key === x.area);
        if (!a) bad.push(d.key + ': area ' + x.area + ' has no choice');
        else if (a.floor !== x.floor) bad.push(d.key + ': floor ' + x.floor + ' in ' + a.key);
      });
      const by = k => t.filter(o => o.type === 'machine' && o.area === k).map(o => o.key).sort();
      return JSON.stringify({ bad, n1: by('n1'), n4: by('n4'), n2: by('n2'), n3: by('n3'), f1: by('f1'), wing: by('wing'), nlift: t.some(o => o.type === 'nlift') });
    })()`));
    assert.deepEqual(r.bad, []);
    assert.deepEqual(r.n1, ['glovesCutN', 'haasvs1', 'haasvs3', 'taurus']);
    assert.deepEqual(r.n4, ['avid4896', 'avid60120', 'dust', 'laguna', 'shopsaber']);
    assert.deepEqual(r.n2, ['beadblast', 'binder', 'depowder', 'dmls', 'ebm', 'edm', 'furnace', 'glovesHotN', 'glovesN', 'glovesN2', 'glovesN3', 'mjf', 'mjfstation', 'polyjet', 'sls']);
    assert.deepEqual(r.n3, ['altmill', 'assemblytable', 'clamprack', 'drillpress', 'dryingrack', 'gearLathe', 'jointer', 'lumberrack', 'mitresaw', 'planer', 'routertable', 'sanders', 'spraybooth', 'tablesaw', 'woodbandsaw', 'woodbench', 'wooddust', 'woodlathe']);
    assert.ok(!r.f1.includes('taurus') && !r.f1.some(k => /avid|laguna|altmill|shopsaber/.test(k)), 'the gantry mill and the routers are not on Workshop floor 1');
    assert.deepEqual(r.wing, ['glovesCut1', 'migtig', 'plasma']);
    assert.ok(r.nlift, 'the freight lift has a status card');
  });

  it('notes name what is really there, not what moved away', () => {
    const run = load();
    const r = JSON.parse(run(`JSON.stringify(Object.fromEntries(SV_AREAS.map(a => [a.key, { live: svAreaNote(a), fixed: a.note }])))`));
    assert.doesNotMatch(r.f1.fixed, /router|taurus/i, 'floor 1 no longer has the routers or the Taurus');
    assert.doesNotMatch(r.f1.live, /CNC/, 'no CNC machine is on Workshop floor 1');
    assert.match(r.n1.live, /CNC mills/);
    assert.doesNotMatch(r.n1.live, /3D printing/);
    assert.match(r.n4.live, /CNC routers/);
    assert.doesNotMatch(r.n4.live, /3D printing/);
    assert.match(r.n2.live, /3D printing/);
    assert.match(r.n3.live, /CNC routers/);
    assert.doesNotMatch(r.wing.live, /CNC/);
    assert.match(r.hall.live, /garage bay/);
    assert.match(r.hangar2.live, /2 build bays, 3 parking bays, bridge crane/);
  });

  it('each choice lands in its area, on its floor, on a free spot, facing machines', () => {
    const run = load();
    const r = JSON.parse(run(`(() => {
      const g = svGeo(), out = {};
      shopVisit.dynN = 0;
      SV_AREAS.forEach(a => {
        const s = g.starts[a.key], at = svAreaAt(s.x, s.z, svFloorY(s.floor) + 0.2);
        // machines ahead: within 50 degrees of the way you face and 22 units
        const ms = svTargets().filter(t => t.type === 'machine' && !t.fixed && t.area === a.key);
        const ahead = ms.filter(t => {
          const MS = svMachineSite(t.def), dx = MS.x + t.def.at.x - s.x, dz = MS.z + t.def.at.z - s.z, d = Math.hypot(dx, dz);
          let da = Math.atan2(dx, dz) - s.yaw; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
          return d < 22 && Math.abs(da) < 50 * Math.PI / 180;
        }).length;
        out[a.key] = { floor: s.floor === a.floor, area: at && at.key, free: svFree(s.x, s.z, s.floor), machines: ms.length, ahead };
      });
      return JSON.stringify(out);
    })()`));
    for (const [k, v] of Object.entries(r)) {
      assert.ok(v.floor, `${k} lands on its floor`);
      assert.equal(v.area, k, `${k} lands in its own area`);
      assert.ok(v.free, `${k} lands on a free spot`);
      if (v.machines) assert.ok(v.ahead >= Math.min(2, v.machines), `${k} faces its machines (${v.ahead} of ${v.machines} ahead)`);
    }
  });

  it('the stairs and the lifts reach every floor, on foot from where each floor is entered', () => {
    const run = load();
    const r = JSON.parse(run(`(() => {
      const g = svGeo(), res = {};
      shopVisit.dynN = 0;
      // the spots you can walk to on a floor from (x, z): a 0.25-unit grid, flood-filled
      const reach = (floor, x0, z0) => {
        const st = 0.25, seen = new Set(), q = [[Math.round(x0 / st), Math.round(z0 / st)]], cells = [];
        seen.add(q[0].join());
        while (q.length && cells.length < 60000) {
          const [i, j] = q.pop();
          cells.push([i * st, j * st]);
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const k = (i + di) + ',' + (j + dj);
            if (seen.has(k) || !svFree((i + di) * st, (j + dj) * st, floor)) continue;
            seen.add(k); q.push([i + di, j + dj]);
          }
        }
        return cells;
      };
      const hits = (cells, r) => cells.some(([x, z]) => svIn(r, x, z));
      const check = (floors, entry) => {
        const links = {};
        floors.forEach(f => {
          const e = entry(f), cells = reach(f, e.x, e.z);
          links[f] = { cells: cells.length, lift: Boolean(g.lift[f]) && hits(cells, g.lift[f]), to: [] };
          g.zones.filter(z => z.floor === f).forEach(z => {
            const arriveFree = svFree(z.arrive.x, z.arrive.z, z.to);
            const bounce = g.zones.some(o => o.floor === z.to && svIn(o.r, z.arrive.x, z.arrive.z));
            if (hits(cells, z.r) && arriveFree && !bounce) links[f].to.push(z.to);
          });
          links[f].liftSpotFree = svFree(g.liftSpot(f).x, g.liftSpot(f).z, f);
        });
        return links;
      };
      res.north = check([11, 12, 13, 14], f => g.liftSpot(f));
      res.north.startN1 = check([11], f => g.starts.n1)[11];
      res.shop = check([1, 2, 3], f => f === 1 ? g.starts.f1 : g.liftSpot(f));
      return JSON.stringify(res);
    })()`));
    const N = r.north;
    for (const f of [11, 12, 13, 14]) {
      assert.ok(N[f].cells > 1000, `north floor ${f - 10} is walkable (${N[f].cells} cells)`);
      assert.ok(N[f].lift, `north floor ${f - 10}: the freight lift landing is reachable on foot`);
      assert.ok(N[f].liftSpotFree, `north floor ${f - 10}: a lift ride ends on a free spot`);
    }
    assert.deepEqual(N[11].to, [12]);
    assert.deepEqual(N[12].to.sort(), [11, 13]);
    assert.deepEqual(N[13].to.sort(), [12, 14]);
    assert.deepEqual(N[14].to, [13]);
    assert.ok(N.startN1.lift && N.startN1.to.includes(12), 'from the south door: the lift and the stair up');
    assert.deepEqual(r.shop[1].to, [2]);
    assert.deepEqual(r.shop[2].to.sort(), [1, 3]);
    assert.deepEqual(r.shop[3].to, [2]);
    for (const f of [1, 2, 3]) assert.ok(r.shop[f].lift, `Workshop floor ${f}: the freight elevator landing is reachable`);
  });
});
