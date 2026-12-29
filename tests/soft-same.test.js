// Cloth lying flat and what is cut up fine to bend or break (js/softness.js) is made in flat number arrays, in a third of the time;
// it has to be the same to the last bit as the plain way it was written first, which stands here as the measure.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const THREE = require('three');
const ctx = vm.createContext({ THREE, SURFACES: {}, console });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/softness.js'), 'utf8') + `
function refTessellate(geo, edge, maxVerts = SOFT.maxVerts) {
      if (softLongest(geo) <= edge * 1.5) return geo.clone(); // fine enough as it is
      let g = geo.index ? geo.toNonIndexed() : geo;
      const names = Object.keys(g.attributes), size = names.map(n => g.attributes[n].itemSize), stride = size.reduce((a, b) => a + b, 0), po = size.slice(0, names.indexOf('position')).reduce((a, b) => a + b, 0);
      const count = g.attributes.position.count, V = [];
      for (let i = 0; i < count; i++) { const v = new Float32Array(stride); let k = 0; names.forEach((n, q) => { for (let c = 0; c < size[q]; c++) v[k++] = g.attributes[n].getComponent(i, c); }); V.push(v); }
      let tris = []; for (let i = 0; i + 2 < count; i += 3) tris.push([V[i], V[i + 1], V[i + 2]]);
      const long = (a, b) => { const x = a[po] - b[po], y = a[po + 1] - b[po + 1], z = a[po + 2] - b[po + 2]; return x * x + y * y + z * z > edge * edge; };
      const mid = (a, b) => { const m = new Float32Array(stride); for (let i = 0; i < stride; i++) m[i] = (a[i] + b[i]) / 2; return m; };
      for (let pass = 0; pass < 7; pass++) {
        const next = []; let split = false;
        for (const t of tris) {
          const [a, b, c] = t, ab = long(a, b), bc = long(b, c), ca = long(c, a), n = ab + bc + ca;
          if (!n) { next.push(t); continue; }
          split = true;
          if (n === 3) { const p = mid(a, b), q = mid(b, c), r = mid(c, a); next.push([a, p, r], [p, b, q], [r, q, c], [p, q, r]); continue; }
          // turn it so that ab is split (one), or ab and bc are (two)
          let [x, y, z] = n === 1 ? (ab ? [a, b, c] : bc ? [b, c, a] : [c, a, b]) : (!ca ? [a, b, c] : !ab ? [b, c, a] : [c, a, b]);
          const p = mid(x, y);
          if (n === 1) { next.push([x, p, z], [p, y, z]); continue; }
          const q = mid(y, z); next.push([p, y, q], [x, p, q], [x, q, z]);
        }
        if (next.length * 3 > maxVerts) break;
        tris = next; if (!split) break;
      }
      const out = new THREE.BufferGeometry(), n = tris.length * 3; let o = 0;
      names.forEach((name, q) => { const s = size[q], arr = new Float32Array(n * s); let k = 0; for (const t of tris) for (const v of t) for (let c = 0; c < s; c++) arr[k++] = v[o + c]; out.setAttribute(name, new THREE.BufferAttribute(arr, s)); o += s; });
      return out;
    }

function refSheet(outline, thick, { round = 0.022, rumple = 0.3, wave = 0.09, seed = 1, edge = 0.016 } = {}) {
      const flat = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))));
      const g = refTessellate(flat, edge), p = g.attributes.position, n = p.count; flat.dispose();
      const pos = new Float32Array(n * 6), E = outline.map((a, i) => [a, outline[(i + 1) % outline.length]]);
      const dist = (x, y) => { let b = 1e9; for (const [q, r] of E) { const dx = r[0] - q[0], dy = r[1] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (y - q[1]) * dy) / (dx * dx + dy * dy || 1))); b = Math.min(b, Math.hypot(x - q[0] - t * dx, y - q[1] - t * dy)); } return b; };
      for (let i = 0; i < n; i++) {
        const x = p.getX(i), y = p.getY(i), k = Math.min(1, dist(x, y) / round), f = Math.sqrt(Math.max(0, 1 - (1 - k) * (1 - k)));
        const top = thick * (0.5 + 0.5 * f * (1 - rumple * (0.5 + 0.5 * softNoise(x / wave * 3, y / wave * 3, seed)))), low = thick * 0.5 * (1 - f);
        const a = i * 3, b = (n + (i - i % 3) + (2 - i % 3)) * 3; // the underside, wound the other way
        pos[a] = x; pos[a + 1] = top; pos[a + 2] = -y; pos[b] = x; pos[b + 1] = low; pos[b + 2] = -y;
      }
      const raw = new THREE.BufferGeometry(); raw.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.dispose();
      const out = refWeld(raw); out.computeVertexNormals();
      out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2)); // (real ones: surfaceUVs)
      return out;
    }

function refWeld(geo) {
      const p = geo.attributes.position, map = new Map(), pos = [], idx = [];
      for (let i = 0; i < p.count; i++) {
        const k = Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4); let q = map.get(k);
        if (q === undefined) { q = pos.length / 3; map.set(k, q); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(q);
      }
      const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); out.setIndex(idx); geo.dispose();
      return out;
    }

this.X = { softTessellate, softSheetGeometry, softWeld, refTessellate, refSheet, refWeld };`, ctx);
const X = ctx.X, sig = g => JSON.stringify([...Object.keys(g.attributes).map(k => [k, g.attributes[k].itemSize, Buffer.from(g.attributes[k].array.buffer).toString('base64')]), g.index ? Array.from(g.index.array) : null]);
it('a flat piece of cloth: trousers, a sock, a big sheet', () => {
  for (const [pts, thick, o] of [
    [[[-0.18, 0], [0.18, 0], [0.16, -0.4], [0.02, -0.4], [0, -0.1], [-0.02, -0.4], [-0.16, -0.4]], 0.04, undefined],
    [[[-0.035, 0], [0.035, 0], [0.04, 0.17], [0.092, 0.215], [0.095, 0.26], [-0.005, 0.27], [-0.036, 0.2]], 0.012, { round: 0.014, seed: 4 }],
    [[[-1.12, -1.4], [1.12, -1.4], [1.12, 1.4], [-1.12, 1.4]], 0.1, { round: 0.04, rumple: 0.55, wave: 0.34, seed: 3, edge: 0.075 }]]) {
    const g = X.softSheetGeometry(pts, thick, o); assert.ok(g.attributes.position.count > 200); assert.ok(sig(g) === sig(X.refSheet(pts, thick, o)));
  }
});
it('cut up fine: a box, a pipe, one that is fine enough, one that would be too many', () => {
  for (const [make, edge, most] of [[() => new THREE.BoxGeometry(0.6, 0.3, 0.4), 0.03], [() => new THREE.CylinderGeometry(0.2, 0.3, 1, 24), 0.05], [() => new THREE.BoxGeometry(0.01, 0.01, 0.01), 1], [() => new THREE.BoxGeometry(0.6, 0.3, 0.4), 0.03, 900]])
    assert.ok(sig(X.softTessellate(make(), edge, most)) === sig(X.refTessellate(make(), edge, most)));
});
it('points on one spot become one, far out too', () => {
  for (const s of [1, 30]) { const make = () => new THREE.BoxGeometry(s, 1, 2, 9, 9, 9).toNonIndexed(); assert.ok(sig(X.softWeld(make())) === sig(X.refWeld(make()))); }
});
