// What the view inside sees, every third frame while it is on (for play-check's --do; see ride.sh). window.__in: the sums; window.__inside(): one line for --watch
const IN = window.__in = { n: 0, s: 0, head: 0, full: 0, off: 0, jump: [], out: [], close: 9, by: {}, clear: 0, bad: [], from: null, to: null, before: '' }, R0 = new THREE.Raycaster(), v3 = () => new THREE.Vector3(), H = v3(), D = v3(), P = v3(), A = v3(), U = v3(), F = v3(); R0.layers.enableAll(); let was = null, nn = 0, wasOn = false, outAt = 0;
const solid = o => { for (let p = o; p; p = p.parent) if (!p.visible || p === keloGroup) return false; const m = Array.isArray(o.material) ? o.material[0] : o.material; return m && m.visible !== false && !(m.transparent && m.opacity < 0.6); };
const nm = o => { const a = []; for (let p = o; p && p !== scene; p = p.parent) if (p.name) a.unshift(p.name); return a.slice(-3).join('/') || o.type; };
const first = (dir, far) => { P.copy(camera.position); R0.set(P, dir); R0.near = 0.02; R0.far = far; const h = R0.intersectObject(insideCam.frame, true).find(q => q.object.isMesh && solid(q.object)); return h || null; };
keloFrameHooks.push({ fn: () => {
  const I = insideCam, t = window.__clock.now / 1000; if (I.on !== wasOn) { wasOn = I.on; IN[I.on ? 'from' : 'to'] = +t.toFixed(1); was = null; if (!I.on) outAt = t; }
  if (!I.on) { if (outAt && t - outAt < 4) { const c = camera.position, d = camera.getWorldDirection(v3()), k = keloGroup.position; if (was) { const m = was.p.distanceTo(c), a = was.d.angleTo(d); IN.out.push([+(t - outAt).toFixed(2), +m.toFixed(2), +a.toFixed(2)]); } was = { p: c.clone(), d }; } return; }
  camera.updateMatrixWorld(); const c = I.frame.worldToLocal(camera.position.clone()), d = camera.getWorldDirection(v3()).applyQuaternion(I.frame.getWorldQuaternion(new THREE.Quaternion()).invert());
  if (was && was.f === I.frame && performance.now() - I.lastInput > 9000) { const m = was.p.distanceTo(c), a = was.d.angleTo(d); if (m > 0.3 || a > 0.12) IN.jump.push([+t.toFixed(1), +m.toFixed(2), +a.toFixed(2), I.leaving ? 'out' : '']); }
  was = { p: c, d, f: I.frame }; if (nn++ % 3) return; IN.n++; IN.s = +(IN.n / 10).toFixed(1);
  keloHead.updateWorldMatrix(true, false); keloHead.localToWorld(H.set(0, 0.3, 0)); IN.close = +Math.min(IN.close, H.distanceTo(camera.position)).toFixed(2);
  if (!I.leaving && !insideClear(I.cabin, I.at, c, 0.05)) { IN.clear++; if (IN.bad.length < 5) IN.bad.push([+t.toFixed(1), ...c.toArray().map(q => +q.toFixed(2))]); }
  const L = H.distanceTo(camera.position), hit = first(D.copy(H).sub(camera.position).normalize(), L - 0.35); if (hit) { IN.head = +(IN.head + 0.1).toFixed(1); const k = nm(hit.object); IN.by[k] = +((IN.by[k] || 0) + 0.1).toFixed(1); }
  A.copy(H).project(camera); if (Math.abs(A.x) > 1 || Math.abs(A.y) > 1 || A.z > 1) IN.off = +(IN.off + 0.1).toFixed(1);
  const th = Math.tan(camera.fov * Math.PI / 360); let near = 0; F.set(0, 0, -1).applyQuaternion(camera.quaternion); U.set(0, 1, 0).applyQuaternion(camera.quaternion); A.set(1, 0, 0).applyQuaternion(camera.quaternion);
  if (nn % 9 === 1) { for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (first(D.copy(F).addScaledVector(A, ((i + 0.5) / 3 - 1) * th * camera.aspect).addScaledVector(U, ((j + 0.5) / 2.5 - 1) * th).normalize(), 0.8)) near++; IN.lastNear = near; if (near > 15) IN.full = +(IN.full + 0.3).toFixed(1); }
} });
window.__inside = () => { const q = insideCam, h = q.on ? [q.p, insideHead(q.cabin, q.frame, v3())].map(p => p.toArray().map(x => +x.toFixed(2))) : null; return [state.cameraMode, insideCam.shown, h, IN.s, IN.head, IN.full, typeof laTrip !== 'undefined' ? laTrip.phase + '/' + laTrip.cam : '']; };
// (the view is taken as soon as the button shows, by a press on it)
let took = 0; const take = setInterval(() => { if (insideCam.shown && !insideCam.on && state.cameraMode !== 'inside' && (window.__takes || 1) > took) { took++; if (window.__settle) { const n = window.__settle; window.__settle = 0; took--; setTimeout(() => {}, n); return; } document.querySelector('[data-explore-mode="inside"]').click(); } }, 100);
