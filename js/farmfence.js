// Kelo-bot-1 — js/farmfence.js
// Loaded after farmpack.js. One post of a farm fence, done by hand from its hole to the wire (BUG-696; js/farm.js farmLandStep, js/farm2.js farm2FencePasture): the driver laid down
// beside him, the post stood up in its hole, the driver over its top and down it goes, stroke by stroke, then the wires drawn from the post before and made fast to it, one after the
// other. What he has done stands there at once; the whole fence is drawn by farmBuildFence and farm2BuildFences.
// All in units. over: how far the post still stands above its height when the driver goes on; stand: he from the post; back: how much further as he lifts the driver over it. The driver (tools/blender/items/models/post-driver.py), from the ends
// of its handles up: low, up: the middles of its lower and upper grips; mouth: its tube's lower rim; cap: from that to what strikes the post; half: its handles to the sides
const FARM_POST = { over: 0.34, stand: 0.8, back: 0.16, low: 0.09 * FARM_U, up: 0.815 * FARM_U, mouth: 0.35 * FARM_U, cap: 0.3 * FARM_U, half: 0.213 * FARM_U,  wire: 0.035 };
const farmPostNow = { group: null };
// How far ahead of the driver's own origin its tube and handles are as it is drawn (its own units): a model is placed by the middle of its box, and its engine stands out. Taken for
// 0, the tube stood 5 cm beside the post it goes over
function farmPostTube(o) {
      if (o.userData.tubeZ !== undefined) return o.userData.tubeZ; const v = new THREE.Vector3(), k = FARM_U / o.scale.x; let a = 1e9, b = -1e9; o.updateMatrixWorld(true);
      o.traverse(m => { const P = m.isMesh && m.geometry && m.geometry.attributes.position; if (P) for (let i = 0; i < P.count; i++) { o.worldToLocal(v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld)).divideScalar(k); if (v.y > 0.351 && v.y < 0.6 && Math.abs(v.x) < 0.08) { a = Math.min(a, v.z); b = Math.max(b, v.z); } } });
      const z = b > a ? (a + b) / 2 * k : 0; if (!o.userData.realModelPending) o.userData.tubeZ = z; return z;
    }
function farmPostDrop() { const g = farmPostNow.group; farmPostNow.group = null; if (g) { if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } }
// Can it be shown: the driver itself in his hands (not its stand-in, not in the tests' fast mode), he on his feet by the post
function farmPostSeen(q) {
      const o = typeof carriedObject !== 'undefined' && carriedObject;
      return Boolean(o && o.isObject3D && typeof keloHandlesOf === 'function' && keloHandlesOf(o) && farmFastK() <= 1 && farmGroup && !state.riding && !(typeof document !== 'undefined' && document.hidden)
        && Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z) < 2.2);
    }
// q: { x, z: the post; nx, nz: from it to him; from: [x, z] of the post before it, or null; h: its top above the ground; r: how thick; wires: how high; post, wire: their colours; say(k) }. ms: how long all of it takes.
// true: done. false: not to be shown here (the caller lets the time pass as before)
async function farmPostWork(q, ms) {
      if (!farmPostSeen(q)) return false;
      const P = FARM_POST, y = getAnalyticalGroundHeight(q.x, q.z), up = Math.atan2(-q.nx, -q.nz), t0 = Date.now(), c = () => Date.now() - t0, E = farmEase, V = () => new THREE.Vector3(), side = V().set(Math.cos(up), 0, -Math.sin(up)), l = V(), r = V(), hold = (x, yy, z, half) => { l.set(x, yy, z).addScaledVector(side, half); r.set(x, yy, z).addScaledVector(side, -half); return { l, r }; };
      // (the way he goes on: there he lays the driver down, out of the way of the wire that comes from behind)
      const on = q.from ? Math.atan2(q.x - q.from[0], q.z - q.from[1]) : up - Math.PI / 2, spot = { x: q.x + q.nx * P.stand, z: q.z + q.nz * P.stand };
      const step = () => { state.targetPos = { ...spot }; return farmStepIn(spot); };   // (standing on it already with another goal still set, it would not have him there)
      if (!(await step()) || Math.hypot(spot.x - state.botPos.x, spot.z - state.botPos.z) > 0.2) return false;
      const tool = carriedObject, name = tool.userData.itemName, g = farmPostNow.group = new THREE.Group(); g.name = 'farmPostNow';
      const len = q.h + P.over + 0.2, post = new THREE.Mesh(new THREE.CylinderGeometry(q.r * 0.93, q.r, len, 8), new THREE.MeshStandardMaterial({ color: q.post, roughness: 0.9 })); post.geometry.translate(0, len / 2, 0); post.castShadow = true;
      const lay = async face => { state.microPose = 'normal'; await farmFaceTo(face); await jobToolDown(); await farmFaceTo(up); return !carriedObject; };
      const take = async () => { const there = jobLaidFind(name); if (!there || !(await jobToolPick(there))) return false; if (!(await step())) return false; await farmFaceTo(up); return Boolean(carriedObject); };
      state.microPose = 'normal';
      try {
        // 1. the driver down, the post up out of the grass into its hole
        if (!(await lay(on + Math.PI))) return false;   // (the other side: here lies the post)
        // (it lies in the grass along the line he goes and a little towards him: there his hands get down to it; tipped up, its foot goes into the hole)
        const base = y - 0.2, lie = Math.PI / 2, way = V().set(Math.sin(on) + q.nx * 0.35, 0, Math.cos(on) + q.nz * 0.35).normalize(), dir = V(), Y = V().set(0, 1, 0); post.position.set(q.x, base, q.z);
        const tip = a => { dir.copy(way).multiplyScalar(Math.sin(a)); dir.y = Math.cos(a); post.quaternion.setFromUnitVectors(Y, dir); }, at = (v, d) => v.copy(dir).multiplyScalar(d).add(post.position); tip(lie); post.position.y += 0.2 + q.r; g.add(post); farmGroup.add(g);
        keloDoing('workFloor'); let down = true; const wide = way.dot(side) > 0 ? 0.16 : -0.16;
        // (the hand on the side it lies to is the higher one; upright they are at its two sides)
        if (!(await farmPackWork(3600, t => { const k = E((t - 1100) / 2100), s = 0.66 + 1.04 * k, b = E((k - 0.6) / 0.4); if (down && k > 0.3) { down = false; keloDoing('workMid'); } tip(lie * (1 - k)); post.position.y = base + (0.2 + q.r) * (1 - E((k - 0.35) / 0.45)); const up1 = q.r * (1 - E(k / 0.5)); at(l, s + wide * (1 - b)).addScaledVector(side, q.r * b); at(r, s - wide * (1 - b)).addScaledVector(side, -q.r * b); l.y += up1; r.y += up1; return { l, r }; }))) return false;
        post.position.y = base; post.quaternion.identity(); keloDoing(null);
        // 2. the driver over its top, and down
        if (!(await take())) return false;
        const own = carriedObject, u = own.userData, tubeZ = farmPostTube(own), top0 = y + q.h + P.over, H = u.armHold = { p: own.position.clone(), q: own.quaternion.clone() }, p0 = H.p.clone(), q0 = H.q.clone(), quat = new THREE.Quaternion(), foot = V(), al = V().set(0, 1, 0);
        // The driver with the ends of its handles at (x, yy, z), upright, its engine away from him; ga, gb: how high on them his left and his right hand are. k: how far it is his step's (0: as he carries it)
        const put = (x, yy, z, ga, gb, k = 1) => {
          keloGroup.updateWorldMatrix(true, false); foot.set(x, yy, z); keloGroup.worldToLocal(foot); foot.z -= tubeZ * own.scale.x; H.p.lerpVectors(p0, foot, k); H.q.copy(q0).slerp(quat, k); own.position.copy(H.p); own.quaternion.copy(H.q); own.updateMatrixWorld(true);
          const sc = own.scale.x; own.localToWorld(l.set(P.half / sc, ga / sc, tubeZ)); own.localToWorld(r.set(-P.half / sc, gb / sc, tubeZ)); al.set(0, 1, 0).transformDirection(own.matrixWorld); return { l, r, al, ar: al, gl: 0.88, gr: 0.88 };
        };
        const near = { x: q.x + q.nx * 0.265, z: q.z + q.nz * 0.265 }, hang = y + 0.55 * FARM_U, over = t => t - P.mouth + 0.04, on1 = t => t - P.mouth - P.cap, low = P.low + Math.max(0, 2.1 - q.h), slide = k => P.up + (low - P.up) * E(k);   // (a lower post: his hands higher on the grips, so he does not bend down with his face to the tube)
        // (half a step back with it: as close as he works its tube went through his face on the way up. Up a little, first his left and then his right hand down to the lower grips, then up over the post with it and down on it; back: the same the other way round)
        let stands = P.stand; const lift = (k, top) => { const a = E(k / 0.12), h = E((k - 0.42) / 0.24), i = E((k - 0.62) / 0.22), b = E((k - 0.84) / 0.16), far = P.stand + (k > 0.06 && k < 0.75 ? P.back : 0); if (far !== stands) { stands = far; farmStepIn({ x: q.x + q.nx * far, z: q.z + q.nz * far }); } return put(near.x + (q.x - near.x) * i, hang + (over(top) - hang) * h + (on1(top) - over(top)) * b, near.z + (q.z - near.z) * i, slide((k - 0.12) / 0.15), slide((k - 0.27) / 0.15), a); };
        if (!(await farmPackWork(5200, t => lift(t / 5200, top0)))) return false;
        // (its hammer strikes by itself, he keeps it upright and leans on it: the post goes down blow by blow, more slowly the deeper it stands)
        const drive = Math.max(4000, ms * 0.42 - 5200);
        if (!(await farmPackWork(drive, t => { const k = Math.min(1, t / drive), down = P.over * (1 - (1 - k) * (1 - k) * 0.6 - (1 - k) * 0.4), hit = k < 1 ? 0.012 * Math.abs(Math.sin(t * 0.031)) : 0; post.position.y = base - down; return put(q.x, on1(top0 - down) + hit, q.z, low, low); }))) return false;
        keloDoing(null); post.position.y = base - P.over;
        if (!(await farmPackWork(4800, t => lift(1 - t / 4800, top0 - P.over)))) return false;
        delete u.armHold;
        if (!(await lay(on))) return false;
        // 3. the wires, from the post before to this one: each drawn tight and made fast, the lowest first
        if (q.from && q.wires.length) {
          const each = Math.max(1500, (ms - c() - 3600) / q.wires.length), a = V().set(q.from[0], 0, q.from[1]), ya = getAnalyticalGroundHeight(q.from[0], q.from[1]), mat = new THREE.MeshStandardMaterial({ color: q.wire, metalness: 0.6, roughness: 0.4 });
          for (const h of q.wires) {
            const w = new THREE.Mesh(new THREE.BoxGeometry(P.wire, P.wire, 1), mat), A = V().set(a.x, ya + h, a.z), B = V().set(q.x, y + h, q.z), M = V(), L = A.distanceTo(B), pull = Math.min(2200, each * 0.4); g.add(w); w.castShadow = false;
            const draw = k => { M.copy(A).lerp(B, k); w.position.copy(A).add(M).multiplyScalar(0.5); w.lookAt(M); w.scale.z = Math.max(0.01, L * k); }; draw(0.01);
            keloDoing(h < 0.6 ? 'workFloor' : h < 0.9 ? 'workLow' : h < 1.4 ? 'workMid' : null);   // (upright at the upper one: bent, his face was at his hands)
            // (the hand on the wire's side has its end, pulls it up to the post and turns its tie round; the other lies on the post. The other way about his arms were crossed)
            const wl = (A.x - B.x) * side.x + (A.z - B.z) * side.z > 0, W = wl ? l : r, N = wl ? r : l, dx = (A.x - B.x) / L, dy = (A.y - B.y) / L, dz = (A.z - B.z) / L, line = V().set(dx, dy, dz), face = V().set(q.nx, 0, q.nz), G = { l, r, [wl ? 'gl' : 'gr']: 0.85, [wl ? 'al' : 'ar']: line, [wl ? 'nr' : 'nl']: face };
            if (!(await farmPackWork(each, t => { const o = 0.4 * (1 - E((t - 700) / (pull - 700))); draw(Math.max(0.01, E(t / 700) * (1 - o / L))); const tie = t > pull ? (t - pull) / 260 : 0, a1 = o + 0.12, up = tie ? 0.05 * Math.sin(tie) : 0, by = tie ? 0.03 * (1 - Math.cos(tie)) : 0; W.set(B.x + dx * a1 + q.nx * by, B.y + dy * a1 + up, B.z + dz * a1 + q.nz * by); N.set(q.x + q.nx * q.r, y + (h < 1.4 ? h + 0.28 : h - 0.45), q.z + q.nz * q.r); return G; }))) return false;
            draw(1);
          }
          keloDoing(null);
        }
        const left = q.from ? ms - c() - 3000 : 0; if (left > 300) { await farmPackWork(left, () => hold(q.x + q.nx * q.r, y + Math.min(1.5, q.h - 0.1), q.z + q.nz * q.r, q.r)); keloDoing(null); }
        await take(); return true;
      } finally {
        keloDoing(null); clearKeloReach(); if (tool.userData.armHold) delete tool.userData.armHold;
        // (broken off with the driver on the ground: in his hands again, or it lay there and he went on without it)
        if (!carriedObject && !state.riding) { const there = jobLaidFind(name); if (there) await jobToolPick(there); }
      }
    }
