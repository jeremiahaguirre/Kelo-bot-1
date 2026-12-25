// He is solid, all through a surf (js/lacoast.js laRentSurfboard): every second frame his whole drawn body against the board, triangles for triangles, and his body and
// the board against all that is drawn round him (the hut, its rack and counter, the things of the beach, the pier). No kind left out: what may touch has a depth of its own.
//   npm run build:site && node scripts/la-surf-solid.cjs <siteDir> [out.json]     SKIN=classic PART=all|rack|shop|sand|water  FORCE=ride|fall|fall:side.. WAVES=1 SKILL=5
// rack: only the board out of its rack and in again. wade: only in with the board and out again, no wave. lift: only laid on the sand and taken up again (half a minute). TRACE='hand|shin': every touch of those with the board, one a line. shop: from the counter with the board out of the door (and in again); sand: the way down, waxing, up again, shaking dry; water: lying down on it, a wave, a fall and back on, off it again
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs'), E = process.env;
(async () => {
  const srv = await serve(path.resolve(process.argv[2] || '_site')), { browser, page, errors } = await boot(srv, { level: 'fast', width: 320, height: 240, settle: 300, nodraw: true, clock: true, seed: +(E.SEED || 5) }), t0 = Date.now();
  page.on('console', m => { if (/^slot/.test(m.text())) console.log(m.text()); if (/failed|Error/i.test(m.text())) console.log('page:', m.text().slice(0, 300)); });
  await page.evaluate(async o => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test'); walletEarn(100, 'test');
    for (let i = 0; i < 900 && !(laWorld && indoorTrip.pos); i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false, season: 'Summer', dayOfYear: 200 }; };
    laSurfDay = () => 2.3; laSurfNow.day = 2.3; laSurfNow.heights.clear(); laSurferForce = o.force;
    const k = skillOf; skillOf = n => n === 'surfing' ? { ...k(n), level: o.skill } : k(n);
    await wait(1500);
    if (o.skin) { equipKeloSkinLook(o.skin); for (const t = __realNow(); __realNow() - t < 3000;) { await __frames(1); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } window.__warp = true; }
  }, { force: E.FORCE || 'fall', skill: +(E.SKILL || 5), skin: E.SKIN || '' });
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'solid-page.js'), 'utf8'));
  await page.evaluate(() => {
    const S = window.__solid, _was = new THREE.Matrix4(), U = 1.6, v = new THREE.Vector3(), inv = new THREE.Matrix4(), hits = window.__hits = new Map(); let items = [], at = null, n = 0;
    const partOf = o => o === keloRightHand || o === keloLeftHand ? 'hand' : o === keloRightElbow || o === keloLeftElbow ? 'forearm' : o === keloRightArm || o === keloLeftArm ? 'upper arm' : o === keloLeftFoot || o === keloRightFoot ? 'foot' : o === keloLeftKnee || o === keloRightKnee ? 'shin' : o === keloLeftLeg || o === keloRightLeg ? 'thigh' : o === keloHead ? 'head' : o === keloBody ? 'trunk' : null;
    // the board as it is: over each square centimetre or two its top and its underside, in its own space (its fins too)
    const map = b => {
      if (b.userData.solidMap && b.userData.solidMap.n === b.children.length) return b.userData.solidMap;
      const box = new THREE.Box3(), tri = [], m = new THREE.Matrix4(), I = b.matrixWorld.clone().invert(); b.updateMatrixWorld(true);
      b.traverse(o => { if (!o.isMesh || !o.visible || o.userData.isLabel) return; m.multiplyMatrices(I, o.matrixWorld); const P = o.geometry.attributes.position, X = o.geometry.index, c = X ? X.count : P.count; for (let i = 0; i < c; i++) { v.fromBufferAttribute(P, X ? X.getX(i) : i).applyMatrix4(m); tri.push(v.x, v.y, v.z); box.expandByPoint(v); } });
      const T = S.build(new Float32Array(tri)); return (b.userData.solidMap = { n: b.children.length, T, box });
    };
    const laToShop = c => { const s = laWorld.shops.pacificSurf, g = s.g, q = g ? g.worldToLocal(c.clone()) : c; return q.toArray().map(x => x.toFixed(1)).join('/'); };
    const note = (what, part, cm, extra) => { const k = `${state.moodTitle} | ${part} in ${what}`; let h = hits.get(k); if (!h) hits.set(k, h = { cm: 0, n: 0 }); h.n++; if (cm > h.cm) { h.cm = cm; h.at = extra; h.t = Math.round(performance.now() / 100) / 10; } };
    window.__check = () => {
      if (++n % 2 || !indoorTrip.pos) return;
      const p = keloGroup.position; keloGroup.updateMatrixWorld(true);
      const b = laSurfer.board ? laSurfer.board.userData.board : window.__lying || carriedObject || laSurfer.lastBoard || null, isB = b && /surfboard/i.test(b.name + b.userData.itemName) ? b : null;
      if (isB && isB.parent) {
        isB.updateMatrixWorld(true); const M = map(isB), sc = new THREE.Vector3().setFromMatrixScale(isB.matrixWorld).x; inv.copy(isB.matrixWorld).invert(); const deep = {}, fx = skinEffectParts();   // (fire in a dragon's breath, snowflakes: no body)
        (function go(o, part) {
          if (o === isB || !o.visible || fx.has(o) || o.name === 'la-surf-wax') return; part = partOf(o) || part;
          const P = o.isMesh && !(o.material && (o.material.transparent && o.material.opacity < 0.5)) && o.geometry.attributes.position;
          if (P) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.geometry.boundingSphere, k = v.copy(s.center).applyMatrix4(o.matrixWorld).applyMatrix4(inv), r = s.radius * 1.3 / sc;
            if (M.box.distanceToPoint(k) < r) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (!M.box.containsPoint(v)) continue; const q = [v.x, v.y, v.z]; if (!S.inside(M.T, q)) continue; const d = S.nearest(M.T, q, q, 0.4 / sc) * sc / U * 100; if (!(deep[part] && deep[part][0] >= d)) deep[part] = [d, `${(o.name || (o.material && o.material.name) || '').slice(0, 12)} ${q.map((e, i) => (e * sc).toFixed(2))} ${o === keloLeftHand || o.parent === keloLeftHand ? 'L' : ''}`]; } }
          for (const c of o.children) go(c, part);
        })(keloGroup, 'trunk');
        for (const k in deep) { note('the board', k, deep[k][0], deep[k][1]); if (window.__trace) (window.__tr = window.__tr || []).push(`${(performance.now() / 1000).toFixed(2)} ${state.moodTitle.slice(0, 12)} ${laSurfer.on ? ['x', 'y', 'z', 'pitch', 'yaw', 'hands', 'feet'].map(c => c + laSurfer.eased[c].toFixed(2)).join(',') + ',keys' + (laSurfer.keys ? laSurfer.keys.length : 0) + ',' + laSurfer.mode + (laSurfer.off ? ',off' : '') + ',away' + (laSurfer.away ? laSurfer.away.toArray().map(e => e.toFixed(2)).join('/') : '') + ',w' + laSurfer.w.toFixed(1) : keloHand.up ? `up ${keloHand.up.t.toFixed(2)} ${keloHand.up.attached} long ${keloHand.up.long ? keloHand.up.long.A.toArray().map(e => e.toFixed(2)) + ' R ' + keloHand.up.long.R.toArray().map(e => e.toFixed(2)) + ' rail ' + keloHand.up.long.rail : 0}` : ''} ${k} ${deep[k][0].toFixed(1)}`); }
      }
      // the things round him: his trunk, limbs, forearms with the hands, head; and the board
      if (!at || at.distanceTo(p) > 0.8 || n % 16 === 0) { at = p.clone(); scene.updateMatrixWorld(); items = S.gather(p.x, p.z, 3.4).filter(it => !(it.o.userData.solidGround || /ground|sand|terrain|floor|promenade|street|road|walk|swash|foam|patch|leash|wax|spray|fan/i.test(it.name)) && !(function mine(o) { for (; o; o = o.parent) if (o === keloGroup || o === isB || o === carriedObject) return true; return false; })(it.o)); }
      const W = o => o.getWorldPosition(new THREE.Vector3()), low = W(keloLeftFoot).y, C = S.body().map(c => [c[0], c[1], c[2], c[3]]);
      const h = W(keloHead), up = new THREE.Vector3(0, 1, 0).applyQuaternion(keloHead.getWorldQuaternion(new THREE.Quaternion())); C.push(['head', h.clone().addScaledVector(up, 0.3), h.clone().addScaledVector(up, 0.34), 0.3]);
      for (const [a, e, d] of [[keloLeftArm, keloLeftElbow, keloLeftHand], [keloRightArm, keloRightElbow, keloRightHand]]) { C.push(['upper arm', W(a), W(e), 0.055], ['forearm', W(e), d.localToWorld(new THREE.Vector3(0, -KELO_PALM, 0)), 0.055]); }
      if (isB && isB.parent) { const B = map(isB).box, s = B.getSize(new THREE.Vector3()), c = B.getCenter(new THREE.Vector3()), ax = s.x > s.y && s.x > s.z ? 'x' : s.y > s.z ? 'y' : 'z', wide = ['x', 'y', 'z'].filter(k => k !== ax).sort((i, j) => s[j] - s[i])[0]; for (const w of [-0.32, 0, 0.32]) { const a = c.clone(), e = c.clone(), l = w ? 0.36 : 0.47; a[ax] -= s[ax] * l; e[ax] += s[ax] * l; a[wide] += w * s[wide]; e[wide] += w * s[wide]; C.push(['board', isB.localToWorld(a), isB.localToWorld(e), 0.035]); } }
      for (const it of items) { if (!S.shown(it.o)) continue; if ((function mine(o) { for (; o; o = o.parent) if (o === isB || o === carriedObject) return true; return false; })(it.o)) continue;   /* (gathered before it was his) */ if (it.i >= 0 && it.o.getMatrixAt) { it.o.getMatrixAt(it.i, _was); if (Math.abs(_was.determinant()) < 1e-6) continue; }   /* (its place on the rack is empty: he has it) */ for (const [k, a, e, r] of C) { if (k === 'board' && /rack|stand/i.test(it.name) && 0) continue; const d = S.depth(it, a, e, r); if (d > 0.01) { let on = ''; if (d > 0.03) { let m = 0; for (let j = 0; j < 12; j++) { const u = a.clone().lerp(e, j / 12), w = a.clone().lerp(e, (j + 1) / 12), dd = S.depth(it, u, w, r); if (dd > m) { m = dd; on = laToShop(u.lerp(w, 0.5)); } } } note((it.name || 'a ' + it.geo.type) + (it.i >= 0 ? ' #' + it.i : ''), k, d / U * 100, [p.x - LA_ORIGIN.x, p.z - LA_ORIGIN.z].map(x => +x.toFixed(1)).join() + ' ' + (it.o.material.name || (it.o.material.color && it.o.material.color.getHexString())) + ' box ' + it.box.getSize(new THREE.Vector3()).toArray().map(x => x.toFixed(2)).join('x') + ' at ' + laToShop(it.box.getCenter(new THREE.Vector3())) + ' touched at ' + on); }; } }
    };
    // (after the frame is worked out, as it would be drawn)
    const up = renderWorld; renderWorld = function () { const r = up.apply(this, arguments); if (window.__on) { try { __check(); } catch (e) { if (!window.__bad) { window.__bad = String(e.stack); console.log('Error in the check', window.__bad); } } } return r; };
    // (the board while it lies on the sand or the water)
    const on = laBoardOnWater; laBoardOnWater = async function () { window.__lying = carriedObject; return on.apply(this, arguments); }; const set = setCarriedObject; setCarriedObject = function (o) { if (o) window.__lying = null; return set.apply(this, arguments); };
  });
  const part = E.PART || 'all'; if (E.TRACE) await page.evaluate(() => { window.__trace = true; });
  await page.evaluate(async ({ part, waves }) => { const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__done = 0; window.__on = true; const fin = p => p.then(() => { window.__done = 1; }, e => { window.__done = String(e.stack || e); }), z = laSheet(0, 1100).z, edge = laBeachEdge(z);
    const put = (x, y) => { Object.assign(indoorTrip.pos, { x: x + LA_ORIGIN.x, y, z: z + LA_ORIGIN.z }); laFace(Math.PI); };
    const hold = async () => { window.__on = false; await __frames(3); setCarriedObject(await laGarmentModel('surfboard', 0xf8fafc), 0); await __frames(150); window.__on = true; };
    window.__warp = true;
    if (part === 'all') return void fin((async () => { laJobLeft = () => 0; await laRentSurfboard(laWorld); })());
    if (part === 'water' || part === 'wade') { put(edge + 3, laGroundLocal(edge + 3, z)); await hold(); carriedObject.userData.underArm = true; await __frames(70); window.__warp = true; return void fin((async () => { state.moodTitle = 'Wading in with the board'; await laWadeOut(edge, z); const g = laBoardAfloat(); window.__lying = g.userData.board; if (part === 'water') await laSurfSession(g, waves); else { keloGroup.rotation.y += Math.PI; indoorTrip.rotY += Math.PI; g.position.set(2 * keloGroup.position.x - g.position.x, g.position.y, 2 * keloGroup.position.z - g.position.z); g.rotation.y += Math.PI; g.userData.go(); } state.moodTitle = 'Wading out with the board'; window.__lying = null; laBoardBeside(g.userData.board); await laWalkLocal([laWadeAt(edge - 3.3, z), { x: edge, z, y: LA_SEA_Y }]); carriedObject.userData.wade = null; await laWalkLocal([laWadeAt(edge + 3, z)]); })()); }
    if (part === 'lift') { put(edge + 24, laGroundLocal(edge + 24, z)); await hold(); window.__warp = true; return void fin((async () => { state.moodTitle = 'Laying it down'; const g = await laBoardOnWater(); state.moodTitle = 'Standing by it'; await laWait(400); state.moodTitle = 'Taking it up'; setCarriedObject(g.userData.board, 0, { lies: true }); await keloHandoffSettled(); await laWait(1200); })()); }
    if (part === 'sand') { put(edge + 24, laGroundLocal(edge + 24, z)); await hold(); window.__warp = true; return void fin((async () => { const tuck = async on => { carriedObject.userData.underArm = on; await laWait(KELO_ARM_CARRY.fade * 1000 + 100); }, go = (a, b) => laWalkLocal([...laSandWay(edge + a, edge + b, z), { x: edge + b, z, y: laGroundLocal(edge + b, z) }]); await tuck(true); state.moodTitle = 'Down the sand'; await go(24, 12); await tuck(false); await laWaxBoard(); await tuck(true); await go(12, 2); await tuck(false); await tuck(true); await go(2, 12); await tuck(false); await laShakeDry(); })()); }
    // rack: only the board out of its rack and back into it, twice (under a minute)
    if (part === 'rack') { const s = laWorld.shops.pacificSurf, P = (x, zz, y = LA_CURB + 0.05) => { const p = laShopToLocal(s, x, zz); return { x: p.x, z: p.z, y }; }; laShowRoomOf(s, true); for (let i = 0; i < 300 && !s.stock.ready; i++) await wait(50); const a = P(s.counter.x, s.counter.z); Object.assign(indoorTrip.pos, { x: a.x + LA_ORIGIN.x, y: a.y, z: a.z + LA_ORIGIN.z }); await __frames(20); window.__warp = true;
      return void fin((async () => { const slot = laGarmentSlotFor(s.stock, 'ps-rental', { x: 8, z: -21.8 }); console.log('slot', slot.x, slot.k, slot.taken); for (let i = 0; i < 2; i++) { state.moodTitle = 'Taking it, ' + (i + 1); await laSurfRackTake(s, slot, P, () => {}); carriedObject.userData.roomAbove = true; state.moodTitle = 'Giving it back, ' + (i + 1); await laWait(900); await laSurfRackGive(s, slot, P); await laWait(900); } })()); }
    // the shop: in by its door, the board off the rack, out, and in again and the board back
    const s = laWorld.shops.pacificSurf, d = laShopToLocal(s, s.door.x, s.door.z + 2.6); Object.assign(indoorTrip.pos, { x: d.x + LA_ORIGIN.x, y: LA_CURB, z: d.z + LA_ORIGIN.z }); laGoTo = async () => true; keloEveryFrame(() => { if (walletBalance() < 100 && !laLifeNow.errand) laLifeNow.errand = { id: 'station', resolve() {} }; });   // (paid, and out of the door he is asked for elsewhere: he brings it back)
    return void fin(laRentSurfboard(laWorld));
  }, { part, waves: +(E.WAVES || 1) });
  for (;;) { const s = await page.evaluate(async () => { await __frames(30); return window.__done; }); if (s) { if (s !== 1) console.log(s); break; } if (Date.now() - t0 > (E.MAX || 900) * 1000) { console.log('stopped after', E.MAX || 900, 's'); break; } }
  const out = await page.evaluate(() => [...__hits].map(([k, h]) => ({ k, ...h })).sort((a, b) => b.cm - a.cm));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out));
  if (E.TRACE) console.log((await page.evaluate(() => window.__tr || [])).filter(l => new RegExp(E.TRACE).test(l)).join('\n'));
  // what may touch the board, cm deep at the most
  const may = { hand: 2, foot: 2, trunk: 2, thigh: 2, shin: 2 };
  console.log(E.SKIN || 'classic', part, out.length, 'touches; over 1 cm:'); for (const h of out.filter(h => h.cm > 1).slice(0, +(E.TOP || 40))) console.log(`  ${h.cm.toFixed(1)} cm ${h.cm > (/in the board/.test(h.k) ? may[h.k.split(' | ')[1].replace(' in the board', '')] || 1 : 3) ? '!' : ' '} ${h.n}x ${h.k} (${h.at}) t ${h.t}`);
  console.log(await page.evaluate(() => `ribs ${keloLongRibs().toFixed(2)} cuff ${keloLongCuff().toFixed(3)} front ${keloLongFront().r.toFixed(2)}`)); console.log('page errors', errors.length, errors.slice(0, 2), 'real s', Math.round((Date.now() - t0) / 1000)); await browser.close(); process.exit(0);
})();
