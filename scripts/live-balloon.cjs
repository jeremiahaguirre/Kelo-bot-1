// Live proof, the hot-air balloon (Blender balloon.glb: marks stand, step_1, grab_1, blast_grip, vent_grip): adult Kelo
// gets in, flies a short hop and gets out in the built game (_site/, cache off, free will paused). Every frame:
// his root, palms and ankles; per phase (getting in, flying, getting out) the biggest one-frame move of each (a snap
// is a move over 3x its neighbours and over 6 cm), and while flying the palms' gap to the blast-valve and vent grips,
// his soles' height over the basket floor (mark_stand) and his root's distance across from it.
//   npm run build:site && node scripts/live-balloon.cjs [runs]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '_site'), PORT = 8939, RUNS = +(process.argv[2] || 1);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  for (let run = 0; run < RUNS; run++) {
    const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 240, height: 160 } });
    const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${PORT}/?keloadult=1`, { waitUntil: 'load' }); await p.waitForTimeout(15000);
    if (process.env.NEAR) await p.evaluate(n => { window.NEAR = n; }, +process.env.NEAR);
    // (WIND=calm|breeze|windy|gale: the wind held at that level (js/wind.js windOverride, as Try it sets it); a setup aid,
    // so a wind crash (js/wind.js) does not end the flight and the climb out is the ordinary one)
    if (process.env.WIND) await p.evaluate(k => { windOverride = k; }, process.env.WIND);
    if (process.env.DUMP) await p.evaluate(d => { window.DUMP = d.split(',').map(r => { const o = /^out\+/.test(r); return [...r.replace(/^out\+/, '').split('-').map(Number), o]; }); }, process.env.DUMP);
    const out = await p.evaluate(async () => {
      decideNextAction = async () => {}; scheduleReturnHome = () => {};
      // (his discoveries too: the probe drives without isBusy, so "I wonder what's over by..." took over the flight)
      if (typeof noticeNewPlaces === 'function') noticeNewPlaces = async () => {};
      // (render replaced by a matrix update, as scripts/live-cabs.cjs does: drawn, the headless page ran 3-8 fps)
      renderer.render = () => { scene.updateMatrixWorld(); };
      for (let i = 0; i < 200 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
      const v = registerVehicle('Hot Air Balloon'); if (!v) return { err: 'no balloon type' };
      v.fuel = 100;
      // (NEAR=<m>: he starts that far from its boarding spot, so the 120 m walk over (it timed out live, "I can't get
      // over to the Hot Air Balloon") is not part of the run; a setup aid, the climb itself is his own)
      if (window.NEAR) { const bs = boardingSpot(v), a = Math.atan2(bs.z - v.z, bs.x - v.x); state.botPos = { x: bs.x + Math.cos(a) * window.NEAR * 1.6, z: bs.z + Math.sin(a) * window.NEAR * 1.6 }; keloGroup.position.x = state.botPos.x; keloGroup.position.z = state.botPos.z; await new Promise(r => setTimeout(r, 1500)); }
      let wrap = null;
      for (let i = 0; i < 600 && !wrap; i++) { const m = vehicleMeshes[v.id]; if (m) m.traverse(o => { if (!wrap && o.userData && o.userData.anchors && o.userData.anchors.stand) wrap = o; }); if (!wrap) await new Promise(r => setTimeout(r, 100)); }
      if (!wrap) return { err: 'no balloon GLB marks' };
      const U = 1.6, W = o => o.getWorldPosition(new THREE.Vector3()), A = wrap.userData.anchors, at = n => A[n] ? wrap.localToWorld(A[n].clone()) : null;
      const palm = (h, e) => { const w = W(h); return w.add(w.clone().sub(W(e)).normalize().multiplyScalar(KELO_PALM)); };
      const F = []; let prevT = 0;
      const tick = ts => { if (!window.BREC) return; requestAnimationFrame(tick);
        const cur = keloClip.cur, ph = cur && cur.A.name === 'drive' ? cur.phase : (state.riding === v.id ? 'ride' : null);
        if (!ph) return; scene.updateMatrixWorld();
        const st = at('stand'), f = { ph, dt: prevT ? ts - prevT : 0, root: keloGroup.position.clone(), l: palm(keloLeftHand, keloLeftElbow), r: palm(keloRightHand, keloRightElbow), fl: W(keloLeftFoot), fr: W(keloRightFoot),
          // (for DUMP: the climb's progress, the pedal and leg IK weights, the vehicle's position)
          u: (() => { const m = vehicleMeshes[v.id], C = m && keloCabOf(m); return C ? C.climbU : null; })(), pw: keloIK.pedalW, lw: keloIK.legW, has: keloIK.pedalHas,
          vp: vehicleMeshes[v.id] ? vehicleMeshes[v.id].position.clone() : null, t: cur ? cur.t : null, ou: keloCab.out ? +(keloCab.out.u || 0).toFixed(3) : null,
          // (who holds his hands: the reach function, the handoff, walking, the clip)
          rf: (keloReach.fn ? keloReach.fn.name || 'anon' : '-') + '/' + (state.isWalking ? 'walk' : '') + (typeof keloHandoffReach === 'function' && keloHandoffReach() ? 'ho' : '') + '/' + (keloClip.cur ? keloClip.cur.A.name + ':' + keloClip.cur.phase : '-') };
        prevT = ts;
        if (ph === 'loop' || ph === 'ride') { const bg = at('blast_grip'), vg = at('vent_grip');
          f.grip = [bg ? Math.min(f.l.distanceTo(bg), f.r.distanceTo(bg)) : null, vg ? Math.min(f.l.distanceTo(vg), f.r.distanceTo(vg)) : null];
          f.sole = st ? Math.min(f.fl.y, f.fr.y) - KELO_IK.ankle - st.y : null; f.across = st ? Math.hypot(f.root.x - st.x, f.root.z - st.z) : null; }
        F.push(f); };
      window.BREC = true; requestAnimationFrame(tick);
      let dr; try { dr = await driveVehicle(v, { x: v.x + 20, z: v.z + 4 }, 'live check'); } catch (e) { dr = 'throw ' + e; }
      // (until the climb out is over: it takes 5.4 s, js/kelo-cab.js KELO_BASKET.outDur)
      for (let i = 0; i < 120 && keloClip.cur && keloClip.cur.A.name === 'drive'; i++) await new Promise(r => setTimeout(r, 100));
      await new Promise(r => setTimeout(r, 500)); window.BREC = false;
      const cm = x => +(x / U * 100).toFixed(1), res = { dr: String(dr), wind: windNow().key, why: String(state.lastDriveFail || '') + ' | ' + String(state.speechBubble || '') + ' | at ' + state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1) + ' balloon ' + v.x.toFixed(1) + ',' + v.z.toFixed(1), n: F.length, phases: {}, snaps: [] };
      const mv = (i, k) => F[i][k].distanceTo(F[i - 1][k]);
      for (let i = 1; i < F.length; i++) for (const k of ['root', 'l', 'r', 'fl', 'fr']) {
        const d = mv(i, k), P = res.phases[F[i].ph] || (res.phases[F[i].ph] = { n: 0 }); P.n += k === 'root' ? 1 : 0;
        if (!P[k] || d > P[k][0]) P[k] = [d, i, F[i].dt.toFixed(0)];
        const nb = Math.max(...[i - 2, i - 1, i + 1, i + 2].filter(j => j >= 1 && j < F.length).map(j => mv(j, k)));
        if (d > 6 / 100 * U && d > 3 * nb) res.snaps.push(F[i].ph + ' ' + k + '@' + i + ' ' + cm(d) + ' (next ' + cm(nb) + ')');
      }
      for (const P of Object.values(res.phases)) for (const k of ['root', 'l', 'r', 'fl', 'fr']) if (P[k]) P[k] = cm(P[k][0]) + '@' + P[k][1] + '/' + P[k][2] + 'ms';
      const fly = F.filter(f => f.grip), med = a => { const s = a.filter(x => x !== null).sort((x, y) => x - y); return s.length ? cm(s[s.length >> 1]) + '/' + cm(s[s.length - 1]) : '-'; };
      res.fly = { n: fly.length, blast: med(fly.map(f => f.grip[0])), vent: med(fly.map(f => f.grip[1])), sole: med(fly.map(f => f.sole)), soleMin: fly.length ? cm(Math.min(...fly.map(f => f.sole))) : '-', across: med(fly.map(f => f.across)) };
      // (DUMP=from-to[,from-to]: those frames, cm, for a snap's cause)
      // ('out+a-b': counted from the first frame of the climb out)
      const out0 = F.findIndex(f => f.ph === 'out');
      if (window.DUMP) res.dump = window.DUMP.map(([a, b, o]) => o ? [a + out0, b + out0] : [a, b]).flatMap(([a, b]) => F.slice(a, b).map((f, k) => { const i = a + k, p = F[i - 1]; const r = x => x ? [x.x, x.y, x.z].map(c => +(c / U * 100).toFixed(1)) : null;
        return [i, f.ph, f.u === null ? null : +f.u.toFixed(3), f.t === null ? null : +f.t.toFixed(2), +f.pw.toFixed(2), +f.lw.toFixed(2), f.has, 'root', r(f.root), 'fl', r(f.fl), 'fr', r(f.fr), 'veh', r(f.vp), 'l', r(f.l), 'r', r(f.r), p ? cm(f.fl.distanceTo(p.fl)) : null, p ? cm(f.l.distanceTo(p.l)) : null, Math.round(f.dt), f.ou === undefined ? null : f.ou]; }));
      // (each change of who holds his hands during the climb out, with the hand moves that frame)
      res.owners = F.map((f, i) => [i, f]).filter(([i, f]) => i > 0 && f.ph === 'out' && f.rf !== F[i - 1].rf).map(([i, f]) => i + ' ' + (f.ou || 0) + ' ' + f.rf + ' l' + cm(mv(i, 'l')) + ' r' + cm(mv(i, 'r'))).slice(0, 30);
      // (around each snap getting in or out: who held his hands, the climb's progress, each hand's move, cm)
      res.around = res.snaps.filter(x => !/^loop/.test(x)).slice(0, 4).map(x => { const i = +x.split('@')[1].split(' ')[0];
        return F.slice(Math.max(1, i - 3), i + 4).map((f, k) => { const j = Math.max(1, i - 3) + k; return j + ' u' + (f.ou ?? f.u ?? '-') + ' ' + f.rf + ' l' + cm(mv(j, 'l')) + ' r' + cm(mv(j, 'r')) + ' root' + cm(mv(j, 'root')) + ' ' + Math.round(f.dt) + 'ms'; }); });
      res.order = F.reduce((a, f) => (a[a.length - 1] !== f.ph && a.push(f.ph), a), []).join('>');
      return res;
    });
    if (out.dump) { out.dump.forEach(r => console.log('  ' + JSON.stringify(r))); delete out.dump; }
    console.log('run ' + (run + 1) + ' ' + JSON.stringify(out));
    console.log('page errors ' + errs.length + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    await b.close();
  }
  server.close();
});
