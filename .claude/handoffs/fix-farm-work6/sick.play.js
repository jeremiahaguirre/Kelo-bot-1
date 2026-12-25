const say2 = s => console.log('~' + (performance.now() / 1000).toFixed(0) + ' ' + s); F.stock.vetkit = 50; state.health = state.fullness = 100;
{ const c = farm2NewAnimal('beef'); c.calf = true; c.kg = 45; c.dam = X.herd[4].id; X.herd.push(c); } farm2Place3D(); await wait(4000);
{ const jk = jobKnown; jobKnown = k => k === 'farming' || jk(k); } X.bunk = 900;
const P = h => h.localToWorld(new THREE.Vector3(0, -KELO_PALM, 0)); let worst = 0, rest = [];
keloEveryFrame(() => { const t = keloReachTargets(); if (!t || !t.l || !window.__on) return; for (const k of ['l', 'r']) rest.push(Math.min(P(keloLeftHand).distanceTo(t[k]), P(keloRightHand).distanceTo(t[k])) / 1.6 * 100); });
const list = [X.herd[0], X.herd[4], X.herd[X.herd.length - 1]];
for (const a of list) { a.sick = 'lameness'; const s = farm2Sprite(a.id); rest = []; window.__on = true;
  await step('treat ' + a.kind + (a.calf ? ' calf' : ''), () => own(() => farm2Locked(async () => { const t0 = Date.now(), at0 = s.area + ' ' + s.x.toFixed(1) + ',' + s.z.toFixed(1); let far = 0; const r = await farm2Treat(a); rest.sort((x, y) => x - y); const m = JSON.stringify(r) + ' ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s, she ' + at0 + ' > ' + s.x.toFixed(1) + ',' + s.z.toFixed(1) + ' he ' + state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1) + ' palms to flank cm median ' + (rest[rest.length >> 1] || -1).toFixed(1) + ' most ' + (rest[rest.length - 1] || -1).toFixed(1); say2(m); return m; })), 900000); }
