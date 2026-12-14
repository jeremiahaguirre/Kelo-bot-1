const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 560, height: 350 });
  await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    window._P = { shots: {}, ev: [], xs: [], maxStep: 0, prev: null };
    const snap = (name, c, l) => { if (window._P.shots[name]) return; const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false); const cam = camera.clone(); cam.aspect = 1.6; cam.fov = 50; cam.updateProjectionMatrix(); cam.position.set(LA_ORIGIN.x + c[0], c[1], LA_ORIGIN.z + c[2]); cam.lookAt(LA_ORIGIN.x + l[0], l[1], LA_ORIGIN.z + l[2]); cam.updateMatrixWorld(true); renderer.render(scene, cam); window._P.shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false); };
    LA_ACTIVITIES.push({ key: 'test:coast', weight: () => 0, run: async W => {
      const T = LA_PIER_TURN;
      await laWait(6000);
      const cP = laPierPt({ x: W.carousel.c.x, z: W.carousel.c.z }), tP = laPierPt(W.tiltRide.c), RP = W.pierRamp, E = W.pierEnd, fP = laPierPt({ x: E.deck.x1 - 1.0, z: E.deck.z0 + 0.9 });
      snap('4-ramp-meets-promenade', [RP.mid.x + 14, 6, RP.mid.z + 16], [RP.mid.x - 4, 0.6, RP.mid.z]);
      snap('5-octagonal-carousel-and-deck', [cP.x + 18, 12, cP.z - 26], [cP.x, 3, cP.z - 6]);
      snap('6-tilt-ride', [tP.x + 16, 10, tP.z + 18], [tP.x, 7, tP.z]);
      snap('7-flag-at-pier-end', [fP.x + 10, 10, fP.z + 10], [fP.x, 8, fP.z]);
      snap('1-coast-overview', [T.px + 60, 150, T.pz + 220], [T.px - 120, 0, T.pz - 10]);
      snap('2-pier-from-beach', [T.px - 20, 14, T.pz + 110], [T.px - 110, 2, T.pz - 20]);
      snap('3-beach-promenade', [laBeachEdge(170) + 40, 9, 200], [laBeachEdge(120) + 25, 0, 120]);
      W.ticks.push(() => { const p = laHere(), b = window._P; if (b.prev) b.maxStep = Math.max(b.maxStep, Math.hypot(p.x - b.prev.x, p.z - b.prev.z)); b.prev = p; if (b.linkOn) { const BW = W.beachWalk; let lk = null; BW.links.forEach(L => { if (laSegDist(p.x, p.z, L[0], L[1]) < BW.lw / 2 - 0.2 && p.x < W.promenade.x0 - 0.05) lk = L; }); if (lk) { const e = p.y - (laGroundLocal(p.x, p.z) + 0.09); b.linkN = (b.linkN || 0) + 1; b.linkLo = Math.min(b.linkLo === undefined ? 9 : b.linkLo, e); b.linkHi = Math.max(b.linkHi === undefined ? -9 : b.linkHi, e); } } const l = b.xs[b.xs.length - 1]; if (!l || Math.hypot(p.x - l.x, p.z - l.z) > 0.2) b.xs.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: +p.y.toFixed(2) }); });
      window._P.ev.push('start');
      await laVisitPierEnd(W);
      window._P.ev.push('pierEnd');
      await laVisitPierObs(W);
      window._P.ev.push('obs');
      await laGoTo('pierLemonade', W, { walkOnly: true });
      window._P.lem = laHere(); window._P.ev.push('lemonade');
      // down each angled link to the beach walk and back up, along the walking network
      const pr = W.promenade, mx = (pr.x0 + pr.x1) / 2;
      const near = (x, z, y) => { let b = null, d = 1e9; W.nav.nodes.forEach(n => { const e = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 5; if (e < d) { d = e; b = n; } }); return b; };
      for (const [a, b] of W.beachWalk.links) {
        const top = near(mx, b.z, laGroundLocal(pr.x1, 0) + 0.2), bot = near(a.x, a.z, laGroundLocal(a.x, a.z) + 0.1);
        let p = laNavPath(W, laNavNearest(W, laHere().x, laHere().z), top); if (p) await laWalkLocal(p.map(n => ({ x: n.x, z: n.z, y: n.y })));
        window._P.linkOn = true;
        p = laNavPath(W, top, bot); if (p) await laWalkLocal(p.map(n => ({ x: n.x, z: n.z, y: n.y })));
        p = laNavPath(W, bot, top); if (p) await laWalkLocal(p.map(n => ({ x: n.x, z: n.z, y: n.y })));
        window._P.linkOn = false;
        window._P.ev.push('link');
      }
      window._P.ev.push('done');
    } });
    window._laWantActivity = 'test:coast'; laTripTeleport();
  });
  for (let i = 0; i < 330; i++) { await page.waitForTimeout(10000); const s = await page.evaluate(() => ({ ev: window._P.ev.join(','), t: state.moodTitle })); console.log(i, s.t, s.ev); if (s.ev.includes('done')) break; }
  const out = await page.evaluate(() => {
    const P = window._P, W = laWorld, E = W.pierEnd, pr = W.pier, T = LA_PIER_TURN;
    // back into the pier's frame: is a point on its decks (walkway, square, the walk out, the end deck, the ramp)?
    const local = q => { const dx = q.x - T.px, dz = q.z - T.pz; return { x: T.px + dx * T.c - dz * T.s, z: T.pz + dx * T.s + dz * T.c }; };
    const O = pr.obs, rects = [[pr.walk.a.x, pr.walk.a.z, pr.walk.b.x, pr.walk.b.z], [pr.sq.a.x, pr.sq.a.z, pr.sq.b.x, pr.sq.b.z], [E.walk.x0, E.walk.z0, E.walk.x1, E.walk.z1], [E.deck.x0, E.deck.z0, E.deck.x1, E.deck.z1], [O.x0, O.z0, O.x1, O.z1]];
    // (the ramp: its slab on the map, between its head (turned) and its foot on the promenade's edge)
    const R = W.pierRamp, onRamp = q => { const [a, b] = R.head, [c] = R.foot; if (q.z < Math.min(a.z, b.z) - 0.3 || q.z > Math.max(a.z, b.z) + 0.3) return false; const k = (q.z - a.z) / (b.z - a.z), hx = a.x + (b.x - a.x) * k; return q.x > hx - 0.3 && q.x < c.x + 0.3; };
    const onDeck = q => { const l = local(q); return rects.some(([x0, z0, x1, z1]) => l.x > x0 - 0.3 && l.x < x1 + 0.3 && l.z > z0 - 0.3 && l.z < z1 + 0.3); };
    let offDeck = 0, underDeck = 0, onPier = 0; const bad = [];
    let rampPts = 0;
    P.xs.forEach(q => { if (onRamp(q)) { rampPts++; return; } const deckY = q.y > LA_PIER_Y - 0.25; if (deckY) { onPier++; if (!onDeck(q)) { offDeck++; if (bad.length < 5) bad.push(q); } } else if (onDeck(q) && q.y < LA_PIER_Y - 0.6) { underDeck++; if (bad.length < 5) bad.push(q); } });
    return { lem: P.lem, links: [P.linkN, P.linkLo, P.linkHi], shots: P.shots, maxStep: P.maxStep, pts: P.xs.length, rampPts, onPier, offDeck, underDeck, bad, farthest: Math.min(...P.xs.map(q => local(q).x)), endDeckX0: E.deck.x0 };
  });
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  delete out.shots; console.log(JSON.stringify(out));
};
