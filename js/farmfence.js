// Kelo-bot-1 — js/farmfence.js
// Loaded after farmpack.js. One post of a farm fence, done by hand from its hole to the wire (BUG-696; js/farm.js farmLandStep, js/farm2.js farm2FencePasture): the driver laid down
// beside him, the post stood up in its hole, the driver over its top and down it goes, stroke by stroke, then the wires drawn from the post before and made fast to it, one after the
// other. What he has done stands there at once; the whole fence is drawn by farmBuildFence and farm2BuildFences.
// All in units. over: how far the post still stands above its height when the driver goes on; stand: he from the post; cap: the driver's foot to the inside of its top; grip: its foot to its handles
const FARM_POST = { over: 0.34, stand: 0.86, cap: 1.12, grip: 0.45 * FARM_U, half: 0.213 * FARM_U, wire: 0.035 };
const farmPostNow = { group: null };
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
      const lay = async () => { state.microPose = 'normal'; await farmFaceTo(on); await jobToolDown(); await farmFaceTo(up); return !carriedObject; };
      const take = async () => { const there = jobLaidFind(name); if (!there || !(await jobToolPick(there))) return false; if (!(await step())) return false; await farmFaceTo(up); return Boolean(carriedObject); };
      state.microPose = 'normal';
      try {
        // 1. the driver down, the post up out of the grass into its hole
        if (!(await lay())) return false;
        const tilt = V().set(-Math.cos(on), 0, Math.sin(on)), base = y - 0.2 - 0.0, lie = 1.42; post.position.set(q.x, base, q.z); post.quaternion.setFromAxisAngle(tilt, -lie); g.add(post); farmGroup.add(g);
        const head = V(), at = s => head.set(0, s, 0).applyQuaternion(post.quaternion).add(post.position);
        keloDoing('workMid');
        if (!(await farmPackWork(3200, t => { const k = E((t - 500) / 2400); post.quaternion.setFromAxisAngle(tilt, -lie * (1 - k)); const p = at(1.0 + 0.7 * k); return hold(p.x, p.y, p.z, q.r); }))) return false;
        post.quaternion.identity(); keloDoing(null);
        // 2. the driver over its top, and down
        if (!(await take())) return false;
        const top0 = y + q.h + P.over, near = { x: q.x + q.nx * 0.3, z: q.z + q.nz * 0.3 }, foot = f => f + P.grip;
        const lift = (t, d, a) => { const k = a ? 1 - t / d : t / d, h = E(k / 0.55), i = E((k - 0.55) / 0.3), b = E((k - 0.85) / 0.15), yy = foot(y + 0.55) + (foot(top0 + 0.02) - foot(y + 0.55)) * h - (P.cap + 0.02) * b; return hold(near.x + (q.x - near.x) * i, yy, near.z + (q.z - near.z) * i, P.half); };
        if (!(await farmPackWork(2600, t => lift(t, 2600)))) return false;
        const drive = Math.max(4000, ms * 0.42), n = Math.round(drive / 420);
        keloDoing('workMid');
        if (!(await farmPackWork(drive, t => { const s = Math.min(n, t / 420), i = Math.floor(s), f = s - i, down = P.over * Math.min(1, (i + (f > 0.55 ? 1 : 0) * E((f - 0.55) / 0.25)) / n), hop = f < 0.55 ? 0.13 * Math.sin(Math.PI * f / 0.55) : 0; post.position.y = base - down; return hold(q.x, foot(top0 - down - P.cap + hop), q.z, P.half); }))) return false;
        keloDoing(null); post.position.y = base - P.over;
        { const t1 = top0 - P.over; if (!(await farmPackWork(2200, t => { const k = t / 2200, a = E(k / 0.35), i = E((k - 0.35) / 0.25), b = E((k - 0.6) / 0.4); return hold(q.x + (near.x - q.x) * i, foot(t1 - P.cap) + (P.cap + 0.03) * a + (foot(y + 0.55) - foot(t1 + 0.03)) * b, q.z + (near.z - q.z) * i, P.half); }))) return false; }
        if (!(await lay())) return false;
        // 3. the wires, from the post before to this one: each drawn tight and made fast, the lowest first
        if (q.from && q.wires.length) {
          const each = Math.max(1500, (ms - c() - 3600) / q.wires.length), a = V().set(q.from[0], 0, q.from[1]), ya = getAnalyticalGroundHeight(q.from[0], q.from[1]), mat = new THREE.MeshStandardMaterial({ color: q.wire, metalness: 0.6, roughness: 0.4 });
          for (const h of q.wires) {
            const w = new THREE.Mesh(new THREE.BoxGeometry(P.wire, P.wire, 1), mat), A = V().set(a.x, ya + h, a.z), B = V().set(q.x, y + h, q.z), M = V(), L = A.distanceTo(B), pull = Math.min(2200, each * 0.4); g.add(w); w.castShadow = false;
            const draw = k => { M.copy(A).lerp(B, k); w.position.copy(A).add(M).multiplyScalar(0.5); w.lookAt(M); w.scale.z = Math.max(0.01, L * k); }; draw(0.01);
            keloDoing(h < 0.9 ? 'workLow' : 'workMid');
            // (his left keeps the post, his right pulls the wire up to it and turns its tie round)
            if (!(await farmPackWork(each, t => { const k = E(t / pull); draw(Math.max(0.01, k)); const tie = t > pull ? (t - pull) / 260 : 0, p = B, o = 0.35 * (1 - k); l.set(q.x + q.nx * q.r, y + Math.min(h + 0.28, q.h - 0.05), q.z + q.nz * q.r); r.set(p.x + q.nx * q.r + (A.x - p.x) / L * o + Math.cos(tie) * 0.05, p.y + Math.sin(tie) * 0.05, p.z + q.nz * q.r + (A.z - p.z) / L * o); return { l, r }; }))) return false;
            draw(1);
          }
          keloDoing(null);
        }
        const left = q.from ? ms - c() - 3000 : 0; if (left > 300) { keloDoing('workMid'); await farmPackWork(left, () => hold(q.x + q.nx * q.r, y + q.h - 0.1, q.z + q.nz * q.r, q.r)); keloDoing(null); }
        await take(); return true;
      } finally {
        keloDoing(null); clearKeloReach();
        // (broken off with the driver on the ground: in his hands again, or it lay there and he went on without it)
        if (!carriedObject && !state.riding) { const there = jobLaidFind(name); if (there) await jobToolPick(there); }
      }
    }
