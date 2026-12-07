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
        const rode = await laKuberRide(id, W, pts);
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
function laKuberCar() {
      const m = typeof laCarModel === 'function' ? laCarModel(0x0ea5e9) : new THREE.Group();
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(7.24, 0.14, 2.94),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.2 })
      );
      stripe.position.set(0, 1.02, 0);
      m.add(stripe);
      const signMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 1.6, roughness: 0.3 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 1.35), signMat);
      sign.position.set(0.1, 2.54, 0);
      m.add(sign);
      if (typeof laSignTexture === 'function') {
        const tex = laSignTexture('KUBER · FREE', { bg: '#0f172a', fg: '#38bdf8', w: 256, h: 64, font: 'bold 34px Inter, Arial, sans-serif' });
        [-1, 1].forEach(sd => {
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.26), new THREE.MeshBasicMaterial({ map: tex }));
          pl.position.set(0.1, 2.54, sd * 0.68);
          if (sd < 0) pl.rotation.y = Math.PI;
          m.add(pl);
        });
      }
      const headMat = new THREE.MeshStandardMaterial({ color: 0xfff8e6, emissive: 0xfff3c4, emissiveIntensity: 2.0 });
      const tailMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xff2020, emissiveIntensity: 1.8 });
      [-0.9, 0.9].forEach(lz => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.48), headMat); hl.position.set(3.62, 1.2, lz); m.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.44), tailMat); tl.position.set(-3.62, 1.18, lz); m.add(tl);
      });
      laOnLayers(m);
      return m;
    }

// Shortest path along LA street centerlines, offset into the right-hand driving lane (never on sidewalks)
function laKuberStreetPath(W, fromPt, toPt) {
      if (!W || !W.streets || !W.streets.hs || !W.streets.vs) return null;
      const { hs, vs, crossings = [] } = W.streets;
      const nodes = [], adj = new Map();
      const addNode = (x, z) => {
        const hit = nodes.find(n => Math.hypot(n.x - x, n.z - z) < 0.8);
        if (hit) return hit;
        const n = { x, z };
        nodes.push(n); adj.set(n, []);
        return n;
      };
      const link = (a, b) => {
        if (a === b) return;
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        adj.get(a).push({ n: b, d }); adj.get(b).push({ n: a, d });
      };
      const projectToStreet = (pt) => {
        let best = null, bd = Infinity;
        hs.forEach(s => {
          const x = Math.max(s.a, Math.min(s.b, pt.x)), z = s.z;
          const d = Math.hypot(pt.x - x, pt.z - z);
          if (d < bd) { bd = d; best = { type: 'h', st: s, x, z }; }
        });
        vs.forEach(s => {
          const z = Math.max(s.a, Math.min(s.b, pt.z)), x = s.x;
          const d = Math.hypot(pt.x - x, pt.z - z);
          if (d < bd) { bd = d; best = { type: 'v', st: s, x, z }; }
        });
        return best;
      };
      const pStart = projectToStreet(fromPt), pEnd = projectToStreet(toPt);
      if (!pStart || !pEnd) return null;
      const nStart = addNode(pStart.x, pStart.z), nEnd = addNode(pEnd.x, pEnd.z);
      hs.forEach(s => {
        const row = [addNode(s.a, s.z), addNode(s.b, s.z)];
        crossings.forEach(c => { if (Math.abs(c.z - s.z) < 0.8 && c.x >= s.a - 0.8 && c.x <= s.b + 0.8) row.push(addNode(c.x, s.z)); });
        if (pStart.type === 'h' && pStart.st === s) row.push(nStart);
        if (pEnd.type === 'h' && pEnd.st === s) row.push(nEnd);
        row.sort((a, b) => a.x - b.x);
        for (let i = 1; i < row.length; i++) link(row[i - 1], row[i]);
      });
      vs.forEach(s => {
        const col = [addNode(s.x, s.a), addNode(s.x, s.b)];
        crossings.forEach(c => { if (Math.abs(c.x - s.x) < 0.8 && c.z >= s.a - 0.8 && c.z <= s.b + 0.8) col.push(addNode(s.x, c.z)); });
        if (pStart.type === 'v' && pStart.st === s) col.push(nStart);
        if (pEnd.type === 'v' && pEnd.st === s) col.push(nEnd);
        col.sort((a, b) => a.z - b.z);
        for (let i = 1; i < col.length; i++) link(col[i - 1], col[i]);
      });
      const dist = new Map(), prev = new Map(), open = new Set(nodes);
      nodes.forEach(n => dist.set(n, Infinity));
      dist.set(nStart, 0);
      while (open.size) {
        let u = null, ud = Infinity;
        open.forEach(n => { const d = dist.get(n); if (d < ud) { ud = d; u = n; } });
        if (!u || u === nEnd) break;
        open.delete(u);
        adj.get(u).forEach(e => {
          if (!open.has(e.n)) return;
          const nd = ud + e.d;
          if (nd < dist.get(e.n)) { dist.set(e.n, nd); prev.set(e.n, u); }
        });
      }
      if (nStart !== nEnd && !prev.has(nEnd)) return null;
      const raw = [nEnd];
      for (let n = nEnd; prev.has(n); n = prev.get(n)) raw.unshift(prev.get(n));
      // Collapse collinear midpoints, then offset each leg into the right-hand lane
      const simp = [raw[0]];
      for (let i = 1; i < raw.length - 1; i++) {
        const a = simp[simp.length - 1], b = raw[i], c = raw[i + 1];
        if (Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) > 0.5) simp.push(b);
      }
      if (raw.length > 1) simp.push(raw[raw.length - 1]);
      if (simp.length < 2) return null;
      const lane = (typeof LA_ROAD_HALF === 'number' ? LA_ROAD_HALF : 11.6) / 2;
      const out = [];
      for (let i = 0; i < simp.length - 1; i++) {
        const a = simp[i], b = simp[i + 1];
        const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
        // Right of travel (dx, dz) in this frame is (-dz, dx)
        const rx = (-dz / len) * lane, rz = (dx / len) * lane;
        out.push({ x: a.x + rx, z: a.z + rz, y: 0.06 });
        out.push({ x: b.x + rx, z: b.z + rz, y: 0.06 });
      }
      return out;
    }

// The spot on the street beside a Kuber's kerb-side door (world), for a car at path point pt
function laKuberKerb(pt) {
      const side = 2.2;   // half the car's width and a step
      return { x: pt.x + Math.sin(pt.yaw) * side, z: pt.z + Math.cos(pt.yaw) * side, yaw: pt.yaw };
    }
// One step between the kerb-side door and the seat (either way): a short slide over the sill
async function laKuberStep(a, b, seat) {
      const x0 = indoorTrip.pos.x, z0 = indoorTrip.pos.z, y0 = indoorTrip.pos.y;
      const tx = seat ? b.x - Math.cos(b.yaw) * 0.2 : b.x, tz = seat ? b.z + Math.sin(b.yaw) * 0.2 : b.z, ty = seat ? 0.22 : 0.06;
      await laTween(700, k => {
        indoorTrip.pos.x = x0 + (tx - x0) * k;
        indoorTrip.pos.z = z0 + (tz - z0) * k;
        indoorTrip.pos.y = y0 + (ty - y0) * k;
      });
      if (seat) seat(b);
    }

async function laKuberRide(id, W = laWorld, pathPts = null) {
      if (!W || !W.places || !W.places[id] || !laTrip.walkRoot) return false;
      const dest = W.places[id], here = laHere();
      const roadLocal = laKuberStreetPath(W, here, dest.door);
      if (!roadLocal || roadLocal.length < 2) return false;
      const streetPts = roadLocal.map(p => ({ x: p.x + LA_ORIGIN.x, y: 0.06, z: p.z + LA_ORIGIN.z }));
      const ridePath = laMakePath(streetPts);
      if (ridePath.len < 4) return false;
      const car = laKuberCar();
      laTrip.walkRoot.add(car);
      const routePts = streetPts.map(p => new THREE.Vector3(p.x, 0.16, p.z));
      const routeLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(routePts),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
      );
      laTrip.walkRoot.add(routeLine);
      const placeAt = (pt) => { car.position.set(pt.x, 0.06, pt.z); car.rotation.set(0, pt.yaw, 0); car.updateMatrixWorld(true); };
      const seatKeloInCar = (pt) => {
        indoorTrip.pos.x = pt.x - Math.cos(pt.yaw) * 0.2;
        indoorTrip.pos.y = 0.22;
        indoorTrip.pos.z = pt.z + Math.sin(pt.yaw) * 0.2;
        indoorTrip.rotY = pt.yaw + Math.PI / 2;
      };
      try {
        state.moodTitle = `Calling a Kuber to ${dest.name}`;
        indoorTrip.pose = () => keloAction('greet');
        state.speechBubble = `Calling a free Kuber to ${dest.name}!`;
        if (typeof laCaption === 'function') laCaption(`Kuber: Free ride ($0.00) to ${dest.name} — driver arriving!`, 2000);
        // Car pulls up from 22 units behind the pickup spot in the street lane
        const p0 = laPathAt(ridePath, 0), p1 = laPathAt(ridePath, Math.min(ridePath.len, 6));
        const dx = p1.x - p0.x, dz = p1.z - p0.z, dl = Math.hypot(dx, dz) || 1;
        const approach = laMakePath([
          { x: p0.x - (dx / dl) * 22, y: 0.06, z: p0.z - (dz / dl) * 22 },
          { x: p0.x, y: 0.06, z: p0.z }
        ]);
        await tripRide(1500 * LA_TIME_SCALE, (e) => placeAt(laPathAt(approach, approach.len * e)));
        indoorTrip.pose = null;
        if (laTrip.abort) return false;
        // Kelo walks to the kerb-side door and gets in (no seat-hopping: he steps to the seat)
        const pickup = laPathAt(ridePath, 0);
        const kerb0 = laKuberKerb(pickup);
        await laWalk([{ x: kerb0.x, z: kerb0.z, y: 0.06 }]);
        await laKuberStep(kerb0, pickup, seatKeloInCar);
        laTrip.kuber = car;
        indoorTrip.pose = () => keloAction('sit');
        const ms = Math.max(2400, ridePath.len / 26 * 1000) * LA_TIME_SCALE;
        laTrip.kuberRoute = { dest: dest.name, etaSec: Math.max(1, Math.ceil(ms / 1000)) };
        state.moodTitle = `In a Kuber to ${dest.name} (ETA ${laTrip.kuberRoute.etaSec}s)`;
        state.speechBubble = `Free Kuber ride to ${dest.name}!`;
        await tripRide(ms, (e) => {
          const pt = laPathAt(ridePath, ridePath.len * e);
          placeAt(pt);
          seatKeloInCar(pt);
          const rem = Math.max(1, Math.ceil((1 - e) * ms / 1000));
          if (laTrip.kuberRoute && laTrip.kuberRoute.etaSec !== rem) {
            laTrip.kuberRoute.etaSec = rem;
            state.moodTitle = `In a Kuber to ${dest.name} (ETA ${rem}s)`;
          }
        });
        // Kelo gets out on the kerb side
        laTrip.kuber = null;
        laTrip.kuberRoute = null;
        indoorTrip.pose = null;
        const pEnd = laPathAt(ridePath, ridePath.len);
        const kerb1 = laKuberKerb(pEnd);
        await laKuberStep(pEnd, kerb1, null);
        const L = laState(); L.kubers = (L.kubers || 0) + 1;
        state.speechBubble = `Arrived at ${dest.name} — thanks, Kuber!`;
        // the car drives away down the street while he walks up on to the sidewalk and along it to the door
        const depart = laMakePath([
          { x: pEnd.x, y: 0.06, z: pEnd.z },
          { x: pEnd.x + Math.cos(pEnd.yaw) * 22, y: 0.06, z: pEnd.z - Math.sin(pEnd.yaw) * 22 }
        ]);
        const kerbL = { x: kerb1.x - LA_ORIGIN.x, z: kerb1.z - LA_ORIGIN.z };
        const from = laNavNearest(W, kerbL.x, kerbL.z), walk = from ? laNavPath(W, from, dest.node) : null;
        const drive = tripRide(1200 * LA_TIME_SCALE, (e) => placeAt(laPathAt(depart, depart.len * e)));
        if (walk && walk.length) await laWalkLocal(walk.map(n => ({ x: n.x, z: n.z, y: n.y })));
        else await laWalkLocal([{ x: dest.door.x, z: dest.door.z, y: dest.door.y !== undefined ? dest.door.y : LA_CURB }]);
        await drive;
        return true;
      } finally {
        laTrip.kuber = null;
        laTrip.kuberRoute = null;
        indoorTrip.pose = null;
        if (routeLine.parent) routeLine.parent.remove(routeLine);
        if (car.parent) car.parent.remove(car);
        car.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      }
    }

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
