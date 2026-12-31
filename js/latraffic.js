// Kelo-bot-1 — js/latraffic.js
// LA's traffic and the driver every car in LA uses (the background cars here, the Kubers in js/lalife.js).
// Cars drive in the middle of the inner lane (LA_LANE_INNER), round each corner on a 5.5 m curve, at city
// speeds with real acceleration and braking (2.5 m/s² away, 3 m/s² planned braking, 6 m/s² at most). At a
// crossing they stop at the stop line short of the zebra on red, and on amber when they can stop at 4 m/s² or
// less (otherwise they go on through); they wait for a car in the crossing and for anyone on the zebra in
// their way, keep their distance from the car ahead going their way, and stop for people in the road (Kelo-1
// too). Indicators blink before and through a turn; brake lights light on braking. The parked cars, the bus
// and the taxis stand in their bays. Visual only (they never touch his walks).

// Loops on street centre lines (sheet px corners, in driving order)
const LA_TRAFFIC_LOOPS = [
  { pts: [[625, 395], [1230, 395], [1230, 845], [625, 845]], cars: 3 },
  { pts: [[1230, 845], [1620, 845], [1620, 1205], [1230, 1205]], cars: 2 },
  { pts: [[625, 1205], [1620, 1205], [1620, 395], [625, 395]], cars: 4 }
];
// How a car drives (units at LA_U 1.6 a metre, seconds): the town's sedan (LA_CAR_SPECS.sedan, js/lamotors.js)
const LA_DRIVE = {
  len: 7.68, axle: 2.3, wheelR: 0.552,
  vMax: 20.8,        // 13 m/s in town (each background car keeps to its own 11.5-13.4 m/s)
  vTurn: 6.4,        // 4 m/s round a corner: 2.9 m/s² sideways on its 5.5 m arc
  accel: 4.0,        // 2.5 m/s²
  brake: 4.8,        // 3 m/s², planned stops
  brakeLight: 6.4,   // 4 m/s², the most it brakes for an amber light (more than that, it goes on through)
  brakeHard: 9.6,    // 6 m/s², the most it will do (someone stepping out in front)
  turnR: 8.8,        // the corner arc's radius (its centre path), 5.5 m: more than the 4.2 m a car with a 2.875 m
                     // wheelbase turns at its 0.6 rad steering lock
  kerbOff: 9.67      // its middle from the street's centre line when pulled over: 0.3 m from the kerb
};
const laDriveTmpA = {}, laDriveTmpB = {}, laDriveTmpC = {}, laDriveTmpD = {}, laDriveTmpE = {}, laDriveTmpF = {}, laDriveTmpG = {};

// The light for a way through a crossing: 'green' | 'amber' | 'red' (js/lacity.js laBuildSignals)
function laSignalAt(W, ns) {
      const st = ns ? W.signalNs : W.signalEw;
      return st || 'green';
    }

// May someone on foot set off from a to b (LA-local)? A walk across a street at a signalled crossing waits for
// the green of the traffic going the same way (walking north-south goes with the north-south green); anything
// else may go. (Nobody starts across on amber.)
function laWalkSignalOk(W, ax, az, bx, bz) {
      const cs = W && W.streets && W.streets.crossings;
      if (!cs || W.signalNs === undefined) return true;
      const dx = bx - ax, dz = bz - az;
      if (Math.hypot(dx, dz) < LA_ROAD_HALF) return true;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, reach = LA_ROAD_HALF + LA_WALK_W;
      for (let i = 0; i < cs.length; i++) {
        const c = cs[i];
        if (Math.abs(mx - c.x) > reach || Math.abs(mz - c.z) > reach) continue;
        // it crosses a road when its middle is on the road (not on a corner)
        const onRoad = Math.abs(mx - c.x) < LA_ROAD_HALF || Math.abs(mz - c.z) < LA_ROAD_HALF;
        if (!onRoad) continue;
        // (the side of a T without a road is pavement: nothing to wait for)
        if (c.arms && !c.arms[Math.abs(dz) > Math.abs(dx) ? (mx < c.x ? 'w' : 'e') : (mz < c.z ? 'n' : 's')]) return true;
        return laSignalAt(W, Math.abs(dz) > Math.abs(dx)) === 'green';
      }
      return true;
    }

// A centre-line route (LA-local points) as a car's own path: in the inner lane, round each corner on a curve,
// from and to the kerb where it stops (kerbStart / kerbEnd). zones: the corners (slow, and which way it
// turns); cross: where it reaches each crossing, and which way it is going there; plan: the speed it plans at
// each unit of the way and the time from there to the end (the ETA).
function laDriveLane(W, poly, kerbStart, kerbEnd, K = LA_DRIVE) {
      const Lin = LA_LANE_INNER, pts = [], zones = [], n = poly.length, k0 = poly[0].kerbOff || K.kerbOff, k1 = poly[n - 1].kerbOff || K.kerbOff;   // (kerbOff of a spot: in a narrower street, the station's taxi lane)
      const dir = i => { const a = poly[i], b = poly[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / l, z: (b.z - a.z) / l, l }; };
      const off = (p, d, o) => ({ x: p.x - d.z * o, z: p.z + d.x * o });   // o units to the right of travel
      const ease = t => t * t * (3 - 2 * t);
      // the corners' curves
      const arcs = [];
      for (let i = 1; i < n - 1; i++) {
        // a true circular arc of radius turnR (its centre path), tangent to the lane before and after the corner
        const d1 = dir(i - 1), d2 = dir(i), c = { x: poly[i].x - d1.z * Lin - d2.z * Lin, z: poly[i].z + d1.x * Lin + d2.x * Lin };
        const cr = d1.x * d2.z - d1.z * d2.x, th = Math.acos(Math.max(-1, Math.min(1, d1.x * d2.x + d1.z * d2.z)));
        const R = Math.min(K.turnR, d1.l * 0.45 / Math.max(1e-3, Math.tan(th / 2)), d2.l * 0.45 / Math.max(1e-3, Math.tan(th / 2))), T = R * Math.tan(th / 2);
        const a = { x: c.x - d1.x * T, z: c.z - d1.z * T }, sg = cr > 0 ? 1 : -1;
        // (the centre: R to the inside of the turn from where it starts turning; north is -z, so d1 x d2 > 0 turns right)
        const o = { x: a.x - d1.z * R * sg, z: a.z + d1.x * R * sg }, a0 = Math.atan2(a.z - o.z, a.x - o.x), list = [];
        for (let k = 0; k <= 24; k++) { const an = a0 + sg * th * k / 24; list.push({ x: o.x + R * Math.cos(an), z: o.z + R * Math.sin(an) }); }
        arcs[i] = { list, left: cr < 0 };
      }
      for (let i = 0; i < n - 1; i++) {
        const d = dir(i);
        if (i === 0) {
          const lc = Math.min(30, d.l * 0.4);
          if (kerbStart) for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(off({ x: poly[0].x + d.x * lc * t, z: poly[0].z + d.z * lc * t }, d, k0 + (Lin - k0) * ease(t))); }
          else pts.push(off(poly[0], d, Lin));
        }
        if (i < n - 2) { const s0 = pts.length; arcs[i + 1].list.forEach(q => pts.push(q)); zones.push({ i0: s0, i1: pts.length - 1, left: arcs[i + 1].left }); }
        else {
          const lc = Math.min(30, d.l * 0.4), e = poly[n - 1];
          if (kerbEnd) for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(off({ x: e.x - d.x * lc * (1 - t), z: e.z - d.z * lc * (1 - t) }, d, Lin + (k1 - Lin) * ease(t))); }
          else pts.push(off(e, d, Lin));
        }
      }
      const path = laMakePath(pts.map(q => ({ x: q.x, y: 0.06, z: q.z })));
      const zs = zones.map(z => ({ s0: path.pts[z.i0].s, s1: path.pts[z.i1].s, left: z.left }));
      // where it reaches each crossing (the front of the car at the outer edge of the zebra stripes, js/lacity.js:
      // 0.3 m to 2.3 m out from the cross street's kerb line), and the way it is going there; a route that goes
      // round a loop twice meets each crossing twice
      const box = LA_ROAD_HALF + 2.3, cross = [];
      (W.streets.crossings || []).forEach(c => {
        // (out of the station's taxi lane it waits short of the pavement it crosses, not across it: js/lastation.js laCourtLane)
        const K = W.kuberLane, east = K && Math.abs(c.x + K.kerb - K.x) < 0.8 && (Math.abs(c.z - K.b) < 1.5 || Math.abs(c.z - K.a) < 1.5) ? K.kerb - K.road : box;
        let inside = true;
        for (let s = 0; s <= path.len; s += 0.5) {
          const p = laPathAt(path, s, laDriveTmpA), now = p.x - c.x < east && c.x - p.x < box && Math.abs(p.z - c.z) < box;
          if (now && !inside) {
            const q = laPathAt(path, Math.min(path.len, s + 1), laDriveTmpB);
            cross.push({ c, s, ns: Math.abs(q.z - p.z) > Math.abs(q.x - p.x), passed: false, committed: false, decided: false });
          }
          inside = now;
        }
      });
      cross.sort((p, q) => p.s - q.s);
      const step = 1, m = Math.ceil(path.len / step) + 1, v = new Float32Array(m), t = new Float32Array(m);
      for (let i = 0; i < m; i++) { const s = i * step; v[i] = zs.some(z => s >= z.s0 && s <= z.s1) ? K.vTurn : K.vMax; }
      v[0] = 0; v[m - 1] = 0;
      for (let i = 1; i < m; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] * v[i - 1] + 2 * K.accel * step));
      for (let i = m - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * K.brake * step));
      for (let i = m - 2; i >= 0; i--) t[i] = t[i + 1] + step / Math.max(0.5, (v[i] + v[i + 1]) / 2);
      return { path, zones: zs, cross, plan: { v, t, step }, kerbStart };
    }

// A speed to be down to (vEnd) a distance ahead: no faster than it can brake for it at its usual rate, and
// when it needs braking, the steady rate that stops it there. why: what it is slowing for (a fixed word).
function laDriveLimit(d, v, dist, vEnd, why) {
      const K = d.spec, a0 = d.aReq, c0 = d.vCap;
      // (already at a stop, still moving: as hard as it can; at a slower stretch a little fast: slows at its usual rate)
      if (dist <= 0.02 && vEnd > 0) d.vCap = Math.min(d.vCap, vEnd);
      else if (dist <= 0.02 && v > 0.5) { d.aReq = Math.max(d.aReq, K.brakeHard * 2); d.vCap = 0; }
      else {
        // (slowing for a slower stretch, a corner, is never more than its usual braking)
        if (v > vEnd) d.aReq = Math.max(d.aReq, vEnd > 0 ? Math.min(K.brake, (v * v - vEnd * vEnd) / (2 * Math.max(dist, 0.001))) : (v * v) / (2 * Math.max(dist, 0.001)));
        d.vCap = Math.min(d.vCap, Math.sqrt(vEnd * vEnd + 2 * K.brake * Math.max(dist, 0)));
      }
      if (vEnd === 0) d.stopS = Math.min(d.stopS, d.s + Math.max(0, dist));
      if (d.aReq > a0 || d.vCap < c0) d.why = why;
    }
// Another car in the way: o ahead of d in its lane and going its way. It follows it the way a driver does (the
// Intelligent Driver Model): its wanted gap is 2.5 units (1.6 m) standing plus 2 s at its speed plus a margin when
// it is closing in (v·Δv / 2√(a·b), b its usual 3 m/s²), and it eases off or brakes gently by how far inside that
// gap it is, so it slows with the car ahead instead of late and hard. And room to stop behind it, should it stop as
// hard as a car can.
// How far ahead a driver looks for the car in front: more than the follow model's widest wanted gap (2 s and the
// closing-in margin at 13 m/s up to a stopped car: 93.5 units) plus two car lengths, so it never first sees a car
// already well inside the gap it wants
const LA_DRIVE_SEE = 115;
function laDriveAhead(d, o, p, ax, az) {
      if (o === d || !o.pos || !o.car) return;
      const dx = o.pos.x - p.x, dz = o.pos.z - p.z, along = dx * ax + dz * az, oy = o.car.rotation.y, same = Math.cos(oy) * ax - Math.sin(oy) * az;
      if (same > 0.5 && along > 0 && along < LA_DRIVE_SEE && Math.abs(dx * az - dz * ax) < 2.2) {
        const vo = Math.max(0, (o.v || 0) * same), K = d.spec, v = d.v, gap = along - d.len / 2 - o.len / 2;
        const want = 2.5 + Math.max(0, v * 2.0 + v * (v - vo) / (2 * Math.sqrt(K.accel * K.brake)));
        const a = K.accel * (1 - (want / Math.max(gap, 0.1)) ** 2);
        if (a < d.accCap) { d.accCap = a; d.accWhy = 'car ahead'; }
        if (gap - 2.5 <= 0.02) laDriveLimit(d, v, gap - 2.5, 0, 'car ahead');
        // (and room to stop behind it at its usual braking, should it stop as hard as a car can)
        laDriveLimit(d, d.v, along - d.len / 2 - o.len / 2 - 2.5 + vo * vo / (2 * d.spec.brakeHard), 0, 'car ahead');
      } else laDriveAheadRound(d, o, dx, dz);
    }
// Going round a corner the car in front stands beside its line until it has turned itself: it looks along its curve, as for people.
// (One waited just round the corner for somebody crossing, and the next drove into it.) Only one that is further on, by the way it heads.
function laDriveAheadRound(d, o, dx, dz) {
      const v = d.v, see = d.len / 2 + o.len / 2 + 4.5 + v * v / (2 * d.spec.brake);
      if (Math.abs(dx) > see || Math.abs(dz) > see) return;
      const Z = d.route.zones, path = d.route.path; let turning = false;
      for (let i = 0; i < Z.length; i++) if (d.s < Z[i].s1 && d.s + see > Z[i].s0) { turning = true; break; }
      const fx = Math.cos(o.car.rotation.y), fz = -Math.sin(o.car.rotation.y);
      if (!turning || dx * fx + dz * fz <= 0) return;
      for (let k = 2; k <= see; k += 1) {
        const q = laPathAt(path, Math.min(path.len, d.s + k), laDriveTmpC), qx = q.x, qz = q.z;
        if (Math.hypot(o.pos.x - qx, o.pos.z - qz) > 2.2) continue;
        const r = laPathAt(path, Math.min(path.len, d.s + k + 1), laDriveTmpC), l = Math.hypot(r.x - qx, r.z - qz) || 1;
        if (((r.x - qx) * fx + (r.z - qz) * fz) / l < 0.5) continue;
        laDriveLimit(d, v, k - d.len / 2 - o.len / 2 - 2.5 + (o.v || 0) ** 2 / (2 * d.spec.brakeHard), 0, 'car ahead'); return;
      }
    }
function laDriveLaneBusy(d, list, p, ax, az) {
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (o === d || !o.pos || !o.car) continue;
        const dx = o.pos.x - p.x, dz = o.pos.z - p.z, along = dx * ax + dz * az, oy = o.car.rotation.y;
        if (Math.cos(oy) * ax - Math.sin(oy) * az > 0.5 && along > -60 && along < d.len + 4 && Math.abs(dx * az - dz * ax) < 10) return true;
      }
      return false;
    }
// A car whose way through the crossing's box (half-width box, centre c) crosses d's while d is in it. d (heading ax, az)
// gets to the box in tArr seconds and is through it in about tIn more; the other car's place is looked ahead along
// its heading at its speed over that time, so one already leaving is not waited for and one about to come in is
// seen in time (with no tArr given: now and 1.5 s on). Not one going d's way (the car ahead, which d follows
// through), and not oncoming traffic whose way never crosses d's: both straight on or turning right; it crosses
// when either of them turns left (dTurn: d's turn here; the other car's own indicator). One stopped in the box is
// always in the way. Going straight on (p: where d is), only a car in d's own way across counts: within 4.5 units
// (its lane's middle, half a car and a margin) of the line d drives along.
// Turning (ex, ez: the way it leaves), a car already heading out that way is the car ahead after the turn, not in its way.
function laDriveInBox(list, d, c, box, ax, az, tArr, dTurn, p, ex, ez) {
      const times = tArr === undefined ? [0, 1.5] : [tArr, tArr + 1, tArr + 2.5];
      if (tArr !== undefined && tArr < 1) times.unshift(0);
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (o === d || !o.pos) continue;
        const oy = o.car ? o.car.rotation.y : 0, fx = Math.cos(oy), fz = -Math.sin(oy), v = o.v || 0;
        if (ax !== undefined && o.car) {
          const dot = fx * ax + fz * az;
          if (dot > 0.5) continue;
          if (dot < -0.5 && dTurn !== 'left' && o.signal !== 'left') continue;
          if (dTurn && ex !== undefined && fx * ex + fz * ez > 0.5) continue;
        }
        const inBox = (t) => {
          const x = o.pos.x + fx * v * t, z = o.pos.z + fz * v * t;
          if (Math.abs(x - c.x) >= box || Math.abs(z - c.z) >= box) return false;
          return !p || dTurn || Math.abs((x - p.x) * az - (z - p.z) * ax) < 4.5;
        };
        if (v < 0.5 ? inBox(0) : times.some(inBox)) return true;
      }
      return false;
    }
// Kelo-1 walking about LA (not riding in a Kuber)
function laDriveKeloOnFoot() {
      return typeof indoorTrip !== 'undefined' && Boolean(indoorTrip.pos) && typeof laTrip !== 'undefined' && Boolean(laTrip.inLA) && !laTrip.kuber;
    }
// Someone in the road just ahead (not up on the sidewalk, LA_CURB high: waiting at the kerb by a car is not in
// its way)
// Is somebody `lat` to the side of a car's line in its way: within `half` of it, or walking (vLat to that side, units/s) into it
// within `secs`? (looked at only where they are, they walked into the side of a car that was setting off)
function laDriveInWay(lat, vLat, half, secs) { return Math.abs(lat) < half || (lat * vLat < 0 && Math.abs(lat) < half + Math.abs(vLat) * secs); }
// The car a person at (x, z) would walk into with their next step to (nx, nz): LA's cars as boxes, a hand's breadth round them
function laCarAtStep(W, nx, nz) {
      const T = W.traffic; if (!T) return null;
      for (const L of [T.cars, T.others || []]) for (const d of L) {
        const dx = nx - d.pos.x, dz = nz - d.pos.z; if (Math.abs(dx) + Math.abs(dz) > d.len) continue;
        const c = Math.cos(d.car.rotation.y), s = Math.sin(d.car.rotation.y);
        if (Math.abs(dx * c - dz * s) < d.len / 2 + 0.35 && Math.abs(dx * s + dz * c) < 1.5 + 0.35) return d;
      }
      return null;
    }
// (vx, vz: their own walk, units/s: one who will be in its line two seconds on counts too. Going round a corner it looks along
// its curve, not straight ahead)
// Is a spot of the town on a carriageway? (the map says so: who walks over a crossing keeps the kerbs' height and counted as on the
// sidewalk, and cars drove through them)
function laOnRoad(x, z) {
      const S = typeof laWorld !== 'undefined' && laWorld && laWorld.streets; if (!S) return false;
      for (const s of S.hs) if (Math.abs(z - s.z) < LA_ROAD_HALF && x > s.a && x < s.b) return true;
      for (const s of S.vs) if (Math.abs(x - s.x) < LA_ROAD_HALF && z > s.a && z < s.b) return true;
      return false;
    }
function laDrivePerson(d, x, z, p, ax, az, y = 0, vx = 0, vz = 0) {
      // (straight on it looks as far as it needs to stop at its usual braking: at 17 units a second with 9 units of sight it drove into people on the crossings)
      const near = d.len / 2 + 9, see = Math.max(near, d.len / 2 + 3 + d.v * d.v / (2 * d.spec.brake)), far = Math.max(20, see + 3);
      if (Math.abs(x - p.x) > far || Math.abs(z - p.z) > far || (y > LA_CURB - 0.04 && !(y < LA_CURB + 0.3 && laOnRoad(x, z)))) return;
      const dx = x - p.x, dz = z - p.z, along = dx * ax + dz * az;
      if (Math.abs(dx) > see + 3 || Math.abs(dz) > see + 3) return;
      if (along > 0 && along < see && laDriveInWay(dx * az - dz * ax, vx * az - vz * ax, 2.0, 2)) { laDriveLimit(d, d.v, along - d.len / 2 - 1.5, 0, 'person'); return; }
      if (Math.abs(dx) > near + 3 || Math.abs(dz) > near + 3) return;
      const Z = d.route.zones; let turning = false;
      for (let i = 0; i < Z.length; i++) if (d.s < Z[i].s1 && d.s + near > Z[i].s0) { turning = true; break; }
      if (!turning) return;
      const path = d.route.path;
      for (let k = d.len / 2; k <= near; k += 1.5) {
        const q = laPathAt(path, Math.min(path.len, d.s + k), laDriveTmpG), t = Math.min(2, k / Math.max(2, d.v));
        if (Math.hypot(x - q.x, z - q.z) < 2.2 || Math.hypot(x + vx * t - q.x, z + vz * t - q.z) < 2.0) { laDriveLimit(d, d.v, k - d.len / 2 - 1.5, 0, 'person'); return; }
      }
    }

// The driver, each frame. d: { car, rig, spec, len, route, s, v, pos (LA-local), light, ox/oz (where the car's
// parent is, from LA's origin) }. A route with lapLen goes round and round.
function laDrive(W, d, dt) {
      if (d.done) return;
      dt = Math.min(dt, 0.25);   // (as LA's frame clock, js/latrip.js)
      const K = d.spec, path = d.route.path, s = d.s, v = d.v, T = W.traffic;
      const p = laPathAt(path, s, laDriveTmpA), q = laPathAt(path, Math.min(path.len, s + 1), laDriveTmpB);
      const hx = q.x - p.x, hz = q.z - p.z, hl = Math.hypot(hx, hz) || 1, ax = hx / hl, az = hz / hl;
      d.aReq = 0; d.vCap = K.vMax; d.stopS = path.len; d.why = ''; d.signal = ''; d.accCap = Infinity; d.accWhy = '';
      const zones = d.route.zones, cross = d.route.cross;
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (s > z.s1) continue;
        if (!d.signal && z.s0 - s < 35) d.signal = z.left ? 'left' : 'right';
        if (s >= z.s0) { if (K.vTurn < d.vCap) { d.vCap = K.vTurn; d.why = 'corner'; } } else laDriveLimit(d, v, z.s0 - s, K.vTurn, 'corner');
      }
      if (!d.route.lapLen) laDriveLimit(d, v, path.len - s, 0, 'stop');
      // pulling out from the kerb: not while a car going its way is coming up behind or alongside in the lane
      if (d.route.kerbStart && s < 2 && T && (laDriveLaneBusy(d, T.cars, p, ax, az) || (T.others && laDriveLaneBusy(d, T.others, p, ax, az)))) { d.vCap = 0; d.why = 'pulling out'; }
      // the next crossing
      const front = s + d.len / 2;
      d.light.on = false;
      for (let i = 0; i < cross.length; i++) {
        const c = cross[i];
        if (c.passed) continue;
        if (front > c.s + 0.5) { c.passed = true; continue; }
        // the stop line: 1 unit (0.6 m) short of the zebra
        const line = c.s - 1.0 - front, box = LA_ROAD_HALF + 0.5, zebra = LA_ROAD_HALF + 2.5, st = laSignalAt(W, c.ns);
        if (st === 'green') { c.committed = false; c.decided = false; }
        // (committed to going on through, but stopped at or short of the line after all, for a car or someone in the
        // way, or slowed so that it can now stop there at its usual braking: the light still rules, and it waits for green)
        else if (c.committed && line > -0.5 && (v < 0.05 || line > v * v / (2 * K.brake))) c.committed = false;
        else if (!c.decided) {
          // amber: stop if it can at 4 m/s² or less, otherwise on through. Red when it first sees it (a car just
          // setting off) and too close to stop at all: on through.
          c.decided = true;
          c.committed = line < v * v / (2 * (st === 'amber' ? K.brakeLight : K.brakeHard));
        }
        let hold = st !== 'green' && !c.committed;
        if (!hold && T) {
          // (when it gets to the box, and whether it turns there)
          const tArr = Math.max(0, line) / Math.max(v, 1), zt = zones.find(z => z.s1 > c.s - box && z.s0 < c.s + box), dTurn = zt ? (zt.left ? 'left' : 'right') : null;
          let ex, ez;
          if (zt) { const e0 = laPathAt(path, Math.min(path.len, zt.s1 + 1), laDriveTmpE), e1 = laPathAt(path, Math.min(path.len, zt.s1 + 2), laDriveTmpF), el = Math.hypot(e1.x - e0.x, e1.z - e0.z) || 1; ex = (e1.x - e0.x) / el; ez = (e1.z - e0.z) / el; }
          hold = laDriveInBox(T.cars, d, c.c, box, ax, az, tArr, dTurn, p, ex, ez) || (T.others ? laDriveInBox(T.others, d, c.c, box, ax, az, tArr, dTurn, p, ex, ez) : false);
        }
        if (!hold && W.crowd && W.crowd.people) for (const pp of W.crowd.people) {
          const r = pp.root.position;
          if (Math.abs(r.x - c.c.x) < zebra && Math.abs(r.z - c.c.z) < zebra && laDriveInWay((r.x - p.x) * az - (r.z - p.z) * ax, pp.walking ? pp.speed * (Math.sin(pp.yaw) * az - Math.cos(pp.yaw) * ax) : 0, 2.6, 3)) { hold = true; break; }
        }
        // (Kelo-1 too, when he is on foot)
        if (!hold && laDriveKeloOnFoot()) {
          const kx = indoorTrip.pos.x - LA_ORIGIN.x, kz = indoorTrip.pos.z - LA_ORIGIN.z;
          if (Math.abs(kx - c.c.x) < zebra && Math.abs(kz - c.c.z) < zebra && laDriveInWay((kx - p.x) * az - (kz - p.z) * ax, indoorTrip.path ? (indoorTrip.speed || 0) * (Math.sin(indoorTrip.rotY) * az - Math.cos(indoorTrip.rotY) * ax) : 0, 2.6, 3)) hold = true;
        }
        if (hold && line > -0.5) laDriveLimit(d, v, line, 0, st === 'red' ? 'red light' : st === 'amber' ? 'amber light' : 'crossing');
        const Lt = d.light; Lt.on = true; Lt.s = c.s; Lt.state = st; Lt.red = st !== 'green'; Lt.hold = hold; Lt.line = line;
        break;
      }
      // the car ahead going its way (not one crossing in front as it turns), and anyone in the road just ahead
      if (T) {
        for (let i = 0; i < T.cars.length; i++) laDriveAhead(d, T.cars[i], p, ax, az);
        if (T.others) for (let i = 0; i < T.others.length; i++) laDriveAhead(d, T.others[i], p, ax, az);
      }
      if (W.crowd && W.crowd.people) for (const pp of W.crowd.people) {
        if (pp.fixed || !pp.root.visible) continue;
        laDrivePerson(d, pp.root.position.x, pp.root.position.z, p, ax, az, pp.root.position.y, pp.walking ? Math.sin(pp.yaw) * pp.speed : 0, pp.walking ? Math.cos(pp.yaw) * pp.speed : 0);
      }
      if (laDriveKeloOnFoot()) laDrivePerson(d, indoorTrip.pos.x - LA_ORIGIN.x, indoorTrip.pos.z - LA_ORIGIN.z, p, ax, az, indoorTrip.pos.y, indoorTrip.path ? Math.sin(indoorTrip.rotY) * (indoorTrip.speed || 0) : 0, indoorTrip.path ? Math.cos(indoorTrip.rotY) * (indoorTrip.speed || 0) : 0);
      let nv;
      if (d.aReq >= K.brake * 0.95) nv = Math.max(0, v - Math.min(d.aReq, K.brakeHard) * dt);
      else if (v < d.vCap) {
        // (no faster than it can still brake from, at its usual rate, where it will be next)
        nv = Math.min(d.vCap, v + K.accel * dt);
        nv = Math.max(v, Math.min(nv, Math.sqrt(Math.max(0, d.vCap * d.vCap - 2 * K.brake * (v + nv) / 2 * dt))));
      }
      else nv = Math.max(d.vCap, v - K.brake * dt);
      // (following a car ahead: no more than the follow model allows, and never harder than it can brake)
      if (d.accCap < Infinity) { const lim = Math.max(0, v + Math.max(d.accCap, -K.brakeHard) * dt); if (nv > lim) { nv = lim; if (d.accCap < 0) d.why = d.accWhy; } }
      let ns = s + (v + nv) / 2 * dt;
      // (a stop it is braking for in the usual way ends exactly there; something too close to stop for, it
      // brakes as hard as it can and stops where it does)
      // (and never harder than it can: it comes to rest there only from a speed it can lose in this step)
      if (ns > d.stopS && d.aReq <= K.brakeHard) { ns = Math.max(s, d.stopS); nv = v <= K.brakeHard * dt ? 0 : Math.max(0, v - K.brakeHard * dt); }
      if (nv < 0.02 && v <= K.brakeHard * dt) nv = 0;   // (to rest, no harder than it can brake)
      d.braking = nv < v - 0.05 * dt || (nv === 0 && d.vCap < 0.05);
      d.v = nv;
      d.s = Math.min(path.len, ns);
      // round a loop: the same place one lap back, the crossings ahead of it to come again
      const lap = d.route.lapLen;
      if (lap && d.s >= lap) {
        d.s -= lap; if (d.lastS !== undefined) d.lastS -= lap;
        const f = d.s + d.len / 2;
        for (let i = 0; i < cross.length; i++) { const c = cross[i]; c.passed = f > c.s + 0.5; c.committed = false; c.decided = false; }
      }
      if (!lap && d.s >= path.len - 0.05 && nv === 0) { d.s = path.len; d.done = true; }
      laDrivePose(d);
    }
// Put the car on its path at s: the body along the path at its middle, the front wheels steering along the way
// ahead, the wheels turning with the road, brake lights and indicators
function laDrivePose(d) {
      const K = d.spec, path = d.route.path, car = d.car, U = d.rig;
      const p = laPathAt(path, d.s, laDriveTmpA), b = laPathAt(path, Math.max(0, d.s - 0.6), laDriveTmpD), q = laPathAt(path, Math.min(path.len, d.s + 0.6), laDriveTmpB), r = laPathAt(path, Math.min(path.len, d.s + 2.9), laDriveTmpC);
      let yaw = Math.atan2(-(q.z - b.z), q.x - b.x);
      if (Math.hypot(q.x - b.x, q.z - b.z) < 0.2) yaw = car.rotation.y;
      car.position.set(p.x + (d.ox || 0), typeof laCourtY === 'function' ? laCourtY(p.x, p.z) : 0.06, p.z + (d.oz || 0));   // (the taxi lane's ramps, js/lastation.js)
      d.pos.x = p.x; d.pos.z = p.z;
      car.rotation.y = yaw;
      const yawAhead = Math.atan2(-(r.z - q.z), r.x - q.x);
      let dyaw = yawAhead - yaw; while (dyaw > Math.PI) dyaw -= 2 * Math.PI; while (dyaw < -Math.PI) dyaw += 2 * Math.PI;
      const steer = Math.max(-0.6, Math.min(0.6, Math.atan(2 * K.axle * dyaw / 1.75)));
      for (let i = 0; i < U.steer.length; i++) U.steer[i].rotation.y = steer;
      const roll = (d.s - (d.lastS === undefined ? d.s : d.lastS)) / K.wheelR;
      for (let i = 0; i < U.wheels.length; i++) U.wheels[i].rotation.z -= roll;
      d.lastS = d.s;
      U.brakeMat.emissiveIntensity = d.braking ? 1.2 : 0.3;
      const blink = (performance.now() % 760) < 380;
      for (let i = 0; i < U.sigL.length; i++) U.sigL[i].visible = blink && d.signal === 'left';
      for (let i = 0; i < U.sigR.length; i++) U.sigR[i].visible = blink && d.signal === 'right';
      if (d.rider && typeof laKuberSeat === 'function') laKuberSeat(d, yaw);
    }

// --- Car lamps: light, not objects --------------------------------------------------------------------------
// (Jeremiah: "Car lights show as cones. They should act as light ... when a car is behind another, the lights
// don't light up the car; instead the cones go into the car in front.") No solid beams: the lenses glow, and
// the headlamps light the road and whatever is in front of them. A fixed pool of real SpotLights rides on the
// cars nearest the camera (made once with the town, so the number of lights, and so the shaders, never change);
// a light moves to another car only after fading out on the first, then fades in on the new one, so it never
// jumps or flickers, and two cars at about the same distance don't swap it back and forth (a margin). Every
// other car throws a soft pool of light on the road ahead and a red glow behind (flat on the road, under
// anything in front); a car holding a real light dims its road pool as the light comes up.
const LA_CAR_SPOTS = { fast: 1, balanced: 3, high: 5 };
const LA_CAR_SPOT = { color: 0xfff1d6, power: 900, range: 64, angle: 0.5, penumbra: 0.65, decay: 2, fade: 0.4, margin: 1.2, marginAdd: 12, ahead: 0.25 };   // (ahead: before the nose. Inside it, it burnt the car's own front into a white ball, seen from all over the crossing)
let laCarGlowTex = null;
function laCarGlowTexture() {
      if (laCarGlowTex) return laCarGlowTex;
      const cv = typeof document !== 'undefined' && document.createElement ? document.createElement('canvas') : null;
      const c2 = cv && cv.getContext ? cv.getContext('2d') : null;
      if (!c2 || typeof c2.createRadialGradient !== 'function') return null;
      cv.width = cv.height = 64;
      const gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64);
      laCarGlowTex = new THREE.CanvasTexture(cv);
      return laCarGlowTex;
    }
// the road pools' shared shape and materials for one town (each car its own, so each fades on its own)
function laCarLampKit() {
      return { geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), tex: laCarGlowTexture() };
    }
function laCarLampsOnRoad(m, L, kit) {
      const mk = (color, x, sx, sz) => {
        const mat = new THREE.MeshBasicMaterial({ color, map: kit.tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 });
        mat.userData.laNoShare = true;
        const p = new THREE.Mesh(kit.geo, mat); p.position.set(x, 0.03, 0); p.scale.set(sx, 1, sz);
        p.renderOrder = 2; p.castShadow = false; p.receiveShadow = false; p.visible = false; p.userData.laKeep = true;
        m.add(p); return p;
      };
      // ahead: about 9 m long and 4 m wide from just past the bumper; behind: a small red glow
      return { head: mk(0xfff1d6, L / 2 + 7.4, 14.4, 6.4), tail: mk(0xff2a1a, -L / 2 - 1.3, 3.2, 3.6), spot: 0 };
    }
// The pool: lights made now, parked on the first cars, all dark until it is dark
function laCarSpotPool(cars, n) {
      const slots = [];
      for (let k = 0; k < Math.min(n, cars.length); k++) {
        const C = LA_CAR_SPOT, sp = new THREE.SpotLight(C.color, 0, C.range, C.angle, C.penumbra, C.decay);
        sp.castShadow = false;
        if (sp.layers && typeof LA_LAYER !== 'undefined') sp.layers.enable(LA_LAYER);
        if (sp.target && sp.target.layers && typeof LA_LAYER !== 'undefined') sp.target.layers.enable(LA_LAYER);
        const slot = { light: sp, car: k, want: k, level: 0 };
        laCarSpotMount(slot, cars[k]);
        slots.push(slot);
      }
      return slots;
    }
// on the car: at the headlamps (its front, lamp height), aimed down the road ahead
function laCarSpotMount(slot, d) {
      const sp = slot.light, L = d.len;
      d.car.add(sp); sp.position.set(L / 2 + LA_CAR_SPOT.ahead, 1.15, 0);
      if (sp.target) { d.car.add(sp.target); sp.target.position.set(L / 2 + 22, 0, 0); }
    }
// Which cars should hold the lights: the nearest ones; a car that holds one keeps it until another car is
// clearly nearer (margin), so a light is not handed back and forth. Changes slot.want only.
function laCarSpotPlan(slots, dist) {
      const n = slots.length; if (!n) return;
      const order = dist.map((_, i) => i).sort((a, b) => dist[a] - dist[b]);
      const nth = dist[order[Math.min(n, order.length) - 1]], keepTo = nth * LA_CAR_SPOT.margin + LA_CAR_SPOT.marginAdd;
      const held = new Set();
      for (let k = 0; k < n; k++) { const w = slots[k].want; if (w >= 0 && dist[w] <= keepTo && !held.has(w)) held.add(w); else slots[k].want = -1; }
      for (let k = 0; k < n; k++) {
        if (slots[k].want >= 0) continue;
        const pick = order.find(i => !held.has(i));
        if (pick === undefined) continue;
        slots[k].want = pick; held.add(pick);
      }
    }
// Each frame: plan, fade, move a light only once it is dark, set the lights and the road pools
function laCarLightsTick(slots, cars, dark, dt, eye) {
      const C = LA_CAR_SPOT, step = Math.min(0.1, Math.max(0, dt)) / C.fade;
      if (eye && slots.length) laCarSpotPlan(slots, cars.map(d => Math.hypot(d.car.position.x - eye.x, d.car.position.z - eye.z)));
      for (let i = 0; i < cars.length; i++) if (cars[i].lamps) cars[i].lamps.spot = 0;
      for (let k = 0; k < slots.length; k++) {
        const s = slots[k];
        if (s.want >= 0 && s.want !== s.car) {
          s.level = Math.max(0, s.level - step);
          if (s.level === 0) { s.car = s.want; laCarSpotMount(s, cars[s.car]); }
        } else s.level = Math.min(1, s.level + step);
        s.light.intensity = C.power * dark * s.level;
        if (cars[s.car] && cars[s.car].lamps) cars[s.car].lamps.spot = s.level;
      }
      for (let i = 0; i < cars.length; i++) {
        const d = cars[i], P = d.lamps; if (!P) continue;
        const h = dark * 0.42 * (1 - P.spot), t = dark * (d.braking ? 0.38 : 0.15);
        P.head.material.opacity = h; P.head.visible = h > 0.004;
        P.tail.material.opacity = t; P.tail.visible = t > 0.004;
        if (d.rig && d.rig.brakeMat) d.rig.brakeMat.emissiveIntensity = d.braking ? 1.6 : 0.3 + 0.5 * dark;
      }
    }

// The background cars: each loop twice round as one route (lapLen: one lap), the cars spread along it
function* laBuildTraffic(W) {
      const level = typeof graphicsLevel === 'string' ? graphicsLevel : 'balanced';
      const g = new THREE.Group(); g.name = 'la-traffic';
      const cols = [0xdc2626, 0x2563eb, 0xf8fafc, 0x111827, 0x16a34a, 0xf59e0b, 0x6b7280, 0x7c3aed, 0x0ea5e9];
      const cars = [], lampKit = laCarLampKit();
      const shadowGeo = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
      const shadowMat = new THREE.MeshBasicMaterial({ color: 0x090d16, transparent: true, opacity: 0.34, depthWrite: false });
      for (const [li, loop] of LA_TRAFFIC_LOOPS.entries()) {
        const P = loop.pts.map(([x, y]) => laSheet(x, y)), mid = { x: (P[0].x + P[1].x) / 2, z: (P[0].z + P[1].z) / 2 };
        const poly = [mid, P[1], P[2], P[3], P[0], P[1], P[2], P[3], P[0], mid];
        const route = laDriveLane(W, poly, false, false);
        route.lapLen = route.path.len / 2;
        const count = level === 'fast' ? Math.ceil(loop.cars / 2) : loop.cars;
        for (let i = 0; i < count; i++) {
          yield;   // (a car a step)
          const m = laCarModel(cols[(li * 3 + i) % cols.length]), L = m.userData.len;
          m.userData.solidMover = true;   // (solid to him while it drives, js/solid.js)
          const sh = new THREE.Mesh(shadowGeo, shadowMat); sh.position.y = 0.04; sh.scale.set(L * 0.55, 1, 1.75); m.add(sh);
          g.add(m);
          const spec = { ...LA_DRIVE, vMax: 18.4 + ((li * 3 + i) % 4) * 1.0 };   // 11.5-13.4 m/s
          // (each car its own copy of the crossings' states)
          const d = { car: m, rig: m.userData.rig, spec, len: L, route: { ...route, cross: route.cross.map(c => ({ ...c })) }, s: route.lapLen * i / count, v: 0, pos: { x: 0, z: 0 }, light: { on: false } };
          d.lamps = laCarLampsOnRoad(m, L, lampKit);
          laDrivePose(d);
          cars.push(d);
        }
      }
      W.group.add(g);
      W.traffic = { cars, crossings: W.streets.crossings, others: [] };
      W.carSpots = laCarSpotPool(cars, LA_CAR_SPOTS[level] !== undefined ? LA_CAR_SPOTS[level] : LA_CAR_SPOTS.balanced);
      W.ticks.push((t, dt) => {
        const dark = typeof skyDarkness === 'function' ? skyDarkness() : (typeof worldNow === 'function' && worldNow().isNight ? 1 : 0);
        for (let i = 0; i < cars.length; i++) laDrive(W, cars[i], dt);
        laCarLightsTick(W.carSpots, cars, Math.max(0, Math.min(1, dark)), dt, typeof camera !== 'undefined' && camera ? camera.position : null);
      });
    }

LA_BUILDERS.push(function* laTraffic(W) { yield* laBuildTraffic(W); });
