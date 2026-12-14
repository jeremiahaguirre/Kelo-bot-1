// Low winter sun, camera facing it: over a range of hours, count +inf, -inf and NaN pixels (separately) in the scene
// buffer and the AO pass output, with where they are, and the brightest finite value near them.
module.exports = async (page, h) => {
  await h.wait(6000);
  for (let i = 0; i < 90 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  if (process.env.GFX) await h.ev(g => { if (graphicsLevel !== g) setGraphicsLevel(g, true); }, process.env.GFX);
  const out = await h.ev(async () => {
    trySetSeason('Winter'); weatherApplied.ice = -1; applyIceLook();
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D t; varying vec2 vUv;
float kind(float v){ uint b = floatBitsToUint(v); if ((b & 0x7f800000u) != 0x7f800000u) return 0.0; if ((b & 0x007fffffu) != 0u) return 3.0; return (b & 0x80000000u) != 0u ? 2.0 : 1.0; }
void main(){ vec4 c = texture2D(t, vUv); float k = max(max(kind(c.r), kind(c.g)), kind(c.b)); float m = (k == 0.0) ? max(c.r, max(c.g, c.b)) : 0.0; gl_FragColor = vec4(k / 3.0, clamp(log2(max(m, 1.0)) / 16.0, 0.0, 1.0), 0.0, 1.0); }` });
    const quad = new THREE.FullScreenQuad(mat);
    const scan = tex => { const w = tex.image.width, hh = tex.image.height; const rt = window.__rt && window.__rt.width === w ? window.__rt : (window.__rt = new THREE.WebGLRenderTarget(w, hh, { type: THREE.UnsignedByteType, depthBuffer: false })); mat.uniforms.t.value = tex; const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); quad.render(renderer); renderer.setRenderTarget(was); const px = new Uint8Array(w * hh * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, hh, px);
      const r = { pinf: 0, ninf: 0, nan: 0, box: null, maxLog2: 0 }; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, k = Math.round(px[i] / 85); if (k === 1) r.pinf++; else if (k === 2) r.ninf++; else if (k === 3) r.nan++; if (k) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } r.maxLog2 = Math.max(r.maxLog2, px[i + 1] / 255 * 16); }
      if (x1 >= 0) r.box = [x0, hh - 1 - y1, x1, hh - 1 - y0]; r.maxLog2 = +r.maxLog2.toFixed(1); return r; };
    const res = [];
    for (let hr = 16.40; hr <= 16.90; hr += 0.05) {
      trySetHour(hr);
      for (let i = 0; i < 3; i++) renderWorld();
      const s = SKY_STATE.sunDir; const yaw = Math.atan2(s.x, s.z) * 180 / Math.PI;
      state.cameraMode = 'none'; const y = yaw * Math.PI / 180, p = Math.asin(Math.max(-0.2, Math.min(0.5, s.y))) ; camera.position.set(-30, 20, 30); controls.target.set(-30 + Math.cos(p) * Math.sin(y) * 10, 20 + Math.sin(p) * 10, 30 + Math.cos(p) * Math.cos(y) * 10); controls.update();
      let acc = null;
      for (let f = 0; f < 4; f++) {
        renderWorld();
        const b = scan(lookAOPass.beautyRenderTarget.texture);
        const passes = postComposer.passes.slice(); postComposer.passes = passes.slice(0, 1); const rts = passes[0].renderToScreen; passes[0].renderToScreen = false; renderWorld(); const a = scan(postComposer.readBuffer.texture); passes[0].renderToScreen = rts; postComposer.passes = passes;
        if (!acc || b.pinf + b.ninf + b.nan + a.pinf + a.ninf + a.nan > acc.n) acc = { n: b.pinf + b.ninf + b.nan + a.pinf + a.ninf + a.nan, beauty: b, ao: a };
      }
      res.push({ hr: +hr.toFixed(2), sunY: +s.y.toFixed(3), yaw: +yaw.toFixed(0), ...acc });
    }
    return res;
  });
  out.forEach(r => console.log('NI', JSON.stringify(r)));
};
