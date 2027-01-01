// Kelo-bot-1 — js/earthworks.js
// Loaded after driving.js. Machines that really move earth:
//   - The ground layer: cut and fill kept in state.worldEdits as 'earth' patches (12 x 12 units, a 0.5-unit
//     grid of height changes in hundredths of a unit), added to the ground through gradeRaiseAt
//     (js/grading.js -> js/scene.js groundAboveNatural), so Kelo-1, the machines and the drawn ground all
//     follow it, it is saved and restored with the world, and the world reset clears it. Old saves have no
//     patches and their ground is unchanged.
//   - The dozer (the road job's clearing step): its blade drops below the topsoil, the cut builds up as a
//     roll of dirt in front of the blade, some spills off the blade ends into side berms, and what it
//     carries is left as a berm where the pass ends.
//   - The excavator (the drainage step and anywhere it digs): a real dig cycle (boom down, stick in, bucket
//     curls, lift, swing, dump), the bucket's teeth cut a ditch where they bite, the spoil makes a pile.
//   - The dump truck: the box rises, the load slides out over the tailgate and lands as a pile.

const EARTH_CELL = 0.5, EARTH_N = 24, EARTH_SPAN = EARTH_CELL * EARTH_N;
let earthMap = null, earthMapKey = '';
function earthIndex() {
      const E = state.worldEdits || [];
      const key = E.length + ':' + earthVersion;
      if (earthMap && key === earthMapKey) return earthMap;
      earthMap = new Map();
      E.forEach(e => { if (e.type === 'earth' && Array.isArray(e.d)) earthMap.set(e.ix + ',' + e.iz, e); });
      earthMapKey = key;
      return earthMap;
    }
let earthVersion = 0;
// The height change (units) at one grid point
function earthCell(gx, gz) {
      const ix = Math.floor(gx / EARTH_N), iz = Math.floor(gz / EARTH_N), e = earthIndex().get(ix + ',' + iz);
      if (!e) return 0;
      return (e.d[(gz - iz * EARTH_N) * EARTH_N + (gx - ix * EARTH_N)] || 0) / 100;
    }
function earthDeltaAt(x, z) {
      if (!earthIndex().size) return 0;
      const fx = x / EARTH_CELL - 0.5, fz = z / EARTH_CELL - 0.5, gx = Math.floor(fx), gz = Math.floor(fz), tx = fx - gx, tz = fz - gz;
      const a = earthCell(gx, gz), b = earthCell(gx + 1, gz), c = earthCell(gx, gz + 1), d = earthCell(gx + 1, gz + 1);
      return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
    }
function earthSet(gx, gz, h) {
      const ix = Math.floor(gx / EARTH_N), iz = Math.floor(gz / EARTH_N), k = ix + ',' + iz;
      let e = earthIndex().get(k);
      if (!e) {
        e = { id: `earth-${ix}-${iz}`, type: 'earth', ix, iz, d: new Array(EARTH_N * EARTH_N).fill(0), x: (ix + 0.5) * EARTH_SPAN, z: (iz + 0.5) * EARTH_SPAN, at: Date.now() };
        state.worldEdits.push(e);
        earthMap.set(k, e);
        earthMapKey = state.worldEdits.length + ':' + earthVersion;
      }
      e.d[(gz - iz * EARTH_N) * EARTH_N + (gx - ix * EARTH_N)] = Math.round(h * 100);
    }
// Add dh (units, + fill / - cut) round (x, z) with a soft edge out to r; `floor` keeps a cut from going
// deeper than that change. Returns the volume moved (units³, positive).
function earthAdd(x, z, r, dh, floor = -Infinity, ceil = Infinity) {
      const g0x = Math.floor((x - r) / EARTH_CELL), g1x = Math.floor((x + r) / EARTH_CELL), g0z = Math.floor((z - r) / EARTH_CELL), g1z = Math.floor((z + r) / EARTH_CELL);
      let vol = 0;
      for (let gz = g0z; gz <= g1z; gz++) for (let gx = g0x; gx <= g1x; gx++) {
        const cx = (gx + 0.5) * EARTH_CELL, cz = (gz + 0.5) * EARTH_CELL, d = Math.hypot(cx - x, cz - z);
        if (d > r) continue;
        const f = d < r * 0.5 ? 1 : 1 - (d - r * 0.5) / (r * 0.5);
        const cur = earthCell(gx, gz), next = Math.max(floor, Math.min(ceil, cur + dh * f));
        if (Math.abs(next - cur) < 0.004) continue;
        earthSet(gx, gz, next);
        vol += Math.abs(next - cur) * EARTH_CELL * EARTH_CELL;
      }
      if (vol > 0) { earthVersion++; earthDirty(x, z, r + 1); }
      return vol;
    }
// A mound of `vol` units³ round (x, z): spread as a cone r across
function earthPile(x, z, vol, r) {
      const h = Math.min(2.4, vol * 3 / (Math.PI * r * r));
      return earthAdd(x, z, r, h, -Infinity, h);
    }
// The ground layer joins the grade layer (js/grading.js): one function the ground asks
if (typeof gradeRaiseAt === 'function') {
  const earthBaseRaise = gradeRaiseAt;
  gradeRaiseAt = function (x, z, base) { return earthBaseRaise(x, z, base) + earthDeltaAt(x, z); };
}
// Re-shape the drawn ground round the work now and then (never every frame)
const earthPending = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity, at: 0 };
function earthDirty(x, z, r) {
      const P = earthPending;
      P.x0 = Math.min(P.x0, x - r); P.z0 = Math.min(P.z0, z - r); P.x1 = Math.max(P.x1, x + r); P.z1 = Math.max(P.z1, z + r);
    }
function earthFlush(force) {
      const P = earthPending, now = performance.now();
      if (P.x0 === Infinity || (!force && now - P.at < (typeof graphicsLevel === 'string' && graphicsLevel === 'fast' ? 900 : 350))) return;
      P.at = now;
      const cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2, r = Math.hypot(P.x1 - P.x0, P.z1 - P.z0) / 2 + 1;
      P.x0 = P.z0 = Infinity; P.x1 = P.z1 = -Infinity;
      if (typeof refreshTerrainAround === 'function') refreshTerrainAround(cx, cz, r);
      if (typeof drvTerrainGrid !== 'undefined') drvKeyAt = 0;
      if (typeof rwGroundMoved === 'function') rwGroundMoved(cx, cz, r);   // (his road's bed there is laid on it anew: js/roadworks.js)
    }

// --- The dozer ----------------------------------------------------------------------------------------
// dozerWork: the pass he is making now ({ vid, e, depth }) or null
let dozerWork = null;
// a blade without its own bladeEdge (units, the blade's frame): the old 3.0 m six-way blade
const EARTH_BLADE_EDGE = { x: 1.9 * 1.6, y: -0.37 * 1.6, half: 1.5 * 1.6 };
const EARTH_FEATHER = 8, EARTH_BERM = 0.27;   // units: the end of a pass; the height the side berms are left at (a machine still drives over it)
const _earthV = new THREE.Vector3();
let earthLastNow = 0;
function earthDozerFrame(now) {
      const dt = earthLastNow ? Math.min(0.1, Math.max(0, (now - earthLastNow) / 1000)) : 1 / 60;
      earthLastNow = now;
      earthFlush(false);
      if (!state.vehicles) return;
      for (const v of state.vehicles) {
        if (v.kind !== 'dozer') continue;
        const m = vehicleMeshes[v.id], blade = m && m.userData.blade;
        if (!blade || !m.parent) continue;
        const d = m.userData.dz || (m.userData.dz = { load: 0, lift: 0.12, roll: null, spilled: 0 });
        const riding = state.riding === v.id, W = dozerWork;
        const rs = typeof vehicleRideStates !== 'undefined' ? vehicleRideStates.get(m) : null;
        const fwd = rs ? rs.speed : 0;
        let working = false, toEnd = Infinity;
        if (riding && W && W.vid === v.id && W.e) {
          const e = W.e, len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len;
          const s = (m.position.x - e.x) * dx + (m.position.z - e.z) * dz, o = (m.position.x - e.x) * dz - (m.position.z - e.z) * dx;
          toEnd = len - s;
          working = s > -2 && s < len + 1 && Math.abs(o) < (e.width || 5.6) / 2 + 1.5 && fwd > 0.05;
        }
        // the blade: down to cut while working, up to carry otherwise
        const want = working ? -0.035 : (d.load > 0.05 && riding ? 0.02 : 0.12);
        d.lift += Math.sign(want - d.lift) * Math.min(Math.abs(want - d.lift), 0.25 * dt);
        blade.rotation.z = d.lift;
        if (working) {
          // the cutting edge, across the blade: cut each point down to the depth, the spoil to the blade
          m.updateMatrixWorld(true);
          let cut = 0;
          // the cutting edge in the blade's frame (the model gives it: js/heavymodels.js D6 bladeEdge)
          const E = m.userData.bladeEdge || EARTH_BLADE_EDGE;
          for (const f of [-0.87, -0.43, 0, 0.43, 0.87]) {
            blade.localToWorld(_earthV.set(E.x, E.y, f * E.half));
            cut += earthAdd(_earthV.x, _earthV.z, 0.9, -0.06 * dt * Math.max(0.5, fwd), -(W.depth || 0.25));
          }
          d.load += cut;
          // what runs off round both blade ends into the side berms: in the last EARTH_FEATHER units he lets all of it run off, as a driver does.
          // Left as one heap where the pass ended it was 0.84 high just past the road's end, and the grader's nose stopped at it (BUG-572)
          if (d.load > 0.1) {
            const out = d.load * (1 - Math.exp(-dt * (toEnd < EARTH_FEATHER ? 4 : 1.2))), n0 = Math.random() < 0.35;
            for (const zz of [-1, 1]) {
              blade.localToWorld(_earthV.set(E.x - 0.15 * HV_U, -0.2 * HV_U, zz * (E.half + 0.15 * HV_U)));
              d.load -= earthAdd(_earthV.x, _earthV.z, 0.8, Math.max(0.012, out / 2 / 1.17), -Infinity, EARTH_BERM);   // (1.17: what a unit of height is in volume there)
              if (n0 && typeof _vehEmitPuff === 'function') {
                _vehEmitPuff(_earthV.x, _earthV.y + 0.15, _earthV.z, 0x7d5a38, 0.65, 0.6, (Math.random() - 0.5) * 0.6, 0.55, (Math.random() - 0.5) * 0.6);
              }
            }
            d.load = Math.max(0, d.load);
          }
          W.moved = (W.moved || 0) + cut;
        } else if (d.load > 0.2 && riding && (!W || fwd < 0.02)) {
          // stopped (the end of the pass): what the blade carries is left as a berm in front of it
          m.updateMatrixWorld(true);
          blade.localToWorld(_earthV.set(2.25 * HV_U, -0.2 * HV_U, 0));
          earthPile(_earthV.x, _earthV.z, d.load, 2.0);
          earthFlush(true);
          if (typeof _vehEmitPuff === 'function') {
            _vehEmitPuff(_earthV.x, _earthV.y + 0.2, _earthV.z, 0x7d5a38, 1.1, 0.8, 0, 0.7, 0);
          }
          if (W) W.berms = (W.berms || 0) + 1;
          d.load = 0;
        }
        // the roll of dirt in front of the blade grows with the load
        if (!d.roll) {
          d.roll = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 4.4, 12, 2), new THREE.MeshStandardMaterial({ color: 0x6f4b2c, roughness: 1, flatShading: true }));
          d.roll.rotation.x = Math.PI / 2; d.roll.position.set(2.25 * HV_U, -0.3 * HV_U, 0); blade.add(d.roll);
        }
        const k = Math.min(1.3, Math.sqrt(d.load) * 0.6);
        d.roll.visible = k > 0.05;
        if (d.roll.visible) d.roll.scale.set(k, 1, k);
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(earthDozerFrame);
// The road job's clearing step: the dozer really strips it (the blade cuts 0.25 units, about 15 cm)
if (typeof rwPass === 'function') {
  const earthBaseRwPass = rwPass;
  rwPass = async function (t, gearKey, stage, say, opts) {
      if (gearKey !== 'dozer') return earthBaseRwPass(t, gearKey, stage, say, opts);
      const e = typeof rwEdit === 'function' ? rwEdit(t) : null, v = typeof rwGearOwned === 'function' ? rwGearOwned('dozer') : null;
      if (!e || !v) return earthBaseRwPass(t, gearKey, stage, say, opts);
      dozerWork = { vid: v.id, e, depth: 0.25 };
      try { return await earthBaseRwPass(t, gearKey, stage, say, opts); }
      finally {
        const m = vehicleMeshes[v.id], d = m && m.userData.dz;
        if (d && d.load > 0.2 && m.userData.blade) { m.updateMatrixWorld(true); m.userData.blade.localToWorld(_earthV.set((m.userData.bladeEdge || EARTH_BLADE_EDGE).x + 0.35 * HV_U, -0.2 * HV_U, 0)); earthPile(_earthV.x, _earthV.z, d.load, 2.0); d.load = 0; }
        if (dozerWork && dozerWork.moved > 0.5 && typeof addDiaryEntry === 'function') try { addDiaryEntry(`I stripped the topsoil off the new road with the bulldozer: the blade cut about ${Math.round(dozerWork.moved / Math.pow(1.6, 3))} m³ and pushed it into a berm at the end.`); } catch (err) {}
        dozerWork = null;
        earthFlush(true);
      }
    };
}

// --- The excavator's dig cycle ------------------------------------------------------------------------
// One bucketful: dig at `dig` (world point within reach), dump at `dump`. Moves house/boom/stick/bucket
// through the cycle (the hydraulic pace comes from js/vehicles.js), cuts the ground where the teeth go,
// and returns the volume dug.
function earthWait(ms) { return new Promise(r => setTimeout(r, ms)); }
// --- The excavator's arm ---------------------------------------------------------------------------------
// It swings and lifts there, it does not jump from pose to pose; and before each step what the arm would be in is looked at
// (js/vehiclesolid.js): the truck's tray sides, another machine, a stockpile. It waits for what goes away, then gives up (false). BUG-267
// (out: it gets clear of what it stands in already, whatever that takes)
// A pose: { swing, boom, stick, bucket }, radians. dig: where it digs; the ground, the face and the muck there it may be in
const EXC_DIG_R = 9, EXC_ROUND_MS = 600;
function excavatorArmNow(u) { return { swing: u.house.rotation.y, boom: u.boom.rotation.z, stick: u.stick ? u.stick.rotation.z : 0, bucket: u.bucket ? u.bucket.rotation.z : 0 }; }
function excavatorArmSet(u, p) { u.house.rotation.y = p.swing; u.boom.rotation.z = p.boom; if (u.stick) u.stick.rotation.z = p.stick; if (u.bucket) u.bucket.rotation.z = p.bucket; }
function excavatorArmIn(v, m, dig) {
      if (typeof vsBoxes !== 'function' || !m.isObject3D || typeof vsReady !== 'function' || !vsReady()) return null;
      m.updateMatrixWorld(true);
      const S = vsBoxes(v.id, m), arm = S.out.filter(b => b.part !== m), P = m.position, near = [];
      const at = l => vsPlace(l, P.x, P.y, P.z, m.rotation.y), body = at(arm);
      vsVehiclesNear(P.x, P.z, S.r, new Set([v.id]), near);
      let max = 0, by = '';
      for (const [w, d] of vsTouches(body, near, 0)) if (d > max) { max = d; by = w.name; }
      const d = vsInDrawn(dig ? body.filter(b => Math.hypot(b.x - dig.x, b.z - dig.z) > EXC_DIG_R) : body).max;
      return d > max ? { max: d, by: 'something' } : { max, by };
    }
async function excavatorArm(v, to, ms, dig = null, out = false) {
      const m = vehicleMeshes[v.id], u = m.userData;
      let from = excavatorArmNow(u), round = false, turn = Math.atan2(Math.sin(to.swing - from.swing), Math.cos(to.swing - from.swing));
      let k = 0, was = excavatorArmIn(v, m, dig), last = Date.now(), held = 0, noted = false;
      while (k < 1) {
        await earthWait(16);
        const now = Date.now(), dt = Math.min(100, now - last); last = now;
        const q = Math.min(1, k + dt / ms), e = q * q * (3 - 2 * q), old = excavatorArmNow(u), mix = n => from[n] + (to[n] - from[n]) * e;
        excavatorArmSet(u, { swing: from.swing + turn * e, boom: mix('boom'), stick: mix('stick'), bucket: mix('bucket') });
        const hit = excavatorArmIn(v, m, dig);
        // (deeper in something than it was: back, and wait)
        if (hit && was && !(out && was.max > 0.03) && hit.max > 0.03 && hit.max > was.max + 0.005) {
          excavatorArmSet(u, old); held += dt;
          if (!noted && typeof drvNote === 'function') { noted = true; drvNote('arm-held', { by: hit.by, deep: +hit.max.toFixed(2), swing: +(from.swing + turn * e).toFixed(2) }); }
          // (what stands there for good, the quarry's face beside the dig: round by the other side)
          if (held > EXC_ROUND_MS && hit.by === 'something' && !round && Math.abs(turn) > 0.3) {
            round = true; from = excavatorArmNow(u); turn = Math.atan2(Math.sin(to.swing - from.swing), Math.cos(to.swing - from.swing)); turn -= Math.sign(turn) * 2 * Math.PI;
            ms = Math.max(ms, Math.abs(turn) * 900); k = 0; held = 0; continue;
          }
          if (held > (typeof VS_GIVE_UP_MS === 'number' ? VS_GIVE_UP_MS : 15000)) return false;
          continue;
        }
        was = hit; k = q; held = 0;
      }
      return true;
    }
// The boom and stick that hold the bucket (curled, and opened) at this distance from the turning centre, no lower than `low`: found by trying its own arm
const excavatorReaches = new WeakMap();
function excavatorReach(m, far, low) {
      const u = m.userData;
      let T = excavatorReaches.get(m);
      if (!T) {
        T = []; if (!u.bucket || !u.stick || !m.isObject3D || typeof THREE === 'undefined' || !THREE.Box3) return null;
        const was = excavatorArmNow(u), box = new THREE.Box3(), c = new THREE.Vector3();
        for (let boom = 0.6; boom <= 1.35; boom += 0.05) for (let stick = -2.2; stick <= -0.6; stick += 0.1) {
          let y = Infinity, x = 0;
          for (const bucket of [1, -0.5]) { excavatorArmSet(u, { swing: 0, boom, stick, bucket }); m.updateMatrixWorld(true); box.setFromObject(u.bucket); box.getCenter(c); y = Math.min(y, box.min.y - m.position.y); x += Math.hypot(c.x - m.position.x, c.z - m.position.z) / 2; }
          T.push({ boom, stick, x, y });
        }
        excavatorArmSet(u, was); m.updateMatrixWorld(true); excavatorReaches.set(m, T);
      }
      let best = null;
      for (const q of T) { const c = Math.abs(q.x - far) * 2 + Math.max(0, low - q.y) * 6 + Math.max(0, q.y - low) * 0.3; if (!best || c < best.c) best = { ...q, c }; }
      return best;
    }
// The middle of a truck's tray and the height of its sides ({ x, z, top }), as it stands
function truckTrayAt(tr) {
      const m = tr && vehicleMeshes[tr.id], bed = m && m.userData && m.userData.bed;
      if (!bed || !m.isObject3D || typeof THREE === 'undefined' || !THREE.Box3) return null;
      m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(bed), c = b.getCenter(new THREE.Vector3());
      return { x: c.x, z: c.z, top: b.max.y };
    }
// The arm back over its own tracks: up clear of the truck first, then round
async function excavatorRest(v, dig = null) { return excavatorArmTo(v, { swing: 0, boom: 0.75, stick: -1.55, bucket: 0.35 }, dig); }
// (up and curled as high as it is, round at that height, and down only there: going down as it turned it met the tray's side and stayed over the truck)
async function excavatorArmTo(v, to, dig) {
      const m = vehicleMeshes[v.id], u = m && m.userData;
      if (!u || !u.house || !u.boom) return false;
      const now = excavatorArmNow(u), high = { swing: now.swing, boom: Math.max(now.boom, 1.1), stick: now.stick, bucket: 1 };
      if (!(await excavatorArm(v, high, 700, dig, true)) || !(await excavatorArm(v, { ...high, swing: to.swing }, 1300, dig)) || !(await excavatorArm(v, to, 700, dig))) return false;
      u.house.rotation.y = Math.atan2(Math.sin(to.swing), Math.cos(to.swing));   // (whole turns taken off)
      return true;
    }
// Its arm round to where it will dig, up out of the way, before the truck pulls up beside it
async function excavatorReady(v, dig) {
      const m = vehicleMeshes[v.id];
      return Boolean(m) && excavatorArmTo(v, { swing: Math.atan2(-(dig.z - m.position.z), dig.x - m.position.x) - m.rotation.y, boom: 1.1, stick: -1.55, bucket: 0 }, dig);
    }
// Where a truck stands to be loaded: side on, its tray where the bucket comes over it, on the side of the excavator that `to` is.
// Two ways round, first the one with its nose toward `out`, where it goes from there. None where the tray is not known
const EXC_TRAY_AT = 7;
function excavatorLoadSpots(v, tr, to, out) {
      const m = vehicleMeshes[v.id], t = vehicleMeshes[tr.id], tray = truckTrayAt(tr);
      if (!m || !tray) return [];
      const a = t.rotation.y, back = (tray.x - t.position.x) * Math.cos(a) - (tray.z - t.position.z) * Math.sin(a);   // (the tray's middle along the truck, behind its origin: negative)
      const d = Math.hypot(to.x - m.position.x, to.z - m.position.z) || 1, nx = (to.x - m.position.x) / d, nz = (to.z - m.position.z) / d;
      return [1, -1].map(k => { const fx = -nz * k, fz = nx * k; return { x: m.position.x + nx * EXC_TRAY_AT - fx * back, z: m.position.z + nz * EXC_TRAY_AT - fz * back, rotY: Math.atan2(-fz, fx) }; })
        .sort((p, q) => { const c = s => Math.cos(s.rotY) * (out.x - s.x) - Math.sin(s.rotY) * (out.z - s.z); return c(q) - c(p); });
    }
// One bucket: vol, or null when something kept its arm from getting there
async function excavatorCycle(v, dig, dump, depth = 0.7, noCut = false) {
      const m = vehicleMeshes[v.id], u = m && m.userData;
      if (!u || !u.house || !u.boom) return 0;
      const ang = p => { const dx = p.x - m.position.x, dz = p.z - m.position.z; return Math.atan2(-dz, dx) - m.rotation.y; };
      const tray = dump.truck ? truckTrayAt(dump.truck) : null, to = tray || dump;
      const up = tray ? excavatorReach(m, Math.hypot(to.x - m.position.x, to.z - m.position.z), tray.top - m.position.y + 0.15) : null;
      // (over a tray its sides are in the way: up to that height where it dug, round, and up there again on the way back)
      const over = up ? { boom: up.boom, stick: up.stick } : { boom: 0.85, stick: -1.6 };
      const pose = (p, boom, stick, bucket) => ({ swing: ang(p), boom, stick, bucket });
      const now = excavatorArmNow(u);
      if (up && Math.abs(Math.sin((now.swing - ang(dig)) / 2)) > 0.05 && !(await excavatorArm(v, { ...now, ...over }, 700, dig, true))) return null;
      if (up && !(await excavatorArm(v, pose(dig, over.boom, over.stick, 0), 900, dig))) return null;
      if (!(await excavatorArm(v, pose(dig, 0.55, -1.2, -0.2), up ? 700 : 1300, dig))) return null;       // swing over, reach out, bucket open
      if (!(await excavatorArm(v, pose(dig, 0.25, -1.75, -0.1), 1100, dig))) return null;      // boom down: teeth into the ground
      const vol = noCut ? 0.3 : earthAdd(dig.x, dig.z, 1.0, -depth * 0.5, -depth);
      if (!noCut) earthFlush(true);
      if (typeof _vehEmitPuff === 'function') {
        const dy = typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(dig.x, dig.z) + 0.2 : 0.2;
        _vehEmitPuff(dig.x, dy, dig.z, dump.rock ? 0xa9a7a2 : 0x7d5a38, 1.0, 0.7, (Math.random() - 0.5) * 0.6, 0.75, (Math.random() - 0.5) * 0.6);
      }
      if (!(await excavatorArm(v, pose(dig, 0.3, -2.1, 0.9), 1100, dig))) return null;         // crowd the stick in, curl the bucket
      if (dump.rock && typeof shotRockBucket === 'function') shotRockBucket(u, true);   // (js/shotrock.js: it is seen in the bucket)
      if (!(await excavatorArm(v, up ? pose(dig, over.boom, over.stick, 1.0) : pose(dig, 0.85, -1.9, 1.0), 1100, dig))) { if (dump.rock) shotRockBucket(u, false); return null; }        // lift
      if (!(await excavatorArm(v, pose(to, over.boom, over.stick, 1.0), 1500, dig))) { if (dump.rock) shotRockBucket(u, false); return null; }       // swing to the dump
      if (!(await excavatorArm(v, up ? pose(to, over.boom, over.stick, -0.5) : pose(to, 0.75, -1.3, -0.5), 900, dig))) { if (dump.rock) shotRockBucket(u, false); return null; }       // open the bucket
      if (dump.rock) shotRockBucket(u, false, { x: to.x, y: tray ? tray.top - 1.2 : 0, z: to.z });
      if (dump.truck) {
        if (typeof _vehEmitPuff === 'function') _vehEmitPuff(to.x, tray ? tray.top : 1.6, to.z, dump.rock ? 0xa9a7a2 : 0x7d5a38, 0.9, 0.65, 0, -0.4, 0);
      } else {
        earthPile(dump.x, dump.z, Math.max(vol, 0.15) * 1.25, 1.4); // loose spoil bulks up a little
        earthFlush(true);
        if (typeof _vehEmitPuff === 'function') {
          const py = typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(dump.x, dump.z) + 0.35 : 0.35;
          _vehEmitPuff(dump.x, py, dump.z, 0x7d5a38, 1.15, 0.8, (Math.random() - 0.5) * 0.7, 0.6, (Math.random() - 0.5) * 0.7);
        }
      }
      return vol;
    }
// The drainage step: dig the side ditches bucket by bucket instead of driving past them
if (typeof RW_STEP_RUN !== 'undefined' && RW_STEP_RUN.drain) {
  const earthBaseDrain = RW_STEP_RUN.drain;
  RW_STEP_RUN.drain = async function (t) {
      const J = t.data, e = typeof rwEdit === 'function' ? rwEdit(t) : null, ex = typeof rwGearOwned === 'function' ? rwGearOwned('excavator') : null;
      if (e && ex && !J.ditched && !J.runway) {
        const [d0, d1] = typeof rwSecRange === 'function' ? rwSecRange(t) : [0, 1], len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1;
        const half = (J.width || 5.6) / 2, off = half + 3.2;
        drvJobZone = { x: e.x, z: e.z, toX: e.toX, toZ: e.toZ, width: J.width + 10 };
        try {
          // drive there once, then stay in the cab and move along the ditch line between bucketfuls
          // (he could not get to the excavator: no riding it from afar, the plain drainage step instead)
          // (one side out along the road, the other side back; it comes to the first place facing down the line it digs. It came facing any way,
          // and had to turn round at the first place, between its own heaps: 'no-room-to-turn', and no road got past this step, BUG-572)
          const step = Math.max(0.08, 2.6 / len), out = Math.atan2(-(e.toZ - e.z), e.toX - e.x), spots = [];
          for (let s = d0; s <= d1 + 1e-6; s += step) spots.push({ side: 1, s });
          for (let i = spots.length - 1; i >= 0; i--) spots.push({ side: -1, s: spots[i].s });
          const K = J.ditchAt, first = K ? Math.max(0, spots.findIndex(q => q.side === K.side && Math.abs(q.s - K.s) < step / 2)) : 0;
          const placeOf = q => rwAlong(e, Math.min(d1, q.s), q.side * off), faceOf = q => (q.side > 0 ? out : out + Math.PI);
          if ((await driveVehicle(ex, placeOf(spots[first]), 'Bringing the excavator to dig the ditches', { rotY: faceOf(spots[first]) })) === false || !keloAtVehicle(ex)) return earthBaseDrain(t);
          const T = vehicleTypeFor(ex.name);
          state.riding = ex.id; state.ridingMode = 'land'; state.ridingSpeed = T ? T.speed : 1;
          // (back in the cab from beside the door, along the climb: the excavator stays where it stands meanwhile;
          // riding it from the door spot moved the machine onto him)
          state.botRotY = (ex.rotY || 0) + Math.PI / 2;
          await vehClimbIn(ex);
          // (the excavator could not get to the next place along the ditch: no digging there from afar. He climbs out,
          // and the next try carries on from that place: J.ditchAt)
          // (a place it can't get to, a tree or a rock beside the road: the ditch goes round it, and it digs on at the next one it can.
          // Three in a row out of reach is no way through)
          let cut = false, missed = 0;
          for (let i = first; i < spots.length && !cut; i++) {
            const q = spots[i], at = placeOf(q);
            state.moodTitle = 'Digging the side ditch';
            if (!missed) J.ditchAt = { side: q.side, s: q.s };
            if (i > first && q.side !== spots[i - 1].side) await driveVehicle(ex, at, 'Round to the other side of the road', { rotY: faceOf(q), seated: true, stayIn: true });
            if (state.riding !== ex.id) { cut = true; break; }   // (that way round gave up, and he has got out)
            state.targetPos = { ...at };
            if ((await waitForArrival(60000)) === false && Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z) > 1.5) { if (++missed > 2) cut = true; continue; }
            missed = 0;
            ex.x = state.botPos.x; ex.z = state.botPos.z; ex.rotY = state.botRotY - Math.PI / 2;
            const dig = rwAlong(e, Math.min(d1, q.s), q.side * (half + 1.0)), dump = rwAlong(e, Math.min(d1, q.s), q.side * (half + 5.4));
            await excavatorCycle(ex, dig, dump, 0.55);
          }
          if (state.riding !== ex.id) return 'unreachable';
          ex.x = Math.round(state.botPos.x * 10) / 10; ex.z = Math.round(state.botPos.z * 10) / 10; ex.rotY = state.botRotY - Math.PI / 2;
          state.riding = null; state.ridingMode = null; state.ridingSpeed = 1;
          renderVehicles3D();
          await vehClimbOut(ex);   // (out beside the door along the climb, js/vehicles.js)
          state.targetPos = { ...state.botPos };
          if (cut) return 'unreachable';
          delete J.ditchAt;
        } finally { drvJobZone = null; const m = vehicleMeshes[ex.id]; if (m && m.userData.house) { m.userData.house.rotation.y = 0; m.userData.boom.rotation.z = 0.75; } earthFlush(true); }
      }
      return earthBaseDrain(t);
    };
}

// --- The dump truck tips its load ----------------------------------------------------------------------
// Raise the box, slide the load out over the tailgate, make a pile behind the truck, lower the box
async function truckTip(v, vol = 2.2, opts = {}) {
      const m = vehicleMeshes[v && v.id], u = m && m.userData;
      if (!u || !u.bed) return false;
      const load = (opts.rock && u.rockLoad) || u.loadMesh, start = load ? load.position.clone() : null, size = load ? load.scale.clone() : null;
      if (load) load.visible = true;
      u.bed.rotation.z = 0.85;                                            // the hoist lifts the box
      await earthWait(1800);
      // the load slides back and out over the tailgate as it goes (base: crushed stone, seen falling, and its heap grows under it: js/roadworks.js)
      const stone = opts.stone, kind = opts.rock ? null : stone ? 'stone' : opts.noPile ? 'hot' : 'earth', dust = kind ? TRUCK_LOOSE[kind].dust : 0xa9a7a2, tail = new THREE.Vector3();
      const a = m.rotation.y, back = { x: m.position.x - Math.cos(a) * 4.0 * HV_U, z: m.position.z + Math.sin(a) * 4.0 * HV_U };
      for (let i = 1; i <= 12 && load; i++) {
        if (!kind) { load.position.x = start.x - i * 0.32; load.position.y = start.y - i * 0.02; load.scale.multiplyScalar(0.93); }
        else {
          // (it runs down to the tail and gets less there, inside the box: what is out of it falls stone by stone)
          const k = i / 12; load.scale.set(size.x * (1 - 0.6 * k), size.y * (1 - 0.85 * k * k), size.z); load.position.x = start.x - size.x * 0.6 * k;
          u.bed.getWorldPosition(tail); truckPour(kind, tail, back, m.rotation.y); setTimeout(() => truckPour(kind, tail, back, m.rotation.y), 60);
        }
        if (opts.each) { const lip = u.bed.getWorldPosition(new THREE.Vector3()); opts.each(i / 12, lip); }   // (into the crusher's hopper, js/quarryramp.js: lip is the box's hinge)
        else if (typeof _vehEmitPuff === 'function' && i % 2 === 0) {
          const gy = typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(back.x, back.z) + 0.35 : 0.35;
          _vehEmitPuff(back.x + (Math.random() - 0.5) * 0.8, gy, back.z + (Math.random() - 0.5) * 0.8, dust, 1.0, 0.8, (Math.random() - 0.5) * 0.6, 0.55, (Math.random() - 0.5) * 0.6);
        }
        if (stone && i % 3 === 0) { rwHeapAdd(stone.road, back, 2.2, vol / 4); earthFlush(true); }
        await earthWait(120);
      }
      m.updateMatrixWorld(true);
      if (!opts.noPile && !stone) {
        earthPile(back.x, back.z, vol, 2.2);
        earthFlush(true);
      }
      if (load) { load.visible = false; load.position.copy(start); load.scale.copy(size); }
      await earthWait(700);
      u.bed.rotation.z = 0;
      return back;
    }
if (typeof rwTipTruck === 'function') {
  // (paving: the step says so. Read off the card, every "paved road" was hot mix: the crushed base made no heap, BUG-808)
  // (road: the one the base is for; its heap is kept with it, as stone, till the grader has spread it)
  rwTipTruck = async function (v, paving = false, road = null) {
    // (he climbs in to tip it: the box went up with him beside the truck, or at the roller. false: he could not get to it)
    return workFromSeat(v, async () => { await truckTip(v, 1.6, paving ? { noPile: true } : { stone: { road } }); return true; }, paving ? 'Tipping the hot mix into the paver' : 'Tipping the base');
  };
}
