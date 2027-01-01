// Kelo-bot-1 — js/grading.js
// Loaded after cabs.js. The motor grader really grades (the pilot for machines that do their job):
//   - The moldboard is a working blade: it lifts, swings on its circle (angle), tilts (pitch) and banks
//     (one end lower, for the crown), and the front frame articulates. In the cab (js/cabs.js) the
//     L LIFT / ARTIC / CIRCLE / TILT / R LIFT levers move with it and his hands go to them.
//   - On the road job's grading step (js/roadworks.js RW_STEP_RUN.grade) he makes two passes. The first
//     cuts the high spots down to a straight grade between the road's two ends and fills the low ones;
//     the surplus rolls off the trailing end of the angled blade as a windrow along the shoulder that
//     grows as he goes. The second pass comes back the other way, pulls most of the windrow in, and
//     puts the crown in the road (a 4% fall to each side so rain runs off).
//   - The ground really changes: the grade lives on the road's own world edit (e.grade, in
//     state.worldEdits), and getAnalyticalGroundHeight adds it (gradeRaiseAt, called from
//     groundAboveNatural in js/scene.js), so it is walked and driven on, saved, drawn after a reload,
//     and gone with the world reset (freshWorldReset empties worldEdits). Old saves have no e.grade.
//   - The terrain mesh is re-shaped round the blade every 1.2 s while he grades (2.5 s on Low), never per
//     frame; the windrow gets its own lumpy loose-dirt strip on Medium and High (part of the road's mesh,
//     redrawn with it), and loose-dirt ground colour on every level.

const GRADE_K = [0, 0.75, 1];        // share of the cut and fill done after 0, 1, 2 passes
const GRADE_C = [0, 0.35, 1];        // share of the crown
const GRADE_W = [0, 1, 0.4];         // share of the windrow left on the shoulder
const GRADE_CROWN = 0.04;            // 4% cross-fall each side of the centreline
const GRADE_SHOULDER = 1.3;          // the cut or fill blends back into the natural ground over this
const GRADE_END = 1.6;               // ...and past each end of the road
const GRADE_WR_OFF = 0.55, GRADE_WR_HALF = 0.75;   // the windrow's centre past the edge, and its half width
const GRADE_STATIONS = 24;

// --- The ground: which roads are graded, and how much they change it --------------------------------
const gradeCache = { src: null, n: -1, ver: -1, list: [] };
let gradeVer = 0;
function gradeList() {
      const W = typeof state !== 'undefined' && state ? state.worldEdits : null;
      if (!W || !W.length) return gradeCache.list.length ? (gradeCache.list = []) : gradeCache.list;
      if (gradeCache.src === W && gradeCache.n === W.length && gradeCache.ver === gradeVer) return gradeCache.list;
      gradeCache.src = W; gradeCache.n = W.length; gradeCache.ver = gradeVer;
      gradeCache.list = W.filter(e => e && e.type === 'road' && e.grade && Number.isFinite(e.grade.h0)).map(e => {
        const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len;
        const half = (e.width || (typeof RW_LANE_UNITS === 'number' ? RW_LANE_UNITS : 5.6)) / 2 + 0.3;
        const pad = half + GRADE_WR_OFF + GRADE_WR_HALF + GRADE_SHOULDER + GRADE_END;
        return { e, len, dx, dz, px: dz, pz: -dx, half, minX: Math.min(e.x, e.toX) - pad, maxX: Math.max(e.x, e.toX) + pad, minZ: Math.min(e.z, e.toZ) - pad, maxZ: Math.max(e.z, e.toZ) + pad };
      });
      return gradeCache.list;
    }
function gradeDirty() { gradeVer++; }
function gradeSmooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
// How far each pass has got at a point `s` units along the road: { k, c, w } (cut/fill, crown, windrow)
const _gradeSt = { k: 0, c: 0, w: 0 };
function gradeStateAt(G, s, len) {
      const done = Math.max(0, Math.min(2, G.done || 0));
      let r = 0, n = done;
      const cur = G.cur;
      if (cur && s >= cur.p0 * len - 0.8 && s <= cur.p1 * len + 0.8) {
        n = cur.n;
        r = cur.dir > 0 ? gradeSmooth((cur.prog * len - s) / 1.2 + 0.5) : gradeSmooth((s - cur.prog * len) / 1.2 + 0.5);
      }
      _gradeSt.k = GRADE_K[done] + (GRADE_K[n] - GRADE_K[done]) * r;
      _gradeSt.c = GRADE_C[done] + (GRADE_C[n] - GRADE_C[done]) * r;
      _gradeSt.w = GRADE_W[done] + (GRADE_W[n] - GRADE_W[done]) * r;
      return _gradeSt;
    }
function gradeWindrowAt(G, f) {
      const wr = G.wr || [];
      if (!wr.length) return 0;
      const i = Math.max(0, Math.min(wr.length - 1, f * (wr.length - 1))), i0 = Math.floor(i), i1 = Math.min(wr.length - 1, i0 + 1);
      return (wr[i0] || 0) + ((wr[i1] || 0) - (wr[i0] || 0)) * (i - i0);
    }
// The graded ground's change at (x, z) from the natural ground `base` there; parts.cut / parts.wr say
// how much is the cut-and-fill and how much the windrow (for the ground's colour)
const gradeParts = { cut: 0, wr: 0 };
function gradeRaiseAt(x, z, base) {
      const L = gradeList();
      gradeParts.cut = gradeParts.wr = 0;
      if (!L.length) return 0;
      let d = 0;
      for (const R of L) {
        if (x < R.minX || x > R.maxX || z < R.minZ || z > R.maxZ) continue;
        const e = R.e, G = e.grade, rx = x - e.x, rz = z - e.z;
        const s = rx * R.dx + rz * R.dz, o = rx * R.px + rz * R.pz;
        if (s < -GRADE_END || s > R.len + GRADE_END) continue;
        const sc = Math.max(0, Math.min(R.len, s)), f = sc / R.len;
        const wS = s < 0 ? 1 - gradeSmooth(-s / GRADE_END) : s > R.len ? 1 - gradeSmooth((s - R.len) / GRADE_END) : 1;
        const st = gradeStateAt(G, sc, R.len);
        const ao = Math.abs(o);
        if (st.k > 0 && ao < R.half + GRADE_SHOULDER) {
          const wA = ao <= R.half ? 1 : 1 - gradeSmooth((ao - R.half) / GRADE_SHOULDER);
          const T = G.h0 + (G.h1 - G.h0) * f + GRADE_CROWN * R.half * st.c * Math.max(0, 1 - (o / R.half) * (o / R.half));
          const c = (T - base) * st.k * wA * wS;
          d += c; gradeParts.cut += c;
        }
        if (st.w > 0) {
          const ow = (G.side || 1) * (R.half + GRADE_WR_OFF), q = (o - ow) / GRADE_WR_HALF;
          if (q > -1 && q < 1) {
            const w = gradeWindrowAt(G, f) * st.w * wS * (1 - q * q);
            d += w; gradeParts.wr += w;
          }
        }
      }
      return d;
    }

// --- Planning the grade: a straight line between the two ends, and how much the cut leaves over -----
function gradePlan(e) {
      if (e.grade && Number.isFinite(e.grade.h0)) return e.grade;
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len, px = dz, pz = -dx;
      const half = (e.width || RW_LANE_UNITS) / 2 + 0.3;
      const N = (s, o) => getAnalyticalGroundHeight(e.x + dx * s + px * o, e.z + dz * s + pz * o);
      const endH = s => (N(s, 0) * 2 + N(s, half * 0.6) + N(s, -half * 0.6)) / 4;
      const h0 = endH(0), h1 = endH(len);
      // Along the road, the material the blade cuts more than it needs to fill rolls along with it
      const wr = [];
      let cum = 0;
      for (let i = 0; i < GRADE_STATIONS; i++) {
        const s = len * i / (GRADE_STATIONS - 1), T = h0 + (h1 - h0) * s / len;
        let net = 0;
        for (let j = -4; j <= 4; j++) net += (N(s, half * j / 4) - T) * (half / 4);
        cum = Math.max(0, cum * 0.82 + (net > 0 ? net * 0.8 : net * 0.35) + 0.05);
        wr.push(Math.round(Math.max(0.18, Math.min(0.5, 0.18 + cum * 0.08)) * 100) / 100);
      }
      // the earth moved: every cut and fill between the edges, in m³
      let vol = 0;
      for (let s = 0; s <= len; s += 1) for (let o = -half; o <= half; o += 0.5) vol += Math.abs(N(s, o) - (h0 + (h1 - h0) * s / len)) * 0.5;
      const m3 = Math.round(vol / Math.pow(typeof RW_UNITS_PER_M === 'number' ? RW_UNITS_PER_M : 1.6, 3));
      e.grade = { v: 1, m3, h0: Math.round(h0 * 1000) / 1000, h1: Math.round(h1 * 1000) / 1000, side: 1, wr, done: 0, cur: null };
      gradeDirty();
      return e.grade;
    }

// --- The blade, the frame and the dirt on the blade -------------------------------------------------
// gradeWork: the pass he is making now ({ vid, e, mode: 'cut' | 'spread', p0, p1 }), or null
let gradeWork = null;
function gradeSetup(m) {
      const board = m.userData.blade, b = board && board.parent;
      if (!board || !b) { m.userData.grd = null; return; }
      // The front frame (the arch, the circle and blade, the front axle) swings on the articulation joint
      // (a model with its own front frame, js/heavymodels.js, gives it as userData.front)
      let pivot = m.userData.front;
      if (!pivot || !pivot.isObject3D) {
        pivot = new THREE.Group();
        pivot.position.set(-0.6, 0, 0);
        b.children.slice().forEach(c => { if (c.position.x > -0.3) { b.remove(c); c.position.x += 0.6; pivot.add(c); } });
        b.add(pivot);
      }
      // A roll of dirt in front of the moldboard, bigger at the trailing end, shown while it cuts
      const roll = new THREE.Group();
      roll.position.set(0.42, -0.24, 0);
      const dirt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.27, m.userData.bladeLen ? m.userData.bladeLen * 0.84 : 3.6, 10, 3), new THREE.MeshStandardMaterial({ color: 0x6f4b2c, roughness: 1, flatShading: true }));
      dirt.rotation.x = Math.PI / 2;
      roll.add(dirt);
      roll.visible = false;
      board.add(roll);
      m.userData.grd = { board, pivot, roll, base: { y: board.position.y, ry: board.rotation.y }, lift: 0, angle: board.rotation.y, bank: 0, tilt: 0, artic: 0, load: 0, mode: 'carry', adj: 0, adjAt: 0, pass: 0 };
    }
function gradeEdgeCm(m) {
      const d = m.userData.grd;
      if (!d) return 0;
      return Math.round((0.29 - d.lift * 0.32) / 1.6 * 100);
    }
const _gradeP = new THREE.Vector3();
let gradeLastNow = 0;
function gradeFrame(now) {
      const dt = gradeLastNow ? Math.min(0.1, Math.max(0, (now - gradeLastNow) / 1000)) : 1 / 60;
      gradeLastNow = now;
      if (!state.vehicles) return;
      for (const v of state.vehicles) {
        if (v.kind !== 'grader') continue;
        const m = vehicleMeshes[v.id];
        if (!m || !m.parent) continue;
        if (m.userData.grd === undefined) gradeSetup(m);
        const d = m.userData.grd;
        if (!d) continue;
        const riding = state.riding === v.id;
        const rs = typeof vehicleRideStates !== 'undefined' ? vehicleRideStates.get(m) : null;
        const moving = rs && Math.abs(rs.speed) > 0.1;
        // Working: riding, on the strip and lined up with it
        let mode = 'carry', here = 0;
        const W = gradeWork;
        if (riding && W && W.vid === v.id && W.e) {
          const e = W.e, len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len;
          const rx = m.position.x - e.x, rz = m.position.z - e.z, s = rx * dx + rz * dz, o = rx * dz - rz * dx;
          const a = m.rotation.y, fx = Math.cos(a), fz = -Math.sin(a);
          const lined = Math.abs(fx * dx + fz * dz) > 0.9;
          if (lined && Math.abs(o) < (e.width || RW_LANE_UNITS) && s > W.p0 * len - 1.5 && s < W.p1 * len + 1.5) mode = W.mode;
          if (mode === 'cut' && e.grade) {
            // how much is still to come off right under the blade (the operator follows the stakes)
            const bx = m.position.x + fx * 2.4, bz = m.position.z + fz * 2.4;
            const f = Math.max(0, Math.min(1, ((bx - e.x) * dx + (bz - e.z) * dz) / len));
            here = getAnalyticalGroundHeight(bx, bz) - (e.grade.h0 + (e.grade.h1 - e.grade.h0) * f);
          }
        }
        if (d.demo) mode = d.demo;            // (a set mode, for showing the controls)
        d.mode = mode;
        // The operator's small lift corrections, every few seconds, not continuously
        if (mode === 'cut' && now - d.adjAt > 3200) { d.adjAt = now; d.adj = Math.max(-0.12, Math.min(0.12, here * 0.6)); }
        if (mode !== 'cut') d.adj = 0;
        const steer = rs ? rs.steer : 0;
        const want = mode === 'cut' ? { lift: 1 + d.adj, angle: 0.62, bank: -0.015, tilt: 0.12, artic: 0.12 }
          // (left: the second pass of a road, forward with the blade angled the other way, so the windrow on the right
          // shoulder rolls in to the middle and the crown keeps its side)
          : mode === 'spread' ? { lift: 0.85, angle: W && W.left ? -0.5 : 0.5, bank: W && W.left ? -0.035 : 0.035, tilt: -0.04, artic: W && W.left ? 0.08 : -0.08 }
          : { lift: 0, angle: d.base.ry, bank: 0, tilt: 0, artic: 0 };
        want.artic = Math.max(-0.35, Math.min(0.35, want.artic + steer * 0.6));
        const step = (cur, goal, rate) => cur + Math.sign(goal - cur) * Math.min(Math.abs(goal - cur), rate * dt);
        d.lift = step(d.lift, want.lift, 0.7);
        d.angle = step(d.angle, want.angle, 0.4);
        d.bank = step(d.bank, want.bank, 0.06);
        d.tilt = step(d.tilt, want.tilt, 0.2);
        d.artic = step(d.artic, want.artic, 0.25);
        d.load = dampTo(d.load, mode === 'cut' && moving ? Math.max(0.35, Math.min(1, 0.45 + here * 3)) : mode === 'spread' && moving ? 0.45 : 0, 1.4, dt);
        d.board.position.y = d.base.y + 0.2 - d.lift * 0.32;
        d.board.rotation.set(d.bank, d.angle, d.tilt);
        d.pivot.rotation.y = d.artic;
        d.roll.visible = d.load > 0.04;
        if (d.roll.visible) d.roll.scale.set(d.load, d.load, 1);
        if ((mode === 'cut' || mode === 'spread') && moving && typeof _vehEmitPuff === 'function') {
          d.sprayAt = (d.sprayAt || 0) + dt;
          if (d.sprayAt >= 0.12) {
            d.sprayAt = 0;
            const gSide = (W && W.e && W.e.grade ? W.e.grade.side : 1) || 1;
            const p = _gradeP.set(0.35, -0.15, gSide * 1.15);
            d.board.localToWorld(p);
            const col = mode === 'cut' ? 0x7d5a38 : 0x9ca3af;
            _vehEmitPuff(p.x, p.y + 0.08, p.z, col, 0.55, 0.65, (Math.random() - 0.5) * 0.5, 0.45 + Math.random() * 0.25, (Math.random() - 0.5) * 0.5);
          }
        }
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(gradeFrame);

// --- The terrain: re-shaped round the blade as he goes, and coloured where the windrow lies ----------
const gradeLoose = new THREE.Color(0x7d5a38);
function gradeRefreshAt(x, z, r) {
      if (typeof refreshTerrainAround !== 'function' || !terrainGroundMesh) return;
      refreshTerrainAround(x, z, r);
      gradeTint(x, z, r);
    }
function gradeTint(x, z, r) {
      if (!terrainGroundMesh) return;
      const c = new THREE.Color();
      for (const mesh of [terrainGroundMesh, ...(typeof groundPatchMeshes === 'function' ? groundPatchMeshes() : [])]) {
        const geo = mesh.geometry, pos = geo.attributes.position, col = geo.attributes.color;
        if (!col) continue;
        const ox = mesh.position.x, oz = mesh.position.z;
        let any = false;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i) + ox, vz = pos.getZ(i) + oz;
          if (Math.abs(vx - x) > r || Math.abs(vz - z) > r) continue;
          gradeRaiseAt(vx, vz, 0);
          if (gradeParts.wr > 0.04) {
            c.copy(gradeLoose);
            if (typeof mottleGround === 'function') mottleGround(c, vx, vz, 0.12);
            col.setXYZ(i, c.r, c.g, c.b);
            any = true;
          }
        }
        if (any) col.needsUpdate = true;
      }
    }
function gradeRefreshRoad(e) {
      const cx = (e.x + e.toX) / 2, cz = (e.z + e.toZ) / 2, r = Math.hypot(e.toX - e.x, e.toZ - e.z) / 2 + 8;
      gradeRefreshAt(cx, cz, r);
    }

// --- The windrow's own strip of loose dirt (Medium and High), drawn with the road ---------------------
const gradeWindrowMat = new THREE.MeshStandardMaterial({ color: 0x765335, roughness: 1, flatShading: true });
function gradeWindrowMesh(e) {
      const G = e.grade;
      if (!G || (typeof graphicsLevel === 'string' && graphicsLevel === 'fast')) return null;
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len, px = dz, pz = -dx;
      const half = (e.width || RW_LANE_UNITS) / 2 + 0.3, ow = (G.side || 1) * (half + GRADE_WR_OFF);
      const cols = [-1, -0.5, 0, 0.5, 1], pos = [], idx = [];
      let prev = -1;
      for (let s = 0; s <= len + 1e-6; s += 0.4) {
        const st = gradeStateAt(G, s, len), h = gradeWindrowAt(G, s / len) * st.w;
        if (h < 0.03) { prev = -1; continue; }
        const base = pos.length / 3;
        cols.forEach((q, j) => {
          const o = ow + q * GRADE_WR_HALF * 0.95, x = e.x + dx * s + px * o, z = e.z + dz * s + pz * o;
          const lump = (j === 0 || j === 4) ? 0 : (Math.sin(s * 7.3 + j * 2.1) * 0.5 + Math.sin(s * 3.1 + j) * 0.5) * 0.035;
          pos.push(x, getAnalyticalGroundHeight(x, z) + 0.02 + lump, z);
        });
        if (prev >= 0) for (let j = 0; j < 4; j++) idx.push(prev + j, base + j, prev + j + 1, prev + j + 1, base + j, base + j + 1);
        prev = base;
      }
      if (!idx.length) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      if (geo.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } geo.setIndex(idx); geo.computeVertexNormals(); }
      const mesh = new THREE.Mesh(geo, gradeWindrowMat);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      mesh.name = 'windrow';
      mesh.userData.pushedOver = true;   // (loose earth, driven through and bladed away: it shut the end of the road to the grader that heaped it, BUG-572)
      return mesh;
    }
if (typeof proRoadMesh === 'function') {
  const gradeBaseProRoadMesh = proRoadMesh;
  proRoadMesh = function (e) {
      const g = gradeBaseProRoadMesh(e);
      if (g && e && e.grade && !e.ditches) { const w = gradeWindrowMesh(e);   // (the ditch is dug where it lay)
        if (w) g.add(w); }
      return g;
    };
}

// --- The grading passes (the road job's grading step) --------------------------------------------------
function gradeWatch(e, v) {
      const G = e.grade, cur = G.cur;
      let lastAt = 0, lastShown = cur.prog, lastX = state.botPos.x, lastZ = state.botPos.z;
      const timer = setInterval(() => {
        try {
          const m = vehicleMeshes[v.id], d = m && m.userData.grd;
          if (!d || d.mode === 'carry') return;
          const f = rwProgressOf(e);
          cur.prog = cur.dir > 0 ? Math.max(cur.prog, Math.min(cur.p1, f)) : Math.min(cur.prog, Math.max(cur.p0, f));
          const now = performance.now(), every = typeof graphicsLevel === 'string' && graphicsLevel === 'fast' ? 900 : 350;
          if (now - lastAt > every && Math.hypot(state.botPos.x - lastX, state.botPos.z - lastZ) > 0.35) {
            lastAt = now; lastX = state.botPos.x; lastZ = state.botPos.z;
            gradeRefreshAt(m.position.x, m.position.z, 7);
          }
          if (Math.abs(cur.prog - lastShown) > 0.025) {
            lastShown = cur.prog;
            rwRender(e);
            gradeRefreshRoad(e);
          }
        } catch (err) {}
      }, 250);
      return () => clearInterval(timer);
    }
function gradeStartPass(e, n, p0, p1, dir) {
      const G = gradePlan(e);
      G.cur = { n, p0, p1, dir, prog: dir > 0 ? p0 : p1 };
      gradeDirty();
    }
function gradeEndPass(e) {
      const G = e.grade;
      if (!G || !G.cur) return;
      G.done = Math.max(G.done || 0, G.cur.n);
      G.cur = null;
      gradeDirty();
      rwRender(e);
      gradeRefreshRoad(e);
    }
// One pass to its end: if the drive stops short (something in the way, a slow machine), he carries on
// from where he got to, up to three more times, so a pass is only counted done where he really went.
// He stays in the seat (js/vehicles.js driveVehicle stayIn, seated) for the way back and the next pass
async function gradeDriveTo(e, v, target, endF, dir, label) {
      for (let i = 0; i < 4; i++) {
        if ((await driveVehicle(v, target, i ? `${label} (carrying on)` : label, { seated: true, stayIn: true })) === false) return 'unreachable';
        const f = rwProgressOf(e);
        if (dir > 0 ? f >= endF - 0.04 : f <= endF + 0.04) return true;
      }
      return false;
    }
// Out of the seat where the grader stands, along the climb (js/vehicles.js vehClimbStart)
async function gradeGetOff(v) {
      if (state.riding !== v.id) return;
      state.riding = null; state.ridingMode = null; state.ridingSpeed = 1;
      v.x = Math.round(v.x * 100) / 100; v.z = Math.round(v.z * 100) / 100;
      vehClimbStart(v, 'out', state.botPos, boardingSpot(v));
      await vehWaitClimb();
      state.targetPos = { ...state.botPos };
    }

// --- Backing up between passes (BUG-74) -----------------------------------------------------------------
// A road job is at most 36 u (22.5 m) and the grader is 10 m long: there is no room to turn it round at the road's
// end, and a real operator doesn't on so short a pass: blade up, straight back to the start, and the next pass
// forward again.
const GRADE_REAR = 4.2;          // the tandem's middle behind the model's origin: backing up, that is what follows the line
const GRADE_BACK_SPEED = 2.4;    // units a second (5.4 km/h)
const GRADE_BACK_STRAIGHT = 2;   // the last of it dead straight
// Poses from `from` back to `to` ({x, z, ry}): the tandem follows a smooth steered curve onto the road's line. Null
// when that takes a tighter turn than the machine's circle R, or `to` is not behind it.
function gradeBackPoses(from, to, R) {
      const F = r => ({ x: Math.cos(r), z: -Math.sin(r) }), f = F(to.ry), sd = { x: -f.z, z: f.x }, g = F(from.ry);
      const ax = from.x - g.x * GRADE_REAR, az = from.z - g.z * GRADE_REAR, bx = to.x - f.x * GRADE_REAR, bz = to.z - f.z * GRADE_REAR;
      const D = (ax - bx) * f.x + (az - bz) * f.z, w0 = (ax - bx) * sd.x + (az - bz) * sd.z;
      const dh = Math.atan2(Math.sin(from.ry - to.ry), Math.cos(from.ry - to.ry)), L = D - GRADE_BACK_STRAIGHT;
      if (!(L > 3) || Math.abs(dh) > 0.6) return null;
      const m = -Math.tan(dh) * L;
      const w = q => w0 * (3 * q * q - 2 * q * q * q) + m * (q * q * q - q * q);
      const dw = q => (w0 * (6 * q - 6 * q * q) + m * (3 * q * q - 2 * q)) / L;
      const bend = q => Math.abs(w0 * (6 - 12 * q) + m * (6 * q - 2)) / (L * L);
      if (Math.max(bend(0), bend(1)) > 1 / R) return null;
      const n = Math.max(2, Math.ceil(D / 0.2)), out = [];
      for (let i = 0; i <= n; i++) {
        const u = D * (1 - i / n), q = Math.max(0, (u - GRADE_BACK_STRAIGHT) / L), o = q ? w(q) : 0, r = to.ry - (q ? Math.atan(dw(q)) : 0), h = F(r);
        out.push({ x: bx + f.x * u + sd.x * o + h.x * GRADE_REAR, z: bz + f.z * u + sd.z * o + h.z * GRADE_REAR, ry: r });
      }
      return out;
    }
// Back the grader up to `to` with him in the seat. False (it stays where it is) with no way straight back.
async function gradeBackUp(v, to, label) {
      const mesh = vehicleMeshes[v.id];
      if (state.riding !== v.id || !mesh) return false;
      const me = drvSize(v, mesh), poses = gradeBackPoses({ x: state.botPos.x, z: state.botPos.z, ry: state.botRotY - Math.PI / 2 }, to, me.turnR);
      if (!poses) return false;
      const others = drvOtherVehicles(me), pts = manFootprint(me);
      if (others.length && poses.some(p => { const c = Math.cos(p.ry), s = Math.sin(p.ry); return pts.some(([a, b]) => others.some(o => drvInBox(o, p.x + c * a + s * b, p.z - s * a + c * b, 0.25))); })) return false;
      state.moodTitle = label;
      state.speechBubble = 'Blade up, and straight back to the start for the second pass. No room to swing ten metres of grader round here.';
      renderAllUI();
      const cum = [0];
      for (let i = 1; i < poses.length; i++) cum.push(cum[i - 1] + Math.hypot(poses[i].x - poses[i - 1].x, poses[i].z - poses[i - 1].z));
      const len = cum[cum.length - 1], ms = len / GRADE_BACK_SPEED * 1500, r0 = state.botRotY - Math.PI / 2;
      const at = t => {
        const k = Math.min(1, t / ms), s = len * k * k * (3 - 2 * k);
        let j = 0; while (j < poses.length - 2 && cum[j + 1] < s) j++;
        const a = poses[j], b = poses[j + 1], u = Math.max(0, Math.min(1, (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j])));
        return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, rotY: a.ry + (b.ry - a.ry) * u };
      };
      const ran = typeof vsClock === 'function' ? vsClock(v, at) : keloClock();
      let ok = true;
      for (let i = 0; ;) {
        if (ran.over && ran.over()) { ok = false; break; }
        const k = Math.min(1, ran() / ms), s = len * k * k * (3 - 2 * k);
        while (i < poses.length - 2 && cum[i + 1] < s) i++;
        const a = poses[i], b = poses[i + 1], u = Math.max(0, Math.min(1, (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]))), ry = a.ry + (b.ry - a.ry) * u;
        state.botPos = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
        state.targetPos = { ...state.botPos };
        // (on the same turn of the circle as he had)
        state.botRotY = r0 + Math.atan2(Math.sin(ry - r0), Math.cos(ry - r0)) + Math.PI / 2;
        if (k >= 1) break;
        await keloNextFrame();
      }
      v.x = state.botPos.x; v.z = state.botPos.z; v.rotY = state.botRotY - Math.PI / 2;
      if (typeof burnFuel === 'function') burnFuel(v, len);
      if (typeof wearVehicle === 'function') wearVehicle(v, len);
      return ok;
    }
async function gradeRoadPasses(t, stage, say, opts = {}) {
      const v = rwGearOwned('grader');
      try { return await gradeRoadPassesRun(t, stage, say, opts); } finally { if (v) await gradeGetOff(v); }
    }
async function gradeRoadPassesRun(t, stage, say, opts) {
      const e = rwEdit(t), v = rwGearOwned('grader');
      if (!e || !v) return false;
      const [r0, r1] = rwSecRange(t);
      const from = opts.from ?? r0, to = opts.to ?? r1;
      const name = rwPlain(v.name).replace(/ with .*$/, '');
      state.speechBubble = say;
      const a = rwAlong(e, from), b = rwAlong(e, to), ry = Math.atan2(-(e.toZ - e.z), e.toX - e.x);
      // (facing down the road from the start: both passes go forward along it)
      if ((await driveVehicle(v, a, `Bringing the ${name} to the start`, { rotY: ry, stayIn: true })) === false) return 'unreachable';
      const G = gradePlan(e);
      // First pass: cut to the grade, the windrow rolling off the trailing end
      if ((G.done || 0) < 1) {
        gradeStartPass(e, 1, from, to, 1);
        gradeWork = { vid: v.id, e, mode: 'cut', p0: from, p1: to };
        state.speechBubble = 'Blade down, angled to the right: cutting the high spots to the stakes. The cut rolls off the end into a windrow.';
        const stopStage = rwWatch(e, stage, from, to), stopGrade = gradeWatch(e, v);
        let g1;
        try { g1 = await gradeDriveTo(e, v, b, to, 1, `${rwStepName(t)}: first pass, cutting`); }
        finally { stopStage(); stopGrade(); gradeWork = null; gradeEndPass(e); }
        if (g1 === 'unreachable') return g1;
        // (blade up and back along what he has just cut; something parked behind him: driven round to the start)
        const again = `${rwStepName(t)}: backing up for the second pass`;
        if (!(await gradeBackUp(v, { ...a, ry }, again)) && (await driveVehicle(v, a, again, { rotY: ry, seated: true, stayIn: true })) === false) return 'unreachable';
      }
      // Second pass, forward again with the blade angled to the left: pull the windrow in, fill the low spots and
      // put the crown in
      gradeStartPass(e, 2, from, to, 1);
      gradeWork = { vid: v.id, e, mode: 'spread', p0: from, p1: to, left: true };
      state.speechBubble = 'Blade angled the other way: pulling the windrow in to fill the low spots, and crowning the road so rain runs off.';
      const stop2 = gradeWatch(e, v);
      let g2;
      try { g2 = await gradeDriveTo(e, v, b, to, 1, `${rwStepName(t)}: second pass, crowning`); }
      finally { stop2(); gradeWork = null; gradeEndPass(e); }
      if (g2 === 'unreachable') return g2;
      const gr = RW_GEAR.grader;
      if (gr && gr.skill && typeof gainSkill === 'function') gainSkill(gr.skill[0], gr.skill[1], 5);
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z), moved = gradeMovedM3(e);
      if (typeof addDiaryEntry === 'function') try { addDiaryEntry(`I graded ${Math.round(len / RW_UNITS_PER_M)} m of road with the motor grader: about ${moved} m³ cut off the high spots and into the low ones, a windrow along the shoulder, and a crown so the rain runs off.`, { title: 'Graded the road', emoji: '🚜' }); } catch (err) {}
      return true;
    }
// A diary page about a job just finished (the grader here, the dozer in js/earthworks.js, the shots in
// js/blasting.js): headed with what he was doing, unless the job gives its own title
function addDiaryEntry(text, { time = 'On the Job', location = 'The road works', title = '', emoji = '' } = {}) {
      if (!text || !Array.isArray(state.diaryEntries)) return;
      state.diaryEntries.unshift({
        time, location,
        mood: `${emoji || state.moodEmoji || '🚧'} ${title || state.moodTitle || 'A job done'}`.slice(0, 80),
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, ${text}`.slice(0, 600)
      });
      if (typeof renderAllUI === 'function') renderAllUI();
    }
// About how much earth the grade moves (m³), worked out when the grade is planned
function gradeMovedM3(e) { return e.grade && Number.isFinite(e.grade.m3) ? e.grade.m3 : 0; }

// The grader's passes go through here: grading a road shapes the ground; any other grader pass
// (spreading the base, a runway section) lowers the blade to spread while he drives the strip
if (typeof rwPass === 'function') {
  const gradeBaseRwPass = rwPass;
  rwPass = async function (t, gearKey, stage, say, opts = {}) {
      if (gearKey !== 'grader') return gradeBaseRwPass(t, gearKey, stage, say, opts);
      const e = rwEdit(t), v = rwGearOwned('grader');
      if (e && v && !t.data.runway) await rwClearLine(e, [v.id]);
      if (e && v && stage === 'graded' && !e.runway && !t.data.runway) return gradeRoadPasses(t, stage, say, opts);
      const [r0, r1] = rwSecRange(t);
      gradeWork = e && v ? { vid: v.id, e, mode: 'spread', p0: opts.from ?? r0, p1: opts.to ?? r1 } : null;
      try { return await gradeBaseRwPass(t, gearKey, stage, say, opts); } finally { gradeWork = null; }
    };
}

// After a load the ground's shape comes back by itself (getAnalyticalGroundHeight); its windrow colour
// is put back once the terrain exists
let gradeTinted = false;
setInterval(() => {
  if (gradeTinted || typeof terrainGroundMesh === 'undefined' || !terrainGroundMesh) return;
  gradeTinted = true;
  try { gradeList().forEach(R => gradeTint((R.e.x + R.e.toX) / 2, (R.e.z + R.e.toZ) / 2, R.len / 2 + 8)); } catch (e) {}
}, 1500);
