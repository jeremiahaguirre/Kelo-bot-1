// In the page, for scripts/all-jobs.cjs --hands 1 --looks 1: pictures of him under every card he stands still under, after 2, 6 and 15 s of it. Each is two
// side by side: as the Follow camera has him, and his hands from close by (the first of ten places round him from which they can be seen).
// (window.__lookFrom = () => [from, at], set by a scene: the second picture from there instead)
// (window.__lookSides, --sides 1: a third picture beside them, his hands from the other side and closer)
{
  const V = () => new THREE.Vector3(), W = window.__lookW || 400, H = W * 0.75, near = new THREE.PerspectiveCamera(42, W / H, 0.05, 300), ray = new THREE.Raycaster(), AT = window.__lookTimes || [2, 6, 15];
  const both = document.createElement('canvas'); both.width = (window.__lookSides ? 3 : 2) * W; both.height = H; const g = both.getContext('2d'), taken = {}; window.__looks = []; let begun = false, by = [];
  const mine = o => { for (let p = o; p; p = p.parent) if (p === keloGroup || p === carriedObject) return true; return false; };
  const clear = (from, to) => { const d = to.clone().sub(from), l = d.length(); ray.set(from, d.divideScalar(l)); ray.near = 0; ray.far = l - 0.15;
    return !ray.intersectObjects(by, false).some(h => { let p = h.object; const m = Array.isArray(p.material) ? p.material[0] : p.material; if (!m || m.transparent && m.opacity < 0.5 || mine(p)) return false; for (; p; p = p.parent) if (!p.visible) return false; return true; }); };
  const place = (other = null) => { const p = keloGroup.getWorldPosition(V()), l = keloLeftHand.getWorldPosition(V()), r = keloRightHand.getWorldPosition(V()), m = l.clone().add(r).multiplyScalar(0.5), t = m.clone().lerp(p.clone().setY(p.y + 1.25), 0.4), a = keloGroup.rotation.y; let first = null; by = []; const ball = new THREE.Sphere(), walk = o => { if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count < 60000) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (ball.center.distanceTo(p) < ball.radius + 2.6) by.push(o); } o.children.forEach(walk); }; scene.children.forEach(walk);
    const side = other ? Math.sign(Math.sin(Math.atan2(other.x - p.x, other.z - p.z) - a)) || 1 : 0; if (other) t.copy(m);
    for (const far of other ? [1.45, 1.1] : [2.1, 1.3]) for (const off of other ? [-0.9 * side, -1.4 * side, -0.4 * side, -2 * side] : [0.9, -0.9, 0.35, 1.5, -1.5]) { const c = V().set(p.x + Math.sin(a + off) * far, p.y + 1.75, p.z + Math.cos(a + off) * far); if (!first) first = c; let ok = false; try { ok = clear(c, l) && clear(c, r); } catch (e) { ok = true; } if (ok) return [c, t]; } return [first, t]; };
  window.__lookAt = (card, s) => {
    if (!begun) { begun = true; renderer.setPixelRatio(1); renderer.setSize(W, H, false); }
    if (typeof SKY_STATE !== 'undefined') SKY_STATE.envKey = ''; try { updateEnvironment(); } catch (e) {}
    const shot = (c, x) => { const as = c.aspect; c.aspect = W / H; c.updateProjectionMatrix(); c.updateMatrixWorld(true); if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(null); renderer.render(scene, c); g.drawImage(renderer.domElement, x, 0, W, H); c.aspect = as; c.updateProjectionMatrix(); };
    shot(camera, 0); const [c, t] = (window.__lookFrom && window.__lookFrom()) || place(); near.position.copy(c); near.lookAt(t); shot(near, W); if (window.__lookSides) { const [c2, t2] = place(c); near.position.copy(c2); near.lookAt(t2); shot(near, 2 * W); }
    window.__lookN = (window.__lookN || 0) + 1;
    window.__looks.push([`${card} ${s.toFixed(0)} s`, both.toDataURL('image/jpeg', 0.85)]);
  };
  window.__lookFor = (card, s) => { if (window.__lookCard && !window.__lookCard.test(card)) return; const k = card.replace(/[\d.,]+/g, '#'), n = taken[k] || 0; if (n < AT.length && s >= AT[n]) { taken[k] = n + 1; window.__lookAt(card, s); } };
}
