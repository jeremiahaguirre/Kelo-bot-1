// Moves a script plays (a dozer leaning on a tree, his airplane swung round by hand, a trailer rolled onto its hitch, a machine
// backed out of the garage hall): each one passes the last check of js/vehiclesolid.js on its way, not only at its ends.
//   smFree(v, poses, skip)      null when it may go from where it is drawn through these poses, or what is in the way
//   smClock(v, pose, skip)      vsClock that leaves out what belongs to the move (the one who pushes it, the truck it is rolled up to)
//   smPlay(v, ms, pose, each)   a short move as a tween on that clock
//   smGate(v)                   the same as a gate for a drive along points (js/workshopbuilding.js wsDoorGatedAnimate)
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
function smLetGo(x, z, r) {
      if (typeof vsReady !== 'function' || !vsReady()) return;
      for (let i = Math.floor((x - r) / VS_TILE); i <= (x + r) / VS_TILE; i++) for (let j = Math.floor((z - r) / VS_TILE); j <= (z + r) / VS_TILE; j++) {
        const J = vsTileJob(i, j); if (!J) continue;
        let q; do q = J.steps.next(); while (!q.done);
        vsTilePut(J, q.value);
      }
    }
