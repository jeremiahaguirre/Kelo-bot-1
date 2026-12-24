const { loadReal } = require('../../../tests/north-real');
const { run } = loadReal(); run('renderAllUI = () => {}; savePersistentBrainState = () => {};');
const J = c => JSON.parse(run(`JSON.stringify(${c})`));
const O = J('(typeof weldForkObstacles === "function" ? weldForkObstacles() : []).map(o => ({x:o.x,z:o.z,r:o.r,hw:o.hw,hd:o.hd,w:o.flWhat||o.what||o.key||""}))');
console.log(O.length, 'walls named:', [...new Set(O.map(o => o.w))].slice(0, 60).join(' | '));
const W = { x: 5.85, z: -10.9, hx: -11.6 }, P = [[-14.5, -3], [W.hx, -3], [W.hx, W.z], [W.x, W.z], [W.x, 2.65]];
for (const [k, w, d] of [['reflow', 3.2, 2.24], ['pnp', 2.4, 2.9], ['paste', 3.3, 2.4], ['paste turned', 2.4, 3.3], ['reflow turned', 2.24, 3.2]]) for (let i = 1; i < P.length; i++) {
  let min = [9]; for (let n = 0; n <= 200; n++) { const t = n / 200, x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t;
    for (const o of O) { const dx = Math.max(0, Math.abs(o.x - x) - w / 2), dz = Math.max(0, Math.abs(o.z - z) - d / 2), g = Math.hypot(dx, dz) - (o.r || 0); if (g < min[0]) min = [+g.toFixed(2), o.w, +o.x.toFixed(1), +o.z.toFixed(1), 'at', +x.toFixed(1), +z.toFixed(1)]; } }
  console.log(k, 'leg', i, JSON.stringify(min)); }
