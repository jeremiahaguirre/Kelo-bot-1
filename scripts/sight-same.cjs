// Nothing that shows may be left out by js/roomsight.js: from many places in the Workshop and its wing, looking every way, the same
// moment is drawn with it and without it and compared pixel by pixel (without it twice: the noise). Also how much was drawn.
//   node scripts/sight-same.cjs <siteDir> [places=24] [seed=5] [high|fast] [outDir: pictures of what differs]     (SHUT=0: with the roll-up doors up; WORK=1: with the shop's front thinned out, as while he works)
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs'), [SITE, N = '24', SEED = '5', LEVEL = 'high', OUT = ''] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 500, width: +(process.env.W || 480), height: +(process.env.H || 270) });
  await page.evaluate(async ([up, work]) => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((12.5 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); buildWorkshop3D(); shopVisitStart('f1'); await new Promise(r => setTimeout(r, 9000));
    if (up) { wsDoorTick = () => {}; for (const d of WS_DOOR_LIST) if (d.kind === 'roll') { d.open = 1; d.want = 1; wsDoorDrop(d.part, d.show); } }
    if (work) wsSetFrontFade(0.12);
    animateDiorama = () => {}; await new Promise(r => setTimeout(r, 300));
  }, [process.env.SHUT === '0', process.env.WORK === '1']);
  let s = +SEED, bad = 0, dots = 0, off = 0, on = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, t = {};
  for (let i = 0; i < +N; i++) {
    const wing = i % 2, x = -7 + rnd() * 14, z = wing ? -19 + rnd() * 11 : -7 + rnd() * 14, y = 0.6 + rnd() * 3.6, yaw = rnd() * Math.PI * 2, pitch = (rnd() - 0.4) * 0.8;
    const r = await page.evaluate(({ x, y, z, yaw, pitch }) => {
      const now = performance.now(), pn = performance.now, rd = Math.random; performance.now = () => now; Math.random = () => 0.5; window.__nodraw = false;
      const R = renderer.renderBufferDirect; let n = 0; renderer.renderBufferDirect = function () { n++; return R.apply(this, arguments); };
      try {
        const X = WORKSHOP_SITE.x + x, Z = WORKSHOP_SITE.z + z; camera.position.set(X, WORKSHOP_PAD_Y + WS_F1 + y, Z); camera.lookAt(X + Math.sin(yaw), WORKSHOP_PAD_Y + WS_F1 + y + pitch, Z + Math.cos(yaw)); camera.updateMatrixWorld();
        const draw = off => { window.KELO_SIGHT_OFF = off; chunkFrame(now); for (let i = 0; i < 2; i++) { if (typeof lookAOPass !== 'undefined' && lookAOPass) lookAOPass.lastViewMatrix.elements[0] = NaN; n = 0; renderWorld(); } const c = renderer.domElement, k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const q = k.getContext('2d', { willReadFrequently: true }); q.drawImage(c, 0, 0); return { n, d: q.getImageData(0, 0, k.width, k.height).data, url: () => k.toDataURL() }; };
        const cmp = (p, q) => { let c = 0, m = 0; for (let i = 0; i < p.length; i++) { const e = Math.abs(p[i] - q[i]); if (e) c++; if (e > m) m = e; } return [c, m]; };
        draw(true); const a = draw(true), a2 = draw(true), b = draw(false), room = sight.on ? sight.room.key : 'none', d = cmp(a2.d, b.d), noise = cmp(a.d, a2.d);
        // (what shines through the middle of a shut door: the software drawing leaves a dot open here and there along the line between its face's two triangles)
        let crack = 0, real = 0; if (d[1] > noise[1]) { const rc = new THREE.Raycaster(), W = renderer.domElement.width, H = renderer.domElement.height, shut = WS_DOOR_LIST.filter(q => q.kind === 'roll' && q.open === 0).map(q => q.part); for (let i = 0; i < b.d.length; i += 4) if (a2.d[i] !== b.d[i] || a2.d[i + 1] !== b.d[i + 1] || a2.d[i + 2] !== b.d[i + 2]) { const px = i / 4 % W, py = Math.floor(i / 4 / W); rc.setFromCamera(new THREE.Vector2((px + 0.5) / W * 2 - 1, 1 - (py + 0.5) / H * 2), camera); rc.layers.enableAll(); if (shut.some(m => { const h = []; THREE.Mesh.prototype.raycast.call(m, rc, h); return h.length; })) crack++; else real++; } }
        return { room, off: a.n, on: b.n, noise, d, crack, real, pics: d[1] > noise[1] && d[1] > 1 ? [a2.url(), b.url()] : null };
      } finally { performance.now = pn; Math.random = rd; window.__nodraw = true; renderer.renderBufferDirect = R; window.KELO_SIGHT_OFF = false; }
    }, { x, y, z, yaw, pitch });
    off += r.off; on += r.on; t[r.room] = (t[r.room] || 0) + 1;
    if (r.d[1] > r.noise[1]) { if (r.real) bad++; dots += r.crack; console.log(`DIFFERS place ${i} (${[x, y, z, yaw, pitch].map(v => v.toFixed(2))}) room ${r.room}: ${r.real} dots, and ${r.crack} on a shut door's face, at most ${r.d[1]} (noise ${r.noise}); draws ${r.off} > ${r.on}`); if (OUT && r.pics) r.pics.forEach((u, k) => fs.writeFileSync(path.join(OUT, `sight-${i}-${'ab'[k]}.png`), Buffer.from(u.split(',')[1], 'base64'))); }
  }
  console.log(`${LEVEL}: ${N} places ${JSON.stringify(t)}, ${bad} differ (dots through a shut door's own face, gone with it: ${dots}); draws a picture, mean ${(off / +N).toFixed(0)} without it, ${(on / +N).toFixed(0)} with it; page errors ${errors.length}`); await browser.close(); srv.close(); process.exit(bad || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
