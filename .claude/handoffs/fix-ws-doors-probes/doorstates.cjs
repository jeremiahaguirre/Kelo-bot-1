// Lit shots (dsf 2, UI hidden) of each door type closed, half open and open. The door tick is stubbed so the pose holds.
const { open } = require('./lib.cjs'); const path = require('path'); const fs = require('fs');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8983, w: 960, h: 540, dsf: 2 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => {
    decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {};
    const cv = (typeof renderer !== 'undefined' && renderer.domElement) || [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; const keep = new Set(); for (let e = cv; e; e = e.parentElement) keep.add(e);
    document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !e.contains(cv)) e.style.visibility = 'hidden'; });
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); buildWorkshopHangar3D(); buildGarageHall3D(); buildNorthHangar3D();
    wsDoorTick = () => {}; { const cal = ensureCalendar(); cal.startHour += 13 - worldNow().hour; }
    window.__W = (d, along, across, y) => { const v = new THREE.Vector3(); if (d.along === 'x') v.set(d.c + along, y, d.p + d.out * across); else v.set(d.p + d.out * across, y, d.c + along); return d.host.localToWorld(v); };
  });
  const doors = [['Workshop door 1', 9, 2.6], ['Workshop staff door', 4.5, 1.8], ['Hangar big door', 20, 4.5], ['GARAGE HALL front door at 4', 10, 3.5], ['HANGAR 2  •  ASSEMBLY & PARKING front door at 0', 36, 6]];
  for (const [name, dist, ey] of doors) for (const [st, v] of [['closed', 0], ['half', 0.5], ['open', 1]]) {
    const cp = await page.evaluate(({ name, dist, ey, v }) => {
      const d = wsDoorFind(name); d.open = d.want = v; wsDoorPose(d);
      const c = __W(d, -d.w * 0.12, dist, ey), t = __W(d, 0, -1.5, Math.min(d.h, 6) * 0.5);
      state.cameraMode = 'none'; if (typeof tripCam !== 'undefined') tripCam.userAt = Date.now();
      camera.position.copy(c); controls.target.copy(t); camera.lookAt(t);
      return [c.x, c.y, c.z].map(n => +n.toFixed(1));
    }, { name, dist, ey, v });
    await page.waitForTimeout(6000);
    const f = name.replace(/[^A-Za-z0-9]+/g, '-').replace(/-+$/, '') + '-' + st + '.png';
    await page.screenshot({ path: path.join(OUT, f), timeout: 180000 });
    console.log(f, JSON.stringify(cp));
  }
  console.log('hour', await page.evaluate(() => worldNow().hour.toFixed(2)), 'page errors', errors.length, errors.slice(0, 2));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
