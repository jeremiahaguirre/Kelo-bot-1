// For cabin.cjs JS=...: his belt over him in every skin (or window.__skins): how deep any point of the band is inside his body, thighs, arms or head, as it lies now.
// A point is inside when it lies behind the surface nearest to it, by more than 2.5 mm (0 to 30: over his shoulder, 31 to 61: over his lap). { skin: { part: the deepest, and which rings of the band } }
const ids = window.__skins || KELO_SKINS.map(s => s.id), out = {}, S = seatbelt, v = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
const tri = new THREE.Triangle(), joints = () => new Map([[keloHead, 'head'], [keloLeftArm, 'arm R'], [keloRightArm, 'arm L'], [keloLeftLeg, 'leg R'], [keloRightLeg, 'leg L'], [keloBody, 'body']]);
for (const id of ids) {
  await window.__run(async () => { if (keloSkinBuilt.skin !== id) { state.skins.owned.push(id); equipKeloSkin(id, { quiet: true }); for (let i = 0; i < 80 && keloSkinBuilt.skin !== id; i++) await window.__wait(100); } await window.__wait(1200); });
  const J = joints(), T = {}; keloGroup.updateWorldMatrix(true, true);
  keloGroup.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; let part = null; for (let p = o; p; p = p.parent) { if (p.visible === false || (keloSkinRig && p === keloSkinRig.pack)) return; if (!part && J.has(p)) part = J.get(p); } const m = [].concat(o.material)[0]; if (!part || (m.transparent && m.opacity < 0.5)) return;
    const P = o.geometry.attributes.position, I = o.geometry.index, N = I ? I.count : P.count, L = T[part] || (T[part] = []), flip = o.matrixWorld.determinant() < 0; for (let i = 0; i + 2 < N; i += 3) { const t = []; for (let e = 0; e < 3; e++) { const k = I ? I.getX(i + e) : i + e; v.fromBufferAttribute(P, k); if (o.isSkinnedMesh) o.applyBoneTransform(k, v); v.applyMatrix4(o.matrixWorld); t.push(v.x, v.y, v.z); } L.push(flip ? [...t.slice(0, 3), ...t.slice(6), ...t.slice(3, 6)] : t); } });
  const B = S.mesh.geometry.attributes.position, Q = S.mesh.geometry.attributes.normal, M = S.mesh.matrixWorld, res = {};
  for (const part in T) { let hits = 0, most = 0; const at = new Set(); for (let r = 0; r < B.count; r += 8) for (const e of [0, 1, 0.5]) {
    if (e === 0.5) v.fromBufferAttribute(B, r).lerp(a.fromBufferAttribute(B, r + 1), 0.5); else v.fromBufferAttribute(B, r + e); v.applyMatrix4(M); d.fromBufferAttribute(Q, r).transformDirection(M);
    let best = 0.12, back = false; for (const t of T[part]) { if (Math.min(t[0], t[3], t[6]) > v.x + best || Math.max(t[0], t[3], t[6]) < v.x - best || Math.min(t[1], t[4], t[7]) > v.y + best || Math.max(t[1], t[4], t[7]) < v.y - best || Math.min(t[2], t[5], t[8]) > v.z + best || Math.max(t[2], t[5], t[8]) < v.z - best) continue;
      tri.a.set(t[0], t[1], t[2]); tri.b.set(t[3], t[4], t[5]); tri.c.set(t[6], t[7], t[8]); tri.closestPointToPoint(v, q); const h = q.distanceTo(v); if (h > best - 1e-6) continue; tri.getNormal(n); best = h; back = n.dot(a.copy(v).sub(q)) < -0.5 * h; }
    if (back && best < 0.12 && best > 0.004) { hits++; at.add(r / 8); most = Math.max(most, best); } }
    if (hits) res[part] = (most / 1.6 * 100).toFixed(1) + ' cm: ' + [...at].join(' '); }
  out[id] = res;
}
return out;
