// Kelo-bot-1 — js/gmcasting.js
// Loaded after machinelooks.js. The casting of the Haas GM-2-5AX gantry mill (key 'taurus'), as it comes from the foundry and as the mill leaves it:
// a bronze ship propeller, or a grey bar for the long parts (spars, beams, housings). Blender: tools/blender/workshop/machines/castings.py. The cast
// top and the milled top have their faces sorted the way the cutter goes over them, so what it has passed is bright metal and the rest is as cast.
// Also its lifting eye, the mill at work while he is away, and the way he climbs up to the table.
const GM_LANES = 10, GM_LEAD = 0.125;      // passes side by side; the part of the cut that is the way down to the metal, and up from it
const GM_EYE = { hook: 0.10, grip: 0.20 };  // metres over the casting's top: the hook's bowl in the eye's ring, his hands on the hook's block
function gmFormOf(name) { return /spar|beam|gantry(?!-milled| mill)|plate|housing/i.test(String(name || '')) ? 'bar' : 'propeller'; }
function gmForm() { try { return workshopState().gmForm === 'bar' ? 'bar' : 'propeller'; } catch (e) { return 'propeller'; } }

// The job is planned: the casting that waits for it (or is still to come) is the one it is made of. One that somebody is looking at stays what it is.
function gmFormFor(name) {
      const w = workshopState(), form = gmFormOf(name);
      w.gmForm = form;
      const m = typeof wnModels !== 'undefined' && wnModels.taurus;
      if (typeof scene === 'undefined' || !scene || w.gmTable) return;
      if (m && mlInSight(m)) return;
      if (m && m.userData.work) { m.userData.work.children[0].userData.form = form; gmFill(m.userData.work.children[0]); }
      scene.children.forEach(o => { if (o.userData && o.userData.skid) o.userData.skid.traverse(c => { if (c.name === 'casting' && c.children[0] && c.children[0].userData.form && c.children[0].userData.form !== form) { c.children[0].userData.form = form; gmFill(c.children[0]); } }); });
    }
// The milled top over x, z of its middle, metres (before the file is here: the block's)
function gmTopAt(metal, x, z) { const S = GM_SHAPES[metal.userData.form]; return S && S.top ? S.top(x, z) : GM_CASTING.h; }

// --- The metal ---------------------------------------------------------------------------------------------------------------------------
const GM_SHAPES = {};      // form -> { skin: [{ g, mat }], raw, cut: { g, keys, mat }, top(x, z) }
let gmFace = null;
// the face mill's marks: arcs close behind one another, one lane wide
function gmMarks() {
      if (gmFace) return gmFace;
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d'); x.fillStyle = '#8c8c8c'; x.fillRect(0, 0, 256, 256);
      for (let i = -14; i < 34; i++) { x.strokeStyle = i % 2 ? '#a9a9a9' : '#6d6d6d'; x.lineWidth = 3.4; x.beginPath(); x.arc(i * 8 - 90, 128, 150, -1.05, 1.05); x.stroke(); }
      gmFace = new THREE.CanvasTexture(c); gmFace.wrapS = gmFace.wrapT = THREE.RepeatWrapping; gmFace.anisotropy = 8;
      return gmFace;
    }
const GM_MATS = {};
function gmMat(name) {
      if (!/Milled$/.test(name)) return mmMat(name);
      if (!GM_MATS[name]) {
        const m = GM_MATS[name] = mmMat(name).clone();
        Object.assign(m, { map: null, normalMap: null, roughnessMap: gmMarks(), bumpMap: gmMarks(), bumpScale: 0.6 });
        m.userData = { ...m.userData, shared: true, keepMap: true };
      }
      return GM_MATS[name];
    }
// how far the job is as the cutter stands over x, z (0..1 from side to side): lane after lane, there and back
function gmWide(form) { return form === 'bar' ? 0.5 : GM_CASTING.w; }   // (how far each pass goes, metres)
function gmKey(x, z, form) {
      const C = GM_CASTING, lane = Math.max(0, Math.min(GM_LANES - 1, Math.round((z / (C.d - 0.16) + 0.5) * (GM_LANES - 1)))), a = Math.max(0, Math.min(0.999, x / gmWide(form) + 0.5));
      return (lane + (lane % 2 ? 0.999 - a : a)) / GM_LANES;
    }
function gmShapes(scene) { for (const _ of gmShapesSteps(scene)); return GM_SHAPES; }
// (as the file comes, half a second into play or three: 22 ms in one go)
function* gmShapesSteps(scene) {
      const by = {}, files = [];
      scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isMesh) files.push(o); });
      for (const o of files) { yield; const n = mlSplit(o.name), g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); (by[n.part] = by[n.part] || []).push({ g, mat: o.material.name || n.mat }); }
      const top = (q, form) => {
        const P = q.g.attributes.position, I = q.g.index.array, n = I.length / 3, k = new Float32Array(n), ord = [], uv = new Float32Array(P.count * 2);
        for (let i = 0; i < n; i++) { let x = 0, z = 0; for (let j = 0; j < 3; j++) { x += P.getX(I[i * 3 + j]) / 3; z += P.getZ(I[i * 3 + j]) / 3; } k[i] = gmKey(x, z, form); ord.push(i); }
        ord.sort((a, b) => k[a] - k[b]);
        const J = new (I.constructor)(I.length), keys = new Float32Array(n);
        ord.forEach((t, i) => { keys[i] = k[t]; for (let j = 0; j < 3; j++) J[i * 3 + j] = I[t * 3 + j]; });
        q.g.setIndex(new THREE.BufferAttribute(J, 1));
        return { ...q, keys, uv };
      };
      const done = {};
      for (const form of ['propeller', 'bar']) {
        if (!by[form + '_skin'] || !by[form + '_raw'] || !by[form + '_cut']) continue;
        yield; const raw = top(by[form + '_raw'][0], form); yield; const S = done[form] = { skin: by[form + '_skin'], raw, cut: top(by[form + '_cut'][0], form) };
        for (const q of [...S.skin, S.raw]) { yield; const s = mmMat(q.mat).userData.surfaceKey; if (!q.g.attributes.uv) q.g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.g.attributes.position.count * 2), 2)); if (s && typeof surfaceUVs === 'function') q.g = surfaceUVs(q.g, s, { x: 1, y: 1, z: 1 }, 1); }
        yield;
        // (the marks lie along the lanes, one repeat to a lane)
        const P = S.cut.g.attributes.position, C = GM_CASTING, w = (C.d - 0.16) / (GM_LANES - 1), N = 40, H = new Float32Array(N * N).fill(-1);
        for (let i = 0; i < P.count; i++) { S.cut.uv[i * 2] = P.getX(i) / w; S.cut.uv[i * 2 + 1] = P.getZ(i) / w; }
        S.cut.g.setAttribute('uv', new THREE.BufferAttribute(S.cut.uv, 2));
        // the milled top as heights, and beside the metal the hub's: how high the cutter's end goes
        const cell = v => Math.max(0, Math.min(N - 1, Math.floor((v / C.w + 0.5) * N))), at = (h, i, j) => h[Math.max(0, Math.min(N - 1, i)) * N + Math.max(0, Math.min(N - 1, j))];
        let hi = 0;
        for (let i = 0; i < P.count; i++) { const c = cell(P.getX(i)) * N + cell(P.getZ(i)); H[c] = Math.max(H[c], P.getY(i)); hi = Math.max(hi, P.getY(i)); }
        const pass = (h, r, f) => { const o = new Float32Array(N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { let s = f ? 0 : -1, n = 0; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const v = at(h, i + a, j + b); if (f) { s += v; n++; } else s = Math.max(s, v); } o[i * N + j] = f ? s / n : s; } return o; };
        let D = pass(H, 1, false); for (let i = 0; i < D.length; i++) if (D[i] < 0) D[i] = hi + 0.03;
        D = pass(pass(D, 1, false), 1, true);
        S.top = (x, z) => { const u = Math.max(0, Math.min(N - 1.001, (x / C.w + 0.5) * N - 0.5)), v = Math.max(0, Math.min(N - 1.001, (z / C.d + 0.5) * N - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
          return (at(D, i, j) * (1 - a) + at(D, i + 1, j) * a) * (1 - b) + (at(D, i, j + 1) * (1 - a) + at(D, i + 1, j + 1) * a) * b; };
      }
      Object.assign(GM_SHAPES, done, { eye: by.eye });   // (only once all of it is there)
    }
const gmWaits = [];   // (who waits for the shapes while they are made)
function gmFile(then) {
      if (GM_SHAPES.propeller) return then();
      const rec = typeof mlFile === 'function' ? mlFile('castings') : null;
      if (rec) rec.promise.then(sc => {
        if (!sc) return; if (GM_SHAPES.propeller) return then();
        if (gmWaits.push(then) > 1) return;
        const S = gmShapesSteps(sc), go = () => {
          const t0 = performance.now(); let done = false;
          try { do done = S.next().done; while (!done && performance.now() - t0 < 3); } catch (e) { gmWaits.length = 0; console.warn('casting', e); return; }
          if (done) gmWaits.splice(0).forEach(f => f()); else setTimeout(go, 16);
        };
        go();
      }).catch(e => console.warn('casting', e));
    }
// (each its own share of the same corners: only how many faces are drawn is its own)
function gmShare(g) { const o = new THREE.BufferGeometry(); Object.keys(g.attributes).forEach(k => o.setAttribute(k, g.attributes[k])); o.setIndex(g.index); if (!g.boundingSphere) g.computeBoundingSphere(); o.boundingSphere = g.boundingSphere; return o; }
// The metal of a form, k of it milled (0 as cast .. 1), in game units, its origin at the bottom middle
function gmMetal(form = gmForm(), k = 0) {
      const U = 1.6, C = GM_CASTING, g = new THREE.Group();
      g.name = 'metal'; g.userData = { form, k };
      mmBox(g, (form === 'bar' ? 0.364 : C.w) * U, C.h * U, C.d * U, form === 'bar' ? 'ironCast' : 'bronzeCast', 0, 0, 0);   // (drawn in code until the file is here)
      gmFile(() => gmFill(g));
      return g;
    }
function gmFill(g) {
      const S = GM_SHAPES[g.userData.form]; if (!S) return;
      g.children.slice().forEach(o => { g.remove(o); if (o.geometry && !o.geometry.userData.sharedGeometry && !o.userData.sharedGeometry) o.geometry.dispose(); });
      const add = (q, name) => { const x = new THREE.Mesh(name === 'skin' ? q.g : gmShare(q.g), gmMat(q.mat)); x.name = name; x.scale.setScalar(1.6); x.castShadow = x.receiveShadow = true; if (name === 'skin') x.userData.sharedGeometry = true; g.add(x); return x; };
      S.skin.forEach(q => add(q, 'skin'));
      g.userData.raw = add(S.raw, 'raw'); g.userData.cut = add(S.cut, 'cut');
      gmMill(g, g.userData.k);
    }
function gmMill(g, k) {
      const D = g.userData, S = GM_SHAPES[D.form]; D.k = k;
      if (!D.raw || !S) return;
      const count = keys => { let a = 0, b = keys.length; while (a < b) { const m = (a + b) >> 1; if (keys[m] < k) a = m + 1; else b = m; } return a; };
      const r = count(S.raw.keys), c = count(S.cut.keys);
      D.raw.geometry.setDrawRange(r * 3, (S.raw.keys.length - r) * 3); D.raw.visible = r < S.raw.keys.length;
      D.cut.geometry.setDrawRange(0, c * 3); D.cut.visible = c > 0;
    }
// A casting (or, k = 1, the finished part): the metal first, then the eye it is lifted by
function gmCastingMesh(k = 0, form = gmForm()) {
      const c = new THREE.Group(); c.name = 'casting';
      c.add(gmMetal(form, k)); c.add(gmEyeMesh());
      return c;
    }
function gmEyeMesh() {
      const e = new THREE.Group(), U = 1.6; e.name = 'eye';
      const put = () => { e.children.slice().forEach(o => e.remove(o)); GM_SHAPES.eye.forEach(q => { const x = new THREE.Mesh(q.g, mmMat(q.mat)); x.scale.setScalar(U); x.castShadow = true; x.userData.sharedGeometry = true; e.add(x); }); };
      mmCyl(e, 0.03 * U, 0.15 * U, 'yellow', 0, 0.075 * U, 0);
      gmFile(put);
      e.position.y = GM_CASTING.h * U;
      return e;
    }

// --- The mill at work ----------------------------------------------------------------------------------------------------------------------
// k of the cut (0..1): down to the metal, lane after lane there and back with the head leaning into its way, and up again
function gmMillAt(m, k, t, from = null) {
      const u = m.userData, C = u.cut, work = u.work, metal = work.children[0], U = 1.6, ease = q => q * q * (3 - 2 * q), mid = (C.x0 + C.x1) / 2 + C.off, half = gmWide(metal.userData.form) / 2 * U, xs = mid - half, xe = mid + half, up = C.y;
      const kk = Math.min(1, Math.max(0, (k - GM_LEAD) / (1 - 2 * GM_LEAD))), p = Math.min(GM_LANES - 1e-4, kk * GM_LANES), pass = Math.floor(p), pk = p - pass, back = pass % 2, x = xs + (xe - xs) * (back ? 1 - pk : pk);
      const lane = pass + (pass < GM_LANES - 1 ? Math.max(0, pk - 0.85) / 0.15 : 0), z = C.z + (lane / (GM_LANES - 1) - 0.5) * (C.w - 0.16 * U) * ease(Math.min(1, k / GM_LEAD)), in_ = ease(Math.min(1, k / GM_LEAD, (1 - k) / GM_LEAD));
      const cutY = C.top - C.h + gmTopAt(metal, (x - mid) / U, (z - C.z) / U) * U, lean = 0.14 * Math.sin(pk * Math.PI) * (back ? 1 : -1);
      gmToolAt(u, k < GM_LEAD && from !== null ? from + (xs - from) * ease(k / GM_LEAD) : x, up + (cutY - up) * in_, z, lean * in_);
      u.cutter.rotation.y = t * 25;
      gmMill(metal, kk);
      if (in_ < 1) return;
      const tip = WS_SPRAY_A.set(x, cutY, z), floor = C.top - C.h;
      wsSpray(m, tip, { color: metal.userData.form === 'bar' ? 0xb9bec4 : 0xc79a5a, metal: true, rate: 3, speed: 1.2, up: 1, size: 0.035, floor, life: 0.8, max: 40 });
      if (!u.coolMat) u.coolMat = new THREE.MeshBasicMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.45, depthWrite: false });
      wsSpray(m, WS_SPRAY_B.set(0, 0.25, 0).add(tip), { mat: u.coolMat, rate: 3, speed: 0.6, up: 0.1, size: 0.03, gravity: 6, floor, life: 0.4, max: 80 });
    }
// How much of what lies on the table is milled, by his records (null: nothing runs)
function gmRunning() {
      const w = workshopState(), rec = (w.cycles || []).find(c => c && c.key === 'taurus' && c.alone && /^Milling/.test(String(c.title || '')));
      return rec ? Math.max(0, Math.min(1, 1 - wsCycleLeft(rec) / Math.max(1, rec.durMs))) : null;
    }
// He starts it and leaves: it goes on by itself, seen by whoever looks, and what is done when he comes back is done
const gmRun = { on: false, k: 0 };
function gmTick() {
      const m = typeof wnModels !== 'undefined' && wnModels.taurus;
      if (!m || !m.userData.work) return;
      const k = gmRunning(), u = m.userData;
      if (k === null || (typeof workshopTrip !== 'undefined' && workshopTrip.stop && workshopTrip.stop.key === 'taurus')) { if (gmRun.on) { gmRun.on = false; wsClearSpray(m); } return; }
      if (k >= 1) { if (gmRun.k !== 1 || !gmRun.on) { gmMillAt(m, 1, 0); wsClearSpray(m); mmSetTower(u.tower, 'idle'); } Object.assign(gmRun, { on: true, k: 1 }); return; }
      if (gmRun.on && !mlInSight(m)) return;
      // (on from where he left it, at the speed the cut has)
      if (!gmRun.on) { gmRun.on = true; gmRun.k = Math.min(k, 0.02); if (!mlInSight(m)) gmRun.k = k; mmSetTower(u.tower, 'run'); }
      gmRun.k = Math.abs(k - gmRun.k) < 0.03 ? gmRun.k + (k - gmRun.k) * 0.05 : k;
      u.work.visible = true;
      gmMillAt(m, gmRun.k, performance.now() / 1000, u.home + u.cut.off);
    }
if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof keloEveryFrame === 'function') keloEveryFrame(gmTick);

// What is on the table when the machine is built (js/workshopnorth.js onBuilt): the casting, the part or nothing, the eye beside it
function gmTableShow(m) {
      if (!m || !m.userData.work) return;
      const w = workshopState(), k = w.gmTable === 'part' ? 1 : gmRunning(), work = m.userData.work;
      work.visible = Boolean(w.gmTable);
      gmMill(work.children[0], k === null ? 0 : Math.min(1, Math.max(0, (k - GM_LEAD) / (1 - 2 * GM_LEAD))));
      if (w.gmTable) gmEyeLay(m);
    }
// The eye in its hole, or laid down on the table out of the cutter's way
const GM_EYE_REST = { x: 1.18, z: 0.42 };      // (metres from the casting's middle)
function gmEyeIn(m) { const e = m.userData.work.children[1]; e.position.set(0, GM_CASTING.h * 1.6, 0); e.rotation.set(0, 0, 0); }
function gmEyeLay(m) { const e = m.userData.work.children[1]; e.position.set(GM_EYE_REST.x * 1.6, 0.075 * 1.6, GM_EYE_REST.z * 1.6); e.rotation.set(0, 0, Math.PI / 2); }

// --- His hands ------------------------------------------------------------------------------------------------------------------------------
// The table is 80 cm up and too deep to reach over from the floor: steps at the machine's open end (part of its model), and he walks on the table to
// the casting; a skid's deck is one step. He stands between two blades (or beside the bar), this far from its middle, metres.
const GM_BY = 0.58, GM_STEPS = [[3.18, 0], [2.86, 0.02], [2.72, 0.2], [2.48, 0.4], [2.24, 0.6], [2.0, 0.8]];
function gmTablePoint(m, x, y, z = GM2.tz) { const v = m.localToWorld(new THREE.Vector3(x * 1.6, y * 1.6, z * 1.6)); return { x: v.x, y: v.y, z: v.z }; }
async function gmUp(ctx, m) {
      m.updateMatrixWorld(true);
      const g = wnBuilt.north.position, P = GM_STEPS.map(q => gmTablePoint(m, q[0], q[1]));
      await ctx.walk(P[0].x - g.x, P[0].z - g.z);
      await tripWalk([...P.slice(1), gmTablePoint(m, GM2.spotX + GM_BY, GM2.tableY)], 1.2);
      tripFace(gmTablePoint(m, GM2.spotX, 0));
    }
async function gmDown(m) { await tripWalk(GM_STEPS.map(q => gmTablePoint(m, q[0], q[1])).reverse(), 1.2); }
// (on a skid: up onto its deck, and off it again)
function gmSkidPoint(sk, x) { const v = sk.localToWorld(new THREE.Vector3(x * 1.6, x > 0.9 ? 0 : sk.userData.skidTop || 0, 0)); return { x: v.x, y: v.y, z: v.z }; }
async function gmOnSkid(ctx, sk) {
      sk.updateMatrixWorld(true);
      const g = wnBuilt.north.position, a = gmSkidPoint(sk, 1.06);
      await ctx.walk(a.x - g.x, a.z - g.z);
      await tripWalk([gmSkidPoint(sk, GM_BY)], 1.2);
      tripFace(gmSkidPoint(sk, 0));
    }
async function gmOffSkid(sk) { await tripWalk([gmSkidPoint(sk, 1.06)], 1.2); }
// Bent down over it, both hands at a thing (at(): its world place, read as it moves), as long as he is at it
const GM_HANDS = { l: null, r: null };
function gmHands(at, out = GM_BY) {
      const fn = () => {
        const p = at(), f = indoorTrip.rotY, c = Math.cos(f) * 0.12, s = Math.sin(f) * 0.12;
        GM_HANDS.l = GM_HANDS.l || new THREE.Vector3(); GM_HANDS.r = GM_HANDS.r || new THREE.Vector3();
        GM_HANDS.l.set(p.x + c, p.y, p.z - s); GM_HANDS.r.set(p.x - c, p.y, p.z + s);
        return GM_HANDS;
      };
      indoorTrip.pose = () => reachPose(0.5, out * 1.6);
      setKeloReach(fn, 120000);
      return fn;
    }
function gmHandsOff(fn) { clearKeloReach(fn); indoorTrip.pose = null; indoorTrip.crouchTarget = 0; }
// The jib's remote is a belly box on a strap: it hangs before him while both hands are at the hook, and comes back into them
async function gmRemoteHang(rig, on) {
      const o = rig.remote && rig.remote.inHand;
      if (!o || typeof keloBody === 'undefined' || !keloBody || !keloGroup) return;
      if (on ? carriedObject !== o : carriedObject) return;
      const at = on ? [0, 0.02, 0.44] : null, to = new THREE.Vector3(), a = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
      if (on) { carriedObject = null; keloBody.attach(o); a.copy(o.position); q0.copy(o.quaternion); to.set(...at);
        await wsAnimate(350, k => { o.position.lerpVectors(a, to, k); o.quaternion.slerpQuaternions(q0, q1, k); }); }
      else { keloGroup.attach(o); a.copy(o.position); q0.copy(o.quaternion); to.set(0, 1.05, 0.62);
        await wsAnimate(350, k => { o.position.lerpVectors(a, to, k); o.quaternion.slerpQuaternions(q0, q1, k); }); carriedObject = o; }
    }
// The hook into the eye, or out of it: his hands on the hook's block over the casting
async function gmAtHook(ctx, rig, title, speech, ms, then) {
      await gmRemoteHang(rig, true);
      const v = new THREE.Vector3(), M = NORTH_JIB.m, fn = gmHands(() => { rig.hook.updateWorldMatrix(true, false); return rig.hook.localToWorld(v.set(0, M.hookTop - M.hookBelow + GM_EYE.grip - GM_EYE.hook, 0)); });
      ctx.say(title, speech);
      await ctx.wait(ms);
      then();
      await ctx.wait(500);
      gmHandsOff(fn);
      await gmRemoteHang(rig, false);
    }
// The eye out of its hole and down on the table beside it before the cut, and back in for the lift; carried in both hands, never thrown
async function gmEyeMove(ctx, m, out) {
      const e = m.userData.work.children[1], work = m.userData.work, U = 1.6, W = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
      const lift = new THREE.Vector3(0, 0.36 * U, 0), hold = new THREE.Vector3(0, 0.95, 0.62), hole = { x: 0, z: 0 }, rest = GM_EYE_REST, lay = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), up = new THREE.Quaternion();
      const go = (ms, pos, q) => { a.copy(e.position); b.copy(pos); qa.copy(e.quaternion); qb.copy(q || e.quaternion); return wsAnimate(ms, k => { const s = k * k * (3 - 2 * k); e.position.lerpVectors(a, b, s); e.quaternion.slerpQuaternions(qa, qb, s); }); };
      const at = () => { e.updateWorldMatrix(true, false); return e.localToWorld(W.set(0, 0.09 * U, 0)); };
      const spot = q => q === hole ? { stand: gmTablePoint(m, GM2.spotX + GM_BY, GM2.tableY), face: gmTablePoint(m, GM2.spotX, 0) } : { stand: gmTablePoint(m, GM2.spotX + rest.x, GM2.tableY, GM2.tz + rest.z - 0.5), face: gmTablePoint(m, GM2.spotX + rest.x, 0, GM2.tz + rest.z) };
      const inHole = new THREE.Vector3(0, GM_CASTING.h * U, 0), over = inHole.clone().add(new THREE.Vector3(0, 0.14 * U, 0)), laid = new THREE.Vector3(rest.x * U, 0.075 * U, rest.z * U);
      const [from, to] = out ? [hole, rest] : [rest, hole];
      ctx.say(out ? 'Taking the lifting eye out' : 'Putting the lifting eye in', out ? 'The eye comes out of its hole, or the cutter meets it.' : 'The eye goes back into its hole for the lift.');
      await tripWalk([spot(from).stand], 1.2); tripFace(spot(from).face);
      let fn = gmHands(at, from === hole ? GM_BY : 0.5);
      await ctx.wait(1500);   // (his hands on it first)
      await go(700, out ? over : laid.clone().add(lift), up);
      keloGroup.attach(e);
      clearKeloReach(fn); setKeloReach(fn, 120000, { held: true });
      indoorTrip.pose = null; indoorTrip.crouchTarget = 0;
      await go(600, hold, null);
      await tripWalk([spot(to).stand], 1.2); tripFace(spot(to).face);
      await ctx.wait(500);
      work.attach(e);
      clearKeloReach(fn); fn = gmHands(at, to === hole ? GM_BY : 0.5);
      if (!out) await go(700, over, up);
      await go(800, out ? laid : inHole, out ? lay : up);
      await ctx.wait(300);
      gmHandsOff(fn);
      if (out) gmEyeLay(m); else gmEyeIn(m);
    }

// --- Names in older saves ---------------------------------------------------------------------------------------------------------------------
// The gantry mill was a Waldrich Coburg Taurus once, and what it made was called after that. Everywhere in a save the thing gets the words it has now
// (as a value and as the name something is filed under), the same everywhere, so his shelf, his records and his talk still mean one thing.
const GM_WORDS = [[/\bTaurus-machined\b/g, 'gantry-milled'], [/\btaurus-machined\b/g, 'gantry-milled'], [/\bTaurus gantry mill\b/g, 'GM-2-5AX gantry mill'], [/\bon the Taurus\b/g, 'on the GM-2-5AX']];
function gmWords(t) { return /taurus/i.test(t) ? GM_WORDS.reduce((a, [re, to]) => a.replace(re, to), t) : t; }
function gmNewWords(o, depth = 0) {
      if (!o || typeof o !== 'object' || depth > 12) return o;
      Object.keys(o).forEach(k => {
        const v = o[k];
        if (typeof v === 'string') { const n = v.length < 20000 ? gmWords(v) : v; if (n !== v) o[k] = n; } else if (v && typeof v === 'object') gmNewWords(v, depth + 1);
        const nk = Array.isArray(o) ? k : gmWords(k);
        if (nk !== k && !(nk in o)) { o[nk] = o[k]; delete o[k]; }
      });
      return o;
    }
