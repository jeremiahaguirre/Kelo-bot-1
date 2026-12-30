// How dark is the shade in LA? A grey card (sRGB 128, lying 1 m over the ground, and one upright) at open and shaded places, read from the finished picture (the first spot must be in the open).
//   node scripts/la-live.cjs _site high 9100 &   then   node scripts/la-shade.cjs 9100 [hours=9.05,13,17] ['{"name":[x,z,facing degrees,y?]}'] (LA-local)
const [,, PORT = '9100', HOURS = '9.05,13,17', MORE] = process.argv;
const ask = b => fetch('http://127.0.0.1:' + PORT, { method: 'POST', body: JSON.stringify(b) }).then(r => r.text());
// Each spot: the card in the sun's full light, the same without the sun, and what part of the first the second is: read off a row of darker and darker
// cards in the full sun (so the picture's own curve does not matter). OFF=1: with LA's shade light (js/realism.js LA_SHADE) taken out
const js = (spots, hour) => `(async () => {
  window.__h = ${hour}; await new Promise(r => setTimeout(r, 2500));
  const mat = window.__card || (window.__card = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 1, metalness: 0 })), O = LA_ORIGIN, out = {}, px = document.createElement('canvas'); px.width = px.height = 8; const g = px.getContext('2d', { willReadFrequently: true });
  const S = typeof LA_SHADE !== 'undefined' ? LA_SHADE : {}, was = [S.give, S.light]; if (${Boolean(process.env.OFF)}) S.give = S.light = 0; applyTimeOfDay();
  const flat = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 1), mat), up = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.05), mat); for (const m of [flat, up]) { m.layers.enable(LA_LAYER); m.receiveShadow = false; scene.add(m); }
  const look = async (cam, at) => { __cut({ cam, look: at, f: 30 }); await new Promise(r => setTimeout(r, 300)); };
  const read = () => { const c = renderer.domElement; for (let i = 0; i < 2; i++) __rw(); g.drawImage(c, c.width / 2 - 8, c.height / 2 - 8, 16, 16, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k] / 64; return s; };
  const grey = k => { const v = 0.2159 * k; mat.color.setScalar(1.055 * Math.pow(v, 1 / 2.4) - 0.055); }, K = [1, 0.7, 0.5, 0.35, 0.25, 0.18, 0.12, 0.08, 0.05];
  const sun = f => { const i = sunLight.intensity; sunLight.intensity = 0; try { return f(); } finally { sunLight.intensity = i; } };
  let row = null; const part = (v, c) => { for (let i = 0; i + 1 < K.length; i++) if (v >= row[i + 1][c]) return Math.min(1, K[i + 1] + (K[i] - K[i + 1]) * (v - row[i + 1][c]) / Math.max(1e-3, row[i][c] - row[i + 1][c])); return 0; };
  const say = s => s.map(Math.round).join(' ') + ' = ' + s.map((v, c) => (part(v, c) * 100).toFixed(0)).join('/') + '%';
  for (const [n, [x, z, deg = 0, y]] of Object.entries(${JSON.stringify(spots)})) {
    const X = x + O.x, Z = z + O.z, Y = (y === undefined ? laGroundLocal(x, z) + 1.6 : y), a = deg * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a);
    up.visible = false; flat.visible = true; flat.position.set(X, Y, Z); await look([X + dx * 2, Y + 1.7, Z + dz * 2], [X, Y, Z]);
    if (!row) row = K.map(k => { grey(k); return read(); }); grey(1);
    const f = sun(read); flat.visible = false; up.visible = true; up.position.set(X, Y, Z); up.rotation.y = a; await look([X + dx * 2.6, Y + 0.2, Z + dz * 2.6], [X, Y, Z]);
    out[n] = 'level ' + say(f) + ' | upright ' + say(sun(read));
  }
  scene.remove(flat, up); S.give = was[0]; S.light = was[1]; applyTimeOfDay(); return { 'full sun, level': row[0].map(Math.round).join(' '), ...out }; })()`;
(async () => {
  const at = JSON.parse((await ask({ eval: `(() => { const W = laWorld, d = {}; for (const k in W.places) d[k] = [W.places[k].door.x, W.places[k].door.z, W.places[k].node && W.places[k].node.x, W.places[k].node && W.places[k].node.z]; return d; })()` })).replace(/ errors \d+.*\s*$/s, ''));
  if (HOURS === 'places') return console.log(JSON.stringify(at));
  const spots = MORE ? JSON.parse(MORE) : { sun: [at.plaza[0] + 26, at.plaza[1] - 16, 180] };
  for (const h of HOURS.split(',')) console.log(h, (await ask({ eval: js(spots, h) })).replace(/","/g, '"\n   "'));
})();
