{ const mm = vehicleMeshes[v.id]; let n = 0, fr = 0, t0c = null; renderer.setPixelRatio(1); renderer.setSize(1280, 720, false); say('CLIP armed'); if (window.ONLYCLIP) {}
  const cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 1200), old = renderWorld; let clipEnd = false;
  renderWorld = (...a) => { old(...a); const f = mm.userData.flight; if (clipEnd || !f || !f.plan || !f.plan.sRoll) return; if (!f.held || f.held < 1.0) return; n += 25 / 60; if (n < 1) return; n -= 1;
    const q = fr++ / 25, p = mm.position, h = Math.atan2(f.plan.u.x, f.plan.u.z), fx = Math.sin(h), fz = Math.cos(h), rx = -Math.cos(h) * -1, rz = -Math.sin(h);
    const k = Math.min(1, q / 15), e = k * k * (3 - 2 * k), along = 11 - 22 * e, side = 15 + 3 * Math.sin(k * 3.1), up = 2.6 + 1.6 * e;
    cam.position.set(p.x + fx * along + rx * side, Math.max(1.6, p.y * 0.55 + up), p.z + fz * along + rz * side); cam.lookAt(p.x + fx * 0.5, p.y + 1.1, p.z + fz * 0.5);
    renderer.render(scene, cam); console.log('SHOT f' + String(fr).padStart(4, '0') + ' ' + renderer.domElement.toDataURL('image/jpeg', 0.88)); if (q > 13.6) { clipEnd = true; say('CLIPDONE'); } }; }
