'use strict';

// The doors' colliders (js/workshopbuilding.js wsDoorCollider): a closed or partly open door blocks its opening,
// measured from its leaf's drawn bounds; the opening is free only once the door is fully open, and it blocks again as
// soon as the door starts to close; the safety beam keeps a door from closing on Kelo or a vehicle in the doorway.
// Measured here on the real buildings (real three.js), with the leaf's bounds taken by this test itself from the
// drawn meshes, so it runs the same on the code before the colliders: there Kelo walked under a roll-up door still
// rolling up, a drive that set off near a door drove into it, and a door began to come down for up to one sensor
// scan (100 ms) onto a vehicle that had just moved into the doorway. Doors and walks are stepped by the clock as the
// game's frame loop does (16 ms frames).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

const HELPERS = `
  globalThis.__t = 0;
  keloGroup = new THREE.Group();
  scene.add(keloGroup);
  scene.updateMatrixWorld(true);
  globalThis.__raf = [];
  requestAnimationFrame = cb => { __raf.push(cb); return __raf.length; };
  globalThis.doorPt = (d, along, across, y = 0.12) => {
    const a = d.c + along, n = d.p + across * d.out, v = new THREE.Vector3();
    if (d.along === 'x') v.set(a, y, n); else v.set(n, y, a);
    return d.host.localToWorld(v);
  };
  globalThis.resetDoors = () => {
    WS_DOOR_LIST.forEach(d => { d.open = 0; d.want = 0; d.seenAt = -1e9; d.byKelo = false; wsDoorPose(d); });
    delete keloGroup.userData.wsDoorP;
    Object.keys(vehicleMeshes).forEach(k => { scene.remove(vehicleMeshes[k]); delete vehicleMeshes[k]; });
    wsDoorRoute = null;
    __raf.length = 0;
    place(keloGroup, new THREE.Vector3(0, 0, 400));
    __t += 10000; __setNow(__t); wsDoorClock.last = 0; wsDoorTick(__t);
  };
  globalThis.place = (obj, p) => { obj.position.copy(p); obj.updateMatrixWorld(true); };
  // one frame: the doors, then whatever waits for the next frame (a drive), then Kelo's walk
  globalThis.step = (ms = 16) => {
    __t += ms; __setNow(__t); wsDoorTick(__t);
    const q = __raf.splice(0); q.forEach(cb => cb(__t));
    if (indoorTrip.active) updateIndoorTrip(__t / 1000);
  };
  globalThis.truck = (w, h, len) => {
    const g = new THREE.BoxGeometry(w, h, len); g.translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    m.userData.dims = { w, len };
    vehicleMeshes.__truck = m; scene.add(m); m.updateMatrixWorld(true); return m;
  };
  // The leaf's drawn bounds on the ground, as four world x/z corners (measured here, not by the game's code)
  globalThis.leafQuad = d => {
    const part = d.part, b = new THREE.Box3(), q = new THREE.Box3(), inv = new THREE.Matrix4(), mx = new THREE.Matrix4();
    part.updateWorldMatrix(true, true);
    inv.copy(part.matrixWorld).invert();
    part.traverse(c => { if (c.isMesh) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); b.union(q.copy(c.geometry.boundingBox).applyMatrix4(mx.multiplyMatrices(inv, c.matrixWorld))); } });
    return [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]].map(([x, z]) => {
      const v = new THREE.Vector3(x, (b.min.y + b.max.y) / 2, z).applyMatrix4(part.matrixWorld); return { x: v.x, z: v.z };
    });
  };
  globalThis.quadDist = (q, x, z) => {
    let inside = true, best = Infinity, sg = 0;
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], vx = b.x - a.x, vz = b.z - a.z, cr = vx * (z - a.z) - vz * (x - a.x);
      if (cr) { const s = Math.sign(cr); if (!sg) sg = s; else if (s !== sg) inside = false; }
      const u = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz)));
      best = Math.min(best, Math.hypot(x - a.x - vx * u, z - a.z - vz * u));
    }
    return inside ? 0 : best;
  };
  globalThis.quadsMeet = (a, b) => {
    for (const P of [a, b]) for (let i = 0; i < 4; i++) {
      const p = P[i], n = P[(i + 1) % 4], ax = -(n.z - p.z), az = n.x - p.x;
      const pa = a.map(c => c.x * ax + c.z * az), pb = b.map(c => c.x * ax + c.z * az);
      if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
    }
    return true;
  };
  globalThis.truckQuad = m => {
    m.updateMatrixWorld(true);
    const { w, len } = m.userData.dims;
    return [[-w / 2, -len / 2], [w / 2, -len / 2], [w / 2, len / 2], [-w / 2, len / 2]].map(([x, z]) => { const v = m.localToWorld(new THREE.Vector3(x, 0, z)); return { x: v.x, z: v.z }; });
  };`;

// his shoulders: 0.425 m apart, 0.34 units each side of his centre
const KELO_HALF = 0.425 / 2 * 1.6;

function setup() {
  const { run } = loadReal();
  run(`buildGarageHall3D(); buildNorthHangar3D();`);
  run(HELPERS);
  return run;
}

describe('workshop door colliders (a door blocks its opening until it is fully open)', () => {
  const run = setup();
  const doors = JSON.parse(run(`JSON.stringify(WS_DOOR_LIST.map(d => ({ name: d.name, kind: d.kind, w: d.w, h: d.h })))`));

  it('every door has a collider from its leaf while closed or partly open, across its opening, and none once fully open', () => {
    assert.equal(doors.length, 18, '18 doors');
    const r = JSON.parse(run(`JSON.stringify(WS_DOOR_LIST.map(d => {
      const out = { name: d.name };
      for (const o of [0, 0.5, 0.99, 1]) {
        d.open = o; wsDoorPose(d);
        const c = wsDoorCollider(d), q = leafQuad(d);
        // (how far across the opening the collider reaches, along the wall from the door's centre)
        const al = c ? c.q.map(p => wsDoorLocal(d, new THREE.Vector3(p.x, 0, p.z), {}).along) : [];
        const same = c ? c.q.every((p, i) => Math.hypot(p.x - q[i].x, p.z - q[i].z) < 1e-6) : false;
        out[o] = c ? { span: +(Math.max(...al) - Math.min(...al)).toFixed(3), same } : null;
      }
      d.open = 0; wsDoorPose(d);
      return out;
    }))`));
    for (const d of r) {
      const w = doors.find(x => x.name === d.name).w;
      assert.ok(d[0] && d[0].same && d[0].span >= w * 0.94, `${d.name}: closed, its leaf (${d[0] && d[0].span} of ${w}) blocks the opening`);
      for (const o of ['0.5', '0.99']) assert.ok(d[o] && d[o].same, `${d.name}: ${o} open still blocks, from the leaf's drawn bounds`);
      assert.equal(d[1], null, `${d.name}: fully open, the opening is free`);
    }
  });

  for (const d of doors) {
    for (const dir of [-1, 1]) {
      it(`${d.name}: Kelo walking ${dir < 0 ? 'in' : 'out'} never meets the leaf while it is not fully open, and gets through`, () => {
        const r = JSON.parse(run(`JSON.stringify((() => {
          resetDoors();
          const d = WS_DOOR_LIST.find(x => x.name === ${JSON.stringify(d.name)});
          const a = doorPt(d, 0, ${-dir} * 2.6), b = doorPt(d, 0, ${dir} * 3.0);
          Object.assign(indoorTrip, { active: true, site: null, pos: { x: a.x, y: a.y, z: a.z }, lastT: null, ride: null, pose: null, doorWait: 0 });
          // (the walk's promise settles only after this synchronous loop: arrival is its path ending)
          tripWalk([{ x: b.x, y: b.y, z: b.z }]);
          let arrived = false;
          let hits = 0, held = 0, i = 0, minGap = 99;
          for (; i < 1500 && !arrived; i++) {
            const was = indoorTrip.pos.x + ',' + indoorTrip.pos.z;
            step();
            if (indoorTrip.pos.x + ',' + indoorTrip.pos.z === was) held++;
            if (!indoorTrip.path) arrived = true;
            if (d.open < 1) {
              const g = quadDist(leafQuad(d), keloGroup.position.x, keloGroup.position.z) - ${KELO_HALF};
              minGap = Math.min(minGap, g);
              if (g < 0) hits++;
            }
          }
          for (let k = 0; k < 10; k++) step();
          indoorTrip.active = false; indoorTrip.path = null;
          return { hits, arrived, ms: i * 16, held: held * 16, minGap: +minGap.toFixed(3) };
        })())`));
        assert.ok(r.arrived, `he got through (${r.ms} ms)`);
        assert.equal(r.hits, 0, `frames with him in a not fully open leaf (closest ${r.minGap})`);
      });
    }
  }

  for (const d of doors.filter(x => x.kind === 'roll')) {
    it(`${d.name}: a drive setting off 2 units from it waits at the shut leaf and goes through once it is open`, () => {
      const r = JSON.parse(run(`JSON.stringify((() => {
        resetDoors();
        workshopTrip.active = true;
        const d = WS_DOOR_LIST.find(x => x.name === ${JSON.stringify(d.name)});
        const len = 4, m = truck(Math.min(d.w - 0.6, 2.2), Math.min(d.h - 0.4, 2.4), len);
        m.rotation.y = d.along === 'x' ? 0 : Math.PI / 2;
        const a = doorPt(d, 0, 2 + len / 2, 0.12), b = doorPt(d, 0, -(len / 2 + 3), 0.12);
        place(m, a);
        let done = false;
        const ms = a.distanceTo(b) / 3 * 1000;
        wsAnimate(ms, k => { m.position.lerpVectors(a, b, k); m.updateMatrixWorld(true); if (k >= 1) done = true; }, typeof wsDoorDriveGate === 'function' ? wsDoorDriveGate(m) : undefined);
        let hits = 0, i = 0;
        for (; i < 1500 && !done; i++) {
          step();
          if (d.open < 1 && quadsMeet(truckQuad(m), leafQuad(d))) hits++;
        }
        workshopTrip.active = false;
        return { hits, done, ms: i * 16, plan: Math.round(ms), end: +m.position.distanceTo(b).toFixed(3) };
      })())`));
      assert.ok(r.done && r.end < 1e-6, `it got to the end of its route (${r.ms} ms, ${r.plan} ms driving)`);
      assert.equal(r.hits, 0, 'frames with the vehicle in a not fully open leaf');
    });
  }

  // (the scan sees the doorway every 100 ms; between scans the beam is looked at again as a door would start down)
  for (const who of ['a forklift', 'a pickup', 'Kelo']) {
    it(`Workshop door 1: the safety beam keeps it from coming down on ${who} standing in the doorway`, () => {
      const r = JSON.parse(run(`JSON.stringify((() => {
        resetDoors();
        const d = WS_DOOR_LIST.find(x => x.name === 'Workshop door 1');
        d.open = 1; wsDoorPose(d);
        const who = ${JSON.stringify(who)};
        if (who === 'Kelo') place(keloGroup, doorPt(d, 0, 0.3));
        else { const m = who === 'a forklift' ? truck(1.2, 2.1, 2.4) : truck(2.0, 1.9, 5.3); m.rotation.y = 0; place(m, doorPt(d, 0, who === 'a forklift' ? 0.5 : 1.5, 0.12)); }
        // as if the last scan saw nothing for longer than the hold: the door wants to come down
        d.want = 0; d.seenAt = __t - WS_DOOR.hold - 1;
        let least = 1;
        for (let i = 0; i < 400; i++) { step(16); least = Math.min(least, d.open); }
        return { least };
      })())`));
      assert.equal(r.least, 1, `it never starts down onto ${who} (open ${r.least})`);
    });
  }

  // (found in the GM-2-5AX job, live: 43 frames with the staff door's leaf over him, 0.59-0.66 open; its outside
  // stand point was 1.33 from the hinge, inside the 1.46 leaf's swing)
  it('Workshop staff door: from his stand point outside, walking in, the leaf never swings onto him', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => x.name === 'Workshop staff door');
      const site = workshopSite();
      const a = siteToWorld(site, site.outside.x, site.outside.z, 0);
      Object.assign(indoorTrip, { active: true, site: null, pos: { x: a.x, y: a.y, z: a.z }, lastT: null, ride: null, pose: null, doorWait: 0 });
      place(keloGroup, a);
      for (let i = 0; i < 300; i++) step();   // he has stood there (the door may open for him meanwhile)
      d.open = 0; d.want = 0; d.seenAt = -1e9; wsDoorPose(d);   // and it is shut as he sets off
      tripWalk(site.walkIn.map(p => siteToWorld(site, p.x, p.z, p.y)));
      let hits = 0, i = 0, least = 99;
      for (; i < 1500 && indoorTrip.path; i++) {
        step();
        if (d.open < 1) { const g = quadDist(leafQuad(d), keloGroup.position.x, keloGroup.position.z) - ${KELO_HALF}; least = Math.min(least, g); if (g < 0) hits++; }
      }
      const done = !indoorTrip.path;
      indoorTrip.active = false; indoorTrip.path = null;
      return { hits, done, least: +least.toFixed(3) };
    })())`));
    assert.ok(r.done, 'he got in');
    assert.equal(r.hits, 0, `frames with the leaf over him (closest ${r.least})`);
  });

  // (his own walk outside, js/scene.js keloWalkStep, takes back a step that runs into a shut leaf)
  it('NORTH BUILDING front door: his outdoor step into the shut leaf is taken back, on foot and riding; once fully open it is not', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => /^NORTH BUILDING/.test(x.name) && /front/.test(x.name));
      const from = doorPt(d, 0, 0.6), to = doorPt(d, 0, 0.3), far = doorPt(d, 0, 4), far2 = doorPt(d, 0, 3.8);
      state.riding = null; state.botAltitudeY = from.y;
      const at = (a, b) => { state.botPos = { x: b.x, z: b.z }; return wsDoorKeloStepBlocked(a.x, a.z); };
      const foot = at(from, to), free = at(far, far2);
      // riding: the vehicle's footprint (its nose 2 units ahead of him) meets the leaf
      const m = truck(2.0, 2.0, 4); m.rotation.y = d.along === 'x' ? 0 : Math.PI / 2;
      const v0 = doorPt(d, 0, 2.3), v1 = doorPt(d, 0, 1.9);
      place(m, v0);
      vehicleMeshes.__truck = m; state.riding = '__truck';
      const ride = at(v0, v1);
      d.open = 1; wsDoorPose(d);
      state.riding = null;
      const open = at(from, to);
      return { foot, free, ride, open };
    })())`));
    assert.equal(r.foot, true, 'on foot into the shut leaf: taken back');
    assert.equal(r.free, false, 'a step well clear of the door: kept');
    assert.equal(r.ride, true, 'riding, the vehicle into the shut leaf: taken back');
    assert.equal(r.open, false, 'once the door is fully open: kept');
  });

  it('Kelo against a shut leaf may step away from it (never stuck in a door)', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => x.name === 'Workshop door 1');
      const at = doorPt(d, 0, 0.2), away = doorPt(d, 0, 3);
      const trip = { pos: { x: at.x, y: at.y, z: at.z }, path: [{ x: away.x, y: away.y, z: away.z }] };
      const into = doorPt(d, 0, -3);
      const trip2 = { pos: { x: away.x, y: away.y, z: away.z }, path: [{ x: into.x, y: into.y, z: into.z }] };
      return { away: wsDoorWalkBlocked(trip, 0.5), into: wsDoorWalkBlocked(trip2, 2.9) };
    })())`));
    assert.equal(r.away, false, 'stepping away from the leaf is allowed');
    assert.equal(r.into, true, 'walking into the shut leaf is not');
  });
});
