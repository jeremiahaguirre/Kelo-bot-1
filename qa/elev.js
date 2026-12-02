// Front elevations of the Hollywood flagships (orthographic, straight on), Kelo + a person + a car in front for scale,
// measured facade sizes; then side by side with the A-101 crops (sheet left, render right)
const { open } = require('./lib');
const fs = require('fs');
(async () => {
  const G = await open({ port: 8938, gfx: 'high', vw: 1000, vh: 600 }); const { page, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForFunction(() => laWorld && laWorld.crowd && laWorld.crowd.ready, null, { timeout: 120000 });
  await page.waitForTimeout(6000);
  const ids = ['sunsetThreads', 'brightByte', 'casaLuz', 'starLane'], out = {};
  for (const id of ids) {
    const r = await page.evaluate(id => new Promise(res => {
      const W = laWorld, s = W.shops[id], lot = laLot(id), O = LA_ORIGIN;
      // the facade's measured size (shop group, world box)
      const box = new THREE.Box3().setFromObject(s.g), size = box.getSize(new THREE.Vector3());
      // scale references in front: Kelo-1 left of the door, a person right of it, a car further right
      const zf = lot.z1 + laM(2.5);
      indoorTrip.pos.x = O.x + lot.cx - laM(6); indoorTrip.pos.z = O.z + zf; indoorTrip.pos.y = LA_CURB; indoorTrip.rotY = 0;
      const p = W.crowd.people.find(q => q.idleOnly) || W.crowd.people[0]; p.fixed = true; p.root.position.set(lot.cx + laM(5), LA_CURB, zf); p.root.rotation.y = 0;
      if (!W.__refCar) { W.__refCar = laCarModel(0x2563eb); W.__refCar.traverse(o => o.layers.enable(5)); W.group.add(W.__refCar); }
      W.__refCar.position.set(lot.cx + laM(14), 0.06, zf + laM(1.5)); W.__refCar.rotation.y = 0;
      const Wv = s.Wd || lot.w, wv = Wv + laM(8), hv = wv * 9 / 16;
      const cam = new THREE.OrthographicCamera(-wv / 2, wv / 2, hv / 2, -hv / 2, 0.1, 600);
      cam.layers.set(5);
      cam.position.set(O.x + lot.cx, hv / 2 - laM(1.0), O.z + lot.z1 + laM(9)); cam.lookAt(O.x + lot.cx, hv / 2 - laM(1.0), O.z + lot.z1 - 50);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const old = new THREE.Vector2(); renderer.getSize(old); const pr = renderer.getPixelRatio();
        renderer.setPixelRatio(1); renderer.setSize(1600, 900, false);
        renderer.render(scene, cam);
        const url = renderer.domElement.toDataURL('image/png');
        renderer.setSize(old.x, old.y, false); renderer.setPixelRatio(pr);
        res({ url, m: { width: +(size.x / LA_U).toFixed(1), height: +(size.y / LA_U).toFixed(1), depth: +(size.z / LA_U).toFixed(1), lotW: +(lot.w / LA_U).toFixed(1), lotD: +(lot.d / LA_U).toFixed(1) } });
      }));
    }), id);
    fs.writeFileSync(`${__dirname}/shots/elev-${id}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
    out[id] = r.m;
    console.log(id, JSON.stringify(r.m));
  }
  fs.writeFileSync(`${__dirname}/shots/elev-sizes.json`, JSON.stringify(out, null, 1));
  console.log('errors', errors.length, errors.slice(0, 4));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
