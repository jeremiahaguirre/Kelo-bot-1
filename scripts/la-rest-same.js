// LA drawn part by part (js/homeaway.js laRest) against all of LA gone through: in one and the same instant everything three.js sends to be drawn, picture and shadows, with its place, from many spots:
// SEE="$(cat scripts/la-rest-same.js)" DOY=180 HOUR=12 node scripts/perf-same.cjs _site _site high street,lot 10 1       (window.__spots = 200 by INA/INB)
// (three.js goes by a ball round each thing, which may reach into the picture where the thing does not: other counts those too. touch: things left out whose own box, measured now, does meet the picture or the
// sun's box: has to be 0. dots: at the first spots with another list both really drawn, 480x270: dots that differ by more than 2 of 255, and self's; dotsMust: with a part taken out by hand)
// self: spots where it is another list with it off twice (the check's own error); other: with it on; must: with one part taken out by hand (the check has to see that every time)
(async () => {
  const P = renderer.renderBufferDirect; let list = null; const e = m => { let h = 0; const a = m.elements; for (let i = 0; i < 16; i++) h = (h * 31 + Math.round(a[i] * 1e4)) | 0; return h; };
  renderer.renderBufferDirect = function (cam, sc, geo, mat, o) { if (list) list.push(`${cam.isOrthographicCamera ? 's' : 'p'} ${o.id} ${mat.id} ${e(o.matrixWorld)} ${geo.drawRange.start},${geo.drawRange.count} ${o.isInstancedMesh ? o.count : o.isBatchedMesh ? o._multiDrawCount : ''}`); return P.apply(this, arguments); };
  const names = new Map(), shot = off => { window.KELO_LA_REST_OFF = off; list = []; renderWorld(); const l = list.sort(); list = null; return l; };
  const other = (a, b) => { const A = new Set(a), B = new Set(b); return [a.filter(x => !B.has(x)), b.filter(x => !A.has(x))]; };
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, out = { spots: 0, self: 0, other: 0, sent: 0, left: 0, parts: laWorld.group.children.length, must: 0, tried: 0, touch: 0, asked: 0, pics: 0, dots: 0, dotsSelf: 0, dotsMust: 0, bad: [] };
  const eye = new THREE.Vector3(), to = new THREE.Vector3(); exploreCameraUpdate = () => { camera.position.copy(eye); controls.target.copy(to); camera.lookAt(to); camera.updateMatrixWorld(); return true; };
  const box = new THREE.Box3(), F = new THREE.Frustum(), G2 = new THREE.Frustum(), M = new THREE.Matrix4(), cut = (f, c) => f.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth);
  const C = document.createElement('canvas'); C.width = 480; C.height = 270; const g = C.getContext('2d', { willReadFrequently: true }), pic = off => { window.KELO_LA_REST_OFF = off; window.__nodraw = false; renderWorld(); g.drawImage(renderer.domElement, 0, 0, 480, 270); window.__nodraw = true; return g.getImageData(0, 0, 480, 270).data; };
  const dots = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 2 || Math.abs(a[i + 1] - b[i + 1]) > 2 || Math.abs(a[i + 2] - b[i + 2]) > 2) n++; return n; };
  for (let k = 0; k < (window.__spots || 200); k++) {
    const x = rnd() * 560 - 260, z = rnd() * 380 - 190, a = rnd() * 6.283, h = 2 + rnd() * rnd() * 40; eye.set(LA_ORIGIN.x + x, laGroundLocal(x, z) + h, LA_ORIGIN.z + z); to.set(eye.x + Math.cos(a) * 30, eye.y - h * 0.4, eye.z + Math.sin(a) * 30);
    window.KELO_LA_REST_OFF = false; await __frames(6, 1000 / 60);
    const D = shot(false), rest = [...laRest.out]; cut(F, camera); cut(G2, sunLight.shadow.camera);
    for (const r of rest) { r.updateWorldMatrix(true, true); r.traverseVisible(o => { if (!o.isMesh || o.isSkinnedMesh) return; out.asked++; if (o.isInstancedMesh) { o.computeBoundingBox(); box.copy(o.boundingBox); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox); } box.applyMatrix4(o.matrixWorld); if (F.intersectsBox(box) || G2.intersectsBox(box)) { out.touch++; if (out.bad.length < 5) out.bad.push('TOUCH ' + r.name + ' ' + o.name + ' ' + o.id); } }); }
    const left = laRest.left, A = shot(true), B = shot(true), n = other(A, D); out.spots++; out.sent += A.length; out.left += left;
    if (other(A, B).some(l => l.length)) out.self++;
    if (n.some(l => l.length)) { out.other++; if (out.pics < (window.__pics ?? 5)) { out.pics++; pic(true); const a = pic(true), b = pic(true), d = pic(false); out.dotsSelf += dots(a, b); out.dots += dots(a, d); window.KELO_LA_REST_OFF = true; const v = laWorld.group.children.filter(q => /^la-(shop|downtown|studio|station|park|streets)/.test(q.name) && q.visible); v.forEach(q => { q.visible = false; }); if (dots(a, pic(true)) > 20) out.dotsMust++; v.forEach(q => { q.visible = true; }); }
      if (out.bad.length < 2) out.bad.push([k, x | 0, h | 0, z | 0, a.toFixed(2), n[0].length, n[1].length, ...n.flatMap(l => l.slice(0, 3).map(s => { const o = scene.getObjectById(+s.split(' ')[1]); let q = o, t = []; while (q) { t.push(q.name || q.type); q = q.parent; } return s + ' ' + t.slice(0, 5).join('<'); }))].join(' | ')); }
    if (k % 10 === 0) { window.KELO_LA_REST_OFF = true; const s = laWorld.group.children.find(q => A.some(l => { let o = scene.getObjectById(+l.split(' ')[1]); while (o) { if (o === q) return true; o = o.parent; } return false; })); if (s) { out.tried++; s.visible = false; if (other(A, shot(true)).some(l => l.length)) out.must++; s.visible = true; } }
  }
  renderer.renderBufferDirect = P; window.KELO_LA_REST_OFF = false; return JSON.stringify(out);
})()
