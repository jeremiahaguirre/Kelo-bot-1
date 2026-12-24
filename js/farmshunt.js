// Kelo-bot-1 — js/farmshunt.js
// Loaded after farm.js and farmland.js. Turning a farm machine where one curve does not fit: the row of tools leaves a tractor 2.7 m to line up in before
// the hay shed, the orchard's corner about as much, and he gave the job up there (BUG-405). A small search as js/manoeuvre.js has it for the valley (its grid
// ends before the farm): short arcs ahead and back at full lock left, straight or full lock right, each looked at with farmPathClear (js/farm.js, the raised
// tool too; `clear`: another look, outside the farm), and from every few places the one curve (drvLineUpPath) that may finish it. A slice a frame; the machine stands still meanwhile.
const FARM_SHUNT = { step: 1.4, cell: 0.7, bins: 24, turn: 4, back: 1.15, most: 14000, reach: 30, ms: 8, tryEvery: 5, ends: [2.6, 1.4, 0], off: 6 };
// The poses of one move from p: way 1 ahead or -1 back, lock -1, 0 or 1
function farmShuntMove(p, way, lock, R, L) {
      const n = Math.max(1, Math.ceil(L / 0.35)), flip = way < 0 ? Math.PI : 0, a0 = p.h + flip, out = [];
      for (let i = 1; i <= n; i++) {
        const l = L * i / n, a = a0 + lock * l / R;
        out.push(lock ? { x: p.x + lock * R * (Math.cos(a0) - Math.cos(a)), z: p.z + lock * R * (Math.sin(a) - Math.sin(a0)), h: a - flip, rev: way < 0 }
          : { x: p.x + Math.sin(a0) * l, z: p.z + Math.cos(a0) * l, h: p.h, rev: way < 0 });
      }
      return out;
    }
// From where he stands to `goal` with heading h1: `how` 'back' (and backs the last bit), or 'nose' (the last bit ahead). The poses for farmFollow, or false
async function farmShuntPath(me, goal, h1, how = 'back', clear = farmPathClear) {
      const K = FARM_SHUNT, R = me.turnR, p = { x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, side = how === 'nose' ? -1 : 1, id = state.riding, trail = typeof farmImplState !== 'undefined' && farmImplState.trail;   // (with the sprayer on its drawbar: .l its heading, js/farm.js farmPathClear)
      if (typeof vsLookAt === 'function') vsLookAt([p, goal], 14);
      // (where he stands already nearer to something than a way is planned: off from there he goes by what is drawn, no deeper into it than he is)
      const drawn = typeof vsPoseHits === 'function' && me.v, known = drawn && typeof vsKnown === 'function' ? vsKnown(me.v) : null, now = drawn ? vsPoseHits(me.v, p.x, p.z, p.h, me, 0, known) : 0;
      const tight = !clear(me, [{ ...p }, { ...p }]), off = path => tight && drawn && path.every(a => Math.hypot(a.x - p.x, a.z - p.z) < K.off && farmInSite(a.x, a.z) && vsPoseHits(me.v, a.x, a.z, a.h, me, 0, known) <= now);
      let q = null, last = [];
      for (const on of trail ? [0] : K.ends) {
        const at = { x: goal.x + Math.sin(h1) * on * side, z: goal.z + Math.cos(h1) * on * side, h: h1, rev: side > 0 }, leg = on ? farmShuntMove(at, -side, 0, R, on) : [];
        if (trail || clear(me, [at, ...(leg.length ? leg : [{ ...at }])])) { q = at; last = leg; break; }
      }
      if (!q) { farmShuntPath.why = 'no end'; return false; }
      const key = a => Math.round(a.x / K.cell) + ',' + Math.round(a.z / K.cell) + ',' + ((Math.round(manWrap(a.h) / (2 * Math.PI) * K.bins) + K.bins) % K.bins) + (trail && a.l !== undefined ? ',' + Math.round(manWrap(a.l - a.h) / 0.4) : '');
      const left = a => Math.max(Math.hypot(a.x - q.x, a.z - q.z), Math.abs(manWrap(a.h - h1)) * R * 0.9), far = Math.hypot(p.x - q.x, p.z - q.z) + K.reach;
      const heap = [], best = new Map(), push = n => { let i = heap.push(n) - 1; while (i) { const u = (i - 1) >> 1; if (heap[u].f <= n.f) break; heap[i] = heap[u]; i = u; } heap[i] = n; };
      const pop = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
      const start = { ...p, g: 0, f: left(p), way: 0, from: null, poses: [] }; push(start); best.set(key(start), 0);
      let t0 = performance.now(), seen = 0;
      while (heap.length && seen < K.most) {
        const n = pop(); if (n.g > best.get(key(n)) + 1e-6) continue;
        if (seen++ % K.tryEvery === 0 || left(n) < 6) {
          const end = Math.hypot(n.x - q.x, n.z - q.z) < 0.05 && Math.abs(manWrap(n.h - h1)) < 0.03 ? [] : drvLineUpPath(n, n.h, q, h1, R, c => c.length < (trail ? 260 : 100) && ((c[0].l = n.l), clear(me, c) || off(c)));
          if (end) {
            const parts = []; for (let k = n; k; k = k.from) parts.unshift(k.poses);
            const body = [...parts.flat(), ...end.slice(1), ...last]; if (!body.length) return false;
            return Object.assign([{ ...p, rev: body[0].rev }, ...body], { loop: true, looked: seen });
          }
        }
        for (const way of [1, -1]) for (const lock of [0, 1, -1]) {
          const poses = farmShuntMove(n, way, lock, R, K.step), e = poses[poses.length - 1];
          if (Math.hypot(e.x - q.x, e.z - q.z) > far) continue;
          const g = n.g + K.step * (way < 0 ? K.back : 1) + (n.way && n.way !== way ? K.turn : 0), k0 = trail ? '' : key(e);
          if (!trail && g >= (best.has(k0) ? best.get(k0) : Infinity) - 1e-6 || !(clear(me, [{ x: n.x, z: n.z, h: n.h, l: n.l, rev: way < 0 }, ...poses]) || off(poses))) continue;
          const k = trail ? key(e) : k0; if (trail && g >= (best.has(k) ? best.get(k) : Infinity) - 1e-6) continue;
          best.set(k, g); push({ ...e, g, f: g + left(e), way, from: n, poses });
        }
        if (performance.now() - t0 > K.ms) { await (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(r => setTimeout(r, 16))); if (state.riding !== id) return false; t0 = performance.now(); }
      }
      farmShuntPath.why = { seen, tight }; return false;
    }
