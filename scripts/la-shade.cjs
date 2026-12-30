// How dark is the shade in LA? A grey card (sRGB 128, lying 1 m over the ground, and one upright) at open and shaded places, read from the finished picture.
//   node scripts/la-live.cjs _site high 9100 &   then   node scripts/la-shade.cjs 9100 [hours=9.05,13,17] ['{"name":[x,z,facing degrees,y?]}'] (LA-local)
const [,, PORT = '9100', HOURS = '9.05,13,17', MORE] = process.argv;
const ask = b => fetch('http://127.0.0.1:' + PORT, { method: 'POST', body: JSON.stringify(b) }).then(r => r.text());
const js = (spots, hour) => `(async () => {
  window.__h = ${hour}; await new Promise(r => setTimeout(r, 3500));
  const mat = window.__card || (window.__card = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 1, metalness: 0 })), O = LA_ORIGIN, out = {}, px = document.createElement('canvas'); px.width = px.height = 8; const g = px.getContext('2d', { willReadFrequently: true });
  const flat = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 1), mat), up = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.05), mat); for (const m of [flat, up]) { m.layers.enable(LA_LAYER); m.receiveShadow = true; scene.add(m); }
  const read = async (m, cam, look) => { __cut({ cam, look, f: 30 }); await new Promise(r => setTimeout(r, 350)); for (let i = 0; i < 3; i++) __rw(); const c = renderer.domElement; g.drawImage(c, c.width / 2 - 8, c.height / 2 - 8, 16, 16, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k] / 64; return s.map(Math.round).join(' '); };
  for (const [n, [x, z, deg = 0, y]] of Object.entries(${JSON.stringify(spots)})) {
    const X = x + O.x, Z = z + O.z, Y = (y === undefined ? laGroundLocal(x, z) + 1.6 : y), a = deg * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a);
    up.visible = false; flat.visible = true; flat.position.set(X, Y, Z); const f = await read(flat, [X + dx * 2, Y + 1.7, Z + dz * 2], [X, Y, Z]);
    flat.visible = false; up.visible = true; up.position.set(X, Y, Z); up.rotation.y = a; const u = await read(up, [X + dx * 2.6, Y + 0.2, Z + dz * 2.6], [X, Y, Z]);
    out[n] = 'flat ' + f + ' | upright ' + u;
  }
  scene.remove(flat, up); return out; })()`;
(async () => {
  const at = JSON.parse((await ask({ eval: `(() => { const W = laWorld, d = {}; for (const k in W.places) d[k] = [W.places[k].door.x, W.places[k].door.z, W.places[k].node && W.places[k].node.x, W.places[k].node && W.places[k].node.z]; return d; })()` })).replace(/ errors \d+.*\s*$/s, ''));
  if (HOURS === 'places') return console.log(JSON.stringify(at));
  const spots = MORE ? JSON.parse(MORE) : { sun: [at.plaza[0] + 26, at.plaza[1] - 16, 180] };
  for (const h of HOURS.split(',')) console.log(h, (await ask({ eval: js(spots, h) })).replace(/","/g, '"\n   "'));
})();
