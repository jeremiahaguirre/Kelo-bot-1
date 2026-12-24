'use strict';

// What the lens can see from inside a closed room (js/roomsight.js): a thing outside is left out of the picture only
// when a wall is between it and the lens wherever one looks, so nothing that shows through a window is ever missing.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');

// (the file itself on the real three.js: the bundle's sandbox has only a stand-in for it)
const ctx = vm.createContext({ THREE: { ...require('three') }, window: {}, fcamFades: new Map(), fcamMeshes: new Map(), console });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'roomsight.js'), 'utf8'), ctx);
const run = code => vm.runInContext(code, ctx);

describe('Sight out of a closed room', () => {
  // a 10 x 8 room, 4 high: a window and a door in one wall, one window in another, the other two solid
  const setup = `const box = { x0: 0, x1: 10, y0: 0, y1: 4, z0: 0, z1: 8 };
    const W = (axis, at, a, b, holes = [], y0 = 0, y1 = 4) => ({ axis, at, a, b, y0, y1, holes });
    const walls = [W('x', 0, 0, 10, [[2, 4, 1, 3], [7, 9, 0, 3]]), W('x', 8, 0, 10), W('z', 0, 0, 8, [[3, 5, 1, 2]]), W('z', 10, 0, 8)];
    const look = (R, P, at, fov = 56) => { const c = new THREE.PerspectiveCamera(fov, 16 / 9, 0.05, 900); c.position.set(...P); c.lookAt(...at); c.updateMatrixWorld(); c.updateProjectionMatrix();
      const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); sight.rooms = [{ key: 't', ...R, ok: () => R.ok !== false }]; sight.tried = 1e12; sightFrame(c, f, 1e12); return f; };`;

  it('a thing is hidden only when a wall is in the way, from every place and in every direction', () => {
    const r = run(`(() => { ${setup}
      let s = 5; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const R = sightRoom(box, walls), out = { seen: 0, hidden: 0, wrong: [] };
      for (let v = 0; v < 150; v++) {
        const P = [0.3 + rnd() * 9.4, 0.3 + rnd() * 3.4, 0.3 + rnd() * 7.4], f = look(R, P, [rnd() * 40 - 15, rnd() * 6, rnd() * 40 - 15]);
        for (let i = 0; i < 200; i++) {
          const q = new THREE.Vector3(rnd() * 60 - 25, rnd() * 8, rnd() * 60 - 25);
          if (!f.containsPoint(q) || q.x > -0.4 && q.x < 10.4 && q.z > -0.4 && q.z < 8.4 && q.y < 4.4) continue;
          // the first wall plane (or the top) the line goes out by
          const d = [q.x - P[0], q.y - P[1], q.z - P[2]], t = [d[0] > 0 ? (10 - P[0]) / d[0] : -P[0] / d[0], d[1] > 0 ? (4 - P[1]) / d[1] : 9, d[2] > 0 ? (8 - P[2]) / d[2] : -P[2] / d[2]], m = Math.min(...t);
          const x = P[0] + d[0] * m, y = P[1] + d[1] * m, z = P[2] + d[2] * m;
          const free = m === t[1] || (m === t[2] && d[2] < 0 && (x > 2 && x < 4 && y > 1 && y < 3 || x > 7 && x < 9 && y < 3)) || (m === t[0] && d[0] < 0 && z > 3 && z < 5 && y > 1 && y < 2);
          const shown = sightBall(q.x, q.y, q.z, 0.01);
          if (shown) out.seen++; else out.hidden++;
          if (free && !shown) out.wrong.push([P, q.toArray()]);
        }
      }
      sight.on = false; sight.rooms = null; return out; })()`);
    assert.deepEqual([...r.wrong], []);
    assert.ok(r.seen > 200, 'seen ' + r.seen);
    assert.ok(r.hidden > 2 * r.seen, 'hidden ' + r.hidden + ', seen ' + r.seen);
  });

  it('a big thing half behind the wall, the room itself and a box of things follow the same rule', () => {
    const r = run(`(() => { ${setup}
      const R = sightRoom(box, walls); look(R, [5, 1.8, 6], [5, 1.8, -10]);
      const B = (x, y, z, h) => sightBox(new THREE.Box3(new THREE.Vector3(x - h, y - h, z - h), new THREE.Vector3(x + h, y + h, z + h)));
      const out = { behind: sightBall(5, 1.8, -10, 1), big: sightBall(5, 1.8, -10, 6), window: sightBall(1, 2, -10, 0.5), wall: sightBall(5, 2, 0, 0.1), far: B(5, 1.8, -10, 1), farWindow: B(1, 2, -10, 0.5), roomBox: B(5, 2, 4, 1) };
      sight.on = false; sight.rooms = null; return out; })()`);
    assert.deepEqual({ ...r }, { behind: false, big: true, window: true, wall: true, far: false, farWindow: true, roomBox: true });
  });

  it('a side with no wall known, or one that stops short, is open; a room whose walls are thinned out hides nothing', () => {
    const r = run(`(() => { ${setup}
      const n = w => sightRoom(box, w).open.filter(o => o.axis !== 'y' && o.r[2] === 0 && o.r[3] === 4).length;
      const R = sightRoom(box, walls); look({ ...R, ok: false }, [5, 1.8, 6], [5, 1.8, -10]);
      const out = { all: n(walls), three: n(walls.slice(1)), short: n([W('x', 0, 0, 6), ...walls.slice(1)]), low: n([W('x', 0, 0, 10, [], 0, 3), ...walls.slice(1)]), courses: n([W('x', 0, 0, 10, [], 0, 3), W('x', 0, 0, 10, [], 3, 4), ...walls.slice(1)]), on: sight.on };
      sight.on = false; sight.rooms = null; return out; })()`);
    assert.deepEqual({ ...r }, { all: 0, three: 1, short: 1, low: 1, courses: 0, on: false });
  });

  it('only the main view is asked about: another camera, the shadow map and a view from outside keep everything; so does a mesh whose copies have left its ball', () => {
    const r = run(`(() => { ${setup}
      const R = sightRoom(box, walls), g = new THREE.SphereGeometry(1), m = new THREE.Mesh(g); g.computeBoundingSphere(); m.position.set(5, 1.8, -10); m.updateMatrixWorld();
      const f = look(R, [5, 1.8, 6], [5, 1.8, -10]), same = f.clone(), other = look(R, [5, 1.8, 6.5], [5, 1.8, -10]).clone(); look(R, [5, 1.8, 6], [5, 1.8, -10]);
      const out = { main: same.intersectsObject(m), other: other.intersectsObject(m) };
      const many = new THREE.InstancedMesh(g, m.material, 1); many.setMatrixAt(0, new THREE.Matrix4().makeTranslation(5, 1.8, -10)); many.computeBoundingSphere(); out.many = same.intersectsObject(many); many.setMatrixAt(0, new THREE.Matrix4().makeTranslation(60, 1.8, -90)); many.instanceMatrix.needsUpdate = true; out.astray = same.intersectsObject(many);
      const o = look(R, [5, 1.8, 12], [5, 1.8, -10]).clone(); out.outside = o.intersectsObject(m);
      sight.on = false; sight.rooms = null; return out; })()`);
    assert.deepEqual({ ...r }, { main: false, other: true, many: false, astray: true, outside: true });
  });

  it('a piece of wall the follow view thins out is an opening while it does; furniture it thins out is not', () => {
    const r = run(`(() => { ${setup}
      const R = sightRoom(box, walls), at = () => { look(R, [5, 1.8, 6], [5, 1.8, -10]); return [sight.on, sightBall(5, 1.8, -10, 0.5), sightBall(-12.8, 1.8, -20, 0.2)]; };
      const o = {}, out = { shut: at() };
      fcamFades.set(o, {}); out.unknown = at();
      fcamMeshes.set(o, { box: [4.2, 0, -0.1, 6.8, 4, 0.1] }); out.wall = at();
      fcamMeshes.set(o, { box: [4.2, 0, 1, 6.8, 2, 2] }); out.table = at();
      fcamFades.clear(); sight.on = false; sight.rooms = null; return out; })()`);
    assert.deepEqual([...r.shut], [true, false, false]);
    assert.equal(r.unknown[0], false);
    assert.deepEqual([...r.wall], [true, true, false]);
    assert.deepEqual([...r.table], [true, false, false]);
  });

  it('a wall as it is built comes out in the world where it stands, its building turned half round', () => {
    const r = run(`(() => { sightWalls.length = 0;
      const root = new THREE.Group(), part = new THREE.Group(); part.position.set(0, 1, 0); root.add(part);
      sightWall(part, 'x', 5, -10, 10, 3, [{ c: 4, w: 2, y0: 0.5, h: 1 }]);
      root.position.set(100, 2, 50); root.rotation.y = Math.PI; new THREE.Scene().add(root);
      const w = sightWallsOf(root)[0], n = v => +v.toFixed(3); sightWalls.length = 0;
      return [w.axis, n(w.at), n(w.a), n(w.b), n(w.y0), n(w.y1), ...w.holes[0].map(n)]; })()`);
    assert.deepEqual([...r], ['x', 45, 90, 110, 3, 6, 95, 97, 3.5, 4.5]);
  });

  it('a roll-up door that is down is wall; up, thinned out, hidden or too narrow it is not', () => {
    const r = run(`(() => { ${setup}
      const part = new THREE.Mesh(new THREE.BoxGeometry(2, 2.98, 0.05), new THREE.MeshStandardMaterial()); part.position.set(8, 1.51, 0.05); part.userData.wsDrop = 2.98;
      const d = { kind: 'roll', part, open: 0 }; globalThis.WS_DOOR_LIST = [d];
      const R = sightRoom(box, walls), seen = () => { look(R, [8, 1.8, 6], [8, 1.8, -10]); return sightBall(8, 1.5, -10, 0.5); }, out = {};
      out.down = seen(); d.open = 0.1; out.moving = seen(); d.open = 0;
      part.material.opacity = 0.5; out.thin = seen(); part.material.opacity = 1; part.visible = false; out.hidden = seen(); part.visible = true;
      fcamFades.set(part, 1); fcamMeshes.set(part, { box: [7, 0, 0.02, 9, 3, 0.08] }); out.faded = seen(); fcamFades.clear();
      out.again = seen(); part.scale.x = 0.8; part.userData.wsDrop = 2.97; out.narrow = seen();
      delete globalThis.WS_DOOR_LIST; sight.on = false; sight.rooms = null; return out; })()`);
    assert.deepEqual({ ...r }, { down: false, moving: true, thin: true, hidden: true, faded: true, again: false, narrow: true });
  });

  it('through an opening into the next room: what is in there, and what shows through its own openings, no more', () => {
    const r = run(`(() => { ${setup}
      // (behind the wall at z 0 a second room, z -6 to 0, with one window in its back wall)
      const stuff = { opacity: 1 }, w2 = [walls[0], { ...W('x', -6, 0, 10, [[2, 4, 1, 3]]), mat: stuff }, W('z', 0, -6, 0), W('z', 10, -6, 0)];
      const A = { key: 'a', ok: () => true, ...sightRoom(box, walls) }, B = { key: 'b', ok: () => true, ...sightRoom({ ...box, z0: -6, z1: 0 }, w2) };
      sightNext(A, B); sightNext(B, A);
      sight.rooms = [A, B]; sight.n = 0; sight.la = null; sight.tried = 0; const at = (P, to) => { const c = new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900); c.position.set(...P); c.lookAt(...to); c.updateMatrixWorld(); sightFrame(c, new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)), 0); };
      const out = {};
      at([8, 1.8, 6], [8, 1.8, -10]); out.inThere = sightBall(8, 1.5, -3, 0.2); out.behindIt = sightBall(8, 1.5, -20, 0.5);
      stuff.opacity = 0.12; at([8, 1.8, 6], [8, 1.8, -10]); out.wallThin = sightBall(8, 1.5, -20, 0.5); stuff.opacity = 1;
      at([3, 1.8, 6], [3, 1.8, -10]); out.throughBoth = sightBall(3, 1.8, -20, 0.2);
      at([8, 1.8, -5], [8, 1.8, 10]); out.back = [sightBall(8, 1.5, 3, 0.2), sightBall(8, 1.5, 20, 0.5)].join();
      sight.on = false; sight.rooms = null; return out; })()`);
    assert.deepEqual({ ...r }, { inThere: true, behindIt: false, wallThin: true, throughBoth: true, back: 'true,false' });
  });
});
