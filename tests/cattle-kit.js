// Shared by tests/cattle.test.js: the cattle's files read, their bones posed by js/cattle.js, their skin as it is drawn.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
function readGlb(kind) {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/animals', kind + '-cattle.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), o = 28 + n, rig = j.nodes.find(q => q.name === 'rig').extras;
  const read = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], w = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], z = { 5120: 1, 5121: 1, 5122: 2, 5123: 2 }[a.componentType], f = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE' }[a.componentType], out = new Float64Array(a.count * w); for (let k = 0; k < a.count; k++) for (let c = 0; c < w; c++) out[k * w + c] = b[f](o + v.byteOffset + k * (v.byteStride || w * z) + c * z); return out; };
  const lods = [0, 1, 2].map(i => { const p = j.meshes[i].primitives[0], P = read(p.attributes.POSITION).map(q => q / 32767 * 2), J = read(p.attributes.JOINTS_0), W = read(p.attributes.WEIGHTS_0).map(q => q / 255), U = read(p.attributes.TEXCOORD_0).map(q => q / 65535 * 8); const Q = read(p.attributes._CALF).map(q => q / 32767 * 2); return { P, Q, J, W, U, T: read(p.indices), n: P.length / 3 }; });
  return { rig, lods, kb: b.length / 1024 };
}
function game() {
  const c = { console, Math, Float64Array, Float32Array, Uint8Array, FARM_U: 1.6, THREE: {}, state: {}, getAnalyticalGroundHeight: () => 0 }; vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/cattle.js'), 'utf8') + '\n;Object.assign(globalThis, { CATTLE, CB, CATTLE_LEGS, cattle, cattlePose, cattleRig, cattleTable, cattleNew, cattleMove, cattleBoard, cattleTouch, cattleHalf, cattleNeckTo, cattleHeadFor, cattleCalfness });', c); return c;
}
function rigOf(G, kind, glb) { const K = G.cattle.rigs[kind] = G.cattleRig(kind, glb.rig); K.head = glb.rig.headAt; G.cattle.tab[kind] = G.cattleTable(K); return K; }
function skin(L, M, calf = 0) {
  const out = new Float64Array(L.n * 3), at = i => L.P[i] + (L.Q[i] - L.P[i]) * calf;
  for (let i = 0; i < L.n; i++) { const x = at(i * 3), y = at(i * 3 + 1), z = at(i * 3 + 2); let a = 0, b = 0, c = 0; for (let k = 0; k < 4; k++) { const w = L.W[i * 4 + k]; if (!w) continue; const o = L.J[i * 4 + k] * 12; a += w * (M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]); b += w * (M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]); c += w * (M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]); } out[i * 3] = a; out[i * 3 + 1] = b; out[i * 3 + 2] = c; }
  return out;
}
const main = (L, i) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (L.W[i * 4 + k] > w) { w = L.W[i * 4 + k]; b = L.J[i * 4 + k]; } return b; };
module.exports = { readGlb, game, rigOf, skin, main, ROOT };
