// Kelo-bot-1 — js/basements.js
// Loaded after museum.js. Going inside the Storehouse and the Museum for real. When he puts
// something away or takes it out, he walks in through the door to the exact shelf, plinth or wall
// it belongs on, reaches up or crouches down to it, and the thing moves between his hands and its
// place. When it belongs on a lower floor he rides the glass elevator down the shaft, and the
// earth in front of the building is cut away so you can watch him in the lit rooms below.
//
// How it fits together: goIndoors(site, jobs) walks him to the door the normal way (pathfinding)
// and only goes in once he is really there. Inside, he follows a scripted path: scene.js calls
// updateIndoorTrip() every frame and skips its own walking while that returns true. Nothing
// underground is shown or used unless he is on that path, inside the building, and the trip
// always ends (even after an error) with him back out at the door.
// The basement rooms, the stairs and the cutaway are only built while he is down there.

const INDOOR_WALK_SPEED = 1.8;
// The glass elevator in the stairwell shaft: quicker than walking 16 steps a floor, slow enough to
// watch him ride it (world units a second, so the big Storehouse rides at the same pace)
const ELEVATOR_SPEED = 2.0;
const ELEVATOR_MIN_MS = 2200;   // even one short floor takes a couple of seconds
// One drawn frame moves a ride on by at most this much of its time, so a slow or stalled frame
// slows it down instead of jumping him several units at once; with no frames at all for a while
// (a hidden tab) a timer keeps it going by the clock
const TRIP_RIDE_FRAME_MS = 70;
const TRIP_RIDE_STALL_MS = 3000;
const ELEVATOR_CAR_R = 0.66;

// Everything about each building that the trips need, in the building's own coordinates
// (its group sits on the ground at the building's centre)
function basementSite(key) {
      if (key === 'museum') {
        if (typeof museumGroup === 'undefined' || !museumGroup) return null;
        const h = MUSEUM_HATCH_LOCAL;
        return {
          key, name: 'Museum', group: museumGroup, w: MUSEUM.w, d: MUSEUM.d, floorY: 0.56, hatch: h, entryAngle: Math.PI / 2,
          outside: { x: 0, z: 7.3 },
          // Up the front steps and in between the columns
          walkIn: [{ x: 0, z: 5.8, y: 0 }, { x: 0, z: 5.15, y: 0 }, { x: 0, z: 4.75, y: 0.25 }, { x: 0, z: 4.25, y: 0.5 }, { x: 0, z: 3.9, y: 0.56 }, { x: 0, z: 3.2, y: 0.56 }],
          nodes: [[0, 3.2], [0, 0.1], [2.8, 0.1], [-2.8, 0.1], [5.1, 0.1], [-5.1, 0.1], [2.8, 2.9], [-2.8, 2.9], [5.1, 2.9], [-5.1, 2.9],
            [2.8, -2.9], [-2.8, -2.9], [5.1, -2.9], [-5.1, -2.9], [1.2, -2.2], [-1.2, -2.2]].map(([x, z]) => ({ x, z })),
          obstacles: () => [...MUSEUM_PLINTHS.map(p => ({ x: p.x, z: p.z, r: 0.78 })), { x: h.x, z: h.z, r: 0.92 }],
          levels: () => museumBasementLevels(),
          camDist: 15, cutFlat: 9, roomColor: 0xe7e1d4, floorColor: 0xb9ad96
        };
      }
      if (typeof storehouseGroup === 'undefined' || !storehouseGroup) return null;
      const h = STOREHOUSE_LIFT_LOCAL;
      return {
        key: 'storehouse', name: 'Storehouse', group: storehouseGroup, w: STOREHOUSE_MODEL.w, d: STOREHOUSE_MODEL.d, floorY: 0.15, hatch: h, entryAngle: Math.PI,
        outside: { x: -0.75, z: STOREHOUSE_OUTSIDE_Z },
        walkIn: [{ x: -0.75, z: 2.0, y: 0 }, { x: -0.75, z: 1.7, y: 0.15 }, { x: -0.75, z: 1.35, y: 0.15 }],
        kioskStand: { x: STOREHOUSE_KIOSK_LOCAL.x, z: STOREHOUSE_KIOSK_LOCAL.z + 0.56 },
        pickupStand: { x: STOREHOUSE_CONVEYOR_LOCAL.x, z: STOREHOUSE_CONVEYOR_LOCAL.intakeZ + 0.50 },
        nodes: [
          [-0.75, 1.35], [-1.05, 1.01], [0.55, 1.46], [1.35, 1.30],
          [-1.65, 1.05], [-1.65, 0.35], [1.45, 0.45], [-0.25, 1.15]
        ].map(([x, z]) => ({ x, z })),
        obstacles: () => [
          { x: STOREHOUSE_KIOSK_LOCAL.x, z: STOREHOUSE_KIOSK_LOCAL.z, r: 0.36 },
          { x: STOREHOUSE_LIFT_LOCAL.x, z: STOREHOUSE_LIFT_LOCAL.z, r: 0.52 },
          { x: STOREHOUSE_CONVEYOR_LOCAL.x, z: STOREHOUSE_CONVEYOR_LOCAL.z, r: 0.46 },
          { x: -1.2, z: STOREHOUSE_BARRIER_Z, r: 0.35 },
          { x: 1.5, z: STOREHOUSE_BARRIER_Z, r: 0.35 }
        ],
        levels: () => storehouseBasementLevels(),
        camDist: 7.5, cutFlat: 6, roomColor: 0x9a7b5a, floorColor: 0x7d5836, floorKind: 'wideoak'
      };
    }

function levelFloorY(site, level) {
      return site.floorY - level * BASEMENT_LEVEL_DEPTH;
    }

// How big one of the building's own units is in the world (the Storehouse is modelled small and
// scaled up to real size; the site's w, d, nodes, slots and levels are all in its own units)
function siteScale(site) {
      return site && site.group ? Math.abs(site.group.scale.x) || 1 : 1;
    }

// A point in the building's coordinates, as a world position
function siteToWorld(site, x, z, y) {
      const o = site.group.position, k = siteScale(site);
      return { x: o.x + x * k, y: o.y + y * k, z: o.z + z * k };
    }

function stairEntry(site, r = 0.98) {
      return { x: site.hatch.x + Math.cos(site.entryAngle) * r, z: site.hatch.z + Math.sin(site.entryAngle) * r };
    }

// --- Finding his way around inside (a few known open spots, avoiding plinths and the stairwell)
// (a circle whose middle is further than its radius outside the segment's box cannot touch it, so it
// is skipped without the closest-point sum: the same answer, a good deal less work per route)
let indoorBlockedBy = null;   // the circle that stopped the last line that was not clear
function indoorSegmentClear(a, b, circles) {
      const dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz || 1e-9;
      const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x), minZ = Math.min(a.z, b.z), maxZ = Math.max(a.z, b.z);
      for (let i = 0; i < circles.length; i++) {
        const c = circles[i];
        if (c.x < minX - c.r || c.x > maxX + c.r || c.z < minZ - c.r || c.z > maxZ + c.r) continue;
        const u = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / len2));
        if (!(Math.hypot(a.x + dx * u - c.x, a.z + dz * u - c.z) >= c.r - 1e-6)) { indoorBlockedBy = c; return false; }
      }
      return true;
    }

// Which circles can stand in the way of a straight line from a point, by the direction it leaves in: the
// circles sorted once into INDOOR_SECTORS slices round the point, so each line is checked against the few
// in its own slice instead of all of them (the Workshop: 681 spots, 165 circles)
const INDOOR_SECTORS = 48;
function indoorSectorOf(dx, dz) {
      const k = Math.floor((Math.atan2(dz, dx) / (Math.PI * 2) + 0.5) * INDOOR_SECTORS);
      return k >= INDOOR_SECTORS ? 0 : k;
    }
function indoorSectors(p, circles) {
      const out = Array.from({ length: INDOOR_SECTORS }, () => []);
      for (const c of circles) {
        const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz);
        if (d <= c.r * 1.0001 + 1e-6) { out.forEach(s => s.push(c)); continue; }
        const mid = (Math.atan2(dz, dx) / (Math.PI * 2) + 0.5) * INDOOR_SECTORS;
        const half = Math.asin(c.r / d) / (Math.PI * 2) * INDOOR_SECTORS + 1e-3;
        for (let k = Math.floor(mid - half); k <= Math.floor(mid + half); k++) out[((k % INDOOR_SECTORS) + INDOOR_SECTORS) % INDOOR_SECTORS].push(c);
      }
      return out;
    }

// What was found out about the lines between a building's own spots, kept while its spots and what stands
// there are the same: 0 not looked at yet, 1 clear, n + 2 stopped by obstacle n. Walking out of the Workshop
// looks for a way to four doors in one go, up to four times each (107-257 ms); all but the first find it here.
const INDOOR_SEEN_KEEP = 6, INDOOR_SEEN_MAX = 1200;   // (tables kept; no table for more spots than this)
let indoorSeenTables = [];
function indoorSeenTable(nodes, obstacles, room) {
      if (nodes.length > INDOOR_SEEN_MAX) return null;
      let t = indoorSeenTables.find(q => q.room === room && q.nodes.length === nodes.length * 2 && q.obs.length === obstacles.length * 3
        && nodes.every((n, i) => q.nodes[i * 2] === n.x && q.nodes[i * 2 + 1] === n.z)
        && obstacles.every((c, i) => q.obs[i * 3] === c.x && q.obs[i * 3 + 1] === c.z && q.obs[i * 3 + 2] === c.r));
      if (t) indoorSeenTables.splice(indoorSeenTables.indexOf(t), 1);
      else t = { room, nodes: nodes.flatMap(n => [n.x, n.z]), obs: obstacles.flatMap(c => [c.x, c.z, c.r]), seen: new Uint16Array(nodes.length * nodes.length) };
      indoorSeenTables.push(t);
      if (indoorSeenTables.length > INDOOR_SEEN_KEEP) indoorSeenTables.shift();
      return t;
    }

// The circles are the things themselves; his route keeps his body clear of them too (he is about
// 0.8 wide), with a little room to spare where the aisles allow it. Tried with the most room first;
// an aisle narrower than that still gets him through with less, never straight through a machine.
// (site.bodyRoom: extra room in the site's own units, for a building modelled small)
const INDOOR_BODY_ROOM = [0.55, 0.42, 0.25, 0];
function routeInside(site, a, b) {
      return routeInsideOrNull(site, a, b) || [b];
    }
// The same, but null when there is no clear way at all (the Workshop then says so instead of walking
// straight through what is in the way)
function routeInsideOrNull(site, a, b) {
      const k = siteScale(site) || 1;
      for (const bare of [false, true]) for (const room of site.bodyRoom || INDOOR_BODY_ROOM.map(r => r / k)) {
        const route = routeInsideWith(site, a, b, room, false, bare);
        if (route) return route;
      }
      return null;
    }
// (bare: only round the circles the building gives itself, when what else is drawn there, js/solid.js, leaves no way by its
// squares: between a bench and a chair he turns sideways. The last check still keeps him out of all of it)

// The search itself, in steps: it may be left after any spot it has settled (a first search over the Workshop's spots takes
// 50-76 ms). routeInsideWith runs it in one go; with `steps` it hands the search over instead, for routeInsideOverFrames.
function routeInsideWith(site, a, b, room, steps = false, bare = false) {
      const search = routeInsideSteps(site, a, b, room, bare);
      if (steps) return search;
      let r;
      do r = search.next(); while (!r.done);
      return r.value;
    }
const INDOOR_ROUTE_MS = 5;   // of a frame spent on looking for the way
async function routeInsideOverFrames(search) {
      if (!search || typeof search.next !== 'function') return search;
      for (let t0 = performance.now(), r = search.next(); ; r = search.next()) {
        if (r.done) return r.value;
        if (performance.now() - t0 >= INDOOR_ROUTE_MS) { await tripPause(16); t0 = performance.now(); }
      }
    }
function* routeInsideSteps(site, a, b, room, bare = false) {
      // (a spot he starts from or walks to inside the extra room only trims that circle back to it,
      // so the walk up to a machine still goes round the machine, not through it)
      // (a rough circle he starts in or walks into is no wall for this walk, see below: then what is drawn under it has to be, or the
      // straight line went through the airplane he was building, and he was stopped by it every time, BUG-531)
      const own = site.obstacles(), kept = own.filter(c => Math.min(Math.hypot(a.x - c.x, a.z - c.z), Math.hypot(b.x - c.x, b.z - c.z)) > c.r);
      const all = !bare && typeof solidExtras === 'function' ? own.concat(solidExtras(site, kept)) : own, trimmed = new Uint8Array(all.length);
      yield;   // (each of these by itself, so that none of them is one long moment of a frame)
      const circles = all.map((c, i) => {
        const near = Math.min(Math.hypot(a.x - c.x, a.z - c.z), Math.hypot(b.x - c.x, b.z - c.z));
        const r = near > c.r ? Math.min(c.r + room, near - 0.02) : 0;
        if (r !== c.r + room) trimmed[i] = 1;
        return { x: c.x, z: c.z, r, i };
      }).filter(c => c.r > 0);
      const cut = all.filter((c, i) => trimmed[i]).map(c => ({ x: c.x, z: c.z, r: c.r + room }));   // (the trimmed ones, whole)
      if (indoorSegmentClear(a, b, circles)) return [b];
      yield;
      const nodes = site.nodes, table = indoorSeenTable(nodes, all, room), seen = table && table.seen, N = nodes.length;
      const pts = [a, b], at = [-1, -1];   // (at: a spot's place in the table)
      yield;
      for (let i = 0; i < N; i++) {
        if (i % 32 === 31) yield;
        const n = nodes[i];
        let free = true;
        for (let j = 0; free && j < circles.length; j++) {
          const c = circles[j], dx = n.x - c.x, dz = n.z - c.z;
          free = dx > c.r || -dx > c.r || dz > c.r || -dz > c.r || Math.hypot(dx, dz) > c.r;
        }
        if (free) { pts.push(n); at.push(i); }
      }
      const M = pts.length, dist = new Float64Array(M).fill(Infinity), prev = new Int32Array(M).fill(-1);
      const X = Float64Array.from(pts, p => p.x), Z = Float64Array.from(pts, p => p.z), toB = Float64Array.from(pts, p => Math.hypot(b.x - p.x, b.z - p.z));
      const open = Int32Array.from(pts, (p, i) => i);   // (the spots not settled yet, in their order)
      let openN = M;
      dist[0] = 0;
      // (a way that would not be shorter is not checked for walls: the same route, far fewer checks;
      // the full search took 75-110 ms in one go when a Workshop walk started)
      for (;;) {
        let u = -1, w = 0;
        for (let i = 0; i < openN; i++) { const o = open[i]; if (dist[o] < Infinity && (u < 0 || dist[o] < dist[u])) u = o; }
        if (u < 0 || u === 1) break;
        yield;
        for (let i = 0; i < openN; i++) if (open[i] !== u) open[w++] = open[i];
        openN = w;
        const pu = pts[u], du = dist[u], ux = X[u], uz = Z[u], row = seen && at[u] >= 0 ? at[u] * N : -1;
        let sectors = null, lines = 0;
        for (let i = 0; i < openN; i++) {
          const v = open[i], k = row >= 0 && at[v] >= 0 ? row + at[v] : -1, known = k >= 0 ? seen[k] : 0;
          if (known > 1 && !trimmed[known - 2]) continue;
          const dx = X[v] - ux, dz = Z[v] - uz, left = dist[v] - du, d2 = dx * dx + dz * dz;
          if (d2 > left * left * (1 + 1e-9)) continue;   // (cannot be shorter)
          // (a way already longer than the best one found to b cannot be part of a shorter one)
          if (v !== 1 && du + Math.sqrt(d2) + toB[v] > dist[1] + 1e-6) continue;
          const nd = du + Math.hypot(dx, dz);
          if (!(nd < dist[v])) continue;
          if (known !== 1) {
            const p = pts[v];
            if (!sectors) { sectors = indoorSectors(pu, circles); yield; }
            else if (++lines % 24 === 0) yield;
            const clear = indoorSegmentClear(pu, p, sectors[indoorSectorOf(dx, dz)]);
            if (k >= 0) {
              // (a circle trimmed for this walk says nothing about the next one)
              const found = clear ? (cut.length && !indoorSegmentClear(pu, p, cut) ? 0 : 1) : trimmed[indoorBlockedBy.i] ? 0 : indoorBlockedBy.i + 2;
              if (found) seen[k] = seen[at[v] * N + at[u]] = found;
            }
            if (!clear) continue;
          }
          dist[v] = nd; prev[v] = u;
        }
      }
      if (prev[1] < 0) return null;
      const out = [];
      for (let i = 1; i > 0; i = prev[i]) out.unshift(pts[i]);
      return out;
    }

// --- The scripted walk, driven by the animation loop -----------------------------------------
const indoorTrip = {
  active: false, site: null, pos: null, rotY: 0, path: null, speed: INDOOR_WALK_SPEED, resolve: null,
  pose: null, crouch: 0, crouchTarget: 0, lastT: null, walkStarted: 0, cutLevel: 0, ride: null, rideTail: 0,
  rideView: null, door: null
};

// How far he walks this frame. He walks where he faces, as outdoors (js/motion.js KELO_GAIT): he slows down before a
// corner, turns, and speeds up again; a big change of direction he turns on the spot. (At full speed round a corner his
// body was still turning while the ground went by under him: a planted foot was left up to 57 cm behind and his hips
// sank up to 29 cm to reach it, live on the Workshop's floors, BUG-160.) Not where something else sets his pace or the
// way he faces: the LA streets (laGait), a thing he pushes (faceFn), or a page that does not draw his body.
const INDOOR_CORNER = { pivot: 1.2, resume: 0.35, creep: 0.1, longest: 4 };   // radians off his way: he stops above pivot until below resume (longest: s)
function indoorCornerPace(angle) { const k = Math.max(0, Math.cos(angle)); return k * k; }
function indoorPace(trip, dt, t) {
      const full = trip.speed * dt;
      if (trip.faceFn || !(dt > 0) || typeof keloAnim === 'undefined' || !Number.isFinite(keloAnim.yaw) || !(Math.abs(t - keloAnim.lastT) < 0.2) || (typeof laGait !== 'undefined' && laGait.on)) { trip.pivot = false; trip.pivotS = 0; trip.pace = trip.speed; return full; }   // (nor is he turning on the spot: the mark left from the walk before kept a held-up step waiting for ever, BUG-526)
      const G = typeof KELO_GAIT !== 'undefined' ? KELO_GAIT : { accel: 5, decel: 7 }, P = trip.path, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
      let i = 0, x = trip.pos.x, z = trip.pos.z, ang = null, d = 0, want = trip.speed;
      // the way on, and the corners he will reach before he could slow down for them
      for (; i < P.length; i++) {
        const dx = P[i].x - x, dz = P[i].z - z, h = Math.hypot(dx, dz);
        // (a flight of stairs has a pace of its own: js/kelo-ik.js)
        const F = h > 0.001 && typeof keloFlightOn === 'function' ? keloFlightOn(P, i, i ? P[i - 1] : trip.pos) : null;
        if (F) want = Math.min(want, Math.sqrt(F.v * F.v + 2 * G.decel * d));
        if (h > 0.001) {
          const a = Math.atan2(dx, dz);
          if (ang === null) {
            const off = Math.abs(wrap(a - keloAnim.yaw));
            trip.rotY = a;   // (the way he turns to, also while he stands and turns)
            if (off < INDOOR_CORNER.resume) { trip.pivot = false; trip.pivotS = 0; } else if (off > INDOOR_CORNER.pivot) trip.pivot = true;
            // (a turn that is not done after a few seconds never keeps him from walking)
            if (trip.pivot) trip.pivotS = (trip.pivotS || 0) + dt;
            want = trip.pivot && trip.pivotS < INDOOR_CORNER.longest ? 0 : Math.min(want, trip.speed * Math.max(INDOOR_CORNER.creep, indoorCornerPace(off)));
          } else {
            const c = trip.speed * indoorCornerPace(wrap(a - ang));
            want = Math.min(want, Math.sqrt(c * c + 2 * G.decel * d));
          }
          ang = a; d += h;
        }
        if (d > trip.speed * trip.speed / (2 * G.decel) + 0.05) break;
        x = P[i].x; z = P[i].z;
      }
      // (a walk that starts sets off from a stand; one that follows another in the same moment goes on at its pace)
      const last = trip.paceT !== undefined && t - trip.paceT < Math.max(0.12, dt * 1.5) ? trip.pace || 0 : 0;
      trip.pace = want > last ? Math.min(want, last + G.accel * dt) : Math.max(want, last - G.decel * dt);
      trip.paceT = t;
      return trip.pace * dt;
    }

// Called by scene.js every frame. Returns true while he is inside on a trip (scene.js then leaves
// his position alone).
function updateIndoorTrip(t) {
      const trip = indoorTrip;
      if (!trip.active || !trip.pos) return false;
      const dt = trip.lastT === null ? 0 : Math.max(0, Math.min(0.1, t - trip.lastT));   // (a slow frame counts for a tenth of a second: he doesn't hop on)
      trip.lastT = t;
      // An elevator ride moves the car and whatever rides it here, in the frame that draws them
      if (trip.ride) tripRideStep(trip.ride, performance.now(), true);
      const pos = trip.pos;
      // No walk of a trip waits for ever, whatever holds it (BUG-526): past its longest time (tripWalk) it ends, there if he is within
      // an arm's length of it, and otherwise given up, which every job knows (as for something solid in the way)
      if (!trip.path) trip.walkS = 0;
      else if ((trip.walkS = (trip.walkS || 0) + dt) * 1000 > (trip.walkMaxMs || 90000)) {
        const g = trip.path[trip.path.length - 1] || pos, off = Math.hypot(g.x - pos.x, g.z - pos.z);
        console.warn(`A walk indoors took ${Math.round(trip.walkS)} s and is ended ${off.toFixed(2)} short: ${state.moodTitle}`);
        solidTripEnd(trip, off < SOLID_NEAR_ENOUGH && Math.abs(g.y - pos.y) < 0.1);
      }
      // (getting up off a chair finishes before he walks off, js/kelo-clips.js)
      const hold = (typeof keloClipHolds === 'function' && keloClipHolds())
        // (and at a roll-up door that is still rolling up: js/workshopbuilding.js wsDoorWalkWait)
        || (trip.path && typeof wsDoorWalkWait === 'function' && wsDoorWalkWait(trip))
        // (and at a shut door's leaf in his way: it opens for him, js/workshopbuilding.js wsDoorWalkBlocked)
        || (trip.path && typeof wayTripStands === 'function' && wayTripStands(trip))   // (the way is shut: js/findaway.js)
        || (trip.path && typeof wsDoorWalkBlocked === 'function' && wsDoorWalkBlocked(trip, trip.speed * dt));
      if (trip.path && !hold) {
        let move = indoorPace(trip, dt, t);
        // A hidden tab can stall the frames: never leave a walk hanging for long (seen, he walks every step of it)
        if (typeof document !== 'undefined' && document.hidden && Date.now() - trip.walkStarted > (trip.walkMaxMs || 90000)) move = Infinity;
        while (move > 0 && trip.path.length) {
          const p = trip.path[0];
          const dx = p.x - pos.x, dz = p.z - pos.z, h = Math.hypot(dx, dz);
          if (h > 0.001) trip.rotY = Math.atan2(dx, dz);
          if (h <= move) {
            pos.x = p.x; pos.y = p.y; pos.z = p.z;
            move -= h;
            trip.path.shift();
          } else {
            pos.x += dx / h * move; pos.z += dz / h * move; pos.y += (p.y - pos.y) * (move / h);
            move = 0;
          }
        }
        if (!trip.path.length) {
          trip.path = null;
          const done = trip.resolve;
          trip.resolve = trip.reject = null;
          if (done) done();
        }
      }
      const walking = Boolean(trip.path) && !hold;
      state.isWalking = walking;
      // (rolling something on its wheels he keeps facing it, and pulling it he walks backward: js/garagehall.js hoist)
      if (trip.faceFn) trip.rotY = trip.faceFn();
      keloAnim.back = Boolean(walking && trip.faceFn && trip.back);
      keloAnim.mode = walking ? 'walk' : trip.pose ? 'other' : 'idle';
      if (!walking && trip.pose) trip.pose(t);
      trip.crouch = dampTo(trip.crouch, walking ? 0 : trip.crouchTarget, 6, dt || 1 / 60);
      state.botPos.x = pos.x;
      state.botPos.z = pos.z;
      state.botRotY = trip.rotY;
      state.botAltitudeY = pos.y;
      keloGroup.position.set(pos.x, pos.y - trip.crouch, pos.z);
      if (trip.lean) keloGroup.rotation.order = 'YXZ';
      keloGroup.rotation.set(trip.lean || 0, trip.rotY, 0);   // (lean: down on his front on a surfboard, js/lacoast.js)
      // How far below the ground floor he is (shown in the panel; never moves him by itself)
      const site = trip.site;
      const below = site ? site.group.position.y - pos.y : 0;
      state.basementDepth = below > 0.5 ? below : 0;
      if (keloDrillToolGroup) keloDrillToolGroup.visible = false;
      if (keloWeldTorchGroup) keloWeldTorchGroup.visible = false;
      return true;
    }

function tripWalk(points, speed = INDOOR_WALK_SPEED) {
      return new Promise((resolve, reject) => {
        if (!points.length) return resolve();
        indoorTrip.seated = false;
        indoorTrip.pose = null;
        indoorTrip.crouchTarget = 0;
        indoorTrip.speed = speed;
        indoorTrip.walkStarted = Date.now(); indoorTrip.walkS = 0;
        indoorTrip.pivot = false; indoorTrip.pivotS = 0;
        let dist = indoorTrip.pos ? Math.hypot(points[0].x - indoorTrip.pos.x, points[0].z - indoorTrip.pos.z) : 0;
        for (let i = 1; i < points.length; i++) dist += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
        indoorTrip.walkMaxMs = Math.max(90000, (dist / Math.max(0.5, speed || INDOOR_WALK_SPEED)) * 3000 + 60000);
        indoorTrip.path = points.map(p => ({ ...p }));
        indoorTrip.resolve = resolve;
        indoorTrip.reject = reject;   // (something solid in the way and no way round it: js/solid.js solidTripWatch)
      });
    }

const tripPause = ms => new Promise(r => setTimeout(r, ms));

// --- Elevator rides ------------------------------------------------------------------------------
// A ride is worked out in the frame that draws it (updateIndoorTrip, before he is placed): apply(e, t)
// moves the car and puts him (and a vehicle) on it, so they move together exactly, every frame. e
// eases in and out with no jolt at either end. Each frame moves the ride on by the time since the
// last one (at most TRIP_RIDE_FRAME_MS); when the frames stop (a hidden tab) a timer keeps it going.
// holdIf(t) true freezes it there (pictures).
function tripRideEase(t) {
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

function tripRide(ms, apply, holdIf = null) {
      return new Promise(resolve => {
        const now = performance.now();
        const ride = { elapsed: 0, lastNow: now, ms: Math.max(1, ms), apply, holdIf, resolve, lastFrame: now, done: false };
        if (indoorTrip.ride) tripRideStep(indoorTrip.ride, Infinity);
        indoorTrip.ride = ride;
        tripRideStep(ride, now);
        const timer = () => {
          if (ride.done) return;
          if (performance.now() - ride.lastFrame > TRIP_RIDE_STALL_MS) tripRideStep(ride, performance.now());
          if (!ride.done) setTimeout(timer, 50);
        };
        setTimeout(timer, 50);
      });
    }

function tripRideStep(ride, now, fromFrame) {
      if (ride.done) return;
      let step = Math.max(0, now - ride.lastNow);
      ride.lastNow = now;
      if (fromFrame) { ride.lastFrame = now; step = Math.min(step, TRIP_RIDE_FRAME_MS); }
      let t = Math.min(1, ride.elapsed / ride.ms);
      if (now === Infinity || !indoorTrip.active) t = 1;
      // (frozen: it waits where it is)
      else if (!(t < 1 && ride.holdIf && ride.holdIf(t))) {
        ride.elapsed += step;
        t = Math.min(1, ride.elapsed / ride.ms);
      }
      try { ride.apply(tripRideEase(t), t); } catch (e) { console.warn('elevator ride', e); }
      if (t >= 1) {
        ride.done = true;
        // (the last stretch may have been moved by the timer between frames: the next frame still
        // counts as riding, so it isn't smoothed over as a jump)
        if (indoorTrip.ride === ride) { indoorTrip.ride = null; indoorTrip.rideTail = 2; indoorTrip.rideView = null; }
        ride.resolve();
      }
    }

// Turn to face a world point
function tripFace(p) {
      indoorTrip.rotY = Math.atan2(p.x - indoorTrip.pos.x, p.z - indoorTrip.pos.z);
    }

// Reaching for something h above his feet: arms up for a high shelf, a squat for a low one. With
// `out` (how far in front of him it is, from his middle) he leans in from the hips when it is past
// what his arms reach upright, and aims his arms at it.
const REACH_HEAD = 1.05;   // (his hips to the middle of his head, units: js/kelo-body.js, looking a little down)
function reachLeanMost(room) { return Math.asin(Math.max(-0.12, Math.min(0.6, room / REACH_HEAD))); }
// How far down he has to go for his hands to come to a point at height h, out before him, leaning no further than lean
function reachCrouch(h, out, lean, ok) {
      const torso = KELO_SHOULDER.y - KELO_HIP_Y, fwd = out - torso * Math.sin(lean), aside = KELO_SHOULDER.x, dn = Math.sqrt(Math.max(0, ok * ok - fwd * fwd - aside * aside));   // (his shoulder is beside what lies before him)
      return Math.max(0, Math.min(0.56 * (KELO_THIGH + KELO_SHIN), KELO_HIP_Y + torso * Math.cos(lean) - h - dn));
    }
// How far down he can go before his knees, coming forward, are at what is before them
function reachKneeCrouch(room) { return (KELO_THIGH + KELO_SHIN) * (1 - Math.sqrt(1 - Math.max(0, Math.min(0.97, (room - 0.14) / KELO_THIGH)) ** 2)); }
function reachPose(h, out) {
      // (a low shelf: squat down, at most about half his leg length)
      // (something on the floor, 0.8 down to 0.3 above his feet: a deeper squat, and he folds further over it until his
      // arms reach. His hands stopped 29-44 cm over a drain pan, BUG-108)
      const low = KELO_SHOULDER.y * 0.5, deep = Math.max(0, Math.min(1, (0.8 - h) / 0.5));
      let crouch = h < low ? Math.min((0.45 + 0.11 * deep) * (KELO_THIGH + KELO_SHIN), low - h + 0.2 * deep) : 0;
      const reach = KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM;
      // (close to a machine's side his head may only come so far forward: he goes down on his knees to it instead of over it, BUG-467)
      const room = out > 0 && typeof oilHeadRoom === 'function' ? oilHeadRoom(h) : Infinity, most = room < Infinity ? reachLeanMost(room) : null;
      if (most !== null) { const k = oilKneesFirst(h); crouch = Math.max(crouch, k !== null ? k : Math.min(reachCrouch(h, out, most, reach * 0.9), reachKneeCrouch(oilKneeRoom()))); }   // (under a lift: js/oilchange.js OIL_UP)
      indoorTrip.crouchTarget = crouch;
      const down = KELO_SHOULDER.y - crouch - (h + 0.12);
      let arm = -Math.acos(Math.max(-1, Math.min(1, down / reach))), lean = null;
      if (out > 0) {
        const torso = KELO_SHOULDER.y - KELO_HIP_Y, ok = reach * 0.95;
        const flat = Math.sqrt(Math.max(0, ok * ok - down * down));
        lean = Math.asin(Math.max(0, Math.min(0.45, (out - flat) / torso)));
        const far = a => Math.hypot(out - torso * Math.sin(a), down - torso * (1 - Math.cos(a)));
        while (deep && lean < 0.45 + 0.6 * deep && far(lean) > ok) lean += 0.02;
        if (most !== null) lean = Math.min(lean, most);
        const fwd = out - torso * Math.sin(lean), dn = down - torso * (1 - Math.cos(lean));
        arm = -(Math.atan2(fwd, dn) + lean);
      }
      keloLeftArm.rotation.set(arm, 0, 0.12);
      keloRightArm.rotation.set(arm, 0, -0.12);
      keloLeftElbow.rotation.x = keloRightElbow.rotation.x = 0.1;
      keloLeftHand.userData.grip = keloRightHand.userData.grip = 0.15;
      keloBody.rotation.x = most !== null ? lean : lean !== null ? Math.max(lean, crouch ? 0.35 : 0) : crouch ? 0.35 : h > 1.6 ? -0.08 : 0.06;
      if (crouch) keloSquat(crouch);
      keloHead.rotation.x = Math.max(-0.5, Math.min(0.5, -(h - KELO_SHOULDER.y - 0.45) * 0.35));
    }

// --- What gets built while he is down there ---------------------------------------------------
let basementBuilt = null;   // { site, group, level }
let earthCut = null;        // { planes, materials, trench }

function disposeTree(obj) {
      obj.traverse(o => {
        if (o.userData && o.userData.sharedGeometry) return;
        if (o.geometry) o.geometry.dispose();
        if (o.material && o.material.map && !o.material.userData.keepMap) o.material.map.dispose();
      });
    }

// One lit room under the building: floor, three walls (the front is the cut-away side), ceiling
// lights, and whatever is kept on that floor
function buildBasementRoom(site, level) {
      const g = new THREE.Group();
      // The ceiling is the underside of the floor above (the building's own floor sits on y = 0)
      const fy = levelFloorY(site, level), top = level === 1 ? 0 : levelFloorY(site, level - 1) - 0.2;
      const hgt = top - fy;
      const wallMat = new THREE.MeshStandardMaterial({ color: site.roomColor, roughness: 0.85, emissive: 0x3a2c18, emissiveIntensity: 0.55 });
      const floorMat = floorMaterial(site.floorKind || 'concrete', { color: site.floorColor, fit: [site.w, site.d], at: [site.group.position.x - site.w / 2, site.group.position.z - site.d / 2], extra: { emissive: 0x24180c, emissiveIntensity: 0.5 } });
      const { w, d } = site;
      const deeper = level < site.levels();
      const slab = new THREE.Mesh(deeper ? floorWithStairwell(w, d, 0.2, site.hatch) : new THREE.BoxGeometry(w, 0.2, d), floorMat);
      if (deeper) slab.position.y = fy - 0.2; else slab.position.y = fy - 0.1;
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, 0.15), wallMat);
      back.position.set(0, fy + hgt / 2, -d / 2 - 0.075);
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.15, hgt, d), wallMat);
      left.position.set(-w / 2 - 0.075, fy + hgt / 2, 0);
      const right = left.clone();
      right.position.x = w / 2 + 0.075;
      g.add(slab, back, left, right);
      // Ceiling lights with a soft glow under each
      const lamp = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
      const glow = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending });
      const lampsX = site.key === 'museum' ? [-3.6, -1.2, 1.2, 3.6] : [-1.4, 1.4];
      lampsX.forEach(lx => {
        const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.22), lamp);
        fixture.position.set(lx, top - 0.05, -0.2);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, hgt - 0.1, 16, 1, true), glow);
        cone.position.set(lx, top - 0.05 - (hgt - 0.1) / 2, -0.2);
        g.add(fixture, cone);
      });
      const sign = makeSignMesh(site.key === 'museum' ? `LOWER GALLERY B${level}` : `BASEMENT B${level}`, { bg: '#1e293b', fg: '#fbbf24', width: 1.5, height: 0.28 });
      sign.position.set(site.key === 'museum' ? -3.0 : -1.2, fy + Math.min(2.55, hgt - 0.3), -d / 2 + 0.02);
      g.add(sign);
      if (site.key === 'museum') fillMuseumRoom(g, level, fy);
      else fillStorehouseRoom(g, level, fy);
      return g;
    }

// Racks like the ones upstairs, with that floor's share of his things on them
function fillStorehouseRoom(g, level, fy) {
      const shift = fy - levelFloorY(basementSite('storehouse'), 0);
      const wood = new THREE.MeshStandardMaterial({ color: 0xc8955a, roughness: 0.8, emissive: 0x2a1a0a, emissiveIntensity: 0.4 });
      const plankGeo = new THREE.BoxGeometry(SHELF_SLOT + 0.01, 0.06, 0.5);
      shelfSlots.forEach(slot => {
        const plank = new THREE.Mesh(plankGeo, wood);
        plank.position.set(slot.x, slot.y + shift - 0.04, slot.z);
        plank.rotation.y = slot.rotY;
        plank.userData.sharedGeometry = true;
        g.add(plank);
      });
      // (an upright at each end of the rack, just outside its end bays)
      [-1, 1].map(sx => [sx * (STORE_RACK_LEN / 2 + 0.04), STOREHOUSE_RACK_Z]).forEach(([x, z]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.0, 0.07), wood);
        post.position.set(x, fy + 1.0, z);
        g.add(post);
      });
      // Each copy in its own slot on this floor (a copy he has taken out leaves its slot empty)
      const per = shelfSlots.length;
      storedItems().filter(it => Math.floor(it.slot / per) === level).forEach(item => {
        const holder = shelfHolderFor(item.name, shelfSlots[item.slot % per]);
        holder.userData.slotIndex = item.slot % per;
        holder.userData.storeLevel = level;
        holder.position.y += shift;
        g.add(holder);
      });
    }

// A lower gallery: the same plinths and frames as upstairs, with that floor's pieces
function fillMuseumRoom(g, level, fy) {
      const shift = fy - 0.56;
      const marble = new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.55, emissive: 0x2a2418, emissiveIntensity: 0.4 });
      const per = MUSEUM_PLINTHS.length || 8, perWall = MUSEUM_FRAMES.length || 8;
      MUSEUM_PLINTHS.forEach(p => {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.9), marble);
        plinth.position.set(p.x, fy + 0.4, p.z);
        g.add(plinth);
      });
      allMuseumSculptures().slice(level * per, (level + 1) * per).forEach((c, i) => {
        g.add(museumSculptureHolder(c, MUSEUM_PLINTHS[i], shift));
      });
      allMuseumPaintings().slice(level * perWall, (level + 1) * perWall).forEach((m, i) => {
        if (typeof paintMuralCanvas !== 'function') return;
        const slot = MUSEUM_FRAMES[i];
        const frame = buildMuseumFrame(m);
        frame.position.set(slot.x, slot.y + shift, slot.z);
        frame.rotation.y = slot.rotY;
        g.add(frame);
      });
    }

function museumSculptureHolder(c, slot, shift = 0) {
      const holder = new THREE.Group();
      if (typeof buildCreationGroup === 'function') holder.add(fitInside(buildCreationGroup(c), 1.25));
      holder.position.set(slot.x, slot.y + shift, slot.z);
      holder.userData.itemName = c.title;
      return holder;
    }

// A round glass elevator car (built in its own group so it can ride up and down) and the guide
// rails down the shaft to the deepest floor he needs
function buildElevator(site, level) {
      const shaft = new THREE.Group();
      const h = site.hatch;
      const steel = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.3 });
      const depth = level * BASEMENT_LEVEL_DEPTH + 3.2;
      [0.3, 0.3 + Math.PI].forEach(a => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, depth, 0.06), steel);
        rail.position.set(h.x + Math.cos(a) * (ELEVATOR_CAR_R + 0.06), site.floorY - level * BASEMENT_LEVEL_DEPTH + depth / 2, h.z + Math.sin(a) * (ELEVATOR_CAR_R + 0.06));
        shaft.add(rail);
      });
      const car = new THREE.Group();
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(ELEVATOR_CAR_R, ELEVATOR_CAR_R, 0.08, 28), surfaceMaterial('steel', 0x9aa4b2));
      floor.position.y = -0.04;
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(ELEVATOR_CAR_R, ELEVATOR_CAR_R, 0.06, 28), steel);
      roof.position.y = 3.05;
      // Glass all round except the doorway facing where he steps in
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(ELEVATOR_CAR_R - 0.02, ELEVATOR_CAR_R - 0.02, 3.0, 28, 1, true, site.entryAngle + 0.55, Math.PI * 2 - 1.1),
        new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.22, metalness: 0.1, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
      glass.position.y = 1.5;
      glass.rotation.y = -Math.PI / 2;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.16), new THREE.MeshStandardMaterial({ color: 0x1f2937, emissive: 0xf59e0b, emissiveIntensity: 0.35 }));
      panel.position.set(Math.cos(site.entryAngle + 0.75) * (ELEVATOR_CAR_R - 0.08), 1.35, Math.sin(site.entryAngle + 0.75) * (ELEVATOR_CAR_R - 0.08));
      const light = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20), new THREE.MeshBasicMaterial({ color: 0xfff1c9 }));
      light.rotation.x = Math.PI / 2;
      light.position.y = 3.01;
      car.add(floor, roof, glass, panel, light);
      car.position.set(h.x, site.floorY, h.z);
      shaft.add(car);
      shaft.userData.car = car;
      return shaft;
    }

// Ride the elevator from one floor to another: he steps in, the car glides there with him, he steps out
async function elevatorRide(site, fromLevel, toLevel) {
      const car = basementBuilt && basementBuilt.elevator ? basementBuilt.elevator.userData.car : null;
      const h = site.hatch;
      const y0 = levelFloorY(site, fromLevel), y1 = levelFloorY(site, toLevel);
      // Step into the middle of the car and look out through the glass at the cutaway (not at the
      // call panel beside the doorway)
      await tripWalk([siteToWorld(site, h.x, h.z, y0)]);
      tripFace(siteToWorld(site, h.x, h.z + 4, y0));
      await tripPause(350);
      // The view settles on him in the car before it moves (at most a couple of seconds)
      for (let i = 0; i < 40 && !tripCamSettled(); i++) await tripPause(50);
      const base = site.group.position.y, k = siteScale(site);
      const ms = Math.max(ELEVATOR_MIN_MS, Math.abs(y1 - y0) * k / ELEVATOR_SPEED * 1000);
      // (what the trip camera trails behind, basementCameraUpdate)
      const view = { from: base + y0 * k, to: base + y1 * k, t: 0 };
      // (the car's floor top is at its group's y, so he stands exactly on it)
      await tripRide(ms, (e, t) => {
        const y = y0 + (y1 - y0) * e;
        if (car) car.position.y = y;
        if (indoorTrip.pos) indoorTrip.pos.y = base + y * k;
        view.t = t;
        indoorTrip.rideView = view;
      });
      await tripPause(300);
    }

function buildBasements(site, level) {
      clearBasements();
      const group = new THREE.Group();
      const elevator = buildElevator(site, level);
      group.add(elevator);
      for (let l = 1; l <= level; l++) group.add(buildBasementRoom(site, l));
      site.group.add(group);
      site.group.traverse(o => { if (o.userData && o.userData.stairwellDark) o.visible = false; });
      basementBuilt = { site, group, level, elevator };
    }

function clearBasements() {
      if (!basementBuilt) return;
      const { site, group } = basementBuilt;
      site.group.remove(group);
      disposeTree(group);
      site.group.traverse(o => { if (o.userData && o.userData.stairwellDark) o.visible = true; });
      basementBuilt = null;
    }

// --- The cutaway: the earth in front of and under the building is cut out (the ground's own
// materials get clipping planes) and the cut faces show the layers of soil and rock
function earthClipMaterials() {
      const mats = new Set();
      if (typeof terrainGroundMesh !== 'undefined' && terrainGroundMesh) mats.add(terrainGroundMesh.material);
      scene.children.forEach(o => {
        const p = o.isMesh && o.geometry && o.geometry.parameters;
        if (p && p.width >= 300) mats.add(o.material);   // the outer lands and the sea
      });
      return [...mats];
    }

// The ground's shaders for being cut open, made before it is (nothing is cut yet: js/shaderwarm.js)
async function earthCutReady() {
      if (earthCut) return;   // (every later cut only moves the planes)
      const planes = [0, 1, 2, 3, 4].map(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e6)), mats = new Set(earthClipMaterials()), was = renderer.localClippingEnabled;
      const ground = scene.children.concat(terrainGroundMesh || []).filter(o => o.isMesh && mats.has(o.material));
      renderer.localClippingEnabled = true;
      const ready = shaderWarmTurned(ground, m => !m.clippingPlanes, m => { m.clippingPlanes = planes; m.clipIntersection = true; }, m => { m.clippingPlanes = null; m.clipIntersection = false; }, true);
      renderer.localClippingEnabled = was;
      await ready;
    }

// Where the ground is cut open: a pit open in front of the building, flat-floored for cutFlat (where the camera
// goes), then a steep bank back up to the ground
function earthCutBox(site, level) {
      const o = site.group.position, k = siteScale(site);
      return {
        minX: o.x - site.w * k / 2 - 0.45, maxX: o.x + site.w * k / 2 + 0.45,
        backZ: o.z - site.d * k / 2 - 0.4, frontZ: o.z + site.d * k / 2 + site.cutFlat,
        bottom: o.y + levelFloorY(site, level) * k - 0.45, s: 2.0
      };
    }

// The soil faces made before the cut opens, a few ms a frame, and their shader (in one go they held a frame for 75 ms)
const TRENCH_SLICE_MS = 4;
const trenchReady = { key: '', mesh: null };
function trenchKey(cut) { return [cut.minX, cut.maxX, cut.backZ, cut.frontZ, cut.bottom, cut.s].join(); }
async function earthTrenchReady(site, level) {
      const cut = earthCutBox(site, level), steps = trenchSteps(cut);
      let r = null;
      do {
        const t0 = performance.now();
        do r = steps.next(); while (!r.done && performance.now() - t0 < TRENCH_SLICE_MS);
        if (!r.done) await shaderWarmPause();
      } while (!r.done);
      if (trenchReady.mesh) disposeTree(trenchReady.mesh);
      Object.assign(trenchReady, { key: trenchKey(cut), mesh: r.value });
      await shaderWarmModel(r.value);
    }

function setEarthCut(site, level) {
      if (!earthCut && (!site || !level)) return;
      if (!earthCut) {
        renderer.localClippingEnabled = true;
        earthCut = { planes: [0, 1, 2, 3, 4].map(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e6)), trench: null, materials: [] };
      }
      const planes = earthCut.planes;
      if (earthCut.trench) {
        scene.remove(earthCut.trench);
        disposeTree(earthCut.trench);
        earthCut.trench = null;
      }
      (earthCut.hidden || []).forEach(m => { m.visible = true; });
      earthCut.hidden = [];
      if (!site || !level) {
        planes[0].set(new THREE.Vector3(-1, 0, 0), 1e6);   // an empty cut: nothing is clipped
        indoorTrip.cutLevel = 0;
        return;
      }
      earthCut.materials = earthClipMaterials();
      earthCut.materials.forEach(m => {
        if (m.clippingPlanes !== planes) { m.clippingPlanes = planes; m.clipIntersection = true; m.needsUpdate = true; }
      });
      const cut = earthCutBox(site, level), { minX, maxX, backZ, frontZ, bottom, s } = cut;
      planes[0].set(new THREE.Vector3(-1, 0, 0), minX);
      planes[1].set(new THREE.Vector3(1, 0, 0), -maxX);
      planes[2].set(new THREE.Vector3(0, 0, -1), backZ);
      planes[3].set(new THREE.Vector3(0, -1, 0), bottom);
      const n = Math.hypot(1, s);
      planes[4].set(new THREE.Vector3(0, -1 / n, s / n), (bottom - s * frontZ) / n);
      earthCut.trench = trenchReady.key === trenchKey(cut) ? trenchReady.mesh : buildTrench(cut);
      trenchReady.key = ''; trenchReady.mesh = null;
      scene.add(earthCut.trench);
      // Small things standing on the ground that was cut away (flowers, rocks) are hidden meanwhile
      earthCut.hidden = [];
      const lower = z => Math.max(bottom, bottom + s * (z - frontZ));
      const p = new THREE.Vector3();
      scene.traverse(m => {
        if (!m.isMesh || !m.visible || m === earthCut.trench) return;
        for (let a = m; a; a = a.parent) if (a === site.group || a === keloGroup) return;
        if (perfBallOf(m).radius > 4) return;
        m.getWorldPosition(p);
        if (p.x < minX || p.x > maxX || p.z < backZ || p.y < bottom - 1) return;
        if (lower(p.z) < getIslandGroundHeight(p.x, p.z) - 0.05) { m.visible = false; earthCut.hidden.push(m); }
      });
      indoorTrip.cutLevel = level;
      indoorTrip.cutBottom = bottom;
    }

// The soil faces of the cut, coloured by depth: dark topsoil, clay, sand and gravel, then rock
function buildTrench(cut) {
      const steps = trenchSteps(cut);
      let r;
      do r = steps.next(); while (!r.done);
      return r.value;
    }
// The same a column at a time. (each height is asked for once: a column's rows are all over the same spot)
function* trenchSteps(cut) {
      const { minX, maxX, backZ, frontZ, bottom, s } = cut;
      const heights = new Map();
      const ground = (x, z) => {
        let row = heights.get(x);
        if (!row) heights.set(x, row = new Map());
        let y = row.get(z);
        if (y === undefined) row.set(z, y = getIslandGroundHeight(x, z) + 0.02);
        return y;
      };
      const lower = z => Math.max(bottom, bottom + s * (z - frontZ));
      const zs = [];
      for (let z = backZ; z < frontZ + 40; z += 0.4) {
        zs.push(z);
        if (lower(z) > Math.max(ground(minX, z), ground(maxX, z), ground((minX + maxX) / 2, z)) + 0.3) break;
        yield;
      }
      const xs = [];
      for (let x = minX; x < maxX; x += 0.5) xs.push(x);
      xs.push(maxX);
      const positions = [], colors = [], index = [];
      const soil = [[0, 0x4a2f17], [0.45, 0x6b4423], [1.6, 0x8a6a45], [3.2, 0x7d7464], [5.5, 0x5b5f66]];
      const col = new THREE.Color(), colB = new THREE.Color();
      const colourAt = depth => {
        let i = 0;
        while (i < soil.length - 1 && depth > soil[i + 1][0]) i++;
        const [d0, c0] = soil[i], [d1, c1] = soil[Math.min(soil.length - 1, i + 1)];
        const k = d1 > d0 ? Math.max(0, Math.min(1, (depth - d0) / (d1 - d0))) : 0;
        return col.setHex(c0).lerp(colB.setHex(c1), k);
      };
      // A grid face: rows go from fn(i, 0) to fn(i, 1), split so the colour bands show
      const face = function* (cols, fn) {
        const rows = 8, start = positions.length / 3;
        for (let i = 0; i < cols; i++) {
          for (let j = 0; j <= rows; j++) {
            const p = fn(i, j / rows);
            positions.push(p.x, p.y, p.z);
            const c = colourAt(Math.max(0, ground(p.x, p.z) - p.y) + Math.sin(p.x * 3.1 + p.z * 2.3) * 0.08);
            colors.push(c.r, c.g, c.b);
          }
          yield;
        }
        for (let i = 0; i < cols - 1; i++) {
          for (let j = 0; j < rows; j++) {
            const a = start + i * (rows + 1) + j, b = a + rows + 1;
            index.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      };
      const vert = (x, z, k) => { const lo = lower(z), hi = Math.max(lo, ground(x, z)); return { x, z, y: lo + (hi - lo) * k }; };
      yield* face(zs.length, (i, k) => vert(minX, zs[i], k));
      yield* face(zs.length, (i, k) => vert(maxX, zs[i], k));
      yield* face(xs.length, (i, k) => vert(xs[i], backZ, k));
      // The floor of the cut, across from side to side
      yield* face(zs.length, (i, k) => { const x = minX + (maxX - minX) * k, z = zs[i]; return { x, z, y: Math.min(lower(z), ground(x, z)) }; });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setIndex(index);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      mesh.userData.basementTrench = true;
      return mesh;
    }

// --- The camera: while he is inside and the camera is following him, it moves round to look in
// (and down into the cutaway), then goes back to where it was. A free view (Explore) that was on
// him when the trip began gets the same while he is down a basement (it can't be seen from up on
// the ground), until someone moves the view themselves. Views the viewer picked for somewhere else
// (Bird's-eye, Valley, House, Cafes, the Storehouse view), his eyes and a Workshop visit stay theirs.
const tripCam = { on: false, offset: null, releaseUntil: 0, lastMs: 0, lastF: null, lastAim: 0, err: Infinity, userAt: 0, tripDoor: null, tripAt: 0, watching: false };

// Does the trip camera place the camera this frame? (js/explore.js steps aside when it does)
function basementCamClaims() {
      const claims = tripCamClaimsNow();
      // (another view took over: the trip camera isn't on any more)
      if (!claims) tripCam.on = false;
      return claims;
    }

function tripCamClaimsNow() {
      const mode = state.cameraMode, trip = indoorTrip;
      if (trip.active && trip.site && tripCam.tripDoor !== trip.door) {
        // A new trip: was the view on him (or near the building) as it began?
        tripCam.tripDoor = trip.door;
        tripCam.tripAt = Date.now();
        const o = trip.site.group.position;
        tripCam.watching = mode === 'follow' || Math.hypot(controls.target.x - o.x, controls.target.z - o.z) < 40;
      }
      const own = trip.active || tripCam.on || Date.now() < tripCam.releaseUntil;
      // (following him on a floor above ground: over his shoulder like anywhere else, js/followcam.js)
      if (mode === 'follow' && typeof fcamViewOn === 'function' && fcamViewOn() && !(trip.active && trip.cutLevel > 0)) return false;
      if (mode === 'follow') return own;
      if (mode === 'eyes' || mode === 'visit' || mode === 'bird' || CAMERA_PRESET_VIEWS[mode]) return false;
      if (!tripCam.watching || tripCam.userAt >= tripCam.tripAt) return false;
      if (typeof exploreCam !== 'undefined' && exploreCam.fly && !exploreCam.fly.follow) return false;
      return (trip.active && trip.cutLevel > 0) || tripCam.on || Date.now() < tripCam.releaseUntil;
    }

// Has the trip camera come to rest on him (or isn't it moving the camera at all)?
function tripCamSettled() {
      return !tripCam.on || tripCam.err < 0.6 || performance.now() - tripCam.lastMs > 500;
    }

function basementCameraUpdate() {
      const own = basementCameraOwn();
      // (handing the view back: Explore/Follow carries on from where the camera is, not from where it left it,
      // which jumped the view up to 15 u)
      if (tripCam.owned && !own && typeof exploreCam !== 'undefined') exploreCam.driving = false;
      tripCam.owned = own;
      return own;
    }
function basementCameraOwn() {
      if (!keloGroup || !basementCamClaims()) { tripCam.on = false; tripCam.lastF = null; return false; }
      // Eased by time, so it moves at the same pace however fast the frames come
      const now = performance.now();
      const dt = tripCam.lastMs ? Math.min(0.5, (now - tripCam.lastMs) / 1000) : 1 / 60;
      tripCam.lastMs = now;
      const ease = rate => 1 - Math.exp(-rate * dt);
      const trip = indoorTrip;
      if (trip.active && trip.site) {
        if (!tripCam.on) { tripCam.on = true; tripCam.offset = camera.position.clone().sub(controls.target); }
        // In the Workshop the view is on him (his hands and the work), with the spring arm (js/explore.js
        // exploreArm) keeping the lens in front of the walls, decks, machines and pillars between: the eased
        // lens is kept apart (tripCam.want) and the arm draws the shown one in from it
        const arm = !trip.cutLevel && trip.site.key === 'workshop' && typeof exploreArm === 'function';
        if (arm && !tripCam.want) { tripCam.want = camera.position.clone(); tripCam.arm = {}; }
        if (!arm) tripCam.want = null;
        const W = arm ? tripCam.want : camera.position;
        const o = trip.site.group.position, k = keloGroup.position;
        // The height the view goes by: his feet, except on an elevator ride, where it trails behind
        // the car (worked out from the ride itself, so it is smooth at any frame rate) and he is seen
        // riding down (or up) the picture before the view follows him and settles as the car stops
        const root = trip.pos ? trip.pos.y : k.y;
        let f = root;
        const rv = trip.rideView;
        if (trip.ride && rv) {
          const lag = rv.from + (rv.to - rv.from) * tripRideEase(Math.max(0, (rv.t - 0.22) / 0.78));
          const far = trip.cutLevel ? trip.site.d * siteScale(trip.site) / 2 + trip.site.cutFlat * 0.9 : 8;
          const most = Math.min(2.6, far * 0.22);
          f = root + Math.max(-most, Math.min(most, lag - root));
        }
        // (the view tips part of the way after him, so he stays well inside the picture)
        const aim = f + (root - f) * 0.3;
        let target, pos;
        if (trip.cutLevel) {
          // Down in the pit in front of the building, looking straight into the cut-open floors
          const site = trip.site, sk = siteScale(site);
          target = new THREE.Vector3(k.x * 0.5 + o.x * 0.5, aim + 1.3, o.z);
          pos = new THREE.Vector3(o.x + site.w * sk * 0.08, Math.max(f + 2.0, trip.cutBottom + 1.4), o.z + site.d * sk / 2 + site.cutFlat * 0.9);
        } else {
          const dist = trip.site.camDist * (trip.site.key === 'storehouse' ? siteScale(trip.site) * 0.8 : 1);
          const ao = trip.site.key === 'storehouse' && typeof asrsActiveOrder !== 'undefined' && asrsActiveOrder && asrsActiveOrder.worldPos ? asrsActiveOrder.worldPos : null;
          if (arm) {
            target = new THREE.Vector3(k.x, aim + 1.2, k.z);
          } else if (ao) {
            target = new THREE.Vector3(k.x * 0.55 + o.x * 0.20 + ao.x * 0.25, aim + 1.1, k.z * 0.55 + o.z * 0.20 + ao.z * 0.25);
          } else {
            target = new THREE.Vector3(k.x * 0.6 + o.x * 0.4, aim + 1.2, k.z * 0.6 + o.z * 0.4);
          }
          pos = target.clone().add(new THREE.Vector3(dist * 0.16, dist * 0.7, dist));
        }
        // Riding an elevator: the view's height moves with f in the same frame (no swing that
        // catches up after); only the rest is eased
        if ((trip.ride || trip.rideTail > 0) && tripCam.lastF !== null) {
          W.y += f - tripCam.lastF;
          controls.target.y += aim - tripCam.lastAim;
        }
        tripCam.lastF = f;
        tripCam.lastAim = aim;
        controls.target.lerp(target, ease(4));
        W.lerp(pos, ease(2.2));
        tripCam.err = W.distanceTo(pos);
        if (arm) { tripCam.arm = tripCam.arm || {}; tripCam.arm.held = Boolean(trip.ride || trip.rideTail > 0); tripCamArm(W, dt); }
        return true;
      }
      tripCam.lastF = null;
      tripCam.err = Infinity;
      if (tripCam.on) { tripCam.on = false; tripCam.releaseUntil = Date.now() + 2500; }
      if (Date.now() < tripCam.releaseUntil && tripCam.offset) {
        const target = new THREE.Vector3(keloGroup.position.x, keloGroup.position.y + KELO_CHEST_Y, keloGroup.position.z);
        // (going back out through the Workshop's door: still in front of its walls)
        // (and until its lens is back where it would be without it: no jump as it is let go of)
        const arm = typeof exploreArmHere === 'function' && (exploreArmHere(target.x, target.z) || Boolean(tripCam.want && tripCam.arm && !tripCam.arm.settled));
        if (arm && !tripCam.want) { tripCam.want = camera.position.clone(); tripCam.arm = {}; }
        const W = arm ? tripCam.want : camera.position;
        controls.target.lerp(target, ease(4));
        W.lerp(target.clone().add(tripCam.offset), ease(2.5));
        if (arm) { if (tripCam.arm) tripCam.arm.held = false; tripCamArm(W, dt); }
        return true;
      }
      tripCam.want = null;
      return false;
    }

// The trip camera's lens drawn in by the spring arm from where it eases to (W), and the orbit controls'
// least distance following it (they would push it straight back out, into the wall)
function tripCamArm(W, dt) {
      exploreArm(tripCam.arm || (tripCam.arm = {}), controls.target, W, dt, camera.position);
      const least = typeof exploreCam !== 'undefined' && exploreCam.orbitMin !== undefined ? exploreCam.orbitMin : 4;
      controls.minDistance = Math.min(least, camera.position.distanceTo(controls.target) * 0.98);
    }

// Where he is saved while on a trip into the Storehouse or the Museum: at its door (the trip itself
// isn't saved), so a reload never finds him sunk into a floor or down a basement
function indoorTripSaveSpot() {
      const T = indoorTrip, S = T.active && !state.riding ? T.site : null;
      if (T.active && T.door) return { x: T.door.x, z: T.door.z };
      // (the Workshop, the north building and the garage hall: saved on a floor of theirs he stood in the walls after a
      // reload, and his next walk outdoors put him out through them, 3 m in one frame)
      if (!S || !S.outside || !S.group) return null;
      const at = siteToWorld(S, S.outside.x, S.outside.z, 0);
      return { x: at.x, z: at.z };
    }

// --- Moving a thing between his hands and its place ------------------------------------------
const _handsWorldL = new THREE.Vector3(), _handsWorldR = new THREE.Vector3(), _handsWorldOut = new THREE.Vector3();
function handsWorldPosition(out = _handsWorldOut) {
      if (!keloGroup) return out.set(state.botPos.x, (state.botAltitudeY || 0) + 1.1, state.botPos.z);
      keloGroup.updateMatrixWorld(true);
      if (!keloLeftHand || !keloRightHand) return keloGroup.getWorldPosition(out).setY(out.y + 1.1);
      // halfway between his palms (or weighted toward his active right hand for one-handed work)
      keloPalmLocal(keloLeftHand, _handsWorldL);
      keloPalmLocal(keloRightHand, _handsWorldR);
      const oneHand = typeof keloClip !== 'undefined' && keloClip.hand === 'r';
      if (oneHand) out.copy(_handsWorldL).lerp(_handsWorldR, 0.75);
      else out.copy(_handsWorldL).add(_handsWorldR).multiplyScalar(0.5);
      return keloGroup.localToWorld(out);
    }

// Fly an object (already in the building's group) from one local position to another over ms,
// growing or shrinking from scale0 to scale1
async function flyObject(obj, from, to, scale0, scale1, ms = 650) {
      const ran = keloClock();
      for (;;) {
        const k = smoothstep(Math.min(1, ran() / ms));
        obj.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(Math.PI * k) * 0.12, from.z + (to.z - from.z) * k);
        obj.scale.setScalar(scale0 + (scale1 - scale0) * k);
        if (k >= 1) return;
        await tripPause(30);
      }
    }

function maxSizeOf(obj) {
      const size = new THREE.Vector3();
      new THREE.Box3().setFromObject(obj).getSize(size);
      return Math.max(size.x, size.y, size.z) || 1;
    }

// Put down what he carries at the job's slot (on the floor he is on)
async function placeJob(site, job, temps, hasNextPlace = false) {
      const shift = -job.level * BASEMENT_LEVEL_DEPTH;
      const slotW = siteToWorld(site, job.slot.x, job.slot.z, job.slot.y + shift);
      tripFace(slotW);
      indoorTrip.pose = () => reachPose(slotW.y - indoorTrip.pos.y);
      // both hands to the slot itself (js/kelo-ik.js)
      const reachFn = () => slotW;
      if (typeof setKeloReach === 'function') setKeloReach(reachFn);
      await tripPause(750);
      const landed = job.landing ? job.landing() : null;
      // He sets it on the slot itself: his hands open there and it stays (js/kelo-handoff.js); the
      // stand-in for the slot takes over from what he carried, on the same spot
      const parent = basementBuilt && job.level > 0 ? basementBuilt.group : site.group;
      const to = { x: job.slot.x, y: job.slot.y + shift, z: job.slot.z };
      const carriedSize = typeof carriedObject !== 'undefined' && carriedObject ? maxSizeOf(carriedObject) : null;
      let swapped = null;
      if (typeof setCarriedObject === 'function') {
        setCarriedObject(null, 0, { to: slotW, real: !landed, placed: ghost => { swapped = ghost; } });
        if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      }
      if (landed) {
        parent.add(landed);
        const finalSize = maxSizeOf(landed), own = landed.scale.x;
        landed.position.set(to.x, to.y, to.z);
        if (swapped) { if (swapped.parent) swapped.parent.remove(swapped); disposeTree(swapped); }
        // (the stand-in starts the size of what he carried and settles to its own, on the spot)
        const s0 = own * (carriedSize ? carriedSize / finalSize : 1), ran = keloClock();
        for (let k = 0; k < 1;) {
          k = smoothstep(Math.min(1, ran() / 300));
          landed.scale.setScalar(s0 + (own - s0) * k);
          if (k < 1) await tripPause(30);
        }
        if (parent === site.group) temps.push(landed);
      }
      job.done = true;
      if (typeof clearKeloReach === 'function') clearKeloReach(reachFn);
      // The real thing takes over from the stand-in once it is on the books
      if (job.onPlaced && job.onPlaced() && landed && landed.parent === site.group) {
        site.group.remove(landed);
        disposeTree(landed);
        temps.splice(temps.indexOf(landed), 1);
      }
      if (!hasNextPlace) await tripPause(400);
      indoorTrip.pose = null;
    }

// Take a thing from its slot into his hands
async function takeJob(site, job) {
      const shift = -job.level * BASEMENT_LEVEL_DEPTH;
      const slotW = siteToWorld(site, job.slot.x, job.slot.z, job.slot.y + shift);
      tripFace(slotW);
      indoorTrip.pose = () => reachPose(slotW.y - indoorTrip.pos.y);
      // both hands to the slot itself (js/kelo-ik.js)
      const reachFn = () => slotW;
      if (typeof setKeloReach === 'function') setKeloReach(reachFn);
      await tripPause(750);
      let real = null;
      site.group.traverse(o => { if (!real && o.visible && job.match && job.match(o)) real = o; });
      // He picks it off its slot: what he carries starts where it stands, his hands close on it there
      // and it comes away with them (js/kelo-handoff.js)
      if (job.carried && typeof setCarriedObject === 'function') {
        setCarriedObject(job.carried(), 0, { from: real || slotW });
        if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      } else if (real) real.visible = false;
      job.done = true;
      indoorTrip.pose = null;
      if (typeof clearKeloReach === 'function') clearKeloReach(reachFn);
      await tripPause(300);
    }

// Build a transit item holder whose origin sits at its bottom, scaled to match what Kelo carries
function asrsTransitModel(site, builder) {
      if (!builder) return null;
      const obj = builder();
      if (typeof lifeSize === 'function') lifeSize(obj, obj.userData.realSize ? Infinity : 1.4);   // (as large as he holds it next: a 1.2 m auger came along the belt as 0.88 m)
      // (a long tool stands on the belt the way he carries it: he faces it from the belt's end, js/longtools.js)
      const stood = typeof keloLongUpright === 'function' && keloLongKind(obj) ? keloLongUpright(obj) : null;
      if (stood) obj.quaternion.setFromEuler(new THREE.Euler(0, Math.PI, 0)).multiply(stood.q);
      obj.scale.divideScalar(siteScale(site));
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      const holder = new THREE.Group();
      if (!box.isEmpty()) obj.position.y -= box.min.y;
      if (stood) { obj.position.x += stood.x / siteScale(site); obj.position.z += stood.z / siteScale(site); }   // (its handle over the spot)
      holder.add(obj);
      const parent = typeof asrsTransitGroup !== 'undefined' && asrsTransitGroup ? asrsTransitGroup : site.group;
      parent.add(holder);
      return holder;
    }

// How he stands at the belt's end: bent to where his hands go, low for what lies on it, hardly at all for what stands on it as high as his chest. Bent to the
// belt for all of them, his head was up to 15 cm in a sack of fertilizer, planks and a shovel
const ASRS_TALL = 1.5;   // (units over his floor)
const ASRS_EDGE = 0.08;   // (the building's own units: past the pad's middle, short of the belt's end)
function asrsSlim(b, name) { return !b.isEmpty() && b.max.y - b.min.y > 1 && /shovel|spade|\brake\b|\bhoe\b|\baxe\b|pick ?axe|broom|fork|\blute\b|maul|sledge/i.test(name || ''); }
function asrsBeltPose(at, obj, slim = false) {
      const b = obj && new THREE.Box3().setFromObject(obj), h = at.y - indoorTrip.pos.y, tall = b && !b.isEmpty() ? b.max.y - b.min.y : 0;
      // (what stands up on it, a vase, a watering can: by its middle, down on his knees with his back nearly straight. Folded over it his head was 11 to 17 cm in it)
      // (out to where it lies: a ball came to his hand over the last 13 cm)
      const pose = () => { const out = Math.max(0.45, Math.min(0.95, Math.hypot(at.x - indoorTrip.pos.x, at.z - indoorTrip.pos.z))); if (h + tall > ASRS_TALL) reachPose(Math.min(1.45, h + Math.max(0.25, 0.45 * tall)), slim ? out + 0.1 : out - 0.15); else { const up = tall > 0.3 ? h + 0.45 * tall : h; reachPose(up, out); if (up > h) keloBody.rotation.x = Math.min(keloBody.rotation.x, 0.15); const k = reachCrouch(up, out, keloBody.rotation.x, 0.9 * (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM)); if (k > indoorTrip.crouchTarget) { indoorTrip.crouchTarget = k; keloSquat(indoorTrip.crouch); } } };   // (down as far as his hands need: a ball on the belt was 12 cm below them)
      pose.leans = true; return pose;
    }

// Animate a value from a to b over ms using smoothstep easing
async function asrsAnimate(ms, fn) {
      const ran = keloClock();
      for (;;) {
        const t = Math.min(1, ran() / ms);
        fn(smoothstep(t), t);
        if (t >= 1) return;
        await tripPause(25);
      }
    }

let asrsActiveOrder = null;
function setAsrsActiveOrder(mode, itemName, bayCode, phase, worldPos) {
      asrsActiveOrder = mode ? { mode, itemName: String(itemName || 'item'), bayCode: bayCode || '', phase, worldPos: worldPos || null } : null;
      if (typeof eyeCamRenderHud === 'function' && typeof state !== 'undefined' && state.cameraMode === 'eyes') eyeCamRenderHud(true);
    }

// AS/RS retrieval: walk to kiosk, look up item, walk to pickup pad while stacker crane / vault lift
// retrieves item onto the motorized conveyor belt, passes through RFID scanner, and arrives at pickup
async function asrsTakeJob(site, job, cur) {
      const L = STOREHOUSE_LIFT_LOCAL, C = STOREHOUSE_CONVEYOR_LOCAL, K = STOREHOUSE_KIOSK_LOCAL;
      const atFloor = p => siteToWorld(site, p.x, p.z, site.floorY);
      const kioskStand = site.kioskStand || { x: K.x, z: K.z + 0.56 };
      const pickupStand = site.pickupStand || { x: C.x, z: C.intakeZ + 0.50 };
      const itemLabel = job.itemName || (job.what || 'item').replace(/^(an?|the)\s+/i, '');
      const bay = job.bayCode || '';
      if (job.onStart) job.onStart();

      // 1. Walk to the digital lookup kiosk and check in
      await tripWalk(routeInside(site, cur, kioskStand).map(atFloor));
      cur = kioskStand;
      const kioskW = siteToWorld(site, K.x, K.z + 0.06, K.screenY);
      tripFace(kioskW);
      indoorTrip.pose = () => reachPose(kioskW.y - indoorTrip.pos.y, 0.42);
      const kioskReach = () => kioskW;
      if (typeof setKeloReach === 'function') setKeloReach(kioskReach);
      if (typeof setStorehouseKioskStatus === 'function') setStorehouseKioskStatus(itemLabel, 'lookup', bay);
      if (typeof setStorehouseConveyorLed === 'function') setStorehouseConveyorLed('lookup');
      setAsrsActiveOrder('take', itemLabel, bay, 'lookup', kioskW);
      tripMood(`Ordering ${itemLabel} on AS/RS${bay ? ` (${bay})` : ''}`, `Looking up ${itemLabel} on the terminal${bay ? ` — ${bay}` : ''}...`);
      await tripPause(650);
      if (typeof clearKeloReach === 'function') clearKeloReach(kioskReach);
      indoorTrip.pose = null;

      // 2. Walk to pickupStand while stacker crane (level 0) or vault lift (level > 0) feeds the conveyor belt
      // (two in one order: each comes along the belt by itself, standing the way he then takes them both, js/jobtools.js jobBundle)
      const only = second => () => { const o = job.carried(); o.children.forEach(c => { if (Boolean(c.userData.rider) !== second) c.visible = false; }); return o; };
      const itemObj = asrsTransitModel(site, job.also ? only(false) : job.carried), itemObj2 = job.also ? asrsTransitModel(site, only(true)) : null;
      const deckTop = 0.025;
      const shuttleZ = typeof STOREHOUSE_SHUTTLE_Z !== 'undefined' ? STOREHOUSE_SHUTTLE_Z : L.z - 0.34;
      const pickupW = siteToWorld(site, C.x, C.intakeZ, C.y + deckTop);
      // (what stands tall and slim, a shovel, an axe, comes on to the belt's very edge: in its middle it was 15 cm beyond his arms and jumped the rest of the way)
      let edgeOf = null; const edge = () => { if (edgeOf === null) { const b = itemObj && new THREE.Box3().setFromObject(itemObj); edgeOf = b && asrsSlim(b, itemLabel) ? ASRS_EDGE : 0; Object.assign(pickupW, siteToWorld(site, C.x, C.intakeZ + edgeOf, C.y + deckTop)); } return edgeOf; };
      const lift = order => (order.level || 0) > 0 || !order.slot;
      const ready = (order, obj, label) => {
        if (lift(order)) {
          if (typeof storehouseLiftPlatform !== 'undefined' && storehouseLiftPlatform) storehouseLiftPlatform.position.y = -1.6;
          if (obj) obj.position.set(L.x, -1.6 + deckTop, L.z);
          setAsrsActiveOrder('take', label, order.bayCode || '', 'retrieving', siteToWorld(site, L.x, L.z, C.y));
        } else {
          if (typeof setStorehouseShuttlePose === 'function') setStorehouseShuttlePose(C.x, C.y);
          if (obj) obj.position.set(order.slot.x, order.slot.y + 0.04, order.slot.z);
          setAsrsActiveOrder('take', label, order.bayCode || '', 'retrieving', siteToWorld(site, order.slot.x, order.slot.z, order.slot.y));
        }
        tripMood(`Retrieving ${label}${order.bayCode ? ` from ${order.bayCode}` : ''}...`);
      };
      const feed = async (order, obj, label) => {
        if (lift(order)) {
          await asrsAnimate(1000, k => {
            const y = -1.6 + (C.y - -1.6) * k;
            if (typeof storehouseLiftPlatform !== 'undefined' && storehouseLiftPlatform) storehouseLiftPlatform.position.y = y;
            if (obj) obj.position.set(L.x, y + deckTop, L.z);
            if (asrsActiveOrder) asrsActiveOrder.worldPos = siteToWorld(site, L.x, L.z, Math.max(0.2, y + deckTop));
          });
        } else {
          // Stacker crane glides from center to target bay (x, y), picks item, returns to conveyor feed
          const sx = order.slot.x, sy = order.slot.y;
          await asrsAnimate(550, k => {
            const x = C.x + (sx - C.x) * k;
            const y = C.y + (sy - C.y) * k;
            if (typeof setStorehouseShuttlePose === 'function') setStorehouseShuttlePose(x, y);
            if (asrsActiveOrder) asrsActiveOrder.worldPos = siteToWorld(site, x, shuttleZ, y);
          });
          await asrsAnimate(600, k => {
            const x = sx + (C.x - sx) * k;
            const y = sy + (C.y - sy) * k;
            const z = order.slot.z + (shuttleZ - order.slot.z) * Math.min(1, k * 2.5);
            if (typeof setStorehouseShuttlePose === 'function') setStorehouseShuttlePose(x, y);
            if (obj) obj.position.set(x, y + deckTop, z);
            if (asrsActiveOrder) asrsActiveOrder.worldPos = siteToWorld(site, x, z, y + deckTop);
          });
          await asrsAnimate(240, k => {
            const z = shuttleZ + (L.z - shuttleZ) * k;
            if (obj) obj.position.set(C.x, C.y + deckTop, z);
            if (asrsActiveOrder) asrsActiveOrder.worldPos = siteToWorld(site, C.x, z, C.y + deckTop);
          });
        }
        // Conveyor belt runs forward, passing item through the RFID scanner arch
        setAsrsActiveOrder('take', label, order.bayCode || '', 'conveyor', siteToWorld(site, C.x, L.z, C.y + deckTop));
        tripMood(`${label} arriving on conveyor belt${order.bayCode ? ` (${order.bayCode})` : ''}`);
        await asrsAnimate(850, k => {
          const z = L.z + (C.intakeZ + (obj === itemObj ? edge() : 0) - L.z) * k;
          if (obj) obj.position.set(C.x, C.y + deckTop, z);
          if (asrsActiveOrder) asrsActiveOrder.worldPos = siteToWorld(site, C.x, z, C.y + deckTop);
          if (typeof animateStorehouseBelt === 'function') animateStorehouseBelt(1, 0.025);
          if (typeof setStorehouseScanLaser === 'function') setStorehouseScanLaser(Math.abs(z - (C.scanZ || 0.28)) < 0.22, 'lookup');
        });
        if (typeof setStorehouseScanLaser === 'function') setStorehouseScanLaser(false);
      };
      ready(job, itemObj, itemLabel);
      if (itemObj2) { if (lift(job.also)) itemObj2.visible = false; else itemObj2.position.set(job.also.slot.x, job.also.slot.y + 0.04, job.also.slot.z); }

      const walkPromise = tripWalk(routeInside(site, cur, pickupStand).map(atFloor));
      const machinePromise = (async () => {
        await feed(job, itemObj, itemLabel);
        if (!itemObj2) return;
        const label2 = job.also.itemName.replace(/^(an?|the)\s+/i, '');
        if (lift(job.also) && lift(job)) await asrsAnimate(700, k => { if (typeof storehouseLiftPlatform !== 'undefined' && storehouseLiftPlatform) storehouseLiftPlatform.position.y = C.y + (-1.6 - C.y) * k; });
        ready(job.also, itemObj2, label2);
        itemObj2.visible = true;
        await feed(job.also, itemObj2, label2);
      })();
      await Promise.all([walkPromise, machinePromise]);
      cur = pickupStand;

      // 3. Pick up the item smoothly from the conveyor pickup pad
      setAsrsActiveOrder('take', itemLabel, bay, 'arrived', pickupW);
      tripMood(`${itemLabel} arrived at pickup!`, `${itemLabel} arrived on the conveyor!`);
      tripFace(pickupW);
      indoorTrip.pose = asrsBeltPose(pickupW, itemObj, edge() > 0);
      const pickupReach = () => pickupW;
      if (typeof setKeloReach === 'function') setKeloReach(pickupReach);
      await tripPause(300);
      if (job.carried && typeof setCarriedObject === 'function') {
        // (from here his hands go to the thing itself, js/kelo-handoff.js: held at the belt's middle too, they pulled a long handle askew, and it whipped straight when they let go)
        if (typeof clearKeloReach === 'function') clearKeloReach(pickupReach);
        setCarriedObject(job.carried(), 0, { from: itemObj || pickupW });
        if (itemObj2) itemObj2.visible = false;
        if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      }
      if (itemObj) {
        if (itemObj.parent) itemObj.parent.remove(itemObj);
        disposeTree(itemObj);
      }
      if (itemObj2) {
        if (itemObj2.parent) itemObj2.parent.remove(itemObj2);
        disposeTree(itemObj2);
      }
      job.done = true;
      indoorTrip.pose = null;
      if (typeof clearKeloReach === 'function') clearKeloReach(pickupReach);
      setAsrsActiveOrder(null);
      if (typeof setStorehouseKioskStatus === 'function') setStorehouseKioskStatus('AS/RS READY', 'idle');
      if (typeof setStorehouseConveyorLed === 'function') setStorehouseConveyorLed('idle');
      await tripPause(250);
      // (a rake or a shovel, lifted clear of the belt, comes down again before he turns: a step to the side of the
      // belt, still facing that way, or its top goes through the roof beam and the door's edge on his way out, BUG-123)
      if (typeof carriedObject !== 'undefined' && carriedObject && typeof keloLongKind === 'function' && keloLongKind(carriedObject)) {
        const ry = indoorTrip.rotY, off = { x: pickupStand.x - ASRS_STEP_ASIDE, z: pickupStand.z };
        indoorTrip.faceFn = () => ry;
        try {
          await tripWalk([atFloor(off)]);
          cur = off;
          for (let i = 0; i < 30 && indoorTrip.active && keloLong.ground > 0.08; i++) await tripPause(50);
        } finally { indoorTrip.faceFn = null; }
      }
      return cur;
    }
const ASRS_STEP_ASIDE = 0.95;      // units

// AS/RS storage: check in at kiosk, place item on conveyor intake, scan through RFID arch,
// carry along belt to stacker crane (level 0) or vault lift (level > 0), and slot into storage
async function asrsPlaceJob(site, job, cur, checkedIn) {
      const L = STOREHOUSE_LIFT_LOCAL, C = STOREHOUSE_CONVEYOR_LOCAL, K = STOREHOUSE_KIOSK_LOCAL;
      const atFloor = p => siteToWorld(site, p.x, p.z, site.floorY);
      const kioskStand = site.kioskStand || { x: K.x, z: K.z + 0.56 };
      const pickupStand = site.pickupStand || { x: C.x, z: C.intakeZ + 0.50 };
      const shuttleZ = typeof STOREHOUSE_SHUTTLE_Z !== 'undefined' ? STOREHOUSE_SHUTTLE_Z : L.z - 0.34;
      const itemLabel = (job.what || 'item').replace(/^(an?|the)\s+/i, '');
      const bay = job.bayCode || '';

      if (!checkedIn) {
        await tripWalk(routeInside(site, cur, kioskStand).map(atFloor));
        cur = kioskStand;
        const kioskW = siteToWorld(site, K.x, K.z + 0.06, K.screenY);
        tripFace(kioskW);
        const kioskReach = () => kioskW;
        // (with something in his hands the terminal reads its tag: letting go of a long tool to tap swung it 22 cm in a frame)
        if (!carriedObject) {
          indoorTrip.pose = () => reachPose(kioskW.y - indoorTrip.pos.y, 0.42);
          if (typeof setKeloReach === 'function') setKeloReach(kioskReach);
        }
        if (typeof setStorehouseKioskStatus === 'function') setStorehouseKioskStatus(itemLabel, 'place', bay);
        if (typeof setStorehouseConveyorLed === 'function') setStorehouseConveyorLed('place');
        setAsrsActiveOrder('place', itemLabel, bay, 'checkin', kioskW);
        tripMood(`Checking in ${itemLabel} for storage${bay ? ` (${bay})` : ''}`, `Logging ${itemLabel} into the AS/RS terminal...`);
        await tripPause(550);
        if (typeof clearKeloReach === 'function') clearKeloReach(kioskReach);
        indoorTrip.pose = null;
      }

      if (Math.hypot(cur.x - pickupStand.x, cur.z - pickupStand.z) > 0.05) {
        await tripWalk(routeInside(site, cur, pickupStand).map(atFloor));
        cur = pickupStand;
      }

      if (typeof setStorehouseKioskStatus === 'function') setStorehouseKioskStatus(itemLabel, 'place', bay);
      if (typeof setStorehouseConveyorLed === 'function') setStorehouseConveyorLed('place');

      const deckTop = 0.025;
      if (typeof storehouseLiftPlatform !== 'undefined' && storehouseLiftPlatform) storehouseLiftPlatform.position.y = C.y;
      if (typeof setStorehouseShuttlePose === 'function') setStorehouseShuttlePose(C.x, C.y);
      const intakeW = siteToWorld(site, C.x, C.intakeZ, C.y + deckTop);
      setAsrsActiveOrder('place', itemLabel, bay, 'intake', intakeW);
      const onBelt = job.waiting ? site.asrsWaiting : null;
      site.asrsWaiting = null;
      if (!onBelt) tripMood(`Placing ${itemLabel} on intake conveyor${bay ? ` -> ${bay}` : ''}`);
      tripFace(intakeW);
      let transitObj = onBelt;
      if (!onBelt) {
      indoorTrip.pose = asrsBeltPose(intakeW, carriedObject);
      const intakeReach = () => intakeW;
      // (what he holds between his hands goes down with them, js/kelo-handoff.js: they do not leave it for the belt ahead of it)
      if (typeof setKeloReach === 'function' && !carriedObject) setKeloReach(intakeReach);
      await tripPause(450);

      const only = second => () => { const o = job.also(); o.children.forEach(c => { if (Boolean(c.userData.rider) !== second) c.visible = false; }); return o; };
      transitObj = asrsTransitModel(site, job.also ? only(false) : job.carry);
      const second = job.also ? asrsTransitModel(site, only(true)) : null;
      if (second) { second.position.set(C.x, C.y + deckTop, C.intakeZ); second.visible = false; }
      if (transitObj) {
        transitObj.position.set(C.x, C.y + deckTop, C.intakeZ);
        transitObj.visible = false;
      }
      if (typeof setCarriedObject === 'function') {
        setCarriedObject(null, 0, {
          to: intakeW,
          real: true
        });
        if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      }
      if (transitObj) transitObj.visible = true;
      if (second) { second.visible = true; site.asrsWaiting = second; }
      if (typeof clearKeloReach === 'function') clearKeloReach(intakeReach);
      indoorTrip.pose = null;
      }

      // Belt runs in reverse through the RFID scanner arch to the AS/RS transfer node
      setAsrsActiveOrder('place', itemLabel, bay, 'conveyor', intakeW);
      tripMood(`Scanning & routing ${itemLabel} on conveyor${bay ? ` (${bay})` : ''}`);
      await asrsAnimate(800, k => {
        const z = C.intakeZ + (L.z - C.intakeZ) * k;
        if (transitObj) transitObj.position.set(C.x, C.y + deckTop, z);
        if (asrsActiveOrder) asrsActiveOrder.worldPos = siteToWorld(site, C.x, z, C.y + deckTop);
        if (typeof animateStorehouseBelt === 'function') animateStorehouseBelt(-1, 0.025);
        if (typeof setStorehouseScanLaser === 'function') setStorehouseScanLaser(Math.abs(z - (C.scanZ || 0.28)) < 0.22, 'place');
      });
      if (typeof setStorehouseScanLaser === 'function') setStorehouseScanLaser(false);

      const useLift = (job.level || 0) > 0 || !job.slot;
      setAsrsActiveOrder('place', itemLabel, bay, 'storing', siteToWorld(site, L.x, L.z, C.y + deckTop));
      if (useLift) {
        await asrsAnimate(880, k => {
          const y = C.y + (-1.6 - C.y) * k;
          if (typeof storehouseLiftPlatform !== 'undefined' && storehouseLiftPlatform) storehouseLiftPlatform.position.y = y;
          if (transitObj) transitObj.position.set(L.x, y + deckTop, L.z);
          if (asrsActiveOrder) asrsActiveOrder.worldPos = siteToWorld(site, L.x, L.z, Math.max(0.2, y + deckTop));
        });
      } else {
        // Stacker crane picks item from conveyor end and slots it into the high-bay rack
        const sx = job.slot.x, sy = job.slot.y;
        await asrsAnimate(220, k => {
          const z = L.z + (shuttleZ - L.z) * k;
          if (transitObj) transitObj.position.set(C.x, C.y + deckTop, z);
          if (asrsActiveOrder) asrsActiveOrder.worldPos = siteToWorld(site, C.x, z, C.y + deckTop);
        });
        await asrsAnimate(620, k => {
          const x = C.x + (sx - C.x) * k;
          const y = C.y + (sy - C.y) * k;
          const z = shuttleZ + (job.slot.z - shuttleZ) * Math.max(0, (k - 0.65) / 0.35);
          if (typeof setStorehouseShuttlePose === 'function') setStorehouseShuttlePose(x, y);
          if (transitObj) transitObj.position.set(x, y + deckTop, z);
          if (asrsActiveOrder) asrsActiveOrder.worldPos = siteToWorld(site, x, z, y + deckTop);
        });
      }
      if (transitObj) {
        if (transitObj.parent) transitObj.parent.remove(transitObj);
        disposeTree(transitObj);
      }
      if (typeof setStorehouseKioskStatus === 'function') setStorehouseKioskStatus(itemLabel, 'stored', bay);
      setAsrsActiveOrder('place', itemLabel, bay, 'stored', null);
      tripMood(`Stored ${itemLabel}${bay ? ` in ${bay}` : ''}`);
      if (job.onPlaced) job.onPlaced();
      job.done = true;
      await tripPause(250);
      setAsrsActiveOrder(null);
      if (typeof storehouseLiftPlatform !== 'undefined' && storehouseLiftPlatform) storehouseLiftPlatform.position.y = C.y;
      if (typeof setStorehouseShuttlePose === 'function') setStorehouseShuttlePose(C.x, C.y);
      return cur;
    }

// What he said at a step ends with it: "Bevel rubbing" stood on the card through the sanding and all the way down in the lift. It is left there long enough to be read
const TRIP_SAID_MS = 8000;
let tripSaid = null;   // { text, at, title }
function tripSaidOver(S) { if (tripSaid !== S) return; tripSaid = null; if (state.speechBubble === S.text) { state.speechBubble = ''; if (typeof renderAllUI === 'function') renderAllUI(); } }
// (1 of 4, 2 of 4: one and the same step, its words stay till the last of them)
const tripSameStep = (a, b) => a.replace(/\d+/g, '#') === b.replace(/\d+/g, '#');
function tripMood(title, speech) {
      state.moodTitle = String(title).slice(0, 80);
      if (speech) { state.speechBubble = speech; tripSaid = { text: speech, at: Date.now(), title: state.moodTitle }; } else if (tripSaid && !tripSaid.ends && !tripSameStep(tripSaid.title, state.moodTitle)) {
        const S = tripSaid, t = setTimeout(() => tripSaidOver(S), Math.max(0, S.at + TRIP_SAID_MS - Date.now())); S.ends = true; if (t && t.unref) t.unref();
      }
      if (typeof renderAllUI === 'function') renderAllUI();
    }

// --- The trip itself ---------------------------------------------------------------------------
// jobs: [{ mode: 'place' | 'take' | 'look' | 'bookkeeping', level, slot, stand, what, carry,
//          landing, onPlaced, match, carried }]. One trip at a time; a second one waits its turn.
let indoorQueue = Promise.resolve();

function goIndoors(siteKey, jobs) {
      const run = indoorQueue.then(() => runIndoorTrip(siteKey, jobs));
      indoorQueue = run.catch(() => {});
      return run;
    }

// Does anything that was skipped (he never got there, or something went wrong), so his
// belongings still end up where they belong
function finishSkippedJobs(jobs) {
      jobs.forEach(job => {
        if (job.done || job.stays && job.stays()) return;   // (stays: he comes back to it, js/storehouse.js putAwayItems)
        job.done = true;
        if (job.onPlaced) job.onPlaced();
        if ((job.mode === 'take' || job.mode === 'asrs-take') && job.carried && typeof setCarriedObject === 'function') setCarriedObject(job.carried());
      });
    }

// A roof in cutawayRoofMeshes is a mesh, or a Blender model's roof node (a group: js/storehouse.js,
// house.js, museum.js onPart): every mesh under it fades. Before, the group had no material and the
// Storehouse trip threw at its door (live, 2026-12-15), so nothing he carried was put away.
function indoorRoofOpacity(r, a) {
      if (!r || typeof r.traverse !== 'function') return;
      r.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => { if (m) m.opacity = a; }); });
    }

async function runIndoorTrip(siteKey, jobs) {
      const site = basementSite(siteKey);
      const walked = jobs.filter(j => j.mode !== 'bookkeeping');
      if (!site || !walked.length || !keloGroup) { finishSkippedJobs(jobs); return false; }
      // First the ordinary walk to the door
      const outside = siteToWorld(site, site.outside.x, site.outside.z, 0);
      outside.y = getIslandGroundHeight(outside.x, outside.z);
      state.targetPos = { x: outside.x, z: outside.z };
      const far = Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z);
      await waitForArrival(Math.min(150000, 15000 + far * 1500));
      if (Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z) <= 1.6 && typeof snowGearOffFirst === 'function') await snowGearOffFirst();
      if (Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z) > 1.6 || state.riding) {
        // He never made it to the door, so he doesn't go in (and nothing happens underground)
        finishSkippedJobs(jobs);
        return false;
      }
      const roofs = typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes.filter(r => r.parent === site.group) : [];
      const temps = [];
      const atFloor = (p, level) => siteToWorld(site, p.x, p.z, levelFloorY(site, level));
      // (where he is inside: the way out below needs it too, however the trip ends)
      const hub = site.walkIn[site.walkIn.length - 1];
      let cur = { x: hub.x, z: hub.z }, level = 0;
      try {
        Object.assign(indoorTrip, {
          active: true, site, pos: { x: state.botPos.x, y: getIslandGroundHeight(state.botPos.x, state.botPos.z), z: state.botPos.z },
          rotY: state.botRotY, path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null, door: { x: outside.x, z: outside.z }
        });
        // (the viewer's roof setting, js/look.js: On keeps the roof solid while he is inside; Auto/Off hide it there)
        if (!(typeof lookRoof !== 'undefined' && lookRoof.mode === 'on')) roofs.forEach(r => indoorRoofOpacity(r, 0.12));
        await tripWalk([outside, ...site.walkIn.map(p => siteToWorld(site, p.x, p.z, p.y))]);
        let asrsCheckedIn = false;
        if (site.key === 'storehouse' && typeof gloveInStore === 'function') cur = await gloveInStore(site, walked, cur, false);
        const deepest = Math.max(0, ...walked.map(j => (j.mode === 'asrs-take' || j.mode === 'asrs-place' ? 0 : (j.level || 0))));
        const sorted = walked.slice().sort((a, b) => (a.mode === 'asrs-take' || a.mode === 'asrs-place' ? 0 : (a.level || 0)) - (b.mode === 'asrs-take' || b.mode === 'asrs-place' ? 0 : (b.level || 0)));
        for (let ji = 0; ji < sorted.length; ji++) {
          const job = sorted[ji];
          const isAsrs = job.mode === 'asrs-take' || job.mode === 'asrs-place';
          const want = isAsrs ? 0 : (job.level || 0);
          if ((job.mode === 'place' || job.mode === 'asrs-place') && job.carry && !job.waiting && typeof setCarriedObject === 'function' && (typeof carriedObject === 'undefined' || !carriedObject)) setCarriedObject(job.carry(), 0, { inHand: true }); // (the next thing he brought: already in his arms)
          if (want !== level) {
            const entry = stairEntry(site);
            if (!basementBuilt) {
              // Opened as he sets off for the elevator, so the view is down in the cutaway, with
              // everything drawn once already, well before the car moves (whatever he brings down
              // isn't on the books yet, so its place is still empty)
              buildBasements(site, deepest);
              // (their shaders first, over a few frames: compiling the whole scene here stood still for 1.1 s)
              if (typeof shaderWarmModel === 'function') { await shaderWarmModel(scene); await earthCutReady(); await earthTrenchReady(site, deepest); }
              setEarthCut(site, deepest);
            }
            await tripWalk(routeInside(site, cur, entry).map(p => atFloor(p, level)));
            tripMood(`Taking the elevator to ${site.key === 'museum' ? 'the lower gallery' : 'basement'} B${want}`, `${job.what || 'It'} ${job.mode === 'take' ? 'is down' : 'goes'} on B${want}. Elevator, please!`);
            await elevatorRide(site, level, want);
            await tripWalk([atFloor(entry, want)]);
            level = want;
            cur = entry;
            tripMood(`Down on B${want} of the ${site.name}`);
          }
          if (!isAsrs && job.stand) {
            await tripWalk(routeInside(site, cur, job.stand).map(p => atFloor(p, level)));
            cur = job.stand;
          }
          // (one thing going wrong never cuts the trip short: he still rides back up and walks out,
          // and finishSkippedJobs does what this one didn't)
          const hasNextPlace = sorted.slice(ji + 1).some(j => j.mode === 'place' && j.slot);
          try {
            if (job.mode === 'asrs-take') cur = await asrsTakeJob(site, job, cur);
            else if (job.mode === 'asrs-place') { cur = await asrsPlaceJob(site, job, cur, asrsCheckedIn); asrsCheckedIn = true; }
            else if (job.mode === 'place' && job.slot) await placeJob(site, job, temps, hasNextPlace);
            else if (job.mode === 'take' && job.slot) await takeJob(site, job);
            else { await tripPause(1200); job.done = true; }
          } catch (e) {
            console.warn('indoor job', e);
            indoorTrip.pose = null;
            indoorTrip.crouchTarget = 0;
            if (typeof clearKeloReach === 'function') clearKeloReach();
          }
        }
        if (level > 0) {
          const entry = stairEntry(site);
          await tripWalk(routeInside(site, cur, entry).map(p => atFloor(p, level)));
          tripMood('Riding the elevator back up');
          await tripWalk([atFloor(entry, level)]);
          await elevatorRide(site, level, 0);
          await tripWalk([atFloor(entry, 0)]);
          setEarthCut(null);
          clearBasements();
          cur = entry;
          level = 0;
        }
        if (site.key === 'storehouse' && typeof gloveInStore === 'function') cur = await gloveInStore(site, walked, cur, true);
        const back = routeInside(site, cur, hub).map(p => atFloor(p, 0));
        await tripWalk([...back, ...site.walkIn.slice().reverse().map(p => siteToWorld(site, p.x, p.z, p.y)), outside]);
        return true;
      } catch (e) {   // (something solid in the way and no way round: js/solid.js. He walks out below, and what he did not do is said so)
        if (!e || !e.solid) throw e;
        console.warn('indoor trip', e.message);
        return false;
      } finally {
        // (cut short part way on the ground floor: he still walks out by the door, never put outside at once)
        if (indoorTrip.active && indoorTrip.pos && level === 0 && Math.hypot(indoorTrip.pos.x - outside.x, indoorTrip.pos.z - outside.z) > 0.3) {
          try { await tripWalk([...routeInside(site, cur, hub).map(p => atFloor(p, 0)), ...site.walkIn.slice().reverse().map(p => siteToWorld(site, p.x, p.z, p.y)), outside]); } catch (e) { console.warn('basement trip walk out', e); }
        }
        // However the trip ended, he is back up at the door and nothing underground is left showing
        finishSkippedJobs(jobs);
        if (typeof clearKeloReach === 'function') clearKeloReach();
        if (site.key === 'storehouse') {
          if (typeof asrsTransitGroup !== 'undefined' && asrsTransitGroup) {
            while (asrsTransitGroup.children.length) {
              const ch = asrsTransitGroup.children[asrsTransitGroup.children.length - 1];
              asrsTransitGroup.remove(ch);
              disposeTree(ch);
            }
          }
          if (typeof storehouseLiftPlatform !== 'undefined' && storehouseLiftPlatform && typeof STOREHOUSE_CONVEYOR_LOCAL !== 'undefined') {
            storehouseLiftPlatform.position.y = STOREHOUSE_CONVEYOR_LOCAL.y;
          }
          if (typeof setStorehouseScanLaser === 'function') setStorehouseScanLaser(false);
          if (typeof setStorehouseShuttlePose === 'function' && typeof STOREHOUSE_CONVEYOR_LOCAL !== 'undefined') {
            setStorehouseShuttlePose(STOREHOUSE_CONVEYOR_LOCAL.x, STOREHOUSE_CONVEYOR_LOCAL.y);
          }
          setAsrsActiveOrder(null);
          if (typeof setStorehouseKioskStatus === 'function') setStorehouseKioskStatus('AS/RS READY', 'idle');
          if (typeof setStorehouseConveyorLed === 'function') setStorehouseConveyorLed('idle');
        }
        indoorTrip.path = null;
        const hold = indoorTrip.resolve;
        indoorTrip.resolve = null;
        if (hold) hold();
        indoorTrip.active = false;
        indoorTrip.site = null;
        indoorTrip.door = null;
        indoorTrip.pose = null;
        indoorTrip.crouch = 0;
        state.basementDepth = 0;
        state.botPos = { x: outside.x, z: outside.z };
        if (Number.isFinite(indoorTrip.rotY)) state.botRotY = indoorTrip.rotY;   // (facing the way he came out)
        setEarthCut(null);
        clearBasements();
        temps.forEach(t => { if (t.parent) t.parent.remove(t); disposeTree(t); });
        roofs.forEach(r => indoorRoofOpacity(r, state.roofCutaway ? 0.18 : 0.95));
      }
    }

// --- Museum errands ----------------------------------------------------------------------------
// Where a sculpture or painting with this place in its list goes, and where he stands to reach it
function museumSlotFor(kind, index) {
      if (kind === 'painting') {
        const per = MUSEUM_FRAMES.length || 8, slot = MUSEUM_FRAMES[index % per];
        return { level: Math.floor(index / per), slot, stand: { x: slot.x + Math.sin(slot.rotY) * 1.15, z: slot.z + Math.cos(slot.rotY) * 1.15 } };
      }
      const per = MUSEUM_PLINTHS.length || 8, p = MUSEUM_PLINTHS[index % per];
      return { level: Math.floor(index / per), slot: { x: p.x, y: p.y, z: p.z, rotY: 0 }, stand: { x: p.x, z: p.z + 1.0 } };
    }

// Carry a new sculpture or painting into the Museum and set it in its place (on a lower floor if
// the ones above are full). Call it before the piece is added to the Museum's lists.
async function carryIntoMuseum(kind, piece, label) {
      if (!MUSEUM_PLINTHS.length) return false;
      const index = kind === 'painting' ? allMuseumPaintings().length : allMuseumSculptures().length;
      const at = museumSlotFor(kind, index);
      const landing = () => {
        if (kind === 'painting') {
          const frame = buildMuseumFrame(piece);
          frame.position.set(at.slot.x, at.slot.y, at.slot.z);
          frame.rotation.y = at.slot.rotY;
          return frame;
        }
        return museumSculptureHolder(piece, at.slot);
      };
      const carry = kind === 'painting' ? () => { const f = buildMuseumFrame(piece); f.scale.setScalar(0.55); return f; } : null;
      tripMood(`Taking ${label} into the Museum`);
      return goIndoors('museum', [{ mode: 'place', level: at.level, slot: at.slot, stand: at.stand, what: piece.title || piece.text, carry, landing }]);
    }

// Go in and take a piece down from its plinth or wall (found by findMuseumPiece in js/takeout.js)
async function takeFromMuseum(found, carried) {
      const list = found.kind === 'sculpture' ? allMuseumSculptures() : allMuseumPaintings();
      const at = museumSlotFor(found.kind, list.indexOf(found.piece));
      const match = found.kind === 'sculpture'
        ? o => o.userData && o.userData.itemName === found.piece.title && o.children.length > 0
        : o => o.userData && o.userData.muralSeed === found.piece.seed;
      return goIndoors('museum', [{ mode: 'take', level: at.level, slot: at.slot, stand: at.stand, what: found.label, match, carried }]);
    }
