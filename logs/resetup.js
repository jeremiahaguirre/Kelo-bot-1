// Does rebuilding the post chain, or a resize, leave a black area? Night view, High.
const path = require('path'), fs = require('fs');
module.exports = async (page, h) => {
  const OUTD = process.env.OUT; fs.mkdirSync(OUTD, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  await h.wait(6000);
  for (let i = 0; i < 90 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  if (process.env.GFX) await h.ev(g => { if (graphicsLevel !== g) setGraphicsLevel(g, true); }, process.env.GFX);
  await h.ev(() => {
    trySetHour(20.5);
    state.cameraMode = 'none';
    camera.position.set(-34, 1.7, 13);
    controls.target.set(-34 + Math.sin(80 * Math.PI / 180) * 10, 2.05, 13 + Math.cos(80 * Math.PI / 180) * 10); controls.update();
    window.__black = () => {
      renderWorld();
      const W = 160, H = 100, c = window.__bc || (window.__bc = document.createElement('canvas'));
      c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(renderer.domElement, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data;
      let dark = 0, mean = 0, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, s = d[i] + d[i + 1] + d[i + 2]; mean += s; if (s <= 30) { dark++; x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }
      const gl = renderer.getContext();
      return { mean: +(mean / (W * H * 3)).toFixed(1), darkFrac: +(dark / (W * H)).toFixed(3), canvas: [renderer.domElement.width, renderer.domElement.height], buf: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        rt: postComposer ? [postComposer.renderTarget1.width, postComposer.renderTarget1.height] : null, beauty: lookAOPass ? [lookAOPass.beautyRenderTarget.width, lookAOPass.beautyRenderTarget.height] : null, pr: renderer.getPixelRatio() };
    };
  });
  const shot = async name => { const box = await h.ev(() => { const r = renderer.domElement.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }); const c = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...box, scale: 1 } }); fs.writeFileSync(path.join(OUTD, name + '.png'), Buffer.from(c.data, 'base64')); };
  const m = async (label) => { for (let i = 0; i < 2; i++) await h.ev(() => window.__black()); const r = await h.ev(() => window.__black()); console.log('M', label, JSON.stringify(r)); await shot(label); };
  await m('a-start');
  await h.ev(() => setupPostProcessing());
  await m('b-resetup');
  await h.ev(() => setGraphicsLevel('balanced', true));
  await m('c-medium');
  await h.ev(() => setGraphicsLevel('high', true));
  await m('d-high-again');
  await page.setViewportSize({ width: 1000, height: 700 }); await h.wait(1500);
  await m('e-resized-smaller');
  await page.setViewportSize({ width: 1280, height: 800 }); await h.wait(1500);
  await m('f-resized-back');
};
