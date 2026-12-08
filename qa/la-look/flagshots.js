// Home flags before/after: mast count over time, and the three roofs (Post Office, cafe, Storehouse), real 2x
const path = require('path');
module.exports = async (page, h) => {
  const OUTD = process.env.OUT, TAG = process.env.TAG || 'x';
  const cdp = await page.context().newCDPSession(page);
  const setScale = async k => { await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: k, mobile: false });
    await h.ev(k => { if (typeof perfRendererOriginal !== 'undefined' && perfRendererOriginal) perfRendererOriginal.ratio = k; renderer.setPixelRatio(k); const vp = renderer.domElement.parentElement; renderer.setSize(vp.clientWidth, vp.clientHeight); if (typeof resizePostProcessing === 'function') resizePostProcessing(); }, k); };
  await h.wait(8000);
  for (let i = 0; i < 8; i++) { console.log('MASTS', i * 5 + 's', await h.ev(() => ambFlags ? ambFlags.children.length : -1)); await h.wait(5000); }
  await h.ev(() => { trySetHour(11.5); renderer.domElement.dataset.main = '1'; const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st); });
  const spots = await h.ev(() => { const s = [TOWN_BUILDINGS.post_office, TOWN_BUILDINGS.cafe].map(b => ({ x: b.x + b.w * 0.3, z: b.z - b.d * 0.25 })); s.push({ x: STOREHOUSE.x - STOREHOUSE.w * 0.3, z: STOREHOUSE.z }); return s; });
  const names = ['post-office', 'cafe', 'storehouse'];
  for (let i = 0; i < 3; i++) {
    await h.ev(s => { state.cameraMode = 'none'; camera.position.set(s.x - 9, 9.5, s.z + 13); controls.target.set(s.x, 7, s.z); controls.update(); }, spots[i]);
    await setScale(2); await h.wait(2500);
    const box = await h.ev(() => { const r = renderer.domElement.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
    { const _c = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...(box), scale: 1 } }); require('fs').writeFileSync(path.join(OUTD, `flags-${TAG}-${names[i]}.png`), Buffer.from(_c.data, 'base64')); }
    await setScale(1);
    console.log('shot', names[i]);
  }
};
