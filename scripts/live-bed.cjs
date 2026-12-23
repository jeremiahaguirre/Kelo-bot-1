// Into his bed and out of it (BUG-281), on the even clock of scripts/solid-check.cjs: goToSleep in the built game, from the middle of his house.
//   SITE=<_site> node scripts/live-bed.cjs <out dir> [no: numbers only]
// Every frame: how far his hips, shoulders, knees and heels are over the mattress once they are above it, how deep a leg goes into the mattress or the
// frame, how fast hips, head, hands and feet go; a picture every 0.4 s from the bed's free side and its foot (one sheet each way).
const fs = require('fs'), path = require('path'), { run, CLOCK } = require('./pop-check.cjs'), PARTS = require('./solid-parts.cjs'), { serve } = require('./perf-lib.cjs'), { chromium } = require('playwright');
const [, , OUT = '/tmp/bed', PICS = ''] = process.argv;
const play = async ({ step, own, wait, S }) => {
  const B = { x: HOUSE.x - 2.1, w: 0.87, z0: HOUSE.z - HOUSE.d / 2 + 0.25, z1: HOUSE.z + 0.28, top: HOUSE.floorY + 0.64 }, V = () => new THREE.Vector3(), L = window.__bed = { rows: [], pics: [], worst: {} };
  const at = (o, y = 0) => o.localToWorld(V().set(0, y, 0)); let last = null, phase = '', shot = 0;
  const cam = new THREE.PerspectiveCamera(40, 1.5, 0.05, 200);
  const pic = name => { if (!window.__pics) return; window.__draw = true; const hid = []; try { 
    // (a renderer of its own: the game's is told to draw nothing by the even clock's checker)
    if (!L.R) { L.R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); L.R.setSize(480, 320, false); L.R.toneMapping = renderer.toneMapping; L.R.toneMappingExposure = renderer.toneMappingExposure; const f = new THREE.PointLight(0xffffff, 14); f.position.set(B.x + 2.2, B.top + 2.4, B.z1 + 0.6); scene.add(f); } for (const [i, e] of [[0, [B.x + 3.6, B.top + 1.3, B.z0 + 1.9]], [1, [B.x + 2.6, B.top + 1.5, B.z1 + 2.6]]]) { cam.position.set(...e); cam.lookAt(B.x + 0.4, B.top + 0.25, (B.z0 + B.z1) / 2); cam.updateMatrixWorld(); L.R.render(scene, cam);
      const c = document.createElement('canvas'); c.width = 480; c.height = 320; c.getContext('2d').drawImage(L.R.domElement, 0, 0); L.pics.push([name + ' ' + 'ab'[i], c.toDataURL('image/jpeg', 0.8)]); } } finally { window.__draw = false; } };
  const f0 = S.frame; S.frame = q => { f0(q); keloGroup.updateMatrixWorld(true); const c = keloClip.cur, name = c && c.clip && c.clip.name; if (!name || !/lieDown|wake|bedIn|bedOut/.test(name)) { last = null; phase = ''; return; }
    if (phase !== name) { phase = name; shot = 0; } const t = c.t, p = { hips: at(keloGroup, KELO_LEG_Y), head: at(keloHead), chest: at(keloGroup, KELO_SHOULDER.y), lKnee: at(keloLeftKnee), rKnee: at(keloRightKnee), lFoot: at(keloLeftFoot), rFoot: at(keloRightFoot), lHand: at(keloLeftHand), rHand: at(keloRightHand) };
    const over = q => Math.abs(q.x - B.x) < B.w && q.z > B.z0 && q.z < B.z1, note = (k, v) => { const w = L.worst[name + ' ' + k]; if (!w || v > w[0]) L.worst[name + ' ' + k] = [+v.toFixed(1), +t.toFixed(2)]; }, cm = u => u / 1.6 * 100;
    for (const [a, b] of [['hips', 'lKnee'], ['hips', 'rKnee'], ['lKnee', 'lFoot'], ['rKnee', 'rFoot']]) for (let i = 1; i < 10; i++) { const m = p[a].clone().lerp(p[b], i / 10); if (over(m) && m.y > HOUSE.floorY) note((/Foot/.test(b) ? 'shin' : 'thigh') + ' line under the top of the mattress, cm', cm(B.top - m.y)); }
    if (over(p.hips)) note('hips over the mattress, cm', cm(p.hips.y - B.top)); if (over(p.hips) && over(p.chest)) note('lowest of hips and chest over the mattress, cm', cm(Math.min(p.hips.y, p.chest.y) - B.top));
    if (last) for (const k in p) note(k + ' in a frame, cm', cm(p[k].distanceTo(last[k]))); last = p;
    if (t >= shot) { shot += 0.4; L.rows.push([name, t, cm(p.hips.y - B.top), over(p.hips) ? 1 : 0, cm(p.lFoot.y - B.top), over(p.lFoot) ? 1 : 0].map(v => typeof v === 'number' ? +v.toFixed(1) : v)); pic(name + ' ' + t.toFixed(1)); } };
  applySkyForHour(12.5, 200); state.botPos = { x: HOUSE.x + 1.2, z: HOUSE.z + 1.2 }; state.targetPos = { ...state.botPos }; const G = jobWorkRec; jobWorkRec = k => { const r = G(k); return r; }; const F = jobWorkFrac; let up = false; jobWorkFrac = r => up ? 1 : F(r);
  await wait(3000); await step('asleep and up', () => own(async () => { setTimeout(() => { up = true; }, 45000); const r = await goToSleep(); await wait(9000); return JSON.stringify([r, state.botPos.x - HOUSE.x, state.botPos.z - HOUSE.z, keloGroup.position.y]); }), 200000);
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); PARTS.bed = { play, extra: true, game: 260 };
  const srv = await serve(path.resolve(process.env.SITE || path.join(__dirname, '..', '_site'))), b = await chromium.launch(); let got = null;
  const with_ = { newContext: async o => { const c = await b.newContext(o); await c.addInitScript(p => { window.__pics = p; window.__draw = false; const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'texSubImage2D', 'texImage2D', 'generateMipmap']) { const f = pr[m], no = () => {}, d = /^draw/.test(m); Object.defineProperty(pr, m, { get() { return !p || (d && !window.__draw) ? no : f; }, set() {} }); } }, PICS !== 'no'); const close = c.close.bind(c); c.close = async () => { got = await c.pages()[0].evaluate(() => ({ ...window.__bed, R: 0 })); return close(); }; return c; } };
  const r = await run(with_, `http://127.0.0.1:${srv.address().port}`, 'bed'); console.log(r.log.map(l => l.s + ' s ' + l.end).join('; '), 'page errors', r.errors.length, r.errors[0] || '', r.fail || '');
  Object.entries(got.worst).forEach(([k, v]) => console.log(`${k}: ${v[0]} at ${v[1]} s`)); if (process.env.ROWS) got.rows.forEach(q => console.log(q.join(' ')));
  if (got.pics.length) { const p = await b.newPage({ viewport: { width: 1440, height: 1000 } }); for (const [f, re] of [['in', /^(lieDown|bedIn)/], ['out', /^(wake|bedOut)/]]) { await p.setContent('<body style="margin:0;font:14px sans-serif;display:grid;grid-template-columns:repeat(6,1fr);gap:3px">' + got.pics.filter(q => re.test(q[0])).map(q => `<div>${q[0]}<br><img src="${q[1]}" style="width:100%"></div>`).join('')); await p.screenshot({ path: path.join(OUT, f + '.jpg'), type: 'jpeg', quality: 80, fullPage: true }); } }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
