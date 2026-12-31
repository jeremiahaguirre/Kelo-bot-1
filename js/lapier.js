// Kelo-bot-1 — js/lapier.js
// The far end of the pier (sheet L-102): from the amusement deck a 4 m walk runs 37.5 m out to sea to the
// observation deck (16 x 14 m) with the historic carousel's pavilion (8 m square, a dome on top), benches,
// coin binoculars and lamps, and stairs down to a fishing landing just above the water. Real sizes at LA_U:
// railings 1.07 m, risers 0.17 m, treads 0.28 m, the pavilion's doorway 4 x 2.6 m. Piles under all of it.
// He walks out to the end, looks out through the binoculars, and walks back.

// Where its parts are (LA-local units), from the amusement deck (W.pier: its square and its west opening)
// The far end's lamps: real pier lamp posts, 4 m tall (about 10-12 cm across), two on the walk out and one at each
// of the deck's far corners; the lamp head sits on top
function laPierEndLampPlan(P) {
      const w = P.walk, d = P.deck;
      return { h: 4.0 * LA_U, rTop: 0.05 * LA_U, rBase: 0.06 * LA_U,
        spots: [{ x: w.x0 + 10, z: w.z0 + 0.3 }, { x: w.x0 + 35, z: w.z1 - 0.3 }, { x: d.x0 + 0.4, z: d.z0 + 0.4 }, { x: d.x1 - 0.4, z: d.z1 - 0.4 }] };
    }
function laPierEndPlan(pier) {
      const U = LA_U, Y = pier.Y, sq = pier.sq, zc = (pier.extZ.z0 + pier.extZ.z1) / 2;
      const walk = { x0: sq.a.x - 60, x1: sq.a.x, z0: pier.extZ.z0, z1: pier.extZ.z1 };
      const deck = { x0: walk.x0 - 26, x1: walk.x0, z0: zc - 11, z1: zc + 11 };
      const pav = { x0: deck.x0 + 4, x1: deck.x0 + 4 + 8 * U, z0: zc - 4 * U - 1.5, z1: zc + 4 * U - 1.5 };
      // stairs down off the deck's south edge to the landing 0.3 m above the sea
      const yl = LA_SEA_Y + 0.48, n = Math.ceil((Y - yl) / (0.17 * U)), rise = (Y - yl) / n, tread = 0.28 * U;
      const stair = { x: deck.x0 + 20, z0: deck.z1, n, rise, tread, w: 1.2 * U, yl };
      const land = { x0: stair.x - 2.4, x1: stair.x + 2.4, z0: deck.z1 + n * tread, z1: deck.z1 + n * tread + 3.2 };
      const binos = [{ x: deck.x0 + 1.2, z: zc - 6 }, { x: deck.x0 + 1.2, z: zc + 6 }];
      // the way out from the amusement deck's west side to the binoculars, and back
      // (round the pavilion's north-east corner, not through it)
      const out = [{ x: sq.a.x + 2.5, z: zc, y: Y }, { x: walk.x0 + 1, z: zc, y: Y }, { x: deck.x1 - 2, z: zc + 7.5, y: Y }, { x: deck.x0 + 6, z: zc + 7.5, y: Y }, { x: binos[1].x + 1.2, z: binos[1].z, y: Y }];
      return { Y, zc, walk, deck, pav, stair, land, binos, out, back: out.slice().reverse() };
    }

function laBuildPierEnd(W) {
      if (!W.pier || !W.pier.extZ) return;
      const M = laMaterials(), g = new THREE.Group(), F = laPierGroup(W.floors, 'la-pier-end-floors'), P = laPierEndPlan(W.pier), Y = P.Y;   // (in the pier's turned frame, js/lacoast.js)
      g.name = 'la-pier-end';
      const deckMat = laMaterials().deckPier, pile = new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.9 });
      if (typeof finishMaterial === 'function') finishMaterial(pile, 'wood');
      const plank = (a, y = Y) => {
        laBox(g, a.x1 - a.x0, 0.3, a.z1 - a.z0, deckMat, (a.x0 + a.x1) / 2, y - 0.15, (a.z0 + a.z1) / 2);
        laBox(F, a.x1 - a.x0, 0.1, a.z1 - a.z0, M.proxy, (a.x0 + a.x1) / 2, y - 0.05, (a.z0 + a.z1) / 2, { shadow: false });
        for (let x = a.x0 + 1.5; x < a.x1 - 0.5; x += 4.5) for (let z = a.z0 + 1.2; z < a.z1 - 0.5; z += 4.8) laCyl(g, 0.25, 0.25, y + 3.4, pile, x, (y - 4) / 2, z, 8);
      };
      plank(P.walk); plank(P.deck); plank(P.land, P.stair.yl);
      // railings 1.07 m round it all, open where the walk meets the decks and at the stair head
      const rail = (x0, z0, x1, z1) => {
        const l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.2) return;
        const yaw = Math.atan2(-(z1 - z0), x1 - x0);
        laBox(g, l, 0.09, 0.09, M.white, (x0 + x1) / 2, Y + 1.71, (z0 + z1) / 2, { ry: yaw });
        laBox(g, l, 0.06, 0.06, M.white, (x0 + x1) / 2, Y + 0.85, (z0 + z1) / 2, { ry: yaw, shadow: false });
        for (let k = 0; k <= l; k += 2.0) laBox(g, 0.08, 1.71, 0.08, M.white, x0 + (x1 - x0) * k / l, Y + 0.855, z0 + (z1 - z0) * k / l, { shadow: false });
      };
      const w = P.walk, d = P.deck, st = P.stair;
      rail(w.x0, w.z0, w.x1, w.z0); rail(w.x0, w.z1, w.x1, w.z1);
      rail(d.x0, d.z0, d.x1, d.z0); rail(d.x0, d.z0, d.x0, d.z1);
      rail(d.x1, d.z0, d.x1, w.z0); rail(d.x1, w.z1, d.x1, d.z1);
      rail(d.x0, d.z1, st.x - st.w / 2 - 0.1, d.z1); rail(st.x + st.w / 2 + 0.1, d.z1, d.x1, d.z1);
      // the stairs and the landing
      for (let i = 1; i <= st.n; i++) {
        const z = st.z0 + (i - 0.5) * st.tread, y = Y - i * st.rise;
        laBox(g, st.w, 0.08, st.tread, deckMat, st.x, y - 0.04, z);
        laBox(F, st.w, 0.1, st.tread, M.proxy, st.x, y - 0.05, z, { shadow: false });
      }
      const sl = Math.hypot(st.n * st.tread, Y - st.yl), sp = Math.atan2(Y - st.yl, st.n * st.tread);
      [-1, 1].forEach(sd => {
        laBox(g, 0.1, 0.35, sl, deckMat, st.x + sd * (st.w / 2 + 0.05), (Y + st.yl) / 2 - 0.2, st.z0 + st.n * st.tread / 2, { rx: sp });
        laBox(g, 0.06, 0.06, sl, M.white, st.x + sd * (st.w / 2 + 0.05), (Y + st.yl) / 2 + 1.44, st.z0 + st.n * st.tread / 2, { rx: sp, shadow: false });
      });
      const L = P.land;
      [[L.x0, L.z0, L.x0, L.z1], [L.x1, L.z0, L.x1, L.z1], [L.x0, L.z1, L.x1, L.z1]].forEach(([a, b, c, e]) => {
        const l = Math.hypot(c - a, e - b), yaw = Math.atan2(-(e - b), c - a);
        laBox(g, l, 0.09, 0.09, M.white, (a + c) / 2, st.yl + 1.71, (b + e) / 2, { ry: yaw });
        for (let k = 0; k <= l; k += 1.6) laBox(g, 0.08, 1.71, 0.08, M.white, a + (c - a) * k / l, st.yl + 0.855, b + (e - b) * k / l, { shadow: false });
      });
      // the historic carousel's pavilion: walls with tall windows, a door to the walk, a dome and cupola
      const pv = P.pav, pw = pv.x1 - pv.x0, pd = pv.z1 - pv.z0, pcx = (pv.x0 + pv.x1) / 2, pcz = (pv.z0 + pv.z1) / 2, H = 5.6;
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf3e6c9, roughness: 0.75 }), trimMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 });
      if (typeof finishMaterial === 'function') finishMaterial(wallMat, 'plaster');
      const winGlow = laPolNightMat(W, { color: 0x334155, emissive: 0xffd58a, on: 1.6, day: 0.08 });
      [[pv.z0, 1], [pv.z1, 1], [pv.x0, 0], [pv.x1, 0]].forEach(([c, alongX]) => {
        const len = alongX ? pw : pd;
        for (let k = 0; k < 4; k++) {
          const t = (k + 0.5) / 4 * len - len / 2, isDoor = !alongX && c === pv.x1 && (k === 1 || k === 2);
          if (alongX) { laBox(g, len / 4 - 0.1, H, 0.3, wallMat, pcx + t, Y + H / 2, c); laBox(g, len / 4 - 1.2, 2.6, 0.06, winGlow, pcx + t, Y + 3.0, c + (c < pcz ? -0.17 : 0.17), { shadow: false }); }
          else if (isDoor) { laBox(g, 0.3, H - 4.16, len / 4 - 0.1, wallMat, c, Y + 4.16 + (H - 4.16) / 2, pcz + t); }
          else { laBox(g, 0.3, H, len / 4 - 0.1, wallMat, c, Y + H / 2, pcz + t); laBox(g, 0.06, 2.6, len / 4 - 1.2, winGlow, c + (c < pcx ? -0.17 : 0.17), Y + 3.0, pcz + t, { shadow: false }); }
        }
      });
      laBox(g, pw + 0.8, 0.5, pd + 0.8, trimMat, pcx, Y + H + 0.25, pcz);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(pw * 0.46, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.55, metalness: 0.2 }));
      dome.scale.y = 0.6; dome.position.set(pcx, Y + H + 0.5, pcz); dome.castShadow = true; g.add(dome);
      laCyl(g, 0.9, 0.9, 1.4, wallMat, pcx, Y + H + 0.5 + pw * 0.46 * 0.6 + 0.6, pcz, 12);
      laCyl(g, 0.2, 0.02, 1.2, trimMat, pcx, Y + H + 0.5 + pw * 0.46 * 0.6 + 1.9, pcz, 8);
      // inside: the carousel (a platform and canopy, horses on poles), seen through the windows and door
      laCyl(g, pw * 0.38, pw * 0.38, 0.3, new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 }), pcx, Y + 0.15, pcz, 24);
      const can = new THREE.Mesh(new THREE.ConeGeometry(pw * 0.42, 1.4, 16), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 })); can.position.set(pcx, Y + 4.3, pcz); g.add(can);
      // (its horses head round it, their poles with them: grey boxes hung there, across the way)
      const oldHorses = Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2, r = pw * 0.3; return new THREE.Matrix4().makeRotationY(-a).setPosition(pcx + Math.cos(a) * r, Y + 1.52 + (k % 2) * 0.2, pcz + Math.sin(a) * r); });
      const sign = laPolSignNight(W, 'HISTORIC CAROUSEL', 6.4, 0.8, { bg: '#7c2d12', fg: '#fde68a', on: 1.4, day: 0.2 }); laSignBack(sign); sign.position.set(pv.x1 + 0.2, Y + 4.8, pcz); sign.rotation.y = Math.PI / 2; g.add(sign);
      // benches, binoculars, lamps
      for (let k = 0; k < 3; k++) { const z = d.z0 + 2 + k * 3.2; laBox(g, 0.7, 0.08, 2.6, deckMat, d.x1 - 3, Y + 0.72, z); laBox(g, 0.12, 0.7, 2.6, deckMat, d.x1 - 2.65, Y + 1.05, z); [-1, 1].forEach(e => laBox(g, 0.6, 0.72, 0.08, M.steel, d.x1 - 3, Y + 0.36, z + e * 1.2)); }
      P.binos.forEach(b => { laCyl(g, 0.08, 0.1, 1.7, M.steel, b.x, Y + 0.85, b.z, 8); laBox(g, 0.45, 0.3, 0.6, new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.5 }), b.x, Y + 1.85, b.z); });
      const lamp = laPolNightMat(W, { color: 0xfff8e6, emissive: 0xffe2a3, on: 2.2, day: 0.05 });
      const LP = laPierEndLampPlan(P);
      LP.spots.forEach(({ x, z }) => { laCyl(g, LP.rTop, LP.rBase, LP.h, M.steel, x, Y + LP.h / 2, z, 8); laBox(g, 0.5, 0.2, 0.5, lamp, x, Y + LP.h + 0.05, z, { shadow: false }); });
      // the US flag (A-105) on a 6 m pole at the deck's north-east corner, waving
      const fx = d.x1 - 1.0, fz = d.z0 + 0.9, poleH = 9.6;
      laCyl(g, 0.07, 0.1, poleH, M.white, fx, Y + poleH / 2, fz, 8);
      laCyl(g, 0.16, 0.16, 0.2, new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.7 }), fx, Y + poleH + 0.1, fz, 8);
      const flagGeo = new THREE.PlaneGeometry(3.04, 1.6, 12, 3).translate(1.52, 0, 0);
      const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: laFlagTexture(), roughness: 0.8, side: THREE.DoubleSide }));
      flag.position.set(fx, Y + poleH - 0.9, fz); flag.rotation.y = Math.PI; flag.userData.laKeep = true; flag.castShadow = true;
      g.add(flag);
      const fp = flagGeo.attributes.position, fx0 = Float32Array.from({ length: fp.count }, (_, i) => fp.getX(i));
      W.ticks.push(t => {
        for (let i = 0; i < fp.count; i++) { const x = fx0[i]; fp.setZ(i, Math.sin(x * 1.6 - t * 4.2) * 0.16 * (x / 3.04)); }
        fp.needsUpdate = true;
      });
      laMergeStatic(g);
      laPierGroup(W.group, 'la-pier-end-frame').add(g);
      if (typeof laCarouselOld === 'function') laCarouselOld(W, g, oldHorses);
      W.pierEnd = P;
      // (the map ends at sheet x 0: the deck is beyond it, so the bounds grow to take it in, turned with the pier)
      if (W.bounds) [[d.x0, d.z0], [d.x0, d.z1], [d.x1, d.z0], [d.x1, d.z1]].forEach(([x, z]) => {
        const q = laPierPt({ x, z });
        W.bounds.minX = Math.min(W.bounds.minX, LA_ORIGIN.x + q.x - 20); W.bounds.minZ = Math.min(W.bounds.minZ, LA_ORIGIN.z + q.z - 20);
      });
      laAddActivity('pier:end', 'wheel', 0.5, laVisitPierEnd);
    }

// The Stars and Stripes (1.9:1): thirteen stripes, the blue canton with fifty white stars in rows of six and five
let laFlagTex = null;
function laFlagTexture() {
      if (laFlagTex) return laFlagTex;
      const c = document.createElement('canvas'); c.width = 380; c.height = 200;
      const x = c.getContext('2d'), sh = 200 / 13;
      for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#b22234'; x.fillRect(0, i * sh, 380, sh + 0.5); }
      const cw = 152, ch = sh * 7;
      x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, cw, ch);
      x.fillStyle = '#ffffff';
      for (let r = 0; r < 9; r++) { const n = r % 2 ? 5 : 6; for (let k = 0; k < n; k++) { const sx = (k * 2 + (r % 2 ? 2 : 1)) * cw / 12, sy = (r + 1) * ch / 10; x.beginPath(); x.arc(sx, sy, 3.2, 0, Math.PI * 2); x.fill(); } }
      laFlagTex = new THREE.CanvasTexture(c);
      if (THREE.SRGBColorSpace) laFlagTex.colorSpace = THREE.SRGBColorSpace;
      return laFlagTex;
    }

// Out along the pier to the observation deck, a look through the binoculars, and back
async function laVisitPierEnd(W) {
      const P = W && W.pierEnd;
      if (!P) return;
      laLifeNow.said = { id: 'wheel', word: 'the end of the pier' };   // (by the wheel's gate on the way: the card said he was walking to the Ferris wheel, and he went past it)
      if (!await laGoTo('wheel', W)) return;
      laLifeNow.said = null;
      state.moodTitle = 'Walking out to the end of the pier';
      // (round the wheel's east side: the straight line from its ticket spot ran through the turning gondolas)
      const wc = W.wheel ? W.wheel.c : null, round = wc ? [{ x: wc.x + 10.5, z: wc.z + 4.5, y: P.Y }, { x: wc.x + 10.5, z: wc.z - 4, y: P.Y }] : [];
      await laWalkPier(round.concat(P.out));
      laFacePier(-Math.PI / 2);
      state.moodTitle = 'Looking out to sea from the end of the pier';
      state.speechBubble = 'Nothing but ocean out there. And a sailboat!';
      const t0 = Date.now();   // js/jobtimes.js la.viewpoint: a proper look out to sea
      const c = laPierPt(P.binos[1]), glass = new THREE.Vector3(c.x + LA_ORIGIN.x, P.Y + 1.85, c.z + LA_ORIGIN.z); let n = 0;
      await laCoinLook(glass, 0.3, 6000);
      if (typeof laJobFill === 'function') await laJobFill('la.viewpoint', t0, async k => { laSayOnce(['Pelicans diving.', 'Catalina, way out there.', 'The swell rolling in.'], k); const ms = 5000 + Math.random() * 4000; if (n++ % 2) await laCoinLook(glass, 0.3, ms); else await laWait(ms); });
      if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({ time: 'In LA', location: 'the pier, Los Angeles', mood: '🌊 At the end of the pier', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: 'Dear Diary, I walked right out to the end of the pier, past the old carousel, and looked through the binoculars. Sailboats, a lot of ocean, and the whole beach behind me.' });
      state.moodTitle = 'Walking back along the pier';
      await laWalkPier(P.back.concat(round.slice().reverse()));
    }
LA_BUILDERS.push(function laPierEnd(W) { laBuildPierEnd(W); });
