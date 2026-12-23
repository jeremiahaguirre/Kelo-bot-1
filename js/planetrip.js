// Kelo-bot-1 — js/planetrip.js
// Loaded after planetrailer.js. The trips his airplane makes with its wings off (PLANE-1).

// A wing's own frame is the airplane's (metres, x forward, y up). Stood on its leading edge with its underside outwards and its tip forward,
// as the trailer's cradles hold it: { p, q } in the trailer's metres (side: 'L' or 'R')
function planeWingOnTrailer(side) {
      const s = side === 'L' ? -1 : 1, T = PLANE_TRAILER, v = (x, y, z) => new THREE.Vector3(x, y, z);
      const m = new THREE.Matrix4().makeBasis(v(0, -1, 0), v(0, 0, -s), v(s, 0, 0)), q = new THREE.Quaternion().setFromRotationMatrix(m);
      return { p: v(T.wingX, T.wingY, s * T.wingZ).sub(v(...PLANE_WING.lead, s * PLANE_WING.mid).applyQuaternion(q)), q };
    }
const PLANE_WING = { lead: [0.80, 1.655], mid: 2.627, chord: 1.62, root: 0.38, tip: 4.94 };   // its leading edge (x, the middle of its thickness), half way along
