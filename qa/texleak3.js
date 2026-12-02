const { open } = require('./lib');
(async () => {
  const G = await open({ port: 8928, gfx: 'fast' }); const { page } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  const hook = () => page.evaluate(() => {
    const gl = renderer.getContext(), live = new Map();
    if (!gl.__cr) { gl.__cr = gl.createTexture.bind(gl); gl.__del = gl.deleteTexture.bind(gl); }
    window.__live = live;
    window.__texNow = null;
    gl.createTexture = function () { const t = gl.__cr(); live.set(t, window.__texNow); return t; };
    gl.deleteTexture = function (t) { live.delete(t); return gl.__del(t); };
  });
  // which three Texture each GL texture belongs to: wrap the uniform upload so the texture object is known
  await page.evaluate(() => {
    const props = renderer.properties, oget = props.get.bind(props);
    props.get = function (o) { if (o && o.isTexture) window.__texNow = o; return oget(o); };
  });
  const report = () => page.evaluate(() => { const by = {}; window.__live.forEach(t => { const k = t ? `${t.constructor.name} ${t.name || ''} ${t.image ? (t.image.width + 'x' + t.image.height + ' ' + (t.image.tagName || t.image.constructor.name)) : 'noimg'} src=${t.source && t.source.uuid.slice(0, 6)}` : 'unknown'; by[k] = (by[k] || 0) + 1; }); return { left: window.__live.size, tex: renderer.info.memory.textures, by: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12) }; });
  await page.evaluate(async () => { laTripTeleport(); await new Promise(r => setTimeout(r, 6000)); laTripAbortHome(true); await new Promise(r => setTimeout(r, 3000)); });
  await hook();
  await page.waitForTimeout(9000);
  console.log('home only 9s', JSON.stringify(await report(), null, 1));
  await hook();
  await page.evaluate(async () => { laTripTeleport(); await new Promise(r => setTimeout(r, 6000)); laTripAbortHome(true); await new Promise(r => setTimeout(r, 3000)); });
  console.log('trip 9s', JSON.stringify(await report(), null, 1));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
