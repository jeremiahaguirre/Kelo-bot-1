// At the view where the scene buffer had NaN: where are the NaN pixels, what object is there, and what does the
// frame look like with the guard as D3D may compile it (isnan/isinf stripped).
const path = require('path'), fs = require('fs');
module.exports = async (page, h) => {
  const OUTD = process.env.OUT; fs.mkdirSync(OUTD, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  await h.wait(6000);
  for (let i = 0; i < 90 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  if (process.env.GFX) await h.ev(g => { if (graphicsLevel !== g) setGraphicsLevel(g, true); }, process.env.GFX);
  const shot = async name => { const box = await h.ev(() => { const r = renderer.domElement.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }); const c = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 1 } }); fs.writeFileSync(path.join(OUTD, name + '.png'), Buffer.from(c.data, 'base64')); };
  const r = await h.ev(async () => {
    renderer.domElement.dataset.main = '1';
    const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st);
    trySetSeason('Winter'); trySetHour(16.62); weatherApplied.ice = -1; applyIceLook();
    const place = (yaw, pitch) => { state.cameraMode = 'none'; const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180; camera.position.set(-30, 20, 30); controls.target.set(-30 + Math.cos(p) * Math.sin(y) * 10, 20 + Math.sin(p) * 10, 30 + Math.cos(p) * Math.cos(y) * 10); controls.update(); camera.updateMatrixWorld(); };
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); uvec4 e = floatBitsToUint(c) & 0x7f800000u; bool b = any(equal(e, uvec4(0x7f800000u))); gl_FragColor = vec4(b ? 1.0 : 0.0, 0.0, 0.0, 1.0); }' });
    const quad = new THREE.FullScreenQuad(mat);
    const where = tex => { const w = tex.image.width, hh = tex.image.height; const rt = new THREE.WebGLRenderTarget(w, hh, { type: THREE.UnsignedByteType, depthBuffer: false }); mat.uniforms.t.value = tex; const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); quad.render(renderer); renderer.setRenderTarget(was); const px = new Uint8Array(w * hh * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, hh, px); rt.dispose(); const out = []; for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4] > 127) out.push([x, hh - 1 - y]); return { w, h: hh, px: out }; };
    const res = {};
    for (const yaw of [300, 330]) {
      place(yaw, -6);
      for (let i = 0; i < 4; i++) renderWorld();
      const b = where(lookAOPass.beautyRenderTarget.texture);
      // what is at those pixels: a ray from the camera
      const rc = new THREE.Raycaster(); rc.camera = camera; const hits = {};
      b.px.slice(0, 40).forEach(([x, y]) => { rc.setFromCamera(new THREE.Vector2(x / b.w * 2 - 1, -(y / b.h * 2 - 1)), camera); const hs = rc.intersectObjects(scene.children, true).filter(q => q.object.visible); const o = hs[0] ? hs[0].object : null; let k = o ? (o.name || o.type) + '|' + (o.material && o.material.type) + '|' + (o.userData && (o.userData.fx || o.userData.kind || '')) : 'nothing (sky)'; let p = o; const chain = []; while (p && chain.length < 4) { chain.push(p.name || p.type); p = p.parent; } k += ' <' + chain.join('<'); hits[k] = (hits[k] || 0) + 1; });
      res[yaw] = { n: b.px.length, px: b.px.slice(0, 12), hits, dist: null };
    }
    return res;
  });
  console.log('SRC', JSON.stringify(r));
  // the frame with the guard as D3D may compile it, then as written
  for (const yaw of [300, 330]) {
    for (const san of ['asis', 'noisnan']) {
      await h.ev(([yaw, san]) => {
        if (!window.__orig) window.__orig = LOOK_SANITIZE_SHADER.fragmentShader;
        const f = window.__orig;
        LOOK_SANITIZE_SHADER.fragmentShader = san === 'noisnan' ? f.replace('any( isnan( c ) ) || any( isinf( c ) ) || ', '').replace('keloNotFinite( c ) || ', '') : f;
        setupPostProcessing();
        state.cameraMode = 'none'; const y = yaw * Math.PI / 180, p = -6 * Math.PI / 180; camera.position.set(-30, 20, 30); controls.target.set(-30 + Math.cos(p) * Math.sin(y) * 10, 20 + Math.sin(p) * 10, 30 + Math.cos(p) * Math.cos(y) * 10); controls.update();
        for (let i = 0; i < 4; i++) renderWorld();
      }, [yaw, san]);
      const m = await h.ev(() => { renderWorld(); const W = 160, H = 100, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(renderer.domElement, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data; let blk = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] <= 3) blk++; return +(blk / (W * H)).toFixed(3); });
      console.log('GUARD', yaw, san, 'blackFrac', m);
      await shot(`guard-${yaw}-${san}`);
    }
  }
};
