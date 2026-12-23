// Kelo-bot-1 — js/planetrailer.js
// Loaded after trips.js. The trailer his airplane travels on with its wings off (PLANE-1): its look is
// assets/models/vehicles/planetrailer.glb (tools/blender/vehicles/planetrailer.py); here are the pivots its moving parts hang on and how
// each one is set: the ramp, the four wing posts, the winch's drum, rope and hook, the jockey wheel, the box's lid, chocks and straps.
// Metres in the trailer's own frame (x forward, the origin in the middle of the deck on the ground), as in the model's script.
const PLANE_TRAILER = {
  deck: 0.64, len: 7.0, width: 2.55, tongue: 5.10, at: 0.47,                 // at: where the airplane's own origin stands on it
  hinge: [-3.535, 0.60], ramp: 2.05, posts: [1.62, -1.55], postZ: 1.13,
  wingZ: 0.5625, wingY: 1.30, wingX: 0.035,                                  // a wing's middle on its cradles: beside the body, its leading edge this high
  winch: [3.10, 0.755], hawse: [2.963, 0.755], hook: [2.905, 0.755], jack: [4.38, 0.50, 0.40], lid: [3.616, 0.883],
  chocks: [[1.185, -0.85], [0.855, -0.85], [1.185, 0.85], [0.855, 0.85]], gear: [1.02, 0.85], tail: -2.95,
  // the peg each strap hangs on, rolled up: its post, how high over the deck
  rolls: { gear_L: ['L1', 0.42], gear_R: ['R1', 0.42], tail: ['R2', 0.42], wing_L1: ['L1', 0.98], wing_L2: ['L2', 0.98], wing_R1: ['R1', 0.98], wing_R2: ['R2', 0.98] }
};
const PLANE_TRAILER_UP = -1.5, PLANE_TRAILER_JACK = 0.27;   // the ramp stood up against its posts (about its hinge); the jockey wheel wound up for the road

// The drawn model: plain shapes that stand in until the file is there, and the pivots
function planeTrailerModel() {
      const T = PLANE_TRAILER, U = 1.6, b = group(), info = { trailerKey: 'aircraft trailer', deckY: T.deck * U, deckLen: T.len * U, width: T.width * U, tongue: T.tongue * U, axleX: -0.3 * U, hitchY: 0.4625 * U };
      const steel = 0x8d949b, box = (w, h, d, c, x, y, z, to = b) => to.add(at(mesh(new THREE.BoxGeometry(w * U, h * U, d * U), c, { metalness: 0.4 }), x * U, y * U, z * U));
      const part = (key, x, y, z, fill, to = b) => { const g = group(); g.position.set(x * U, y * U, z * U); if (fill) fill(g); to.add(g); g.userData.restPos = g.position.clone(); info[key] = g; return g; };
      box(T.len, 0.1, 2.48, 0x6b5540, 0, 0.59, 0);
      [-0.72, 0.72].forEach(z => box(T.len, 0.12, 0.06, steel, 0, 0.5, z));
      [-1, 1].forEach(s => b.add(rod([3.35 * U, 0.48 * U, s * 0.72 * U], [5.0 * U, 0.48 * U, 0], 0.05 * U, steel, { metalness: 0.5 })));
      box(0.05, 0.5, 2.29, steel, 3.47, 0.89, 0);
      [0.04, -0.64].forEach(x => [-0.98, 0.98].forEach(z => { const w = at(wheel(0.2625 * U, 0.195 * U), x * U, 0.2625 * U, z * U); if (!w.userData.wheelRadius) w.userData.wheelRadius = 0.2625 * U; b.add(w); }));
      part('ramp', ...T.hinge, 0, g => box(T.ramp, 0.04, 2.3, steel, -T.ramp / 2, 0, 0, g));
      ['L', 'R'].forEach((n, k) => T.posts.forEach((x, i) => {
        const s = k ? 1 : -1;
        part(`rack_${n}${i + 1}`, x, T.deck, s * T.postZ, g => { box(0.05, 1.45, 0.05, 0xf2b705, 0, 0.7, 0, g); box(0.05, 0.05, 0.7, 0xf2b705, 0, 0.6, -s * 0.35, g); });
      }));
      part('winch_drum', ...T.winch, 0);
      part('winch_hook', ...T.hook, 0);
      part('jack', ...T.jack, g => box(0.05, 0.5, 0.05, steel, 0, -0.25, 0, g));
      part('toolbox_lid', ...T.lid, 0);
      T.chocks.forEach(([x, z], i) => part(`chock_${i + 1}`, x, T.deck + 0.004, z));
      ['L', 'R'].forEach((n, k) => part('strap_gear_' + n, T.gear[0], T.deck, (k ? 1 : -1) * T.gear[1]));
      ['L', 'R'].forEach((n, k) => T.posts.forEach((x, i) => part(`strap_wing_${n}${i + 1}`, x + 0.117, T.deck, (k ? 1 : -1) * T.postZ)));
      part('strap_tail', T.tail, T.deck, 0);
      // (each strap rolled up on its peg while it holds nothing)
      Object.entries(T.rolls).forEach(([n, [post, y]]) => part('roll_' + n, -0.052, y, 0, g => { const r = mesh(new THREE.CylinderGeometry(0.058 * U, 0.058 * U, 0.036 * U, 14), 0xd9541e, { roughness: 0.8 }); r.rotation.z = Math.PI / 2; g.add(r); }, info['rack_' + post]));
      // (the rope from the hawse to the hook)
      const rope = mesh(new THREE.CylinderGeometry(0.008 * U, 0.008 * U, 1, 6), 0xd9541e, { roughness: 0.8 }); rope.visible = false; b.add(rope); info.rope = rope;
      const m = miniature(b, info);
      planeTrailerSet(m, {});
      return m;
    }

// How it stands: { ramp: 0 up .. 1 down on the ground, racks: 0 folded along the deck's edge .. 1 swung in, jack: 0 wound up .. 1 down, lid: 0 shut .. 1 open,
// chocks, straps: { gear, tail, wingL, wingR, or one alone: gear_L, wing_R2 ... }, hook: [x, y, z] in the trailer's metres or null (at the hawse), ground: how far the ground is under its own at the ramp's end }
function planeTrailerStrap(H, n) {
      const s = H.straps || {};
      return n in s ? s[n] : n === 'tail' ? s.tail : s[n.startsWith('gear') ? 'gear' : 'wing' + n[5]];
    }
function planeTrailerSet(m, how) {
      const u = m.userData, U = 1.6, T = PLANE_TRAILER, H = u.how = { ramp: 0, racks: 0, jack: 1, lid: 0, chocks: false, straps: {}, hook: null, ground: 0, ...(u.how || {}), ...how };
      const down = Math.asin(Math.min(0.9, (T.hinge[1] - 0.012 + H.ground) / T.ramp));
      u.ramp.rotation.z = PLANE_TRAILER_UP + (down - PLANE_TRAILER_UP) * H.ramp;
      ['L', 'R'].forEach((n, k) => [1, 2].forEach(i => { u[`rack_${n}${i}`].rotation.y = (1 - (typeof H.racks === 'number' ? H.racks : H.racks[n + i] || 0)) * (k ? 1 : -1) * (i === 1 ? 1 : -1) * Math.PI / 2; }));
      u.jack.position.y = u.jack.userData.restPos.y + (1 - H.jack) * PLANE_TRAILER_JACK * U;
      u.toolbox_lid.rotation.z = H.lid * 1.75;
      [1, 2, 3, 4].forEach(i => { u['chock_' + i].visible = Boolean(typeof H.chocks === 'object' && H.chocks ? H.chocks[i < 3 ? 'L' : 'R'] : H.chocks); });
      // a strap goes round what it holds, or hangs rolled up on its post; 'hand' while he carries it
      Object.keys(T.rolls).forEach(n => { const on = planeTrailerStrap(H, n); u['strap_' + n].visible = on === true; u['roll_' + n].visible = !on; });
      const h = H.hook || [...T.hook, 0], a = new THREE.Vector3(...T.hawse, 0).multiplyScalar(U), c = new THREE.Vector3(h[0] + 0.06, h[1], h[2]).multiplyScalar(U), d = a.clone().sub(c), L = d.length();
      u.winch_hook.position.set(h[0] * U, h[1] * U, h[2] * U);
      u.winch_hook.rotation.set(0, 0, 0);
      u.rope.visible = Boolean(H.hook) && L > 0.05;
      if (u.rope.visible) { d.normalize(); u.rope.position.copy(a).add(c).multiplyScalar(0.5); u.rope.scale.y = L; u.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); u.winch_hook.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d); }
      u.winch_drum.rotation.z = -((T.hawse[0] - h[0]) / 0.042);   // (as much of it wound off as the hook is out)
      return H;
    }
if (typeof vglbWrapBuilder === 'function') planeTrailerModel = vglbWrapBuilder(planeTrailerModel, () => 'planetrailer.glb');
