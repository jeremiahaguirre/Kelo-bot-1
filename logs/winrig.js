// Jeremiah's video setup: winter, frozen lake, 16:37, low camera near the North Yard / workshop, sweeping headings.
// Per view: largest black rectangle on screen; NaN/inf and >60000 / >1000 pixel counts in the scene (beauty) buffer.
// For the worst view: the same counts after every composer pass.
const path = require('path'), fs = require('fs');
module.exports = async (page, h) => {
  const OUTD = process.env.OUT; fs.mkdirSync(OUTD, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  await h.wait(6000);
  for (let i = 0; i < 90 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  if (process.env.GFX) await h.ev(g => { if (graphicsLevel !== g) setGraphicsLevel(g, true); }, process.env.GFX);
  await h.ev(([hour]) => {
    renderer.domElement.dataset.main = '1';
    const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st);
    trySetSeason('Winter'); trySetHour(hour); weatherApplied.ice = -1; applyIceLook();
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); uvec4 e = floatBitsToUint(c) & 0x7f800000u; bool b = any(equal(e, uvec4(0x7f800000u))); float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(b ? 1.0 : 0.0, (!b && m > 60000.0) ? 1.0 : 0.0, (!b && m > 1000.0) ? 1.0 : 0.0, 1.0); }' });
    const quad = new THREE.FullScreenQuad(mat);
    window.__bad = tex => {
      const w = tex.image.width, hh = tex.image.height;
      const rt = window.__badRT && window.__badRT.width === w && window.__badRT.height === hh ? window.__badRT : (window.__badRT = new THREE.WebGLRenderTarget(w, hh, { type: THREE.UnsignedByteType, depthBuffer: false }));
      mat.uniforms.t.value = tex; const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); quad.render(renderer); renderer.setRenderTarget(was);
      const px = new Uint8Array(w * hh * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, hh, px);
      let nan = 0, huge = 0, hot = 0; for (let i = 0; i < px.length; i += 4) { if (px[i] > 127) nan++; if (px[i + 1] > 127) huge++; if (px[i + 2] > 127) hot++; }
      return { nan, huge, hot };
    };
    window.__rect = () => {
      const W = 160, H = 100, c = window.__bc || (window.__bc = document.createElement('canvas'));
      c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(renderer.domElement, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data;
      const hgt = new Array(W).fill(0); let b = 0, bb = null;
      for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; hgt[x] = (d[i] + d[i + 1] + d[i + 2] <= 3) ? hgt[x] + 1 : 0; }
        const st = []; for (let x = 0; x <= W; x++) { const hh = x < W ? hgt[x] : 0; let s = x; while (st.length && st[st.length - 1][1] >= hh) { const [sx, sh] = st.pop(); const a = sh * (x - sx); if (a > b) { b = a; bb = [sx, y - sh + 1, x, y + 1]; } s = sx; } st.push([s, hh]); } }
      return { frac: +(b / (W * H)).toFixed(3), rect: bb };
    };
    window.__view = () => { renderWorld(); const r = window.__rect(); const s = lookAOPass ? window.__bad(lookAOPass.beautyRenderTarget.texture) : null; return { ...r, scene: s, sun: SKY_STATE && SKY_STATE.sunDir ? [+SKY_STATE.sunDir.x.toFixed(2), +SKY_STATE.sunDir.y.toFixed(2), +SKY_STATE.sunDir.z.toFixed(2)] : null }; };
    window.__passes = () => {
      const res = [], passes = postComposer.passes.slice();
      for (let k = 0; k < passes.length; k++) {
        postComposer.passes = passes.slice(0, k + 1);
        const last = passes[k], rts = last.renderToScreen; last.renderToScreen = false;
        renderWorld();
        const buf = last.needsSwap ? postComposer.readBuffer : postComposer.writeBuffer;
        res.push({ k, pass: last.constructor.name.slice(0, 16), ...window.__bad(buf.texture), mips: last.renderTargetsHorizontal ? last.renderTargetsHorizontal.map(r => window.__bad(r.texture).nan) : undefined });
        last.renderToScreen = rts;
      }
      postComposer.passes = passes;
      return res;
    };
  }, [+(process.env.HOUR || 16.62)]);
  const shot = async name => { const box = await h.ev(() => { const r = renderer.domElement.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }); const c = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 1 } }); fs.writeFileSync(path.join(OUTD, name + '.png'), Buffer.from(c.data, 'base64')); };
  const place = (pos, yaw, pitch) => h.ev(([pos, yaw, pitch]) => {
    state.cameraMode = 'none'; const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
    camera.position.set(...pos); controls.target.set(pos[0] + Math.cos(p) * Math.sin(y) * 10, pos[1] + Math.sin(p) * 10, pos[2] + Math.cos(p) * Math.cos(y) * 10); controls.update(); camera.updateMatrixWorld();
  }, [pos, yaw, pitch]);
  console.log('INFO', JSON.stringify(await h.ev(() => ({ level: graphicsLevel, bloom: !!graphics().bloom, ao: !!graphics().ao, ssr: !!graphics().waterSSR, shafts: !!graphics().shafts, ice: !!(iceSheet && iceSheet.visible), season: worldNow().season, hour: SKY_STATE.hour }))));
  for (let i = 0; i < 4; i++) await h.ev(() => renderWorld());
  const spots = JSON.parse(process.env.SPOTS || '[[40,3,-88],[70,2.5,-125],[0,8,-40],[-30,20,30]]');
  let worst = null;
  for (const s of spots) for (let yaw = 0; yaw < 360; yaw += 30) for (const pitch of [-6, 8]) {
    await place(s, yaw, pitch);
    await h.ev(() => renderWorld());
    const r = await h.ev(() => window.__view());
    const score = r.frac * 1e6 + (r.scene ? r.scene.nan * 100 + r.scene.huge * 10 + r.scene.hot : 0);
    if (!worst || score > worst.score) worst = { score, s, yaw, pitch, r };
    if (r.frac > 0.02 || (r.scene && (r.scene.nan || r.scene.huge))) { console.log('HIT', JSON.stringify({ s, yaw, pitch, ...r })); await shot(`hit-${s.join('_')}-${yaw}-${pitch}`); }
  }
  console.log('WORST', JSON.stringify(worst));
  if (worst) { await place(worst.s, worst.yaw, worst.pitch); await h.ev(() => renderWorld()); console.log('PASSES', JSON.stringify(await h.ev(() => window.__passes()))); await shot('worst'); }
};
