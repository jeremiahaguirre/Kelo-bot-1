'use strict';

// Jeremiah, 2026-12-16: "fix the pillars going through entrances in the workshops". A measuring test: no column,
// post or brace stands in any door opening of the Workshop (and its north wing), the hangar, the north building,
// the big hangar or the garage hall, nor within 0.1 m (0.16 units) of its sides, from the floor to the door's top,
// within 0.6 m (1 unit) either side of the wall. (Beside a door that runs to the building's corner, the end wall
// itself is not a pillar: lim, the inside faces of the end walls.) The parts are measured as they are built, before the static
// parts are baked into one mesh per material (js/workshopbuilding.js wsMergeStatic), in the building's own frame.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

const WATCH = `
  globalThis.__parts = [];
  const _merge = wsMergeStatic;
  wsMergeStatic = function (root, keep, trees) {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4();
    root.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      let top = o; while (top.parent && !top.parent.isScene) top = top.parent;
      inv.copy(top.matrixWorld).invert();
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      __parts.push({ top, b });
    });
    return _merge.apply(this, arguments);
  };`;

// The door openings, in each building's own frame: wall along x at z = p (axis 'x') or along z at x = p ('z')
const OPENINGS = `(() => {
  const O = [], S = WORKSHOP_SITE, hx = S.w / 2, hz = S.d / 2;
  Object.entries(WS_DOORS).forEach(([k, d]) => O.push({ top: wsGroup, name: 'Workshop ' + k + ' door', axis: 'x', p: hz, a0: d.x - d.w / 2, a1: d.x + d.w / 2, y0: 0, y1: d.h, lim: hx - 0.15 }));
  const sd = WS_WING.doors.shop;
  O.push({ top: wsGroup, name: 'door 4 (shop to wing)', axis: 'x', p: -hz, a0: sd.x - sd.w / 2, a1: sd.x + sd.w / 2, y0: 0, y1: sd.h, lim: hx - 0.15 });
  const H = WORKSHOP_HANGAR;
  O.push({ top: wsHangar, name: 'hangar big door', axis: 'x', p: H.d / 2, a0: -H.door.w / 2, a1: H.door.w / 2, y0: 0, y1: H.door.h, lim: H.w / 2 - 0.15 });
  O.push({ top: wsHangar, name: 'hangar rear door', axis: 'x', p: -H.d / 2, a0: H.rearDoor.x - H.rearDoor.w / 2, a1: H.rearDoor.x + H.rearDoor.w / 2, y0: 0, y1: H.rearDoor.h, lim: H.w / 2 - 0.15 });
  const B = NORTH_BUILDING, SD = B.doors.south, DK = B.doors.dock, N = wnBuilt.north;
  O.push({ top: N, name: 'north building south door', axis: 'x', p: B.d / 2, a0: SD.x - SD.w / 2, a1: SD.x + SD.w / 2, y0: 0, y1: SD.h, lim: B.w / 2 - 0.15 });
  O.push({ top: N, name: 'north building dock door', axis: 'z', p: B.w / 2, a0: DK.z - DK.w / 2, a1: DK.z + DK.w / 2, y0: 0, y1: DK.h, lim: B.d / 2 - 0.15 });
  const NH = NORTH_HANGAR, BH = wnBuilt.hangar;
  O.push({ top: BH, name: 'big hangar door', axis: 'x', p: NH.d / 2, a0: -NH.door.w / 2, a1: NH.door.w / 2, y0: 0, y1: NH.door.h, lim: NH.w / 2 - 0.15 });
  [{ c: 0, w: 4.4, h: 4.9 }, { c: -14, w: 1.5, h: 3.1 }].forEach((d, i) => O.push({ top: BH, name: 'big hangar back door ' + (i + 1), axis: 'x', p: -NH.d / 2, a0: d.c - d.w / 2, a1: d.c + d.w / 2, y0: 0, y1: d.h, lim: NH.w / 2 - 0.15 }));
  const G = GARAGE_HALL, GH = wnBuilt.hall;
  GARAGE_HALL_BAYS.forEach(b => {
    O.push({ top: GH, name: 'garage hall front door ' + b.x, axis: 'x', p: G.d / 2, a0: b.x - G.door.w / 2, a1: b.x + G.door.w / 2, y0: 0, y1: G.door.h, lim: G.w / 2 - 0.15 });
    if (b.back) O.push({ top: GH, name: 'garage hall back door ' + b.x, axis: 'x', p: -G.d / 2, a0: b.x - G.door.w / 2, a1: b.x + G.door.w / 2, y0: 0, y1: G.door.h, lim: G.w / 2 - 0.15 });
  });
  return O;
})()`;

describe('no pillar stands in a workshop door opening (0.1 m clear each side)', () => {
  it('every door opening is clear of columns, posts and braces', () => {
    const { run } = loadReal(WATCH);
    run(`buildGarageHall3D(); buildNorthHangar3D();`);
    const r = JSON.parse(run(`JSON.stringify((() => {
      const CL = 0.16, out = [];
      ${OPENINGS}.forEach(o => {
        const hits = [];
        __parts.forEach(({ top, b }) => {
          if (top !== o.top) return;
          const sx = b.max.x - b.min.x, sy = b.max.y - b.min.y, sz = b.max.z - b.min.z;
          if (sy < 1.2 || Math.max(sx, sz) > 1.0) return;              // tall and slender: a column, post or brace
          const along = o.axis === 'x' ? [b.min.x, b.max.x] : [b.min.z, b.max.z], across = o.axis === 'x' ? [b.min.z, b.max.z] : [b.min.x, b.max.x];
          if (across[1] <= o.p - 1.0 || across[0] >= o.p + 1.0) return;
          if (b.max.y <= o.y0 + 0.05 || b.min.y >= o.y1 - 0.05) return;
          // in the opening itself: anything tall and slender there is in the way
          const inside = along[1] > o.a0 + 0.02 && along[0] < o.a1 - 0.02;   // (the door's own guide rails reach 0.01 in)
          // beside it, within the clearance: a column (a post of the frame running up past the door's head), not
          // the wall cut flush to the opening, nor the door's own frame or guard posts (they stop at its head)
          const flush = Math.abs(along[1] - o.a0) < 0.004 || Math.abs(along[0] - o.a1) < 0.004;
          const beside = !inside && along[1] > o.a0 - CL && along[0] < o.a1 + CL && !flush && along[0] < o.lim && along[1] > -o.lim && Math.min(sx, sz) >= 0.15 && b.max.y > o.y1 + 0.3;
          if (!inside && !beside) return;
          hits.push(along.map(v => +v.toFixed(2)).join('..') + ' (y ' + b.min.y.toFixed(2) + '..' + b.max.y.toFixed(2) + ')');
        });
        out.push({ name: o.name, span: [o.a0, o.a1].map(v => +v.toFixed(2)), n: __parts.filter(p => p.top === o.top).length, hits });
      });
      return out;
    })())`));
    for (const o of r) assert.ok(o.n > 0, `${o.name}: its building's parts were measured`);
    const bad = r.filter(o => o.hits.length).map(o => `${o.name} ${o.span.join('..')}: ${o.hits.join(', ')}`);
    assert.deepEqual(bad, [], 'pillars in door openings');
  });
  // 2 m (3.2 units) in front of and behind each door, beyond the wall's own 1 unit: no floor-standing post across
  // the opening's span (round 14: two floor-2 deck posts stood 0.9 m inside door 4, in its turning box). A post may
  // reach 0.1 units over the span's edge: the freight elevator's masts frame its 4.0-unit platform 1 unit inside door 1
  // (4.15 units wide), 0.075 inside the door's line, and its guide rails stand at the platform's edges (the car
  // elevator's own parts, x within its masts, are left out for door 1).
  it('no post stands in the 2 m approach either side of a door', () => {
    const { run } = loadReal(WATCH);
    run(`buildGarageHall3D(); buildNorthHangar3D();`);
    const r = JSON.parse(run(`JSON.stringify(${OPENINGS}.map(o => {
      const hits = [];
      __parts.forEach(({ top, b }) => {
        if (top !== o.top) return;
        const sx = b.max.x - b.min.x, sy = b.max.y - b.min.y, sz = b.max.z - b.min.z;
        if (sy < 1.2 || Math.max(sx, sz) > 1.0 || b.min.y > 0.6) return;   // tall, slender and standing on the floor
        const along = o.axis === 'x' ? [b.min.x, b.max.x] : [b.min.z, b.max.z], across = o.axis === 'x' ? [b.min.z, b.max.z] : [b.min.x, b.max.x];
        if (along[1] <= o.a0 + 0.1 || along[0] >= o.a1 - 0.1) return;
        if (across[1] <= o.p - 3.2 || across[0] >= o.p + 3.2) return;
        if (o.top === wsGroup && o.p > 0 && along[0] >= WS_LIFT.x - WS_LIFT.w / 2 - 0.4 && along[1] <= WS_LIFT.x + WS_LIFT.w / 2 + 0.4
          && across[0] >= WS_LIFT.z - WS_LIFT.d / 2 - 0.2 && across[1] <= WS_LIFT.z + WS_LIFT.d / 2 + 0.2) return;
        hits.push(o.name + ' ' + along.map(v => +v.toFixed(2)).join('..') + ' at ' + across.map(v => +v.toFixed(2)).join('..'));
      });
      return hits;
    }).flat())`));
    assert.deepEqual(r, [], 'posts in a door approach');
  });
});
