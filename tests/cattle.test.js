'use strict';
// The cattle's own bodies and how they move (js/cattle.js, tools/blender/cattle/cattle.py): real size, hooves on the ground, nothing through it.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), k = require('./cattle-kit');
const G0 = require('./north-real').loadReal, G = k.game(), N = Object.keys(G.CB), KINDS = { dairy: { withers: [1.20, 1.30], long: [2.05, 2.45] }, beef: { withers: [1.28, 1.38], long: [2.1, 2.55] } };
const sprite = (kind, o = {}) => ({ id: 'a3', kind, x: 0, y: 0, z: 0, h: 0, sc: 1, lie: 0, g: 0, mode: 'stand', area: 'pen', ref: {}, ...o });
const pose = (kind, L, K, o, n = 90) => { const s = sprite(kind, o), r = G.cattleNew(s, K), M = new Float32Array(384); for (let i = 0; i < n; i++) G.cattleMove(r, s, 1 / 30, true, M); return { P: k.skin(L, M, G.cattleCalfness(s.sc)), r, s, M }; };
for (const kind of Object.keys(KINDS)) {
  const glb = k.readGlb(kind), K = k.rigOf(G, kind, glb), L = glb.lods[1];
  describe('cattle: ' + kind, () => {
    it('is her breed\'s real size, in a small file, lighter with distance', () => {
      const P = glb.lods[0].P; let w = 0, a = 9, b = -9, lo = 9; for (let i = 0; i < P.length; i += 3) { if (Math.abs(P[i] - 0.44) < 0.05) w = Math.max(w, P[i + 1]); a = Math.min(a, P[i]); b = Math.max(b, P[i]); lo = Math.min(lo, P[i + 1]); }
      assert.ok(w >= KINDS[kind].withers[0] && w <= KINDS[kind].withers[1], 'withers ' + w); assert.ok(b - a >= KINDS[kind].long[0] && b - a <= KINDS[kind].long[1], 'long ' + (b - a)); assert.ok(Math.abs(lo) < 0.01, 'feet ' + lo);
      assert.ok(glb.kb < 530, 'KB ' + glb.kb); assert.ok(glb.lods[1].T.length / 3 < 2408 && glb.lods[2].T.length / 3 < 600);
    });
    it('her calf is one of her own kind: long legs, short face, real height, no point of the skin left behind', () => {
      const L0 = glb.lods[0], c = 0.48; let w = 0, belly = 9, a = 9, b = -9; for (let i = 0; i < L0.n; i++) { const x = L0.Q[i * 3], y = L0.Q[i * 3 + 1], bone = N[k.main(L0, i)]; if (bone === 'chest' && Math.abs(x - 0.38) < 0.06) w = Math.max(w, y); if (bone === 'loin') belly = Math.min(belly, y); a = Math.min(a, x); b = Math.max(b, x); }
      const h = w * c, want = kind === 'beef' ? [0.66, 0.74] : [0.62, 0.70]; assert.ok(h >= want[0] && h <= want[1], 'withers ' + h); assert.ok(belly / w > 0.50, 'legs ' + belly / w); assert.ok((b - a) * c > 0.85 && (b - a) * c < 1.1, 'long ' + (b - a) * c);
      let far = 0; for (let i = 0; i < L0.T.length; i += 3) for (let e = 0; e < 3; e++) { const p = L0.T[i + e]; if (N[k.main(L0, p)] === 'udder') continue; const q = L0.T[i + (e + 1) % 3], d = A => Math.hypot(A[p * 3] - A[q * 3], A[p * 3 + 1] - A[q * 3 + 1], A[p * 3 + 2] - A[q * 3 + 2]); far = Math.max(far, d(L0.Q) - 2.2 * d(L0.P)); } assert.ok(far < 0.03, 'torn ' + far);
    });
    it('no part of her goes through the ground, standing to lying, grown or a calf', () => {
      for (const sc of [1, 0.72, 0.48]) for (let l = 0; l <= 1.001; l += 0.1) { const { P } = pose(kind, L, K, { sc, lie: Math.min(1, l), mode: l ? 'lie' : 'stand', ref: { calf: sc < 1 } }, 40); let lo = 9, at = 0; for (let i = 0; i < L.n; i++) if (P[i * 3 + 1] < lo) { lo = P[i * 3 + 1]; at = i; } assert.ok(lo > -0.035, `size ${sc} lie ${l.toFixed(1)}: ${N[k.main(L, at)]} ${lo.toFixed(3)}`); }
    });
    it('lying, her belly and her legs are on the straw, not over it', () => {
      const { P } = pose(kind, L, K, { lie: 1, mode: 'lie' }); let lo = 9; for (let i = 0; i < L.n; i++) if (/loin|chest/.test(N[k.main(L, i)])) lo = Math.min(lo, P[i * 3 + 1]); assert.ok(Math.abs(lo) < 0.03, 'belly ' + lo);
    });
    it('a hoof that is down stays where it is, at every frame rate, and is drawn there', () => {
      for (const fps of [60, 30, 12, 3]) {
        const s = sprite(kind, { mode: 'walk' }), r = G.cattleNew(s, K), M = new Float32Array(384);
        for (let i = 0; i < fps * 8; i++) {
          s.x += 1.1 * 1.6 / fps; const was = r.foot.map(f => [f.x, f.z, f.w]); G.cattleMove(r, s, 1 / fps, true, M);
          r.foot.forEach((f, j) => {
            if (fps >= 30 && was[j][2] < 0 && f.w < 0) assert.ok(Math.hypot(f.x - was[j][0], f.z - was[j][1]) < 1e-9, 'slides');
            const T = j < 2 ? K.toeF : K.toeH, home = s.x + T[0] * 1.6; assert.ok(Math.abs(f.x - home) < 0.42 * 1.6, `${fps} fps: a hoof ${((f.x - home) / 1.6).toFixed(2)} m off`);
            if (f.w >= 0 || i < 5) return; const b = (G.CB[G.CATTLE_LEGS[j]] + 3) * 12, z = T[2] * (j & 1 ? 1 : -1), y = M[b + 4] * T[0] + M[b + 6] * z + M[b + 7], x = M[b] * T[0] + M[b + 2] * z + M[b + 3], q = r.q.foot[j]; assert.ok(Math.hypot(x - q.x, y - q.y) < 0.02, `${fps} fps: drawn ${Math.hypot(x - q.x, y - q.y).toFixed(3)} m off`);
          });
        }
      }
    });
    it('standing about, grown or a calf, her hooves are drawn where they stand', () => {
      for (const sc of [1, 0.72, 0.48]) for (const id of ['a3', 'a4', 'a9']) {
        const s = sprite(kind, { sc, id, ref: { calf: sc < 1 } }), r = G.cattleNew(s, K), M = new Float32Array(384); let far = 0;
        for (let i = 0; i < 1800; i++) { G.cattleMove(r, s, 1 / 30, true, M); for (let j = 0; j < 4; j++) { const T = j < 2 ? K.toeF : K.toeH, b = (G.CB[G.CATTLE_LEGS[j]] + 3) * 12, z = T[2] * (j & 1 ? 1 : -1), q = r.q.foot[j]; far = Math.max(far, Math.hypot(M[b] * T[0] + M[b + 2] * z + M[b + 3] - q.x, M[b + 4] * T[0] + M[b + 6] * z + M[b + 7] - q.y, M[b + 8] * T[0] + M[b + 10] * z + M[b + 11] - q.z)); } }
        assert.ok(far < 0.02, `size ${sc} ${id}: ${far.toFixed(3)} m off`);
      }
    });
    it('lying in her stall, tail and legs are clear of the kerb behind her and the loops beside her', () => {
      for (const id of ['a3', 'a4', 'a5', 'a6']) { const { P } = pose(kind, L, K, { id, lie: 1, mode: 'lie', area: 'barn', stall: {} }); let back = 9, wide = 0; for (let i = 0; i < L.n; i++) { back = Math.min(back, P[i * 3]); wide = Math.max(wide, Math.abs(P[i * 3 + 2])); }
        // (her bed is 0.29 m up, the kerb 6.20 to 6.38 m from the barn's middle and 0.22 m high)
        for (let i = 0; i < L.n; i++) if (7.2 + P[i * 3] < 6.38) assert.ok(P[i * 3 + 1] + 0.29 > 0.23, `${id}: ${N[k.main(L, i)]} in the kerb`); assert.ok(7.2 + back > 6.2, `${id}: ${(7.2 + back).toFixed(2)} m, out over the kerb`); assert.ok(wide < 0.625 - 0.03, `${id}: ${wide.toFixed(2)} m to the side`); }
    });
    it('drinking, her muzzle is in the water, not through the bowl', () => { for (const h of [0.665, 0.775]) { const { P } = pose(kind, L, K, { drinking: h, area: 'barn', stall: {} }, 200); let lo = 9; for (let i = 0; i < L.n; i++) if (/head|jaw/.test(N[k.main(L, i)])) lo = Math.min(lo, P[i * 3 + 1]); assert.ok(h - lo > 0.01 && h - lo < 0.05, `${h}: ${lo.toFixed(3)}`); } });
    it('a dead one lies on her side on the ground, legs, head and tail let down', () => {
      for (const sc of [1, 0.48]) { const { P } = pose(kind, L, K, { sc, dead: true, ref: { calf: sc < 1 } }), lo = {}; for (let i = 0; i < L.n; i++) { const b = N[k.main(L, i)]; lo[b] = Math.min(lo[b] ?? 9, K.wide - P[i * 3 + 2]); }
        for (const b in lo) assert.ok(lo[b] > -0.05, `${sc} ${b} in the ground ${lo[b].toFixed(2)}`); for (const b of ['loin', 'chest', 'FR3', 'HR3']) assert.ok(lo[b] < 0.04, `${sc} ${b} ${lo[b].toFixed(2)} over it`); assert.ok(lo.head < 0.1 && lo.tail6 < 0.1, 'head, tail'); }
    });
    it('on the trailer she walks up its step to her place and is there', () => {
      const s = sprite(kind, { boarded: true, in: 0, berth: { x: 6, z: 0.6, h: 0.1, y: 0.74 } }), r = G.cattleNew(s, K), M = new Float32Array(384); let was = 0, n = 0; for (; n < 900 && s.in < 1; n++) { const x = s.x, z = s.z; was = s.y; G.cattleBoard(s, 1 / 30); s.y = s.deck; assert.ok(Math.hypot(s.x - x, s.z - z) < 0.05 && Math.abs(s.y - was) < 0.03, 'jump'); G.cattleMove(r, s, 1 / 30, true, M); }
      assert.equal(s.in, 1); assert.ok(Math.hypot(s.x - 6, s.z - 0.6) < 0.05 && Math.abs(s.y - 0.74) < 1e-6);
    });
    it('turning on the spot, walking round a bend, stopping and shoved aside: no hoof slides, floats, snaps or is left behind', () => {
      const U = 1.6, dt = 1 / 30, go = { turn: [0, 1.2, 0], bend: [1.1, 0.9, 0], shove: [0, 0, 0.45], back: [-0.66, 0, 0] };
      for (const sc of [1, 0.48]) for (const how in go) {
        const [v, w, side] = go[how], s = sprite(kind, { sc, mode: 'walk', path: [], ref: { calf: sc < 1 } }), r = G.cattleNew(s, K), M = new Float32Array(384); let was = null;
        for (let i = 0; i < 300; i++) {
          if (i % 100 < 75) { s.h += w * dt; s.x += (Math.cos(s.h) * v + Math.sin(s.h) * side) * sc * U * dt; s.z += (-Math.sin(s.h) * v + Math.cos(s.h) * side) * sc * U * dt; } G.cattleMove(r, s, dt, true, M);
          const now = r.foot.map((f, j) => { const T = j < 2 ? K.toeF : K.toeH, z = T[2] * (j & 1 ? 1 : -1), b = (G.CB[G.CATTLE_LEGS[j]] + 3) * 12, [x, y, q] = [0, 4, 8].map(k => M[b + k] * T[0] + M[b + k + 1] * T[1] + M[b + k + 2] * z + M[b + k + 3]), L = U * sc, c = Math.cos(s.h), n = Math.sin(s.h); return { x: s.x + (x * c + q * n) * L, z: s.z + (-x * n + q * c) * L, y, on: f.w < 0 }; });
          if (was && i > 5) now.forEach((p, j) => { const d = Math.hypot(p.x - was[j].x, p.z - was[j].z) / U; if (p.on && was[j].on) assert.ok(d < 0.02, `${how} ${sc}: a hoof slid ${d.toFixed(3)} m`); assert.ok(d < 0.24, `${how} ${sc}: a hoof went ${d.toFixed(2)} m in a frame`); if (p.on) assert.ok(Math.abs(p.y) < 0.045, `${how} ${sc}: a hoof ${p.y.toFixed(3)} off the ground`); });
          was = now;
        }
      }
    });
    it('his hands lie on her own skin, a hand\'s thickness off, standing or lying, on a calf\'s back', () => {
      const at = (A, w) => { const q = {}; ['getX', 'getY', 'getZ', 'getW'].slice(0, w).forEach((g, j) => { q[g] = i => A[i * w + j]; }); q.count = L.n; return q; };
      G.cattle.mesh[kind] = [null, { geometry: { attributes: { position: at(L.P, 3), cwCalf: at(L.Q, 3), skinIndex: at(L.J, 4), skinWeight: at(L.W, 4) } } }]; G.cattle.ready = true;
      for (const sc of [1, 0.48]) for (const lie of [0, 1]) for (const side of [1, -1]) for (const along of [0.3 * sc / 1.6, -0.3 * sc / 1.6]) {
        const { P, s, r } = pose(kind, L, K, { sc, lie, mode: lie ? 'lie' : 'stand', ref: { calf: sc < 1 } }); s.rig = r; const o = { set(x, y, z) { Object.assign(o, { x, y, z }); return o; } };
        assert.ok(G.cattleTouch(s, side, along, lie ? 0.5 * sc : 1.02 * sc, o)); const x = o.x / 1.6 / sc, y = o.y / 1.6 / sc, z = o.z / 1.6 / sc; let d = 9; for (let i = 0; i < L.n; i++) d = Math.min(d, Math.hypot(P[i * 3] - x, P[i * 3 + 1] - y, P[i * 3 + 2] - z) * sc);
        assert.ok(d < 0.09, `${sc} lie ${lie}: ${d.toFixed(3)} m from her`); assert.ok(sc < 1 || o.z * side > 0.15, 'on his side of her');
      }
      const half = G.cattleHalf(sprite(kind)); assert.ok(half > 0.27 && half < 0.38, 'half her width ' + half); assert.ok(G.cattleHalf(sprite(kind, { sc: 0.48 })) < 0.13);
    });
    it('grazing, her muzzle is at the grass', () => { const { P } = pose(kind, L, K, { g: 1, mode: 'graze' }, 200); let lo = 9; for (let i = 0; i < L.n; i++) if (/head|jaw/.test(N[k.main(L, i)])) lo = Math.min(lo, P[i * 3 + 1]); assert.ok(lo > -0.03 && lo < 0.05, 'muzzle ' + lo); });
    it('nothing jumps between lying and standing', () => { let was = null; for (let l = 0; l <= 1.0001; l += 0.01) { const M = new Float32Array(384), s = sprite(kind, { lie: Math.min(1, l) }), r = G.cattleNew(s, K); r.wh = 0.7; G.cattleMove(r, s, 0, true, M); const P = k.skin(L, M); if (was) for (let i = 0; i < L.n; i++) if (!/tail/.test(N[k.main(L, i)])) { const d = Math.hypot(P[i * 3] - was[i * 3], P[i * 3 + 1] - was[i * 3 + 1], P[i * 3 + 2] - was[i * 3 + 2]); assert.ok(d < 0.09, `${N[k.main(L, i)]} ${d.toFixed(3)} m at ${l.toFixed(2)}`); } was = P; } });
  });
}
describe('cattle: the herd drawn', () => {
  it('each has a row of bones of her own, however many came and went before', () => {
    const src = require('fs').readFileSync(k.ROOT + '/js/cattle.js', 'utf8'); assert.match(src, /cattle\.ready\) return false; cattle\.row = 0; cattle\.tick/); assert.match(src, /r\.row = cattle\.row\+\+;/); assert.doesNotMatch(src, /row\+\+ % /);
  });
  it('called away from the waterer she backs straight out of the cross-over, not over the stalls', () => {
    const { run } = G0(); const r = JSON.parse(run(`JSON.stringify((() => { state.farm = farmDefaultState(); const c = FARM_SITE_CANDIDATES.find(q => q.id === 'east'); farmState().site = { ...c, y: 1 }; const p = farmInAt('barn', -7.1, 2.2), s = { id: 'a3', kind: 'dairy', x: p.x, z: p.z, h: Math.PI, path: [], pi: 0, area: 'barn', sc: 1, feeding: false, stall: { side: -1, z: 9.375, n: 2 } }; farm2SendTo(s, 'pen'); return s.path.slice(0, 2).map(q => { const l = farmInLocal('barn', q, { x: 0, z: 0 }); return [+l.x.toFixed(2), +l.z.toFixed(2), Boolean(q.back)]; }); })())`));
    assert.deepEqual(r, [[-4.45, 2.2, true], [-4.45, 13.2, false]]);
  });
});
