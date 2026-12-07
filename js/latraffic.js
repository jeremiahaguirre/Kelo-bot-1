// Kelo-bot-1 — js/latraffic.js
// A little traffic on LA's streets. Cars drive loops round the blocks in the right-hand lane only, turn
// with rounded corners at the crossings, keep their distance from the car ahead, enter a crossing only
// on a green light (W.signalNsGo, js/lacity.js laBuildSignals) and when it is clear, and stop for Kelo-1
// and for people on the crossings. Nothing else drives: the parked
// cars, the bus and the taxis stand in their bays. Visual only (they never touch his walks).

// Loops on street centre lines (sheet px corners, in driving order); dir: +1 clockwise on the map
const LA_TRAFFIC_LOOPS = [
  { pts: [[625, 395], [1230, 395], [1230, 845], [625, 845]], cars: 3 },
  { pts: [[1230, 845], [1620, 845], [1620, 1205], [1230, 1205]], cars: 2 },
  { pts: [[625, 1205], [1620, 1205], [1620, 395], [625, 395]], cars: 4 }
];

// A loop as a lane path: each corner rounded, offset into the right-hand lane of travel
function laTrafficPath(loop) {
      const P = loop.pts.map(([x, y]) => laSheet(x, y)), n = P.length, lane = LA_LANE_INNER, R = LA_ROAD_HALF * 0.9, out = [];
      for (let i = 0; i < n; i++) {
        const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n];
        const d1 = { x: Math.sign(b.x - a.x), z: Math.sign(b.z - a.z) }, d2 = { x: Math.sign(c.x - b.x), z: Math.sign(c.z - b.z) };
        // right of travel direction (x, z) is (-z, x) in this frame (north = -z)
        const r1 = { x: -d1.z, z: d1.x }, r2 = { x: -d2.z, z: d2.x };
        const p1 = { x: b.x + r1.x * lane - d1.x * R, z: b.z + r1.z * lane - d1.z * R }, p2 = { x: b.x + r2.x * lane + d2.x * R, z: b.z + r2.z * lane + d2.z * R };
        const ctrl = { x: b.x + (r1.x + r2.x) * lane, z: b.z + (r1.z + r2.z) * lane };
        for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t; out.push({ x: u * u * p1.x + 2 * u * t * ctrl.x + t * t * p2.x, z: u * u * p1.z + 2 * u * t * ctrl.z + t * t * p2.z, corner: b }); }
      }
      out.push({ ...out[0] });
      const path = laMakePath(out.map(p => ({ x: p.x, z: p.z, y: 0.06 })));
      path.corners = P;
      return path;
    }

function laBuildTraffic(W) {
      const level = typeof graphicsLevel === 'string' ? graphicsLevel : 'balanced';
      const g = new THREE.Group(); g.name = 'la-traffic';
      const cols = [0xdc2626, 0x2563eb, 0xf8fafc, 0x111827, 0x16a34a, 0xf59e0b, 0x6b7280, 0x7c3aed, 0x0ea5e9];
      const cars = [];
      const headMat = laPolNightMat(W, { color: 0xfff8e6, emissive: 0xfff3c4, on: 2.2, day: 0.15 });
      const tailMat = laPolNightMat(W, { color: 0x450a0a, emissive: 0xff2020, on: 2.0, day: 0.2 });
      const headGeo = new THREE.BoxGeometry(0.08, 0.22, 0.48), tailGeo = new THREE.BoxGeometry(0.08, 0.2, 0.44);
      const beamGeo = new THREE.ConeGeometry(1.05, 7.2, 10, 1, true);
      beamGeo.rotateZ(Math.PI / 2);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfff3c4, transparent: true, opacity: 0,
        depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
      });
      LA_TRAFFIC_LOOPS.forEach((loop, li) => {
        const path = laTrafficPath(loop);
        const count = level === 'fast' ? Math.ceil(loop.cars / 2) : loop.cars;
        for (let i = 0; i < count; i++) {
          const m = laCarModel(cols[(li * 3 + i) % cols.length]);
          [-0.9, 0.9].forEach(lz => {
            const hl = new THREE.Mesh(headGeo, headMat); hl.position.set(3.62, 1.2, lz); m.add(hl);
            const tl = new THREE.Mesh(tailGeo, tailMat); tl.position.set(-3.62, 1.18, lz); m.add(tl);
            if (level !== 'fast') {
              const bm = new THREE.Mesh(beamGeo, beamMat);
              bm.position.set(7.22, 0.92, lz);
              m.add(bm);
            }
          });
          const sigGeo = new THREE.BoxGeometry(0.1, 0.18, 0.24);
          const sigMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
          const sigL = new THREE.Mesh(sigGeo, sigMat); sigL.position.set(3.55, 1.0, -1.38); sigL.visible = false; m.add(sigL);
          const sigR = new THREE.Mesh(sigGeo, sigMat); sigR.position.set(3.55, 1.0, 1.38); sigR.visible = false; m.add(sigR);
          const sh = new THREE.Mesh(
            new THREE.CircleGeometry(3.8, 14).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0x090d16, transparent: true, opacity: 0.34, depthWrite: false })
          );
          sh.position.y = 0.04; sh.scale.set(1.05, 1, 0.46);
          m.add(sh);
          m.scale.setScalar(0.85);
          g.add(m);
          cars.push({ m, path, loop: li, s: path.len * i / count, v: 0, max: 7 + (i % 3), len: 7.2 * 0.85, sig: li === 2 ? sigL : sigR });
        }
      });
      W.group.add(g);
      W.traffic = { cars, crossings: W.streets.crossings };
      W.ticks.push((t, dt) => {
        const dark = typeof skyDarkness === 'function' ? skyDarkness() : (typeof worldNow === 'function' && worldNow().isNight ? 1 : 0);
        beamMat.opacity = Math.max(0, Math.min(1, dark)) * 0.16;
        laTrafficTick(W, dt);
        const blink = Math.floor(t * 4) % 2 === 0;
        for (const c of cars) {
          if (!c.sig) continue;
          let nearCorner = false;
          const cs = c.path.corners;
          if (cs) for (let k = 0; k < cs.length && !nearCorner; k++) nearCorner = Math.hypot(cs[k].x - c.m.position.x, cs[k].z - c.m.position.z) < 22;
          c.sig.visible = Boolean(nearCorner && blink);
        }
      });
    }

// Is someone or something in the way at (x, z): along < reach ahead of the car and within half a lane
function laTrafficInLane(qx, qz, pos, ahead, reach, width) {
      const dx = qx - pos.x, dz = qz - pos.z, along = dx * ahead.x + dz * ahead.z;
      return along > 0 && along < reach && Math.abs(dx * ahead.z - dz * ahead.x) < width;
    }

// Is anyone (Kelo-1, a person) in the way: on the stretch just ahead, or in the crossing the car is about to
// enter; is the light red for its direction; or is another car in that crossing
function laTrafficBlocked(W, car, pos, ahead) {
      const T = W.traffic, kp = indoorTrip.pos, reachP = car.len / 2 + 6;
      if (kp && laTrafficInLane(kp.x - LA_ORIGIN.x, kp.z - LA_ORIGIN.z, pos, ahead, reachP, 2.6)) return 'person';
      const people = W.crowd && W.crowd.people;
      if (people) for (const p of people) {
        if (p.pos && !p.fixed && laTrafficInLane(p.root.position.x, p.root.position.z, pos, ahead, reachP, 2.6)) return 'person';
      }
      // the car ahead (any loop) too close in front
      for (const o of T.cars) {
        if (o !== car && laTrafficInLane(o.m.position.x, o.m.position.z, pos, ahead, car.len + 3.5, 2.2)) return 'car';
      }
      // and a Kuber (js/lalife.js) driving its fare about
      if (T.others) for (const o of T.others) {
        if (o.pos && laTrafficInLane(o.pos.x, o.pos.z, pos, ahead, car.len / 2 + o.len / 2 + 3.5, 2.2)) return 'car';
      }
      // a crossing just ahead: wait at the line on red, or while another car is inside it
      const nx = pos.x + ahead.x * (car.len / 2 + 3), nz = pos.z + ahead.z * (car.len / 2 + 3);
      const box = LA_ROAD_HALF + 0.5;
      let cx = null;
      for (const c of T.crossings) if (Math.abs(c.x - nx) < box && Math.abs(c.z - nz) < box) { cx = c; break; }
      if (cx && !(Math.abs(cx.x - pos.x) < box && Math.abs(cx.z - pos.z) < box)) {
        if (W.signalNsGo !== undefined) {
          const goingNS = Math.abs(ahead.z) > Math.abs(ahead.x);
          // red for its way: it stops at the line, unless the light changed when it was already too
          // close to stop short of the crossing (then it goes on through, as on amber)
          const toLine = (cx.x - pos.x) * ahead.x + (cx.z - pos.z) * ahead.z - box - car.len / 2;
          if (goingNS !== W.signalNsGo && toLine > Math.max(0, car.v) * car.v / (2 * LA_TRAFFIC_BRAKE)) return 'light';
        }
        for (const o of T.cars) {
          if (o !== car && Math.abs(o.m.position.x - cx.x) < box && Math.abs(o.m.position.z - cx.z) < box) return 'crossing';
        }
        if (T.others) for (const o of T.others) {
          if (o.pos && Math.abs(o.pos.x - cx.x) < box && Math.abs(o.pos.z - cx.z) < box) return 'crossing';
        }
      }
      return null;
    }

// A car's hardest braking (units/s²): the tick's own -14 plus the -18 it adds for a stop
const LA_TRAFFIC_BRAKE = 32;
const laTrafTmp = {}, laTrafTmp2 = {}, laTrafAhead = { x: 0, z: 0 };
function laTrafficTick(W, dt) {
      const T = W.traffic;
      if (!T) return;
      for (const car of T.cars) {
        const p = laPathAt(car.path, car.s % car.path.len, laTrafTmp), q = laPathAt(car.path, (car.s + 0.5) % car.path.len, laTrafTmp2);
        const hl = Math.hypot(q.x - p.x, q.z - p.z) || 1, ahead = laTrafAhead;
        ahead.x = (q.x - p.x) / hl; ahead.z = (q.z - p.z) / hl;
        const block = laTrafficBlocked(W, car, p, ahead);
        // slower through the corners
        const turning = Math.abs(ahead.x) > 0.05 && Math.abs(ahead.z) > 0.05;
        const want = block ? 0 : turning ? 3.5 : car.max;
        car.v += Math.max(-14 * dt, Math.min(4 * dt, want - car.v));
        if (block === 'person' || block === 'crossing' || block === 'light') car.v = Math.min(car.v, Math.max(0, car.v - 18 * dt));
        car.s += Math.max(0, car.v) * dt;
        car.m.position.set(p.x, 0.06, p.z);
        car.m.rotation.y = Math.atan2(-ahead.z, ahead.x);
        car.blocked = block;
      }
    }

LA_BUILDERS.push(function laTraffic(W) { laBuildTraffic(W); });
