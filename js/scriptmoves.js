// Moves a script plays (a dozer leaning on a tree, his airplane swung round by hand, a trailer rolled onto its hitch, a machine
// backed out of the garage hall): each one passes the last check of js/vehiclesolid.js on its way, not only at its ends.
//   smFree(v, poses, skip)      null when it may go from where it is drawn through these poses, or what is in the way
//   smClock(v, pose, skip)      vsClock that leaves out what belongs to the move (the one who pushes it, the truck it is rolled up to)
//   smPlay(v, ms, pose, each)   a short move as a tween on that clock
//   smGate(v)                   the same as a gate for a drive along points (js/workshopbuilding.js wsDoorGatedAnimate)
//   smAhead(v, g)              a thing it pushes over or shoves before it (a tree): how far that has to be ahead so that it never is in it
//   smLetGo(x, z, r)            the squares round there made anew at once: a thing there has just been taken in hand
// What stands there for good is seen before the move begins, so it takes another way or says so; what moves is waited for.
// A pose is { x, z, rotY }, rotY as the model's rotation.y.
function smAround(v, skip) {
      // (looked at anew every step: vsTry asks for each once)
      let P = null, W = null;
      return {
        get pieces() { const m = vsMeshOf(v.id); return (P = vsPieces(v, { x: m.position.x, z: m.position.z, h: m.rotation.y + Math.PI / 2 })); },
        get around() { const m = vsMeshOf(v.id); W = vsAround(P || this.pieces, m.position.x, m.position.z, 2.5); if (skip && skip.length) W.vehicles = W.vehicles.filter(w => !skip.includes(w.id)); return W; }
      };
    }
const smReady = v => Boolean(v && typeof vsTry === 'function' && vsMeshOf(v.id));
function smFree(v, poses, skip) {
      if (!smReady(v)) return null;
      const m = vsMeshOf(v.id);
      let from = { x: m.position.x, z: m.position.z, h: m.rotation.y + Math.PI / 2 };
      const pieces = vsPieces(v, from), far = Math.max(...poses.map(p => Math.hypot(p.x - from.x, p.z - from.z)));
      const around = vsAround(pieces, from.x, from.z, far + 1);
      if (skip && skip.length) around.vehicles = around.vehicles.filter(w => !skip.includes(w.id));
      // (every leg from where it stands now: its body is the same, only set down further on)
      const start = from; let boxes = pieces;
      for (const p of poses) {
        const to = { x: p.x, z: p.z, h: p.rotY + Math.PI / 2 };
        const hit = vsTry(v, from, to, { pieces: boxes, around });
        if (hit) return hit;
        from = to;
        boxes = smSetDown(pieces, start, to);
      }
      return null;
    }
// What is in the way along a lane v is not in yet: set down at its first pose, then driven through the others
function smLane(v, poses) {
      if (!smReady(v)) return null;
      const m = vsMeshOf(v.id), now = { x: m.position.x, z: m.position.z, h: m.rotation.y + Math.PI / 2 }, at = p => ({ x: p.x, z: p.z, h: p.rotY + Math.PI / 2 }), pieces = vsPieces(v, now);
      for (let i = 1; i < poses.length; i++) {
        const a = at(poses[i - 1]), b = at(poses[i]), set = smSetDown(pieces, now, a), mid = vsAround(set, (a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(b.x - a.x, b.z - a.z) / 2 + 1);
        mid.vehicles = mid.vehicles.filter(w => !w.moving);   // (a door that opens, he himself: waited for when it comes to it)
        const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 12));
        for (let k = 0, p = a, boxes = set; k < n; k++) {
          const q = { x: a.x + (b.x - a.x) * (k + 1) / n, z: a.z + (b.z - a.z) * (k + 1) / n, h: b.h }, hit = vsInDrawn(boxes.map(o => o.boxes).flat()).max > 0 ? { name: 'something' } : vsTry(v, p, q, { pieces: boxes, around: mid });
          if (hit) return hit;
          boxes = smSetDown(pieces, now, q); p = q;
        }
      }
      return null;
    }
// The same pieces, standing at another pose
function smSetDown(pieces, from, to) {
      const at = new Map();
      for (const p of pieces) at.set(p, { ...p, to: null, seen: null });
      const c = from.h - to.h;
      for (const [p, q] of at) {
        q.to = p.to ? at.get(p.to) : null;
        q.boxes = vsShift(p.boxes, from.x, from.z, to.x, to.z, c);
        const pt = a => { const dx = a[0] - from.x, dz = a[1] - from.z, k = Math.cos(c), s = Math.sin(c); return [to.x + dx * k - dz * s, to.z + dx * s + dz * k]; };
        if (p.hitch) { q.hitch = pt(p.hitch); q.pivot = pt(p.pivot); }
      }
      return [...at.values()];
    }
function smClock(v, pose, skip) { return smReady(v) ? vsClock(v, pose, smAround(v, skip)) : keloClock(); }
// A short move played as a tween: each(k 0..1) at every frame, standing still while the way to pose(k) is not free. False when it gave up
async function smPlay(v, ms, pose, each, skip) {
      if (!smReady(v)) { await keloTween(ms, each); return true; }
      const ran = smClock(v, t => pose(Math.min(1, t / ms)), skip);
      for (;;) {
        if (ran.over && ran.over()) return false;
        const k = Math.min(1, ran() / ms);
        each(k);
        if (k >= 1) return true;
        await keloNextFrame();
      }
    }
// v goes with him in its seat (state.botPos): the pose the script has just set is taken back when the way to it is not free.
// over(): it has stood still for something for VS_GIVE_UP_MS, he says what for and the drive ends where it is
function smGate(v, skip) {
      if (!smReady(v)) return null;
      const now = () => ({ x: state.botPos.x, z: state.botPos.z, h: state.botRotY || 0 });
      let from = null, since = null, by = null;
      return {
        before() { from = now(); },
        blocked() {
          const to = now();
          if (Math.abs(to.x - from.x) < 1e-7 && Math.abs(to.z - from.z) < 1e-7 && Math.abs(to.h - from.h) < 1e-7) return false;
          const hit = vsTry(v, from, to, skip ? smAround(v, skip) : {});
          if (!hit) { since = null; by = null; return false; }
          if (since === null) since = performance.now();
          if (performance.now() - vsHeld.noted > 1500) { vsHeld.noted = performance.now(); drvNote('script-held', { v: v.name, by: hit.name, at: hit.at && hit.at.map(n => +n.toFixed(1)) }); }
          by = hit;
          return true;
        },
        over() { return since !== null && performance.now() - since > VS_GIVE_UP_MS; },
        say() { if (by) { state.speechBubble = `I can't go on here: ${vsPlain(by)} is in the way.`; if (typeof renderAllUI === 'function') renderAllUI(); } }
      };
    }
// Two gates as one (a door's and this one); either may be null
function smBoth(a, b) {
      if (!a || !b) return a || b;
      return { before() { a.before(); b.before(); }, blocked() { return a.blocked() || b.blocked(); } };
    }
// g is pushed by v: () at each step, once g has been turned and set down, how much further along (fx, fz) it has to be so that no part of it
// is in v's body as that stands now. g is looked at by points along its faces' edges, below the height of v and as it stood at the start
function smAhead(v, g) {
      const m = smReady(v) && vsMeshOf(v.id);
      if (!m || !g || !g.isObject3D || typeof vsBoxes !== 'function') return null;
      const boxes = vsBoxes(v.id, m).out.map(b => ({ x: b.x, z: b.z, ex: Math.abs(b.ux) * b.hl + Math.abs(b.uz) * b.hw, ez: Math.abs(b.uz) * b.hl + Math.abs(b.ux) * b.hw, y0: b.y0, y1: b.y1 }));
      const top = Math.max(...boxes.map(b => b.y1)) + 2, seen = new Set(), pts = [], p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], inv = new THREE.Matrix4(), rel = new THREE.Matrix4(), q = new THREE.Vector3();
      g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert();
      const size = g.getWorldScale(new THREE.Vector3()).y || 1;
      g.traverse(o => {
        const P = o.isMesh && !o.isInstancedMesh && o.visible && o.geometry && o.geometry.attributes.position; if (!P) return;
        const I = o.geometry.index, n = I ? I.count : P.count; rel.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i + 2 < n; i += 3) {
          for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(rel);
          if (Math.min(p[0].y, p[1].y, p[2].y) * size > top) continue;
          for (let k = 0; k < 3; k++) { const a = p[k], b = p[(k + 1) % 3], N = Math.max(1, Math.ceil(a.distanceTo(b) * size / 0.2)); for (let j = 0; j < N; j++) { q.lerpVectors(a, b, j / N); if (q.y * size > top) continue; const key = Math.round(q.x * size / 0.1) + ',' + Math.round(q.y * size / 0.1) + ',' + Math.round(q.z * size / 0.1); if (!seen.has(key)) { seen.add(key); pts.push(q.clone()); } } }
        }
      });
      return (at, fx, fz) => {
        g.updateMatrixWorld(true);
        let need = 0;
        for (const s of pts) {
          q.copy(s).applyMatrix4(g.matrixWorld);
          const dx = q.x - at.x, dz = q.z - at.z, l = dx * fx + dz * fz, w = -dx * fz + dz * fx, y = q.y - m.position.y;
          if (l < 0) continue;
          for (const b of boxes) if (y > b.y0 && y < b.y1 && Math.abs(w - b.z) < b.ez && l > b.x && b.x + b.ex + 0.05 - l > need) need = b.x + b.ex + 0.05 - l;
        }
        return need;
      };
    }
// The roll-up doors a drive goes through (pts) are no wall to it while it is on its way: it waits for the curtain as that hangs at the moment
// (js/vehiclesolid.js vsDoorway). To all other drives, and to the planners, a shut door stays what it is. The squares there are made anew a
// little a frame. Give back what it returned with on = false
async function smDoors(pts, on, list) {
      if (typeof vsReady !== 'function' || !vsReady() || typeof WS_DOOR_LIST === 'undefined') return [];
      const p = new THREE.Vector3(), jobs = [], doors = list || WS_DOOR_LIST.filter(d => {
        if (d.kind !== 'roll' || !d.host || !d.part) return false;
        d.host.localToWorld(p.set(d.along === 'x' ? d.c : d.p, 0, d.along === 'x' ? d.p : d.c));
        return pts.some((b, i) => { if (!i) return false; const a = pts[i - 1], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) < 2; });
      });
      for (const d of doors) {
        const u = d.part.userData; u.smRoutes = Math.max(0, (u.smRoutes || 0) + (on ? 1 : -1)); if (u.smRoutes) u.opensForVehicles = true; else delete u.opensForVehicles;
        d.host.localToWorld(p.set(d.along === 'x' ? d.c : d.p, 0, d.along === 'x' ? d.p : d.c));
        const r = d.w / 2 + 0.5; for (let i = Math.floor((p.x - r) / VS_TILE); i <= (p.x + r) / VS_TILE; i++) for (let j = Math.floor((p.z - r) / VS_TILE); j <= (p.z + r) / VS_TILE; j++) jobs.push([i, j]);
      }
      for (const [i, j] of jobs) {
        const J = vsTileJob(i, j); if (!J) continue;
        for (let t0 = performance.now(), n = 0; ; n++) { const q = J.steps.next(); if (q.done) { vsTilePut(J, q.value); break; } if (n % 8 === 7 || performance.now() - t0 > 2) { await keloNextFrame(); t0 = performance.now(); } }
      }
      return doors;
    }
function smLetGo(x, z, r) {
      if (typeof vsReady !== 'function' || !vsReady()) return;
      for (let i = Math.floor((x - r) / VS_TILE); i <= (x + r) / VS_TILE; i++) for (let j = Math.floor((z - r) / VS_TILE); j <= (z + r) / VS_TILE; j++) {
        const J = vsTileJob(i, j); if (!J) continue;
        let q; do q = J.steps.next(); while (!q.done);
        vsTilePut(J, q.value);
      }
    }

// What he left in the way of something big that comes (the hauler, the train) he drives off to the side first. inWay(): the ids that stand in
// it now; clear(x, z, r): a body of radius r there is out of it; go(p, ms): how he gets there. False when one cannot be moved
async function smMakeWay(inWay, clear, who, go) {
      for (let n = 0; n < 4; n++) {
        const ids = inWay(); if (!ids.length) return true;
        const v = (state.vehicles || []).find(o => o.id === ids[0]), m = v && vsMeshOf(v.id); if (!m || state.riding || v.broken || typeof driveVehicle !== 'function') return false;
        const label = `Making way for ${who}`, bx = vsBoxes(v.id, m), tos = [];
        state.moodTitle = label; state.speechBubble = `The ${String(v.name).replace(/^(an?|the)\s+/i, '').replace(/[:,(].*$/, '').toLowerCase()} stands in the way of ${who}: I'll move it over first.`;
        if (typeof renderAllUI === 'function') renderAllUI();
        // (straight on or straight back before anything to the side: between rails or walls it has no room to turn)
        const turn = q => { const e = Math.abs(Math.sin(q * Math.PI / 6 + (v.rotY || 0))); return Math.round(e * 4); };
        for (const q of [...Array(12).keys()].sort((a, b) => turn(a) - turn(b))) for (let r = 7; r <= 40; r += 3) {
          const x = v.x + Math.cos(q * Math.PI / 6) * r, z = v.z + Math.sin(q * Math.PI / 6) * r, y = getIslandGroundHeight(x, z), body = vsPlace(bx.out, x, y, z, v.rotY || 0), near = [];
          if (Math.abs(y - getIslandGroundHeight(v.x, v.z)) > 1.5 || y < WATER_LEVEL + 0.1 || !clear(x, z, bx.r) || vsInDrawn(body, 0.6).max > 0) continue;
          vsVehiclesNear(x, z, 12, new Set([v.id]), near); if (!vsTouches(body, near, 1).size) { tos.push({ x, z }); break; }
        }
        let gone = false;
        for (const to of tos.slice(0, 4)) {
          if (go) await go(boardingSpot(v), 120000);
          await driveVehicle(v, to, label);
          if (v.broken || state.riding) break;
          if (!inWay().includes(v.id)) { gone = true; break; }
        }
        if (!gone) return !inWay().length;
      }
      return !inWay().length;
    }

// --- The livestock hauler (js/farmhaul.js) is as solid to the others as any vehicle
if (typeof vsVehiclesNear === 'function' && typeof farmHaulRigs === 'function') {
  const farmHaulBaseNear = vsVehiclesNear;
  vsVehiclesNear = function (x, z, r, own, out) {
      farmHaulBaseNear(x, z, r, own, out);
      for (const q of farmHaulRigs()) {
        if (own.has(q.id)) continue;
        const S = vsBoxes(q.id, q.m), p = q.m.position;
        if (Math.abs(p.x - x) < r + S.r && Math.abs(p.z - z) < r + S.r) out.push({ id: q.id, name: q.name, moving: q.going, boxes: vsPlace(S.out, p.x, p.y, p.z, q.m.rotation.y) });
      }
    };
}
let farmHaulAhead = false;   // (a driver slows down for it on its way too; a route is only planned round it where it stands)
if (typeof drvOtherVehicles === 'function' && typeof vsExtent === 'function' && typeof farmHaulRigs === 'function') {
  const farmHaulBaseOthers = drvOtherVehicles;
  drvOtherVehicles = function (me) {
      const out = farmHaulBaseOthers(me);
      for (const q of farmHaulRigs()) {
        if (q.going && !farmHaulAhead) continue;
        const e = vsExtent(q.id, q.m), a = q.m.rotation.y, cx = e ? (e.x0 + e.x1) / 2 : 0;
        if (e) out.push({ x: q.m.position.x + Math.cos(a) * cx, z: q.m.position.z - Math.sin(a) * cx, a, hl: (e.x1 - e.x0) / 2, hw: e.half, v: { id: q.id, name: q.name, kind: 'hauler' } });
      }
      return out;
    };
}
if (typeof vsAheadCap === 'function' && typeof farmHaulRigs === 'function') {
  const farmHaulBaseCap = vsAheadCap;
  vsAheadCap = function (speed) { farmHaulAhead = true; try { return farmHaulBaseCap(speed); } finally { farmHaulAhead = false; } };
}
