// Is it the same picture? The same vehicles from two built sites, the same light and lens, near and far, compared dot by dot.
//   NODE_PATH=$(npm root -g) [LEVEL=high|fast] [DIST=5,14,30,70] [YAWS=35,215] [EACH='js run on the model g'] [UP=metres it looks at] [TILT=radians it looks down] node scripts/vehicle-same.cjs <siteA> <siteB> <outDir> <name> ...
// Prints for each: how many dots in 10,000 differ by more than 16 and 48 (of 255); keeps the pair (A, B, difference x 4) of the worst.
const { serve, boot } = require('./perf-lib.cjs'), path = require('path'), fs = require('fs'); const [A, B, OUT, ...NAMES] = process.argv.slice(2), LEVEL = process.env.LEVEL || 'high';
const DIST = (process.env.DIST || '5,14,30,70').split(',').map(Number), YAWS = (process.env.YAWS || '35,215').split(',').map(Number), W = 1280, H = 720;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const P = await Promise.all([A, B].map(async d => { const srv = await serve(path.resolve(d)), b = await boot(srv, { level: LEVEL, nodraw: true, settle: 500, seed: 7, width: W, height: H }); return { ...b, srv }; }));
  const setup = async name => {
    renderWorld = () => {}; const spec = VGLB_MODELS.find(m => m.file === name + '.glb'), g = eval(({ tractor4wd: 'farmTractorModel(true)', tandemroller: 'rwRollerModel(true)' })[name] || spec.fn + '()'); scene.add(g); vglbLoadFile(spec.file); let ok = false;
    for (let i = 0; i < 150 && !ok; i++) { vglbTick(); g.traverse(o => { if (o.userData.vglb) ok = true; }); if (!ok) await new Promise(r => setTimeout(r, 100)); }
    scene.remove(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); if (g.userData.mini) { const k = g.userData.mini.getWorldScale(new THREE.Vector3()).x; g.scale.multiplyScalar(1 / k); }
    const h = window.__h = new THREE.Scene(); h.background = new THREE.Color(0xb8c6d2); h.environment = scene.environment; h.add(g); g.updateMatrixWorld(true);
    const l = new THREE.DirectionalLight(0xffffff, 2); l.position.set(30, 60, 18); l.castShadow = true; l.shadow.mapSize.set(4096, 4096); l.shadow.bias = -0.00025 * 24 / 40; l.shadow.normalBias = 0.035 * 24 / 40; Object.assign(l.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24 }); h.add(l, new THREE.HemisphereLight(0xffffff, 0x888888, 1));
    const bx = new THREE.Box3().setFromObject(g), p = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8f8f89 })); p.position.y = bx.min.y; p.receiveShadow = true; h.add(p); window.__b = bx; window.__g = g; window.__nodraw = false; renderer.shadowMap.enabled = true; renderer.setPixelRatio(1); return ok && [bx.min.toArray(), bx.max.toArray()];
  };
  const shoot = ([d, yaw, W, H, up, tilt]) => {
    const c = new THREE.PerspectiveCamera(45, W / H, .1, 800), m = __b.getCenter(new THREE.Vector3()), s = __b.getSize(new THREE.Vector3()), a = yaw * Math.PI / 180, r = d * 1.6 + (d > 10 ? Math.max(s.x, s.z) / 2 : Math.min(s.x, s.z) / 2), y = tilt ? Number(tilt) : d > 10 ? 0.35 : 0.5; const at = d > 10 ? m : m.clone().add(new THREE.Vector3(s.x * .15 * Math.cos(a), 0, 0));
    if (up) at.set(m.x, __b.min.y + up * 1.6, m.z);
    c.position.set(at.x + r * Math.cos(a) * Math.cos(y), at.y + r * Math.sin(y), at.z + r * Math.sin(a) * Math.cos(y)); c.lookAt(at); c.updateMatrixWorld(true); camera = c;   // (the shadow walk asks for the game's own lens)
    const T = window.__T = window.__T || new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.SRGBColorSpace }); renderer.setRenderTarget(T); renderer.render(__h, c); renderer.render(__h, c); const tri = renderer.info.render.triangles, px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(T, 0, 0, W, H, px); renderer.setRenderTarget(null);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), I = x.createImageData(W, H); for (let q = 0; q < H; q++) I.data.set(px.subarray((H - 1 - q) * W * 4, (H - q) * W * 4), q * W * 4); for (let i = 3; i < I.data.length; i += 4) I.data[i] = 255; x.putImageData(I, 0, 0); return { tri, calls: renderer.info.render.calls, url: cv.toDataURL('image/png') };
  };
  for (const name of NAMES) {
    const ok = await Promise.all(P.map(p => p.page.evaluate(setup, name))); if (!ok.every(Boolean)) { console.log(name, 'NOT LOADED', ok); continue; }
    await P[1].page.evaluate(b => { __b.min.fromArray(b[0]); __b.max.fromArray(b[1]); }, ok[0]);   // (aimed alike)
    if (process.env.EACH) await Promise.all(P.map(p => p.page.evaluate(`{ const g = __g; ${process.env.EACH} }`)));
    for (const d of DIST) for (const yaw of YAWS) {
      const s = await Promise.all(P.map(p => p.page.evaluate(shoot, [d, yaw, W, H, Number(process.env.UP || 0), process.env.TILT])));
      const r = await P[0].page.evaluate(async ([a, b, W, H]) => { const im = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, W, H); }; const [p, q] = [await im(a), await im(b)], c = document.createElement('canvas'); c.width = W * 3; c.height = H; const x = c.getContext('2d'); x.putImageData(p, 0, 0); x.putImageData(q, W, 0); let n = 0, m = 0, seen = 0; const D = x.createImageData(W, H); for (let i = 0; i < p.data.length; i += 4) { const e = Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2])); if (e > 16) n++; if (e > 48) m++; D.data[i] = D.data[i + 1] = D.data[i + 2] = Math.min(255, e * 4); D.data[i + 3] = 255; } x.putImageData(D, 2 * W, 0); return { n, m, url: c.toDataURL('image/png') }; }, [s[0].url, s[1].url, W, H]);
      fs.writeFileSync(path.join(OUT, `${name}-${d}m-${yaw}.png`), Buffer.from(r.url.split(',')[1], 'base64'));
      console.log(`${LEVEL} ${name} ${d} m from ${yaw}: over 16: ${(r.n / W / H * 1e4).toFixed(1)}, over 48: ${(r.m / W / H * 1e4).toFixed(1)} of 10,000; triangles ${s[0].tri} -> ${s[1].tri}, calls ${s[0].calls} -> ${s[1].calls}`);
    }
  }
  for (const p of P) { if (p.errors.length) console.log('page errors', p.errors.slice(0, 3)); await p.browser.close(); p.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
