// Count NaN/inf after each pass of the composer (scene/N8AO, sanitize, bloom, final) at a night view.
module.exports = async (page, h) => {
  await h.wait(6000);
  for (let i = 0; i < 90 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  if (process.env.GFX) await h.ev(g => { if (graphicsLevel !== g) setGraphicsLevel(g, true); }, process.env.GFX);
  const out = await h.ev(async () => {
    trySetHour(20.5);
    state.cameraMode = 'none';
    camera.position.set(-34, 1.7, 13);
    controls.target.set(-34 + Math.sin(80 * Math.PI / 180) * 10, 2.05, 13 + Math.cos(80 * Math.PI / 180) * 10); controls.update();
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); uvec4 e = floatBitsToUint(c) & 0x7f800000u; bool b = any(equal(e, uvec4(0x7f800000u))); gl_FragColor = vec4(b ? 1.0 : 0.0, 0.0, 0.0, 1.0); }' });
    const quad = new THREE.FullScreenQuad(mat);
    const bad = tex => {
      const w = tex.image.width, hh = tex.image.height;
      const rt = new THREE.WebGLRenderTarget(w, hh, { type: THREE.UnsignedByteType, depthBuffer: false });
      mat.uniforms.t.value = tex; const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); quad.render(renderer); renderer.setRenderTarget(was);
      const px = new Uint8Array(w * hh * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, hh, px); rt.dispose();
      let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4] > 127) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return { w, h: hh, n, box: n ? [x0, hh - 1 - y1, x1, hh - 1 - y0] : null };
    };
    const res = [];
    // render with the chain cut after pass k: the readBuffer then holds pass k's output
    const passes = postComposer.passes.slice();
    for (let k = 0; k < passes.length; k++) {
      postComposer.passes = passes.slice(0, k + 1);
      const last = passes[k], rts = last.renderToScreen; last.renderToScreen = false;
      for (let i = 0; i < 3; i++) renderWorld();
      const buf = last.needsSwap ? postComposer.readBuffer : postComposer.writeBuffer;
      res.push({ k, pass: last.constructor.name + (last.material && last.material.fragmentShader && last.material.fragmentShader.includes('keloBad') ? '(sanitize)' : ''), ...bad(buf.texture),
        bloomMips: last.renderTargetsHorizontal ? last.renderTargetsHorizontal.map(r => bad(r.texture).n) : undefined });
      last.renderToScreen = rts;
    }
    postComposer.passes = passes;
    res.unshift({ beauty: lookAOPass ? bad(lookAOPass.beautyRenderTarget.texture) : null });
    return res;
  });
  out.forEach(r => console.log('PASS', JSON.stringify(r)));
};
