// 40 frames at the low-sun view with the guard as D3D may compile it (isnan/isinf stripped; GUARD=asis keeps it):
// per frame, NaN/inf count in the sanitizer's input (the AO pass output) and the black fraction of the final frame.
module.exports = async (page, h) => {
  await h.wait(6000);
  for (let i = 0; i < 90 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  if (process.env.GFX) await h.ev(g => { if (graphicsLevel !== g) setGraphicsLevel(g, true); }, process.env.GFX);
  const out = await h.ev(async (guard) => {
    trySetSeason('Winter'); trySetHour(16.62); weatherApplied.ice = -1; applyIceLook();
    const f0 = LOOK_SANITIZE_SHADER.fragmentShader;
    if (guard !== 'asis') LOOK_SANITIZE_SHADER.fragmentShader = f0.replace('any( isnan( c ) ) || any( isinf( c ) ) || ', '');
    setupPostProcessing();
    state.cameraMode = 'none'; const y = 300 * Math.PI / 180, p = -6 * Math.PI / 180; camera.position.set(-30, 20, 30); controls.target.set(-30 + Math.cos(p) * Math.sin(y) * 10, 20 + Math.sin(p) * 10, 30 + Math.cos(p) * Math.cos(y) * 10); controls.update();
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); uvec4 e = floatBitsToUint(c) & 0x7f800000u; bool b = any(equal(e, uvec4(0x7f800000u))); float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(b ? 1.0 : 0.0, (!b && (m > 60000.0 || min(c.r, min(c.g, c.b)) < -0.001)) ? 1.0 : 0.0, 0.0, 1.0); }' });
    const quad = new THREE.FullScreenQuad(mat);
    const bad = tex => { const w = tex.image.width, hh = tex.image.height; const rt = window.__rt || (window.__rt = new THREE.WebGLRenderTarget(w, hh, { type: THREE.UnsignedByteType, depthBuffer: false })); mat.uniforms.t.value = tex; const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); quad.render(renderer); renderer.setRenderTarget(was); const px = new Uint8Array(w * hh * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, hh, px); let n = 0, o = 0; for (let i = 0; i < px.length; i += 4) { if (px[i] > 127) n++; if (px[i + 1] > 127) o++; } return [n, o]; };
    const blackFrac = () => { const W = 160, H = 100, c = window.__bc || (window.__bc = document.createElement('canvas')); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(renderer.domElement, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] <= 3) k++; return +(k / (W * H)).toFixed(3); };
    const res = [];
    for (let f = 0; f < 40; f++) {
      renderWorld();
      const black = blackFrac();
      // the AO pass's output = what the guard reads: the composer's readBuffer before the guard ran is gone, so
      // re-run the AO pass alone into a spare target
      const passes = postComposer.passes.slice();
      postComposer.passes = passes.slice(0, 1); const rts = passes[0].renderToScreen; passes[0].renderToScreen = false;
      renderWorld();
      const [nan, odd] = bad(postComposer.readBuffer.texture);
      passes[0].renderToScreen = rts; postComposer.passes = passes;
      res.push([f, black, nan, odd]);
    }
    LOOK_SANITIZE_SHADER.fragmentShader = f0;
    return res;
  }, process.env.GUARD || 'stripped');
  console.log('TL2', process.env.GUARD || 'stripped', JSON.stringify(out));
};
