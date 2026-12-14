// Point-blank probe: for every visible Points/Sprite in the scene, put the camera just behind one of its
// particles, looking through it, and measure the largest black (and dark) screen rectangle. Night, autumn, breezy.
const path = require('path'), fs = require('fs');
module.exports = async (page, h) => {
  const OUTD = process.env.OUT; fs.mkdirSync(OUTD, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  await h.wait(6000);
  for (let i = 0; i < 90 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  if (process.env.GFX) await h.ev(g => { if (graphicsLevel !== g) setGraphicsLevel(g, true); }, process.env.GFX);
  await h.ev(([season, hour]) => {
    renderer.domElement.dataset.main = '1';
    const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st);
    trySetSeason(season); trySetHour(hour); if (typeof trySetWind === 'function') try { trySetWind('breezy'); } catch (e) {}
    window.__rect = () => {
      renderWorld();
      const W = 160, H = 100, c = window.__bc || (window.__bc = document.createElement('canvas'));
      c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(renderer.domElement, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data;
      const best = thr => { const hgt = new Array(W).fill(0); let b = 0, bb = null;
        for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; hgt[x] = (d[i] + d[i + 1] + d[i + 2] <= thr) ? hgt[x] + 1 : 0; }
          const st = []; for (let x = 0; x <= W; x++) { const hh = x < W ? hgt[x] : 0; let s = x; while (st.length && st[st.length - 1][1] >= hh) { const [sx, sh] = st.pop(); const a = sh * (x - sx); if (a > b) { b = a; bb = [sx, y - sh + 1, x, y + 1]; } s = sx; } st.push([s, hh]); } }
        return { frac: +(b / (W * H)).toFixed(3), rect: bb }; };
      return { black: best(3), dark: best(24) };
    };
  }, [process.env.SEASON || 'Autumn', +(process.env.HOUR || 20.5)]);
  // let the season's systems switch on
  for (let i = 0; i < 6; i++) await h.ev(() => renderWorld());
  const list = await h.ev(() => {
    const out = []; let n = 0;
    scene.traverse(o => {
      if (!(o.isPoints || o.isSprite)) return;
      let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
      if (!vis || !o.layers.test(camera.layers)) return;
      o.userData.__pb = n++;
      const m = o.material;
      out.push({ id: o.userData.__pb, kind: o.isPoints ? 'points' : 'sprite', fx: (o.userData && o.userData.fx) || o.name || '', mat: m.type, map: !!m.map, size: m.size, att: m.sizeAttenuation, color: m.color ? m.color.getHexString() : null, blend: m.blending, n: o.isPoints ? o.geometry.attributes.position.count : 1 });
    });
    return out;
  });
  console.log('OBJECTS', JSON.stringify(list));
  const pick = list.filter(o => o.kind === 'points').concat(list.filter(o => o.kind === 'sprite').slice(0, 3));
  for (const o of pick) {
    let worst = { black: { frac: 0 }, dark: { frac: 0 } }, at = null;
    for (const back of [0.03, 0.12, 0.4]) for (const k of [0, 1, 2]) {
      const r = await h.ev(([id, back, k]) => {
        let obj = null; scene.traverse(x => { if (x.userData && x.userData.__pb === id) obj = x; });
        if (!obj) return null;
        obj.updateMatrixWorld(true);
        const v = new THREE.Vector3();
        if (obj.isPoints) { const pa = obj.geometry.attributes.position, i = Math.min(pa.count - 1, Math.floor(pa.count * k / 3)); v.fromBufferAttribute(pa, i).applyMatrix4(obj.matrixWorld); }
        else v.setFromMatrixPosition(obj.matrixWorld);
        state.cameraMode = 'none';
        const dir = new THREE.Vector3(Math.sin(k * 2.1), -0.1, Math.cos(k * 2.1)).normalize();
        camera.position.copy(v).addScaledVector(dir, -back);
        controls.target.copy(v).addScaledVector(dir, 5); controls.update(); camera.updateMatrixWorld();
        renderWorld();
        return window.__rect();
      }, [o.id, back, k]);
      if (r && r.dark.frac > worst.dark.frac) { worst = r; at = { back, k }; }
    }
    console.log('PB', JSON.stringify({ ...o, worstBlack: worst.black.frac, worstDark: worst.dark.frac, rect: worst.dark.rect, at }));
    if (worst.dark.frac > 0.05) {
      await h.ev(([id, back, k]) => { let obj = null; scene.traverse(x => { if (x.userData && x.userData.__pb === id) obj = x; }); const v = new THREE.Vector3(); if (obj.isPoints) { const pa = obj.geometry.attributes.position, i = Math.min(pa.count - 1, Math.floor(pa.count * k / 3)); v.fromBufferAttribute(pa, i).applyMatrix4(obj.matrixWorld); } else v.setFromMatrixPosition(obj.matrixWorld); const dir = new THREE.Vector3(Math.sin(k * 2.1), -0.1, Math.cos(k * 2.1)).normalize(); camera.position.copy(v).addScaledVector(dir, -back); controls.target.copy(v).addScaledVector(dir, 5); controls.update(); renderWorld(); }, [o.id, at.back, at.k]);
      const box = await h.ev(() => { const r = renderer.domElement.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
      const c = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 1 } }); fs.writeFileSync(path.join(OUTD, `pb-${o.id}-${String(o.fx).replace(/\W+/g, '_')}.png`), Buffer.from(c.data, 'base64'));
    }
  }
};
