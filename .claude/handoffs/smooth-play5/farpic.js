(async () => { if (window.__skip) return '0'; let ok = 0; laStreetRooms(laWorld).then(() => { ok = 1; }, e => { ok = String(e); }); __pictures(false); for (let i = 0; i < 900 && !ok; i++) await __frames(2, 50); __pictures(true); const out = { done: ok, pics: [] };
 const bk = laWorld.studio.backlot, eye = new THREE.Vector3(), to = new THREE.Vector3(); exploreCameraUpdate = () => { camera.position.copy(eye); controls.target.copy(to); camera.lookAt(to); camera.updateMatrixWorld(); return true; };
 const cv = renderer.domElement, C = document.createElement('canvas'), g = C.getContext('2d', { willReadFrequently: true });
 const all = [];
 for (const [name, at, h, d] of [['DINER', 0.3, 14, 150], ['SALOON', -0.5, 30, 150], ['THEATRE', 2.9, 14, 150], ['DINER', 0, 45, 150], ['THEATRE', 3.5, 40, 150]]) {
  const F = bk.fronts[name], x = F.x + LA_ORIGIN.x, z = F.z + LA_ORIGIN.z; eye.set(x + Math.sin(at) * d, h, z + Math.cos(at) * d); to.set(x, 5, z); await __frames(8, 16.7);
  const v = new THREE.Vector3(x, 6, z).project(camera), W = cv.width, H = cv.height, w = 420, hh = 236; C.width = w; C.height = hh; const px = Math.round((v.x + 1) / 2 * W - w / 2), py = Math.round((1 - v.y) / 2 * H - hh / 2);
  const shot = far => { LA_STREET.far = far ? 1 : 1e9; LA_STREET.back = far ? 0 : 1e9; window.__nodraw = false; renderWorld(); g.drawImage(cv, px, py, w, hh, 0, 0, w, hh); window.__nodraw = true; return { d: g.getImageData(0, 0, w, hh).data, u: C.toDataURL('image/png') }; };
  shot(false); const a = shot(false), a2 = shot(false), b = shot(true); const n = (p, q, k) => { let c = 0, m = 0; for (let i = 0; i < p.d.length; i += 4) { const e = Math.max(Math.abs(p.d[i] - q.d[i]), Math.abs(p.d[i + 1] - q.d[i + 1]), Math.abs(p.d[i + 2] - q.d[i + 2])); m += e; if (e > k) c++; } return [c, +(m / (p.d.length / 4)).toFixed(2)]; };
  out.pics.push([name, h, W + 'x' + H, 'self', n(a, a2, 24), 'far over24', n(a, b, 24), 'over60', n(a, b, 60)[0], F.away].join(' ')); all.push(a.u, b.u); }
 return JSON.stringify({ out, all }); })()
