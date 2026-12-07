// Kelo-bot-1 — js/lalife.js
// What Kelo-1 does while he is in LA: he walks the sidewalks (the walking network, js/lacity.js) from
// place to place and does what each place is for (the shops, the studio, the pier...). Each place
// registers itself while LA is built (laPlace) and offers activities (LA_ACTIVITIES). Everything he
// does here is a scripted walk (indoorTrip), so he never leaves the paths, doors and floors laid out
// for him.
//
// laLife() runs from his arrival until laLifeStop() (going home). laGoTo(id) walks him to a place's door.

const LA_ACTIVITIES = [];        // { key, place, weight(W) -> number, run(W) -> Promise }
const laLifeNow = { running: false, stop: false, at: null, did: [], idleSince: 0, kuberTo: null };

// A place: { id, name, door: { x, z, y } LA-local (on the sidewalk side of its entrance), via: [] points
// from the sidewalk to the door, inside: anything the place's own code keeps }
function laPlace(W, id, name, door, via = [], extra = {}) {
      W.places = W.places || {};
      const node = laNavPlace(W, id, door, via);
      W.places[id] = { id, name, door, node, ...extra };
      return W.places[id];
    }

// Where he is now, LA-local
function laHere() {
      const p = indoorTrip.pos;
      return { x: p.x - LA_ORIGIN.x, z: p.z - LA_ORIGIN.z, y: p.y };
    }
// LA-local points to a world walk
function laWalkLocal(pts, speed) {
      return laWalk(pts.map(p => ({ x: p.x + LA_ORIGIN.x, z: p.z + LA_ORIGIN.z, y: p.y !== undefined ? p.y : LA_CURB })), speed);
    }

// Walk (or take a free Kuber) to a place's door the shortest way along the sidewalks and crossings
async function laGoTo(id, W = laWorld, opts = null) {
      if (!W || !W.places || !W.places[id]) return false;
      const here = laHere();
      const cached = laLifeNow.at && W.places[laLifeNow.at];
      const nearCached = cached && Math.hypot(cached.door.x - here.x, cached.door.z - here.z) < 6;
      const from = nearCached ? cached.node : laNavNearest(W, here.x, here.z);
      const to = W.places[id].node;
      const path = laNavPath(W, from, to);
      if (!path) return false;
      // (off the network to its first point, then along it)
      const pts = path.map(n => ({ x: n.x, z: n.z, y: n.y }));
      if (Math.hypot(pts[0].x - here.x, pts[0].z - here.z) < 0.3) pts.shift();
      let dist = 0;
      for (let i = 1; i < pts.length; i++) dist += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      const wantKuber = (opts && opts.kuber) || (laTrip.phase === 'la' && !(opts && opts.walkOnly) && dist > 110 && Math.random() < 0.42);
      if (wantKuber && typeof laKuberRide === 'function') {
        const rode = await laKuberRide(id, W);
        if (rode) { laLifeNow.at = id; return true; }
      }
      state.moodTitle = `Walking to ${W.places[id].name}`;
      await laWalkLocal(pts);
      laLifeNow.at = id;
      return true;
    }

// --- The day in LA ----------------------------------------------------------------------------------
async function laLife() {
      if (laLifeNow.running) return;
      laLifeNow.running = true;
      laLifeNow.stop = false;
      laLifeNow.kuberTo = null;
      laLifeNow.at = 'station';
      const goHomeAfter = 6 + Math.floor(Math.random() * 4);
      let done = 0;
      try {
        while (!laLifeNow.stop && laTrip.phase === 'la' && laWorld) {
          // a full day out: after a handful of things he takes the train home by himself
          if (done >= goHomeAfter && laLifeNow.autoHome !== false) {
            laLifeNow.running = false;
            state.speechBubble = 'What a day. Time to catch the train home.';
            setTimeout(() => { if (typeof laTripReturn === 'function') laTripReturn(); }, 0);
            return;
          }
          // a Kuber he was asked for while busy: now he takes it
          if (laLifeNow.kuberTo) {
            const to = laLifeNow.kuberTo;
            laLifeNow.kuberTo = null;
            if (laWorld.places && laWorld.places[to]) {
              try { await laGoTo(to, laWorld, { kuber: true }); } catch (e) { if (laTrip.abort) throw e; console.warn('LA Kuber', e); }
              if (typeof keloDiscover === 'function') keloDiscover('la', to, laWorld.places[to].name, false);
              await laWait(1500);
              continue;
            }
          }
          done++;
          const act = laPickActivity(laWorld);
          if (!act) { await laWait(3000); continue; }
          if (typeof laState === 'function') {
            laState().resume = { at: Date.now(), wantActivity: act.key, place: laLifeNow.at };
            if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
          }
          laLifeNow.did.unshift(act.key);
          if (laLifeNow.did.length > 12) laLifeNow.did.length = 12;
          try { await act.run(laWorld); } catch (e) { console.warn('LA activity', act.key, e); }
          if (laLifeNow.stop) break;
          await laWait(1500);
        }
      } finally {
        laLifeNow.running = false;
      }
    }
async function laLifeStop() {
      laLifeNow.stop = true;
      const t0 = Date.now();
      while (laLifeNow.running && Date.now() - t0 < 60000) await new Promise(r => setTimeout(r, 200));
      // back to the station's door
      if (laWorld && laTrip.phase === 'leaving-la' && laLifeNow.at !== 'station') await laGoTo('station');
    }

// Something he hasn't just done, by weight (places in LA are discovered by strolling past or visiting them)
function laPickActivity(W) {
      if (typeof window !== 'undefined' && window._laWantActivity) {
        const want = window._laWantActivity;
        window._laWantActivity = null;
        const forced = LA_ACTIVITIES.find(a => a.key === want);
        if (forced) return forced;
      }
      const hasLa = id => !id || typeof keloHasDiscovered !== 'function' || keloHasDiscovered('la', id);
      const list = LA_ACTIVITIES.map(a => ({ a, w: Math.max(0, (a.weight ? a.weight(W) : 1)) * (laLifeNow.did.slice(0, 3).includes(a.key) ? 0.1 : 1) }))
        .filter(x => x.w > 0 && (!x.a.place || (W.places && W.places[x.a.place] && hasLa(x.a.place))));
      const total = list.reduce((t, x) => t + x.w, 0);
      if (!total) return null;
      let r = Math.random() * total;
      for (const x of list) { r -= x.w; if (r <= 0) return x.a; }
      return list[list.length - 1].a;
    }

// A stroll: to a place he likes the look of (preferring undiscovered spots), and a look around
LA_ACTIVITIES.push({
  key: 'stroll',
  weight: W => {
    const ids = Object.keys((W && W.places) || {});
    const unseen = typeof keloHasDiscovered === 'function' ? ids.filter(id => !keloHasDiscovered('la', id)).length : 0;
    return unseen > 0 ? 2.2 : 1;
  },
  async run(W) {
    const ids = Object.keys(W.places || {}).filter(id => id !== laLifeNow.at);
    if (!ids.length) return;
    const unseen = typeof keloHasDiscovered === 'function' ? ids.filter(id => !keloHasDiscovered('la', id)) : [];
    const pool = unseen.length ? unseen : ids;
    const id = pool[Math.floor(Math.random() * pool.length)];
    await laGoTo(id, W);
    if (typeof keloDiscover === 'function') keloDiscover('la', id, W.places[id].name, false);
    state.speechBubble = `${W.places[id].name}!`;
    await laWait(2500);
  }
});

// The station joins the network (its street door), as soon as the streets are built
LA_BUILDERS.push(function laLifePlaces(W) {
      const st = W.station;
      const street = { x: st.street.x - LA_ORIGIN.x, z: st.street.z - LA_ORIGIN.z, y: 0 };
      laPlace(W, 'station', 'LA Station', street);
    });

// --- Kubers: free ride-share cars in LA ($0.00) ---------------------------------------------------
// A Kuber is a real-size sedan with a driver. It drives in from up the street (out of sight), pulls over to
// the kerb on his side, opens its kerb-side rear door for him, and drives him there along the streets: in its
// lane, round the corners on a curve, at city speeds with real acceleration and braking, stopping for red
// lights (going through only if it was too close to stop when they changed), for the car ahead, for a car in
// the crossing and for anyone on it. At the other end it pulls over to the kerb on that side, he gets out on
// to the sidewalk, and it drives on until it is out of sight.
// Sizes at LA_U 1.6 units a metre: 4.8 m long, 1.81 m wide, 1.45 m high, 0.15 m off the ground, 0.69 m
// wheels on a 2.875 m wheelbase; the rear door 1.0 m wide; the rear seat 0.34 m above the floor.
const LA_KUBER = {
  len: 7.68, w: 2.9, h: 2.32, clear: 0.24, floor: 0.4, wheelR: 0.552, axle: 2.3,
  vMax: 20.8,        // 13 m/s in town
  vTurn: 6.4,        // 4 m/s round a corner (about 3 m/s² sideways on its 5.5 m curve)
  accel: 4.0,        // 2.5 m/s²
  brake: 4.8,        // 3 m/s², planned stops
  brakeLight: 6.4,   // 4 m/s², the most it brakes for a light that turns red (more than that, it goes on through)
  brakeHard: 9.6,    // 6 m/s², the most it will do (someone stepping out in front)
  turnR: 8.8,        // 5.5 m corner curve
  kerbOff: 9.67,     // its middle from the street's centre line when pulled over: 0.3 m from the kerb
  seat: { x: -1.5, z: 0.62, top: 0.95 },   // the kerb-side rear seat (car frame: +x ahead, +z the kerb side)
  door: { hinge: -0.7, len: 1.6, open: 1.15 },
  reach: 160         // it comes from and drives off to a street's end at least this far away (100 m)
};
const laKuberTmpA = {}, laKuberTmpB = {}, laKuberTmpC = {}, laKuberTmpD = {};
let laKuberMats = null, laKuberSignTex = null;
function laKuberMaterials() {
      if (laKuberMats) return laKuberMats;
      const M = laMaterials();
      laKuberMats = {
        body: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25, metalness: 0.6 }),
        trim: new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.4, metalness: 0.3 }),
        glass: new THREE.MeshStandardMaterial({ color: 0x9fb7c9, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false }),
        seat: new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.8 }),
        tyre: new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.85 }),
        rim: new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.3, metalness: 0.8 }),
        head: new THREE.MeshStandardMaterial({ color: 0xfff8e6, emissive: 0xfff3c4, emissiveIntensity: 1.2 }),
        skin: new THREE.MeshStandardMaterial({ color: 0xc68e63, roughness: 0.7 }),
        shirt: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }),
        hair: new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.9 }),
        sign: new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 1.2, roughness: 0.3 }),
        steel: M.steel
      };
      return laKuberMats;
    }
// The car: its own model (a hollow cabin with seats, a driver and a rear door that opens on the kerb side).
// Each car has its own brake-light material (it lights while braking); everything else is shared.
function laKuberCar() {
      const K = LA_KUBER, Mt = laKuberMaterials(), g = new THREE.Group();
      g.name = 'la-kuber';
      const L = K.len, Wd = K.w, hw = Wd / 2, fl = K.floor, belt = 1.3, roof = K.h;
      const box = (w, h, d, mat, x, y, z, o) => laBox(g, w, h, d, mat, x, y, z, o);
      box(L - 0.5, fl - K.clear, Wd - 0.1, Mt.trim, 0, (K.clear + fl) / 2, 0);                  // underbody and floor
      box(1.94, 0.85, Wd, Mt.body, L / 2 - 0.97, fl + 0.425, 0);                                 // bonnet
      box(1.14, 0.9, Wd, Mt.body, -L / 2 + 0.57, fl + 0.45, 0);                                  // boot
      // the doors' lower panels: the left side whole, the right (kerb) side with the rear door cut out
      box(4.6, belt - fl, 0.08, Mt.body, -0.4, (fl + belt) / 2, -hw + 0.04);
      box(0.4, belt - fl, 0.08, Mt.body, -2.5, (fl + belt) / 2, hw - 0.04);   // behind the rear door
      box(1.9 - K.door.hinge, belt - fl, 0.08, Mt.body, (1.9 + K.door.hinge) / 2, (fl + belt) / 2, hw - 0.04);        // the front door
      // pillars, glass and roof
      [[1.9, 0.5], [-0.66, 0.2], [-2.62, 0.3]].forEach(([x, w]) => [-1, 1].forEach(sd => box(w, roof - belt, 0.1, Mt.trim, x, (belt + roof) / 2, sd * (hw - 0.06))));
      [-1, 1].forEach(sd => box(4.4, roof - belt - 0.1, 0.04, Mt.glass, -0.4, (belt + roof) / 2, sd * (hw - 0.05), { shadow: false }));
      box(0.06, 0.9, Wd - 0.2, Mt.glass, 2.3, belt + 0.42, 0, { rz: 0.9, shadow: false });     // windscreen
      box(0.06, 0.85, Wd - 0.2, Mt.glass, -2.95, belt + 0.4, 0, { rz: -0.85, shadow: false });  // rear window
      box(3.9, 0.1, Wd - 0.2, Mt.body, -0.45, roof - 0.05, 0);
      // seats: two in front, a bench behind (cushion top 0.95, 0.34 m above the floor)
      [-0.62, 0.62].forEach(z => { box(0.75, 0.2, 0.85, Mt.seat, 0.35, 0.85, z); box(0.15, 0.85, 0.85, Mt.seat, -0.1, 1.35, z, { rz: 0.12 }); });
      box(0.75, 0.2, Wd - 0.4, Mt.seat, K.seat.x, K.seat.top - 0.1, 0);
      box(0.15, 0.85, Wd - 0.4, Mt.seat, K.seat.x - 0.5, K.seat.top + 0.38, 0, { rz: 0.15 });
      // the driver (front left): a seated person, his hands on the wheel
      box(0.3, 0.75, 0.45, Mt.shirt, 0.2, 1.33, -0.62);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), Mt.skin); head.position.set(0.22, 1.88, -0.62); g.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), Mt.hair); hair.position.set(0.2, 1.91, -0.62); g.add(hair);
      [-0.8, -0.44].forEach(z => box(0.62, 0.1, 0.1, Mt.shirt, 0.62, 1.52, z, { rz: -0.35 }));
      box(0.55, 0.16, 0.4, Mt.trim, 0.65, 0.95, -0.62);                                          // his legs
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 18), Mt.trim); wheel.position.set(0.95, 1.55, -0.62); wheel.rotation.y = Math.PI / 2; wheel.rotation.x = 0.4; g.add(wheel);
      // lamps: headlamps, and tail lamps that brighten when it brakes
      const brakeMat = new THREE.MeshStandardMaterial({ color: 0x5a0000, emissive: 0xff0000, emissiveIntensity: 0.3, roughness: 0.3 });
      [-0.95, 0.95].forEach(z => { box(0.06, 0.2, 0.45, Mt.head, L / 2 + 0.01, fl + 0.6, z, { shadow: false }); box(0.06, 0.2, 0.45, brakeMat, -L / 2 - 0.01, fl + 0.62, z, { shadow: false }); });
      // the roof sign
      box(0.95, 0.28, 1.35, Mt.sign, -0.4, roof + 0.14, 0);
      if (!laKuberSignTex && typeof laSignTexture === 'function') laKuberSignTex = laSignTexture('KUBER · FREE', { bg: '#0f172a', fg: '#38bdf8', w: 256, h: 64, font: 'bold 34px Inter, Arial, sans-serif' });
      if (laKuberSignTex) {
        laKuberMats.signFace = laKuberMats.signFace || new THREE.MeshBasicMaterial({ map: laKuberSignTex });
        [-1, 1].forEach(sd => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.26), laKuberMats.signFace); pl.position.set(-0.4, roof + 0.14, sd * 0.68); if (sd < 0) pl.rotation.y = Math.PI; g.add(pl); });
      }
      // the rear door on the kerb side: hinged at its front edge, swings out
      const door = new THREE.Group();
      door.position.set(K.door.hinge, 0, hw - 0.04);
      laBox(door, K.door.len, belt - fl, 0.08, Mt.body, -K.door.len / 2, (fl + belt) / 2, 0);
      laBox(door, K.door.len - 0.2, roof - belt - 0.15, 0.04, Mt.glass, -K.door.len / 2, (belt + roof - 0.1) / 2, 0, { shadow: false });
      laBox(door, 0.12, 0.04, 0.06, Mt.rim, -K.door.len + 0.25, belt - 0.12, 0.06);
      g.add(door);
      // wheels (front ones steer): tyres inside the body's width
      const wheelGeo = new THREE.CylinderGeometry(K.wheelR, K.wheelR, 0.42, 18); wheelGeo.rotateX(Math.PI / 2);
      const rimGeo = new THREE.CylinderGeometry(K.wheelR * 0.62, K.wheelR * 0.62, 0.44, 12); rimGeo.rotateX(Math.PI / 2);
      const wheels = [], steer = [];
      [[1, -1], [1, 1], [-1, -1], [-1, 1]].forEach(([a, b]) => {
        const pivot = new THREE.Group(); pivot.position.set(a * K.axle, K.wheelR, b * (hw - 0.26));
        const spin = new THREE.Group(); spin.add(new THREE.Mesh(wheelGeo, Mt.tyre), new THREE.Mesh(rimGeo, Mt.rim));
        pivot.add(spin); g.add(pivot); wheels.push(spin); if (a > 0) steer.push(pivot);
      });
      g.userData.kuber = { door, wheels, steer, brakeMat, geos: [wheelGeo, rimGeo] };
      laOnLayers(g);
      return g;
    }
function laKuberDispose(car) {
      if (car.parent) car.parent.remove(car);
      const shared = new Set(car.userData.kuber.geos);
      car.traverse(o => { if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); });
      car.userData.kuber.geos.forEach(gm => gm.dispose());
      car.userData.kuber.brakeMat.dispose();
    }

// The streets as a network (built once per LA world): nodes at the crossings and the streets' ends, edges along
// the streets both ways
function laKuberNet(W) {
      if (W.kuberNet) return W.kuberNet;
      const { hs, vs, crossings = [] } = W.streets, nodes = [];
      const node = (x, z) => { let n = nodes.find(q => Math.hypot(q.x - x, q.z - z) < 0.8); if (!n) { n = { x, z, out: [] }; nodes.push(n); } return n; };
      const line = list => { for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i], l = Math.hypot(b.x - a.x, b.z - a.z); a.out.push({ to: b, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, len: l }); b.out.push({ to: a, dx: (a.x - b.x) / l, dz: (a.z - b.z) / l, len: l }); } };
      hs.forEach(st => { const row = [node(st.a, st.z), node(st.b, st.z)]; crossings.forEach(c => { if (Math.abs(c.z - st.z) < 0.8 && c.x > st.a + 0.8 && c.x < st.b - 0.8) row.push(node(c.x, st.z)); }); line([...new Set(row)].sort((p, q) => p.x - q.x)); });
      vs.forEach(st => { const col = [node(st.x, st.a), node(st.x, st.b)]; crossings.forEach(c => { if (Math.abs(c.x - st.x) < 0.8 && c.z > st.a + 0.8 && c.z < st.b - 0.8) col.push(node(st.x, c.z)); }); line([...new Set(col)].sort((p, q) => p.z - q.z)); });
      W.kuberNet = { nodes, hs, vs };
      return W.kuberNet;
    }
// The street point nearest a spot, the way a car goes there with the kerb on the spot's side, and the street's
// extent along that way
function laKuberStreetSpot(W, pt) {
      const N = laKuberNet(W);
      let best = null, bd = Infinity;
      N.hs.forEach(st => { const x = Math.max(st.a, Math.min(st.b, pt.x)), d = Math.hypot(pt.x - x, pt.z - st.z); if (d < bd) { bd = d; best = { x, z: st.z, side: Math.sign(pt.z - st.z) || 1, h: true, a: st.a, b: st.b }; } });
      N.vs.forEach(st => { const z = Math.max(st.a, Math.min(st.b, pt.z)), d = Math.hypot(pt.x - st.x, pt.z - z); if (d < bd) { bd = d; best = { x: st.x, z, side: Math.sign(pt.x - st.x) || 1, h: false, a: st.a, b: st.b }; } });
      if (!best) return null;
      // (not right at a street's end: it stops a little way along, where it can drive on)
      const at = best.h ? 'x' : 'z';
      best[at] = Math.max(best.a + 25, Math.min(best.b - 25, best[at]));
      // right of travel (dx, dz) is (-dz, dx): for the kerb to be on that side
      if (best.h) { best.dx = best.side > 0 ? 1 : -1; best.dz = 0; } else { best.dx = 0; best.dz = best.side > 0 ? -1 : 1; }
      return best;
    }
// From a spot along its street in its way to the next node, and back to the node behind
function laKuberNodeAhead(W, sp, ahead) {
      const N = laKuberNet(W), sgn = ahead ? 1 : -1;
      let best = null, bd = Infinity;
      N.nodes.forEach(n => {
        const along = ((n.x - sp.x) * sp.dx + (n.z - sp.z) * sp.dz) * sgn, off = Math.abs((n.x - sp.x) * sp.dz - (n.z - sp.z) * sp.dx);
        if (off < 0.8 && along > 0.5 && along < bd) { bd = along; best = n; }
      });
      return best;
    }
// The way from a pickup spot to a drop-off spot along the streets, never turning back on itself: a list of
// centre-line points, or null
function laKuberRoute(W, P, E) {
      // the same street, the same way, the drop-off ahead: straight there
      if (P.dx === E.dx && P.dz === E.dz && Math.abs((E.x - P.x) * P.dz - (E.z - P.z) * P.dx) < 0.8 && (E.x - P.x) * P.dx + (E.z - P.z) * P.dz > 30) return [P, E];
      const n0 = laKuberNodeAhead(W, P, true), n1 = laKuberNodeAhead(W, E, false);
      if (!n0 || !n1) return null;
      // shortest way over (node, way in) with no U-turns; a turn costs a little extra
      const key = (n, dx, dz) => n.x.toFixed(1) + ',' + n.z.toFixed(1) + ',' + dx + ',' + dz;
      const dist = new Map(), prev = new Map(), open = [];
      const start = { n: n0, dx: P.dx, dz: P.dz, d: Math.hypot(n0.x - P.x, n0.z - P.z) };
      dist.set(key(n0, P.dx, P.dz), start.d); open.push(start);
      let goal = null;
      while (open.length) {
        let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].d < open[bi].d) bi = i;
        const u = open.splice(bi, 1)[0];
        if (u.d > dist.get(key(u.n, u.dx, u.dz))) continue;
        if (u.n === n1 && !(u.dx === -E.dx && u.dz === -E.dz)) { goal = u; break; }
        u.n.out.forEach(e => {
          const dx = Math.round(e.dx), dz = Math.round(e.dz);
          if (dx === -u.dx && dz === -u.dz) return;
          const nd = u.d + e.len + (dx !== u.dx || dz !== u.dz ? 15 : 0), k = key(e.to, dx, dz);
          if (nd < (dist.has(k) ? dist.get(k) : Infinity)) { dist.set(k, nd); const st = { n: e.to, dx, dz, d: nd }; prev.set(st, u); open.push(st); }
        });
      }
      if (!goal) return null;
      const pts = [E];
      for (let st = goal; st; st = prev.get(st)) pts.unshift({ x: st.n.x, z: st.n.z });
      pts.unshift(P);
      // straight-through nodes out
      const out = [pts[0]];
      for (let i = 1; i < pts.length - 1; i++) {
        const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
        if (Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) > 0.5) out.push(b);
      }
      out.push(pts[pts.length - 1]);
      return out;
    }
// The streets' ends, each the way into its street
function laKuberEnds(W) {
      const N = laKuberNet(W), out = [];
      N.hs.forEach(st => { out.push({ x: st.a, z: st.z, dx: 1, dz: 0 }, { x: st.b, z: st.z, dx: -1, dz: 0 }); });
      N.vs.forEach(st => { out.push({ x: st.x, z: st.a, dx: 0, dz: 1 }, { x: st.x, z: st.b, dx: 0, dz: -1 }); });
      return out;
    }
// The way to a spot from a street's end (inbound), or from it to one (outbound): the shortest at least
// LA_KUBER.reach long, or the longest there is
function laKuberFar(W, spot, inbound) {
      const len = poly => { let l = 0; for (let i = 1; i < poly.length; i++) l += Math.hypot(poly[i].x - poly[i - 1].x, poly[i].z - poly[i - 1].z); return l; };
      let best = null, bl = 0;
      laKuberEnds(W).forEach(end => {
        const r = inbound ? laKuberRoute(W, end, spot) : laKuberRoute(W, spot, { ...end, dx: -end.dx, dz: -end.dz });
        if (!r) return;
        const l = len(r), better = !best || (l >= LA_KUBER.reach ? (bl < LA_KUBER.reach || l < bl) : (bl < LA_KUBER.reach && l > bl));
        if (better) { best = r; bl = l; }
      });
      return best && bl >= 20 ? best : null;
    }
// A centre-line route as the car's own path (LA-local): in the inner lane, round each corner on a curve, from
// and to the kerb where it stops. zones: the corners (slow); crossings: where it enters each one, and which way
function laKuberLane(W, poly, kerbStart, kerbEnd) {
      const K = LA_KUBER, Lin = LA_LANE_INNER, pts = [], zones = [], n = poly.length;
      const dir = i => { const a = poly[i], b = poly[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / l, z: (b.z - a.z) / l, l }; };
      const off = (p, d, o) => ({ x: p.x - d.z * o, z: p.z + d.x * o });   // o units to the right of travel
      const ease = t => t * t * (3 - 2 * t);
      // the corners' curves
      const arcs = [];
      for (let i = 1; i < n - 1; i++) {
        const d1 = dir(i - 1), d2 = dir(i), c = { x: poly[i].x - d1.z * Lin - d2.z * Lin, z: poly[i].z + d1.x * Lin + d2.x * Lin };
        const R = Math.min(K.turnR, d1.l * 0.45, d2.l * 0.45), a = { x: c.x - d1.x * R, z: c.z - d1.z * R }, b = { x: c.x + d2.x * R, z: c.z + d2.z * R }, list = [];
        for (let k = 0; k <= 10; k++) { const t = k / 10, u = 1 - t; list.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, z: u * u * a.z + 2 * u * t * c.z + t * t * b.z }); }
        arcs[i] = list;
      }
      for (let i = 0; i < n - 1; i++) {
        const d = dir(i);
        if (i === 0) {
          const lc = Math.min(30, d.l * 0.4);
          if (kerbStart) for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(off({ x: poly[0].x + d.x * lc * t, z: poly[0].z + d.z * lc * t }, d, K.kerbOff + (Lin - K.kerbOff) * ease(t))); }
          else pts.push(off(poly[0], d, Lin));
        }
        if (i < n - 2) { const s0 = pts.length; arcs[i + 1].forEach(q => pts.push(q)); zones.push({ i0: s0, i1: pts.length - 1 }); }
        else {
          const lc = Math.min(30, d.l * 0.4), e = poly[n - 1];
          if (kerbEnd) for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(off({ x: e.x - d.x * lc * (1 - t), z: e.z - d.z * lc * (1 - t) }, d, Lin + (K.kerbOff - Lin) * ease(t))); }
          else pts.push(off(e, d, Lin));
        }
      }
      const path = laMakePath(pts.map(q => ({ x: q.x, y: 0.06, z: q.z })));
      const zs = zones.map(z => ({ s0: path.pts[z.i0].s, s1: path.pts[z.i1].s }));
      // where it reaches each crossing (the front of the car at the outer edge of the zebra stripes, js/lacity.js:
      // 0.3 m to 2.3 m out from the cross street's kerb line), and the way it is going there
      const box = LA_ROAD_HALF + 2.3, cross = [];
      (W.streets.crossings || []).forEach(c => {
        for (let s = 0; s <= path.len; s += 0.5) {
          const p = laPathAt(path, s, laKuberTmpA);
          if (Math.abs(p.x - c.x) < box && Math.abs(p.z - c.z) < box) {
            if (s < 1) break;                                           // (it starts inside this one)
            const q = laPathAt(path, Math.min(path.len, s + 1), laKuberTmpB);
            cross.push({ c, s, ns: Math.abs(q.z - p.z) > Math.abs(q.x - p.x), passed: false, committed: false });
            break;
          }
        }
      });
      cross.sort((p, q) => p.s - q.s);
      // the speed it plans to drive at each metre (corners, a stop at the end, its acceleration and braking),
      // and the time it takes from each point to the end: the ETA
      const step = 1, m = Math.ceil(path.len / step) + 1, v = new Float32Array(m), t = new Float32Array(m);
      for (let i = 0; i < m; i++) { const s = i * step; v[i] = zs.some(z => s >= z.s0 && s <= z.s1) ? K.vTurn : K.vMax; }
      v[0] = 0; v[m - 1] = 0;
      for (let i = 1; i < m; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] * v[i - 1] + 2 * K.accel * step));
      for (let i = m - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * K.brake * step));
      for (let i = m - 2; i >= 0; i--) t[i] = t[i + 1] + step / Math.max(0.5, (v[i] + v[i + 1]) / 2);
      return { path, zones: zs, cross, plan: { v, t, step } };
    }

// The driver, each frame: how fast it may go now (corners ahead, the stop at the end, a red light it can still
// stop for, the car ahead, a car in the crossing or someone on it), then speed, place, steering, wheels and lamps.
// Each of those is a speed to be down to (vEnd) a distance ahead: it drives no faster than it can brake for
// them at its usual rate, and when one needs braking it brakes at the steady rate that stops it there.
function laKuberLimit(d, v, dist, vEnd, why) {
      const K = LA_KUBER, a0 = d.aReq, c0 = d.vCap;
      // (already at a stop, still moving: as hard as it can; at a slower stretch a little fast: slows at its usual rate)
      if (dist <= 0.02 && vEnd > 0) d.vCap = Math.min(d.vCap, vEnd);
      else if (dist <= 0.02 && v > 0.5) { d.aReq = Math.max(d.aReq, K.brakeHard * 2); d.vCap = 0; }
      else {
        if (v > vEnd) d.aReq = Math.max(d.aReq, (v * v - vEnd * vEnd) / (2 * Math.max(dist, 0.001)));
        d.vCap = Math.min(d.vCap, Math.sqrt(vEnd * vEnd + 2 * K.brake * Math.max(dist, 0)));
      }
      if (vEnd === 0) d.stopS = Math.min(d.stopS, d.s + Math.max(0, dist));
      if (d.aReq > a0 || d.vCap < c0) d.why = why;   // what it is slowing for (a fixed word, for the log)
    }
function laKuberDrive(W, d, dt) {
      if (d.done) return;
      d.last = performance.now();
      dt = Math.min(dt, 0.25);   // (as LA's frame clock, js/latrip.js)
      const K = LA_KUBER, path = d.route.path, s = d.s, v = d.v, T = W.traffic;
      const p = laPathAt(path, s, laKuberTmpA), q = laPathAt(path, Math.min(path.len, s + 1), laKuberTmpB);
      const hx = q.x - p.x, hz = q.z - p.z, hl = Math.hypot(hx, hz) || 1, ax = hx / hl, az = hz / hl;
      d.aReq = 0; d.vCap = K.vMax; d.stopS = path.len; d.why = '';
      const zones = d.route.zones, cross = d.route.cross;
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (s > z.s1) continue;
        if (s >= z.s0) { if (K.vTurn < d.vCap) { d.vCap = K.vTurn; d.why = 'corner'; } } else laKuberLimit(d, v, z.s0 - s, K.vTurn, 'corner');
      }
      laKuberLimit(d, v, path.len - s, 0, 'stop');
      // the next crossing
      const front = s + K.len / 2;
      d.light.on = false;
      for (let i = 0; i < cross.length; i++) {
        const c = cross[i];
        if (c.passed) continue;
        if (front > c.s + 0.5) { c.passed = true; continue; }
        // the stop line: 1 unit (0.6 m) short of the zebra
        const line = c.s - 1.0 - front, box = LA_ROAD_HALF + 0.5, zebra = LA_ROAD_HALF + 2.5;
        const red = W.signalNsGo !== undefined && c.ns !== W.signalNsGo;
        // the light turns red (or is red when it first sees it) with the car too close to stop: on through, as on amber
        if (red && !c.wasRed && line < v * v / (2 * K.brakeLight)) c.committed = true;
        if (!red) c.committed = false;
        c.wasRed = red;
        let hold = red && !c.committed;
        if (!hold && T) for (const o of T.cars) if (Math.abs(o.m.position.x - c.c.x) < box && Math.abs(o.m.position.z - c.c.z) < box) { hold = true; break; }
        if (!hold && W.crowd && W.crowd.people) for (const pp of W.crowd.people) {
          const r = pp.root.position;
          if (Math.abs(r.x - c.c.x) < zebra && Math.abs(r.z - c.c.z) < zebra && Math.abs((r.x - p.x) * az - (r.z - p.z) * ax) < 2.6) { hold = true; break; }
        }
        if (hold && line > -0.5) laKuberLimit(d, v, line, 0, red ? 'red light' : 'crossing');
        const Lt = d.light; Lt.on = true; Lt.s = c.s; Lt.red = red; Lt.hold = hold; Lt.line = line;
        break;
      }
      // the car ahead in its lane (going its way, not one crossing in front as it turns), and anyone in the road
      // just ahead
      if (T) for (const o of T.cars) {
        const dx = o.m.position.x - p.x, dz = o.m.position.z - p.z, along = dx * ax + dz * az, oy = o.m.rotation.y;
        if (Math.cos(oy) * ax - Math.sin(oy) * az > 0.5 && along > 0 && along < 45 && Math.abs(dx * az - dz * ax) < 2.2) laKuberLimit(d, v, along - K.len / 2 - o.len / 2 - 2.5, 0, 'car ahead');
      }
      if (W.crowd && W.crowd.people) for (const pp of W.crowd.people) {
        if (pp.fixed || !pp.root.visible) continue;
        const dx = pp.root.position.x - p.x, dz = pp.root.position.z - p.z, along = dx * ax + dz * az;
        if (along > 0 && along < K.len / 2 + 9 && Math.abs(dx * az - dz * ax) < 2.0) laKuberLimit(d, v, along - K.len / 2 - 1.5, 0, 'person');
      }
      let nv;
      if (d.aReq >= K.brake * 0.95) nv = Math.max(0, v - Math.min(d.aReq, K.brakeHard) * dt);
      else if (v < d.vCap) {
        // (no faster than it can still brake from, at its usual rate, where it will be next)
        nv = Math.min(d.vCap, v + K.accel * dt);
        nv = Math.max(v, Math.min(nv, Math.sqrt(Math.max(0, d.vCap * d.vCap - 2 * K.brake * (v + nv) / 2 * dt))));
      }
      else nv = Math.max(d.vCap, v - K.brake * dt);
      let ns = s + (v + nv) / 2 * dt;
      // (a stop it is braking for in the usual way ends exactly there; something too close to stop for, it
      // brakes as hard as it can and stops where it does)
      if (ns > d.stopS && d.aReq <= K.brakeHard) { ns = Math.max(s, d.stopS); nv = 0; }
      if (nv < 0.02) nv = 0;
      d.braking = nv < v - 0.05 * dt || (nv === 0 && d.vCap < 0.05);
      d.acc = (nv - v) / Math.max(dt, 1e-3);
      d.v = nv;
      d.s = Math.min(path.len, ns);
      if (d.s >= path.len - 0.05 && nv === 0) { d.s = path.len; d.done = true; }
      laKuberPose(d);
    }
// Put the car on its path at s, and him in his seat if he is in it
function laKuberPose(d) {
      const K = LA_KUBER, path = d.route.path, car = d.car, U = car.userData.kuber, O = LA_ORIGIN;
      // its middle on the path, the body along the path there (from just behind to just ahead of it)
      const p = laPathAt(path, d.s, laKuberTmpA), b = laPathAt(path, Math.max(0, d.s - 0.6), laKuberTmpD), q = laPathAt(path, Math.min(path.len, d.s + 0.6), laKuberTmpB), r = laPathAt(path, Math.min(path.len, d.s + 2.9), laKuberTmpC);
      let yaw = Math.atan2(-(q.z - b.z), q.x - b.x);
      if (Math.hypot(q.x - b.x, q.z - b.z) < 0.2) yaw = car.rotation.y;
      car.position.set(p.x + O.x, 0.06, p.z + O.z);
      d.pos.x = p.x; d.pos.z = p.z;
      car.rotation.y = yaw;
      // the front wheels point along the way ahead; the wheels turn with the road
      const yawAhead = Math.atan2(-(r.z - q.z), r.x - q.x);
      let dyaw = yawAhead - yaw; while (dyaw > Math.PI) dyaw -= 2 * Math.PI; while (dyaw < -Math.PI) dyaw += 2 * Math.PI;
      const steer = Math.max(-0.6, Math.min(0.6, Math.atan(2 * K.axle * dyaw / 1.75)));
      for (const sp of U.steer) sp.rotation.y = steer;
      const roll = (d.s - (d.lastS === undefined ? d.s : d.lastS)) / K.wheelR;
      for (const w of U.wheels) w.rotation.z -= roll;
      d.lastS = d.s;
      U.brakeMat.emissiveIntensity = d.braking ? 1.2 : 0.3;
      if (d.rider) {
        const c = Math.cos(yaw), sn = Math.sin(yaw), lx = K.seat.x, lz = K.seat.z;
        indoorTrip.pos.x = car.position.x + c * lx + sn * lz;
        indoorTrip.pos.z = car.position.z - sn * lx + c * lz;
        indoorTrip.pos.y = car.position.y + K.seat.top - (KELO_LEG_Y - KELO_THIGH_R);
        indoorTrip.rotY = yaw + Math.PI / 2;
      }
    }
// Drive a route to its end: frame by frame (W.ticks); with no frames for half a second (a hidden tab), ten
// times a second from a timer instead
function laKuberGo(W, d, route) {
      d.route = route; d.s = 0; d.v = 0; d.done = false; d.lastS = undefined;
      d.light = d.light || { on: false, s: 0, red: false, hold: false, line: 0 };
      W.kuberDrives = W.kuberDrives || [];
      if (!W.kuberDrives.includes(d)) W.kuberDrives.push(d);
      laKuberPose(d);
      return new Promise((res, rej) => {
        d.last = performance.now();
        const timer = setInterval(() => {
          if (laTrip.abort) { clearInterval(timer); rej(new Error('aborted')); return; }
          if (!d.done && performance.now() - d.last > 500) laKuberDrive(W, d, 0.1);
          if (d.done) { clearInterval(timer); res(); }
        }, 100);
      });
    }
// The way a car stands at a spot: its frame (ahead, right), for placing things beside it
function laKuberAt(car, lx, lz, y) {
      const c = Math.cos(car.rotation.y), sn = Math.sin(car.rotation.y);
      return { x: car.position.x + c * lx + sn * lz - LA_ORIGIN.x, z: car.position.z - sn * lx + c * lz - LA_ORIGIN.z, y };
    }
async function laKuberDoor(car, open) {
      const dr = car.userData.kuber.door, a0 = dr.rotation.y, a1 = open ? LA_KUBER.door.open : 0;
      await laTween(700, k => { dr.rotation.y = a0 + (a1 - a0) * (k * k * (3 - 2 * k)); });
    }
// Walk along the sidewalks (the walking network) from where he is to a spot beside the street, then to it
async function laKuberWalkTo(W, spot) {
      const here = laHere(), a = laNavNearest(W, here.x, here.z), b = laNavNearest(W, spot.x, spot.z);
      const way = a && b ? laNavPath(W, a, b) : null;
      const pts = (way || []).map(n => ({ x: n.x, z: n.z, y: n.y }));
      if (pts.length && Math.hypot(pts[0].x - here.x, pts[0].z - here.z) < 0.3) pts.shift();
      pts.push({ x: spot.x, z: spot.z, y: spot.y !== undefined ? spot.y : LA_CURB });
      await laWalkLocal(pts);
    }

async function laKuberRide(id, W = laWorld) {
      if (!W || !W.places || !W.places[id] || !laTrip.walkRoot || !W.streets) return false;
      const K = LA_KUBER, dest = W.places[id], here = laHere();
      const P0 = laKuberStreetSpot(W, here), E0 = laKuberStreetSpot(W, dest.door);
      if (!P0 || !E0) return false;
      // The kerb on his side of the street if it can get there; if not (a dead end), the far side, and he walks
      // over the crossing. It comes from a street's end at least LA_KUBER.reach away along the streets, and
      // drives off to one after the drop-off, where it goes (out of sight)
      const flip = q => ({ ...q, side: -q.side, dx: -q.dx, dz: -q.dz });
      let P = null, E = null, poly = null, inPoly = null, outPoly = null;
      for (const [p, e] of [[P0, E0], [P0, flip(E0)], [flip(P0), E0], [flip(P0), flip(E0)]]) {
        const r = laKuberRoute(W, p, e), a = r && laKuberFar(W, p, true), b = a && laKuberFar(W, e, false);
        if (b) { P = p; E = e; poly = r; inPoly = a; outPoly = b; break; }
      }
      if (!poly) return false;
      const approach = laKuberLane(W, inPoly, false, true), ride = laKuberLane(W, poly, true, true), away = laKuberLane(W, outPoly, true, false);
      const car = laKuberCar();
      laTrip.walkRoot.add(car);
      const d = { car, len: K.len, rider: false, pos: { x: 0, z: 0 } };
      if (W.traffic) { W.traffic.others = W.traffic.others || []; W.traffic.others.push(d); }
      // the spots on the sidewalk beside its rear door, just behind where the door swings
      const sideOff = LA_ROAD_HALF + 0.8, behind = K.seat.x - 1.0;
      const wait = { x: P.x + P.dx * behind + (-P.dz) * sideOff * 1, z: P.z + P.dz * behind + P.dx * sideOff };
      try {
        state.moodTitle = `Calling a Kuber to ${dest.name}`;
        state.speechBubble = `Calling a free Kuber to ${dest.name}!`;
        if (typeof laCaption === 'function') laCaption(`Kuber: free ride ($0.00) to ${dest.name}, the car is on its way`, 2400);
        // he walks to the kerb while it drives in
        await Promise.all([laKuberGo(W, d, approach), laKuberWalkTo(W, wait)]);
        indoorTrip.pose = () => keloAction('greet');
        await laWait(600);
        indoorTrip.pose = null;
        // in: the door opens, he steps down off the kerb into the rear seat, the door shuts
        await laKuberDoor(car, true);
        const step = laKuberAt(car, K.seat.x, K.w / 2 + 0.55, 0.06), seat = laKuberAt(car, K.seat.x, K.seat.z, 0);
        await laWalkLocal([step], 1.0);
        const x0 = indoorTrip.pos.x, z0 = indoorTrip.pos.z, y0 = indoorTrip.pos.y, sy = 0.06 + K.seat.top - (KELO_LEG_Y - KELO_THIGH_R);
        indoorTrip.pose = () => keloAction('sit');
        indoorTrip.rotY = car.rotation.y + Math.PI / 2;
        await laTween(900, k => { const e = k * k * (3 - 2 * k); indoorTrip.pos.x = x0 + (seat.x + LA_ORIGIN.x - x0) * e; indoorTrip.pos.z = z0 + (seat.z + LA_ORIGIN.z - z0) * e; indoorTrip.pos.y = y0 + (sy - y0) * e + Math.sin(k * Math.PI) * 0.15; });
        d.rider = true;
        await laKuberDoor(car, false);
        // the ride
        laTrip.kuber = car;
        laTrip.kuberRoute = { dest: dest.name };
        const showEta = () => {
          const pl = ride.plan, i = Math.min(pl.t.length - 1, Math.max(0, Math.round(d.s / pl.step))), eta = Math.max(1, Math.ceil(pl.t[i]));
          if (laTrip.kuberRoute.eta !== eta) { laTrip.kuberRoute.eta = eta; state.moodTitle = `In a Kuber to ${dest.name} (about ${eta}s)`; }
        };
        state.speechBubble = `Free Kuber ride to ${dest.name}!`;
        const etaTimer = setInterval(showEta, 250); showEta();
        try { await laKuberGo(W, d, ride); } finally { clearInterval(etaTimer); }
        laTrip.kuber = null;
        laTrip.kuberRoute = null;
        // out: the door opens, he steps out on to the kerb, the door shuts, the car drives on
        state.moodTitle = `Getting out of the Kuber at ${dest.name}`;
        await laKuberDoor(car, true);
        d.rider = false;
        const step1 = laKuberAt(car, K.seat.x, K.w / 2 + 0.55, 0.06), kerb = laKuberAt(car, K.seat.x - 1.0, K.w / 2 + 2.0, LA_CURB);
        const sx = indoorTrip.pos.x, sz = indoorTrip.pos.z, syy = indoorTrip.pos.y;
        indoorTrip.pose = null;
        await laTween(800, k => { const e = k * k * (3 - 2 * k); indoorTrip.pos.x = sx + (step1.x + LA_ORIGIN.x - sx) * e; indoorTrip.pos.z = sz + (step1.z + LA_ORIGIN.z - sz) * e; indoorTrip.pos.y = syy + (0.06 - syy) * e + Math.sin(k * Math.PI) * 0.15; });
        await laWalkLocal([kerb], 1.0);
        await laKuberDoor(car, false);
        const L = laState(); L.kubers = (L.kubers || 0) + 1;
        state.moodTitle = `Walking to ${dest.name}`;
        state.speechBubble = `Thanks, Kuber!`;
        await Promise.all([laKuberGo(W, d, away), laKuberWalkTo(W, dest.door)]);
        return true;
      } finally {
        laTrip.kuber = null;
        laTrip.kuberRoute = null;
        indoorTrip.pose = null;
        d.rider = false;
        const di = W.kuberDrives ? W.kuberDrives.indexOf(d) : -1;
        if (di >= 0) W.kuberDrives.splice(di, 1);
        if (W.traffic && W.traffic.others) { const i = W.traffic.others.indexOf(d); if (i >= 0) W.traffic.others.splice(i, 1); }
        laKuberDispose(car);
      }
    }
LA_BUILDERS.push(function laKuberTicks(W) {
      W.kuberDrives = [];
      W.ticks.push((t, dt) => { const list = W.kuberDrives; for (let i = 0; i < list.length; i++) laKuberDrive(W, list[i], dt); });
    });

// Asked for a Kuber. While his day in LA is running he is in the middle of something (walking, riding,
// in a shop): the ride is booked and taken as soon as that is finished, never alongside it.
async function laCallKuber(destId = null) {
      if (laTrip.phase !== 'la' || !laWorld || !laWorld.places) return false;
      const ids = Object.keys(laWorld.places).filter(id => id !== laLifeNow.at);
      if (!ids.length) return false;
      const target = destId && laWorld.places[destId] ? destId : ids[Math.floor(Math.random() * ids.length)];
      if (laLifeNow.running) {
        laLifeNow.kuberTo = target;
        state.speechBubble = `I'll call a free Kuber to ${laWorld.places[target].name} as soon as I'm done here.`;
        return 'booked';
      }
      return await laGoTo(target, laWorld, { kuber: true });
    }

// Now and then, with the expansion on, money in the bank and nothing to do, he decides to spend a day in
// LA by himself (daytime on his clock, not more than once in a while)
const LA_AUTO_TRIP_GAP_MS = 8 * 60 * 60 * 1000;
laOnReady(() => setTimeout(() => {
      const laAutoTripTick = () => {
        try {
          if (!laUnlocked() || laTrip.phase !== 'home' || laTrip.busy) return;
          if (typeof keloIsFree === 'function' && !keloIsFree()) return;
          if (indoorTrip.active || state.riding) return;
          const h = typeof worldNow === 'function' ? worldNow().hour : 12;
          if (h < 8.5 || h > 15.5) return;
          if (Date.now() - (laState().lastTripAt || 0) < LA_AUTO_TRIP_GAP_MS || walletBalance() < 30) return;
          if (Math.random() > 0.08) return;
          laTripStart('Felt like a day in LA');
        } catch (e) {}
      };
      if (typeof perfEvery === 'function') perfEvery(60000, laAutoTripTick); else setInterval(laAutoTripTick, 60000);
    }, 30000));
