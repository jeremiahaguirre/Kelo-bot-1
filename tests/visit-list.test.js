'use strict';

// The list of everything in the visit (js/visitlist.js, BUG-727; Jeremiah 2026-12-30: "allow me to view the list of each of the machines
// for viewing"): every machine and station of the Workshop, the north building, the garage hall and the hangars, once, by a plain name of its
// own and with what it is for; a search over all of it; a stop for each from where the whole of it is seen; the way there on foot or in
// the dark. And a second, made-up place on the same code (BUG-728 comes on it).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const realBoxes = require('./real-boxes');

function load() {
  const { run, ctx } = loadBundle();
  realBoxes(ctx);
  // (no 3D here: a machine's box is its size; no panels: the whole picture is free)
  run(`wsGroup = wsGroup || { position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, userData: {}, traverse() {} };
    svUpdateBoxes = (all) => svWorkshopBoxes(shopVisit.targets, all); svMachineModel = () => null; svUpdateParked = () => {};
    camera = { aspect: 1.6 }; svFreeView = () => ({ x0: -0.45, x1: 0.98, y0: -0.96, y1: 0.45 }); shopVisit.geo = null; svGeo();`);
  return run;
}
const run = load();
const js = code => JSON.parse(run(`JSON.stringify(${code})`));

describe('The list of everything in the visit', () => {
  it('has every machine that stands somewhere, once, on its own floor', () => {
    const r = js(`(() => {
      const flat = svFlat().map(t => t.key), all = Object.values(WORKSHOP_MACHINES).filter(d => d.at).map(d => d.key);
      return { missing: all.filter(k => !flat.includes(k)), twice: flat.filter((k, i) => flat.indexOf(k) !== i), n: flat.length, targets: svTargets().filter(svInList).length,
        wrong: svCatalogue().flatMap(b => b.areas.flatMap(a => a.items.filter(t => t.floor && t.floor !== a.area.floor).map(t => t.key))) };
    })()`);
    assert.deepEqual(r.missing, []);
    assert.deepEqual(r.twice, []);
    assert.deepEqual(r.wrong, []);
    assert.equal(r.n, r.targets);
    assert.ok(r.n >= 120, `${r.n} things`);
  });

  it('gives each a plain name of its own and says what it is for', () => {
    const r = js(`svFlat().map(t => [t.key, svName(t), svPurpose(t), Boolean(t.type !== 'machine' || SV_ABOUT[t.key])])`);
    const names = r.map(x => x[1].toLowerCase());
    assert.deepEqual(r.filter((x, i) => names.indexOf(names[i]) !== i).map(x => x[1]), [], 'no name twice');
    for (const [k, name, what, known] of r) {
      assert.ok(known, `${k}: a new machine needs its name and purpose in SV_ABOUT (js/visitlist.js)`);
      assert.ok(name && name.length <= 36, `${k}: "${name}"`);
      assert.ok(what && what.length <= 75, `${k}: "${what}"`);
    }
    assert.deepEqual(js(`Object.keys(SV_ABOUT).filter(k => !WORKSHOP_MACHINES[k] && !['elevator', 'nlift', 'forklift'].includes(k))`), [], 'no line for a machine that is gone');
  });

  it('has the stations that are no machine of the shop: welding, benches, column lifts, racks, cranes, bays', () => {
    const keys = js(`svFlat().map(t => t.key)`);
    for (const k of ['migtig', 'st-bench', 'st-steelbench', 'st-columns', 'st-washbay', 'st-rack', 'st-crane20', 'st-build1', 'st-build3', 'elevator', 'nlift']) assert.ok(keys.includes(k), k);
  });

  it('finds by name, by use, by maker, by floor and building, whatever the order of the words', () => {
    const find = q => js(`(() => { const w = svPlain(${JSON.stringify(q)}).split(' ').filter(Boolean); return svCatalogue().flatMap(b => b.areas.flatMap(a => a.items.filter(t => { const s = svSearchText(t, b, a.area); return w.every(x => s.includes(x)); }).map(t => t.key))); })()`);
    assert.deepEqual(find('table saw'), ['tablesaw']);
    assert.ok(find('LATHE').length >= 3 && find('lathe wood').includes('woodlathe'));
    assert.ok(find('Stratasys').includes('polyjet') && find('Prusa').includes('fdm'));
    assert.ok(find('north glove').length === find('glove north').length && find('north glove').includes('glovesN2') && !find('north glove').includes('gloves1'));
    assert.ok(find('weld').includes('migtig') && find('weld').includes('hallmig'));
    assert.deepEqual(find('zeppelin'), []);
  });

  it('goes on from each thing to a neighbour, through all of them and round', () => {
    const r = js(`(() => { const out = []; let far = 0, n = 0, L = null; for (const b of svCatalogue()) for (const a of b.areas) { L = null; for (const t of a.items) { if (L) { far += Math.hypot(t.box.min.x - L.box.min.x, t.box.min.z - L.box.min.z); n++; } L = t; } } return far / n; })()`);
    assert.ok(r < 9, `the next one is ${r.toFixed(1)} units off on average`);
  });
});

describe('Where one looks at a thing from', () => {
  const stops = js(`(() => { shopVisit.on = false; const M = {}; for (const t of svFlat()) { const a = SV_AREAS.find(q => q.key === svListArea(t)); shopVisit.floor = a.floor; const s = svStopFor(t); if (!s) { M[t.key] = null; continue; }
    const b = t.box, y = svFloorY(s.floor) + SV_EYE + s.up, tv = Math.tan(s.zoom * svBaseFov() * Math.PI / 360), p = svProject(b, s.x, y, s.z, s.yaw, s.pitch, tv * camera.aspect, tv), V = svFreeView(), e = 0.02;
    const at = svAreaAt(s.x, s.z, svFloorY(s.floor) + 0.2);
    M[t.key] = { free: s.off ? !svBlocksFor(t, s.floor).some(q => !q.gate && s.x > q.min.x && s.x < q.max.x && s.z > q.min.z && s.z < q.max.z) : svFree(s.x, s.z, s.floor), off: Boolean(s.off), here: Boolean(at) && at.key === svListArea(t), seen: s.seen, whole: Boolean(p) && p.x0 + s.sx >= V.x0 - e && p.x1 + s.sx <= V.x1 + e && p.y0 + s.sy >= V.y0 - e && p.y1 + s.sy <= V.y1 + e }; } return M; })()`);
  it('is a free spot in the same room, off the walked floor only where there is no other (behind the lift, by the edge of the high bay)', () => {
    assert.deepEqual(Object.entries(stops).filter(([, s]) => s && s.off).map(([k]) => k).filter(k => !['reflow', 'gloves2'].includes(k)), []);
    assert.deepEqual(Object.entries(stops).filter(([, s]) => !s || !s.free || !s.here).map(([k]) => k), []);
  });
  it('has all of it in the part of the picture no panel lies over, and hardly anything before it', () => {
    assert.deepEqual(Object.entries(stops).filter(([, s]) => !s.whole).map(([k]) => k), []);
    assert.deepEqual(Object.entries(stops).filter(([, s]) => s.seen < 0.8).map(([k, s]) => `${k} ${s.seen.toFixed(2)}`), []);
  });
});

describe('The way there', () => {
  it('goes round what stands on the floor, never through it', () => {
    const r = js(`(() => { shopVisit.dynN = 0; const g = svGeo(), s = g.starts.f1, bad = []; let n = 0;
      for (const t of svFlat().filter(t => svListArea(t) === 'f1')) { shopVisit.floor = 1; const q = svStopFor(t), P = q && svWalkPath(s.x, s.z, q.x, q.z, 1); if (!P) { bad.push(t.key); continue; } n++;
        for (let i = 1; i < P.length; i++) { const L = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); for (let d = 0.2; d < L; d += 0.2) if (!svFree(P[i - 1].x + (P[i].x - P[i - 1].x) * d / L, P[i - 1].z + (P[i].z - P[i - 1].z) * d / L, 1)) { bad.push(t.key + ' cuts'); break; } } }
      return { n, bad }; })()`);
    assert.deepEqual(r.bad, []);
    assert.ok(r.n > 10);
  });
  it('is no walk to another building: that goes by the dark', () => {
    assert.equal(js(`svWalkPath(svGeo().starts.f1.x, svGeo().starts.f1.z, svGeo().starts.hall.x, svGeo().starts.hall.z, 1)`), null);
  });
  it('opens dark, puts one there and is light again, on another floor', () => {
    const r = js(`(() => { let now = 0; const kc = keloClock; keloClock = () => { const t0 = now; return () => now - t0; }; const v = shopVisit, B = svPlace(), was = [B.built, B.ensureFloor, B.cutaway]; B.built = () => true; B.ensureFloor = B.cutaway = () => {};
      Object.assign(v, { on: true, floor: 1, x: svGeo().starts.f1.x, z: svGeo().starts.f1.z, fade: null, trans: null, entering: false }); const log = [];
      const t = svTargets().find(o => o.key === 'tablesaw'); svGoToTarget(t); log.push(v.floor, Boolean(v.fade)); now += 240; svFadeStep(); log.push(v.floor, Boolean(v.fade)); now += 200; svFadeStep(); log.push(v.floor, Boolean(v.fade), v.pinned === t, v.stopKey);
      const n0 = svFlat().indexOf(t); svStep(1); log.push(svFlat().indexOf(v.pinned) - n0); svFade(() => {}); v.fade = null; svStep(-1); log.push(svFlat().indexOf(v.pinned) - n0);
      v.on = false; v.fade = v.trans = null; v.pinned = null; v.stopKey = ''; keloClock = kc; [B.built, B.ensureFloor, B.cutaway] = was; return log; })()`);
    assert.deepEqual(r, [1, true, 13, true, 13, false, true, 'tablesaw', 1, 0]);
  });
});

describe('A second place on the same code', () => {
  it('has its own rooms, list, search, stops and floors, and the Workshop is as it was after it', () => {
    const r = js(`(() => {
      const before = svFlat().length, box = (x0, x1, y0, y1, z0, z1) => new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
      const areas = [{ key: 'd1', bld: 'flat', icon: '1', name: 'Living room', short: 'Living', floor: 1, note: '' }, { key: 'u1', bld: 'flat', icon: '2', name: 'Bedroom', short: 'Bed', floor: 2, note: '' }];
      SV_PLACES.testflat = { key: 'testflat', name: 'Flat', title: 'See every room', icon: 'F', thing: 'room', things: 'rooms', sub: '', blds: { flat: { name: 'Flat', short: 'Flat', icon: 'F', entry: 'd1' } }, areas, entry: 'd1',
        ready: () => true, geo: () => ({ rects: { 1: [{ x0: 0, x1: 10, z0: 0, z1: 8 }], 2: [{ x0: 0, x1: 10, z0: 0, z1: 8 }] }, circles: { 1: [], 2: [] }, zones: [], lift: {}, liftSpot: () => ({ x: 1, z: 1, yaw: 0 }), starts: { d1: { floor: 1, x: 1, z: 1, yaw: 0 }, u1: { floor: 2, x: 1, z: 1, yaw: 0 } } }),
        floorY: f => 100 + f * 5, floorKey: f => f === 1 ? 'd1' : 'u1', floorsOf: () => [1, 2], liftName: () => '', areaAt: (x, z, y) => x > 0 && x < 10 && z > 0 && z < 8 ? { key: y > 109 ? 'u1' : 'd1', floor: y > 109 ? 2 : 1, label: '' } : null, areaNote: () => '',
        targets: () => [{ key: 'living', type: 'room', floor: 1, area: 'd1', name: 'Living room', about: 'Sofa and piano', icon: 'S', box: box(0, 10, 105, 109, 0, 8), stop: { x: 1, z: 1, yaw: 0.8, pitch: 0.1 } }, { key: 'piano', type: 'station', floor: 1, area: 'd1', name: 'Piano', about: 'Black and long', icon: 'P', front: 0, box: box(5, 7, 105, 107, 2, 3) }, { key: 'bed', type: 'room', floor: 2, area: 'u1', name: 'Bedroom', about: 'Where he sleeps', icon: 'B', box: box(0, 10, 110, 114, 0, 8), stop: () => ({ x: 9, z: 7, yaw: -2.4 }) }], boxes: () => {}, cutaway: () => {}, uncut: () => {}, leave: () => {} };
      const up = svUpdateBoxes; svUpdateBoxes = () => {};
      svUsePlace('testflat'); shopVisit.floor = 1;
      const T = svFlat(), out = { keys: T.map(t => t.key), words: T.map(svPurpose), stop: svStopFor(T[0]), piano: svStopFor(T.find(t => t.key === 'piano')), bed: svStopFor(T.find(t => t.key === 'bed')), y: svFloorY(2) };
      svUsePlace('workshop'); svUpdateBoxes = up; delete SV_PLACES.testflat; shopVisit.floor = 1;
      out.same = svFlat().length === before; return out;
    })()`);
    assert.deepEqual([...r.keys].sort(), ['bed', 'living', 'piano']);
    assert.ok(r.words.includes('Sofa and piano'));
    assert.deepEqual([r.stop.x, r.stop.z, r.stop.floor, r.bed.floor, r.y], [1, 1, 1, 2, 110]);
    assert.ok(r.piano.z > 3 && r.piano.fits && r.piano.seen === 1, 'the piano from its front, all of it');
    assert.ok(r.same);
  });
});
