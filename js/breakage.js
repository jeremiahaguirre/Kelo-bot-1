// Kelo-bot-1 — js/breakage.js
// Loaded after softness.js and items3d.js. What gives way LOOKS like it gave way (js/materials.js applyForce decides
// what happens: metal bends, wood snaps, cloth tears, cardboard squashes): a bent thing is bent where it was leaned on,
// a snapped handle is two splintered pieces, in his hands, on the shelf and in the pit. Made once, when it breaks or is
// built; nothing runs afterwards. And firewood: a round stands on the ground, holds, then splits in two under his axe.
const BROKEN_LOOK = /^(?:(?:an?|the|my)\s+)?(bent|snapped|torn|squashed)\b/i;
const _brM = new THREE.Matrix4(), _brI = new THREE.Matrix4(), _brV = new THREE.Vector3(), _brB = new THREE.Box3();
const brHash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// Give the model of `name` the break its name tells of. Its shapes become its own copies.
function brokenLook(model, name) {
      const hit = BROKEN_LOOK.exec(String(name || '')); if (!model || !hit) return model;
      const how = hit[1].toLowerCase(); model.userData.brokenAs = String(name);
      model.updateMatrixWorld(true); _brI.copy(model.matrixWorld).invert(); _brB.makeEmpty();
      const M = []; model.traverse(o => {
        if (!o.isMesh || !o.visible || o.isInstancedMesh || o.userData.isLabel || o.userData.brokenLook || !o.geometry.attributes.position) return;
        const T = new THREE.Matrix4().multiplyMatrices(_brI, o.matrixWorld); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        _brB.union(o.geometry.boundingBox.clone().applyMatrix4(T)); M.push([o, T]);
      });
      if (!M.length) return model;
      const lo = _brB.min.toArray(), s = _brB.getSize(new THREE.Vector3()).toArray(), u = s.indexOf(Math.max(...s)), L = s[u], rest = [0, 1, 2].filter(k => k !== u), v = s[rest[0]] <= s[rest[1]] ? rest[0] : rest[1], w = rest.find(k => k !== v);
      const mid = [0, 1, 2].map(k => lo[k] + s[k] / 2);
      for (const [o, T] of M) {
        const k = Math.cbrt(Math.abs(T.determinant())) || 1; let g = softTessellate(o.geometry, L / 26 / k);
        if (how === 'torn') g = brTorn(g, T, lo, s, u, w);
        const P = g.attributes.position, inv = T.clone().invert(), a = [0, 0, 0], snapped = how === 'snapped' ? brSides(g, T, u, lo[u] + L * 0.46) : null;
        for (let i = 0; i < P.count; i++) {
          _brV.fromBufferAttribute(P, i).applyMatrix4(T).toArray(a);
          if (how === 'bent') brBend(a, u, v, lo[u] + L * 0.42, L * 0.16, 0.75, mid[v]);
          else if (how === 'squashed') { a[1] = lo[1] + (a[1] - lo[1]) * (0.32 + 0.07 * softNoise(a[0] / s[0] * 7, a[2] / (s[2] || 1) * 7, 3)); }
          else if (snapped) {
            const cut = lo[u] + L * 0.46, far = snapped[i], d = far ? a[u] - cut : cut - a[u], q = Math.max(0, 1 - d / (L * 0.07));
            if (q > 0) { const n = brHash(Math.round(a[v] * 400), Math.round(a[w] * 400)); for (const c of [v, w]) a[c] += (mid[c] - a[c]) * q * (0.25 + 0.6 * n); a[u] += (far ? -1 : 1) * q * n * L * 0.045; } // splinters
            if (far) { const c = Math.cos(0.3), e = Math.sin(0.3), x = a[u] - cut, y = a[w] - mid[w]; a[u] = cut - L * 0.05 + x * c - y * e; a[w] = mid[w] + x * e + y * c + s[w] * 0.15; }
          }
          _brV.fromArray(a).applyMatrix4(inv); P.setXYZ(i, _brV.x, _brV.y, _brV.z);
        }
        P.needsUpdate = true; g.computeVertexNormals(); g.boundingBox = g.boundingSphere = null; g.userData = {};
        if (!o.userData.sharedGeometry && !o.userData.realModel) o.geometry.dispose();
        o.geometry = g; o.userData.sharedGeometry = false; o.userData.brokenLook = true;
      }
      delete model.userData.carrySize; delete model.userData.carryBand; delete model.userData.handGrips; delete model.userData.bends;
      return model;
    }
// Bent about a line across it: straight, then an arc of length `arc`, then straight again; nothing stretches at its middle
function brBend(a, u, v, from, arc, angle, mv) {
      const s = a[u] - from; if (s <= 0) return;
      const R = arc / angle, f = Math.min(angle, s / R), over = Math.max(0, s - arc), h = a[v] - mv, S = Math.sin(f), C = Math.cos(f);
      a[u] = from + (R - h) * S + over * C; a[v] = mv + R - (R - h) * C + over * S;
    }
// Which side of the break each triangle belongs to (all its corners go with it)
function brSides(g, T, u, cut) {
      const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, out = new Uint8Array(P.count), v = new THREE.Vector3();
      for (let t = 0; t + 2 < n; t += 3) { let c = 0; const id = [0, 1, 2].map(k => I ? I.getX(t + k) : t + k); id.forEach(i => { c += v.fromBufferAttribute(P, i).applyMatrix4(T).getComponent(u); }); if (c / 3 > cut) id.forEach(i => { out[i] = 1; }); }
      return out;
    }
// A ragged rip from one edge toward the middle
function brTorn(g0, T, lo, s, u, w) {
      const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, keep = [], v = new THREE.Vector3();
      for (let t = 0; t + 2 < P.count; t += 3) {
        let x = 0, y = 0; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, t + k).applyMatrix4(T); x += v.getComponent(u) / 3; y += v.getComponent(w) / 3; }
        const d = (y - lo[w]) / (s[w] || 1), half = s[u] * 0.075 * Math.max(0, 1 - d / 0.62) * (0.7 + 0.6 * brHash(Math.round(d * 30), 5)); // widest at the edge
        if (Math.abs(x - (lo[u] + s[u] * 0.4) - s[u] * 0.05 * Math.sin(d * 9)) > half) keep.push(t);
      }
      const out = new THREE.BufferGeometry();
      for (const n in g.attributes) { const A = g.attributes[n], z = A.itemSize, arr = new A.array.constructor(keep.length * 3 * z); keep.forEach((t, i) => { for (let k = 0; k < 3 * z; k++) arr[i * 3 * z + k] = A.array[t * z + k]; }); out.setAttribute(n, new THREE.BufferAttribute(arr, z, A.normalized)); }
      return out;
    }

// --- Splitting firewood ----------------------------------------------------------------------------------------
// js/landscape.js calls this at every stroke while he splits: a round of the tree on end in front of him, the first
// stroke bites and it holds, the next is more than the wood can take and it falls apart along the grain.
const splitWork = { group: null, round: null, n: 0, geo: null };
function splitHalfGeometry() {
      if (splitWork.geo) return splitWork.geo;
      const r = 0.23, h = 0.62, bark = new THREE.CylinderGeometry(r, r, h, 14, 1, true, 0, Math.PI), face = new THREE.PlaneGeometry(r * 2, h).rotateY(-Math.PI / 2), cap = new THREE.CircleGeometry(r, 14, -Math.PI / 2, Math.PI); // the half on its +x side
      const top = cap.clone().rotateX(-Math.PI / 2).translate(0, h / 2, 0), low = cap.clone().rotateX(Math.PI / 2).translate(0, -h / 2, 0); cap.dispose();
      return splitWork.geo = { bark, wood: [face, top, low].map(g => (typeof surfaceUVs === 'function' ? surfaceUVs(g, 'pine', { x: 0.625, y: 0.625, z: 0.625 }) : g)), h, r };
    }
function splitHalf(side) {
      const G = splitHalfGeometry(), g = new THREE.Group(), bark = surfaceMaterial('darkwood', 0x5b4431), wood = surfaceMaterial('pine', 0xe3bd86);
      const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.userData.sharedGeometry = true; o.castShadow = o.receiveShadow = true; g.add(o); };
      add(G.bark, bark); G.wood.forEach(q => add(q, wood)); if (side < 0) g.rotation.y = Math.PI;
      return g;
    }
function splitStroke(k) {
      if (typeof scene === 'undefined' || !scene) return null;
      const G = splitHalfGeometry(), W = splitWork, phase = k % 3;
      if (!W.group) { W.group = new THREE.Group(); W.group.userData.fx = 'splitting'; scene.add(W.group); }
      if (phase === 0 || !W.round) { // the next round on end, an axe's reach in front of him
        const a = state.botRotY, x = state.botPos.x + Math.sin(a) * 1.25, z = state.botPos.z + Math.cos(a) * 1.25;
        W.round = new THREE.Group(); W.round.position.set(x, getIslandGroundHeight(x, z) + G.h / 2, z); W.round.rotation.y = a; W.round.add(splitHalf(1), splitHalf(-1)); W.group.add(W.round);
        while (W.group.children.length > 5) W.group.remove(W.group.children[0]);
        return 'stands';
      }
      const hit = applyForce('a pine log', phase === 1 ? 900 : 2600), R = W.round;
      if (!hit.broken) { if (typeof keloTween === 'function') keloTween(180, t => { R.rotation.z = Math.sin(t * Math.PI) * 0.05; }); return hit.outcome; }
      W.round = null; const [p, q] = R.children, y = G.r - G.h / 2;
      if (typeof keloTween === 'function') keloTween(420, t => { const e = 1 - (1 - t) * (1 - t); [[p, 1], [q, -1]].forEach(([o, s]) => { o.position.set(s * 0.42 * e, y * e * e, 0); o.rotation.z = -e * Math.PI / 2; }); });
      return hit.outcome;
    }
function splitDone() { const W = splitWork; if (W.group && W.group.parent) W.group.parent.remove(W.group); W.group = W.round = null; }
