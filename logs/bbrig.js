// Black-block rig: night, chosen level, black-rectangle detector on the canvas, NaN injection, sanitizer variants.
// run: GFX=high OUT=... node ../vehicles/dev.js ../bb/bbrig.js   (MODE=probe|sweep)
const path = require('path'), fs = require('fs');
module.exports = async (page, h) => {
  const OUTD = process.env.OUT, MODE = process.env.MODE || 'probe';
  const cdp = await page.context().newCDPSession(page);
  await h.wait(6000);
  for (let i = 0; i < 90 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  if (process.env.GFX) await h.ev(g => { if (graphicsLevel !== g) setGraphicsLevel(g, true); }, process.env.GFX);
  await h.ev(() => {
    renderer.domElement.dataset.main = '1';
    const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st);
    trySetHour(20.5);
    // the largest all-black axis-aligned rectangle on a 160x100 sampling of what was just drawn
    window.__black = () => {
      renderWorld();
      const W = 160, H = 100, c = window.__bc || (window.__bc = document.createElement('canvas'));
      c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.imageSmoothingEnabled = false;
      g.drawImage(renderer.domElement, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data;
      const hgt = new Array(W).fill(0); let best = { a: 0 };
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; hgt[x] = (d[i] + d[i + 1] + d[i + 2] <= 3) ? hgt[x] + 1 : 0; }
        const st = [];
        for (let x = 0; x <= W; x++) {
          const hh = x < W ? hgt[x] : 0; let s = x;
          while (st.length && st[st.length - 1][1] >= hh) { const [sx, sh] = st.pop(); const a = sh * (x - sx); if (a > best.a) best = { a, x0: sx, x1: x, y0: y - sh + 1, y1: y + 1 }; s = sx; }
          st.push([s, hh]);
        }
      }
      let mean = 0; for (let i = 0; i < d.length; i += 4) mean += d[i] + d[i + 1] + d[i + 2];
      return { frac: +(best.a / (W * H)).toFixed(3), rect: best.a ? [best.x0, best.y0, best.x1, best.y1] : null, mean: +(mean / (W * H * 3)).toFixed(1) };
    };
    // a NaN-drawing speck (0/0 from a uniform, so the compiler cannot fold it)
    window.__nan = on => {
      if (!window.__nanMesh) {
        const m = new THREE.ShaderMaterial({ uniforms: { z: { value: 0 } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'uniform float z; void main(){ gl_FragColor = vec4(vec3(z / z), 1.0); }' });
        window.__nanMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.03), m);
        window.__nanMesh.frustumCulled = false;
      }
      const n = window.__nanMesh;
      if (on) { scene.add(n); const f = new THREE.Vector3(); camera.getWorldDirection(f); const r = new THREE.Vector3().crossVectors(f, camera.up).normalize(); n.position.copy(camera.position).addScaledVector(f, 2).addScaledVector(r, -0.4); n.quaternion.copy(camera.quaternion); n.layers.mask = camera.layers.mask; }
      else scene.remove(n);
    };
    // the guard as ANGLE/D3D11 may compile it: isnan/isinf gone
    window.__origSan = LOOK_SANITIZE_SHADER.fragmentShader;
    window.__sanitizer = kind => {
      LOOK_SANITIZE_SHADER.fragmentShader = kind === 'noisnan' ? window.__origSan.replace('any( isnan( c ) ) || any( isinf( c ) ) || ', '') : window.__origSan;
      setupPostProcessing();
    };
  });
  const place = (pos, yawDeg, pitchDeg) => h.ev(([pos, yaw, pitch]) => {
    state.cameraMode = 'none';
    const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
    camera.position.set(...pos);
    controls.target.set(pos[0] + Math.cos(p) * Math.sin(y) * 10, pos[1] + Math.sin(p) * 10, pos[2] + Math.cos(p) * Math.cos(y) * 10);
    controls.update(); camera.updateMatrixWorld();
  }, [pos, yawDeg, pitchDeg]);
  const shot = async name => { const box = await h.ev(() => { const r = renderer.domElement.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }); const c = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 1 } }); fs.writeFileSync(path.join(OUTD, name + '.png'), Buffer.from(c.data, 'base64')); };
  const info = await h.ev(() => ({ level: graphicsLevel, bloom: !!graphics().bloom, ao: !!graphics().ao, ssr: !!graphics().waterSSR, composer: !!postComposer, buf: [renderer.getContext().drawingBufferWidth, renderer.getContext().drawingBufferHeight], ua: navigator.userAgent.slice(0, 60) }));
  console.log('INFO', JSON.stringify(info));
  const P0 = [-34, 1.7, 13];
  const settle = async () => { for (let i = 0; i < 3; i++) await h.ev(() => window.__black()); };
  if (MODE === 'probe') {
    for (const san of ['orig', 'noisnan']) {
      await h.ev(k => window.__sanitizer(k), san);
      for (const nan of [false, true]) {
        await place(P0, 80, 2);
        await h.ev(on => window.__nan(on), nan);
        await settle();
        const r = await h.ev(() => window.__black());
        console.log('PROBE', JSON.stringify({ level: info.level, san, nan, ...r }));
        await shot(`probe-${info.level}-${san}-${nan ? 'nan' : 'clean'}`);
        await h.ev(() => window.__nan(false));
      }
    }
    await h.ev(() => window.__sanitizer('orig'));
  }
  if (MODE === 'sweep') {
    const spots = JSON.parse(process.env.SPOTS || '[[-34,1.7,13]]');
    let worst = { frac: 0 };
    for (const s of spots) for (let yaw = 0; yaw < 360; yaw += 30) for (const pitch of [-6, 6]) {
      await place(s, yaw, pitch);
      await h.ev(() => window.__black());
      const r = await h.ev(() => window.__black());
      if (r.frac > worst.frac) worst = { ...r, s, yaw, pitch };
      if (r.frac > 0.02) { console.log('BLOCK', JSON.stringify({ s, yaw, pitch, ...r })); await shot(`block-${s.join('_')}-${yaw}-${pitch}`); }
    }
    console.log('SWEEP', JSON.stringify({ level: info.level, worst }));
    // frame time: 20 frames at the first spot, waited for with a 1-pixel read
    const ms = await h.ev(() => { const gl = renderer.getContext(), px = new Uint8Array(4); for (let i = 0; i < 3; i++) renderWorld(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < 20; i++) { renderWorld(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return +((performance.now() - t0) / 20).toFixed(1); });
    console.log('FRAME', JSON.stringify({ level: info.level, msPerFrame: ms }));
  }
};
