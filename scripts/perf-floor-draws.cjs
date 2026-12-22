// Which objects cost their own draw at one seat on north floor 3, and why js/picturebatch.js did not join them.
//   SETTLING=1: also how the count settles after the woodshop is hidden and shown again.
//   node scripts/perf-floor-draws.cjs <siteDir> [high|fast] [seat 0-3]      (counts only: other work on the computer does not matter)
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, LEVEL = 'high', SEAT = '1'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 2000 });
  const r = await page.evaluate(async ([seat, settle0]) => { window.__settle = settle0;
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const wait = ms => new Promise(q => setTimeout(q, ms)), [x, z, yaw] = [[4, 18, Math.PI], [4, -17, 0], [4, 5, -Math.PI / 2], [4, 1, Math.PI / 2]][seat];
    shopVisitStart('f1'); await wait(1200); svTravel({ floor: 13, x: NORTH_BUILDING.x + 4, z: NORTH_BUILDING.z + 18, yaw: Math.PI }, 1500); await wait(5000);
    Object.assign(shopVisit, { x: NORTH_BUILDING.x + x, z: NORTH_BUILDING.z + z, yaw, pitch: 0.12, trans: null }); await wait(38000);
    Object.assign(shopVisit, { x: NORTH_BUILDING.x + x, z: NORTH_BUILDING.z + z, yaw, pitch: 0.12, trans: null }); await wait(1500);
    const owner = o => { let n = o, best = ''; for (; n && n !== scene; n = n.parent) if (n.userData && (n.userData.machineModel || n.userData.handTool)) best = best || n.userData.handTool || n.userData.machineModel; else if (n.name && !best && (!n.parent || n.parent === scene)) best = n.name; if (!best) { let q = o; const nm = []; for (; q && q !== scene; q = q.parent) nm.push(q.name || q.type[0] + (q.children.length || '')); best = '?' + nm.reverse().slice(0, 4).join('/') + ':' + (o.geometry ? o.geometry.type.slice(0, 5) : ''); } return best; };
    const seen = new Map(), R = renderer.renderBufferDirect; let on = false;
    renderer.renderBufferDirect = function (cam, sc, g, m, o, gr) { if (on) { const k = (cam === camera ? 'picture ' : 'shadow ') + owner(o); seen.set(k, (seen.get(k) || 0) + 1); } return R.apply(this, arguments); };
    const an = animateDiorama; let want = false, got = null, n = 0; window.__draw = () => { n++; };
    animateDiorama = function (...a) { on = want; n = 0; try { return an.apply(this, a); } finally { window.__n = n; if (on) { on = want = false; got(); } } };
    await new Promise(q => { got = q; want = true; });
    // how the draws settle after the woodshop is hidden and shown again (B, A), as perf-floor-ab.cjs does
    const wood = northMachinesOn(3).filter(d => d.kind === 'wood').map(d => wnModels[d.key]).filter(Boolean).concat(wnWood.ducts || []), settle = {};
    const series = async k => { settle[k] = []; for (let i = 0; i < 5; i++) { await wait(4000); settle[k].push(window.__n); } };
    settle.start = window.__n; const cull = wnDeckCull, view = wnWoodshopView;
    if (window.__settle) { wnDeckCull = () => {}; wnWoodshopView = () => {}; wood.forEach(m => { m.visible = false; }); await series('B'); wood.forEach(m => { m.visible = true; }); wnDeckCull = cull; wnWoodshopView = view; await series('A');
      seen.clear(); await new Promise(q => { got = q; want = true; }); settle.more = [...seen].filter(([k]) => wood.some(m => k.endsWith(' ' + m.userData.machineModel)) || /wood|clamp|plane|saw|chisel|block|rule|lumber|\?/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 30).map(v => v.join(' '));
      settle.chunks = [...chunkMap.values()].filter(c => pictureBatchActive(c) && !c.box.isEmpty()).map(c => { let out = 0; const t = performance.now(); c.entries.forEach(e => e.obj.traverseVisible(o => { if (!(o.layers.picturePart && o.layers.picturePart.on) && pictureBatchCan(o, c, t)) out++; })); return [out, c.pictureOut, c.pictureJoined ? c.pictureJoined.reduce((n, b) => n + b.shown, 0) : 0]; });
      settle.shadow = shadowBatch.live ? shadowBatch.live.size : null; }
    const now = performance.now(), chunks = [];
    chunkMap.forEach(c => { if (!pictureBatchActive(c) || c.box.isEmpty()) return; let verts = 0, can = 0, single = 0, over = 0; const big = {};
      c.entries.forEach(e => e.obj.traverseVisible(o => { if (!o.isMesh) return; if (o.layers.picturePart && o.layers.picturePart.on) can++; else if (pictureBatchCan(o, c, now)) single++; if (!pictureBatchCan(o, c, now)) return; const n = o.geometry.attributes.position.count; if (verts + n > PICTURE_BATCH.MAX_VERTS) over++; verts += n; const k = owner(o); big[k] = (big[k] || 0) + n; }));
      if (verts > 20000 || single > 20) chunks.push({ verts, joined: can, notJoined: single, overCap: over, big: Object.entries(big).sort((a, b) => b[1] - a[1]).slice(0, 8).map(v => v.join(' ')).join(', ') }); });
    return { settle, draws: [...seen].sort((a, b) => b[1] - a[1]).slice(0, 25), total: [...seen.values()].reduce((a, b) => a + b, 0), chunks };
  }, [+SEAT, process.env.SETTLING === '1']);
  console.log('settling, one reading each 4 s', JSON.stringify(r.settle)); console.log('draws in one frame', r.total, r.draws.map(d => d.join(' ')).join(' | ')); r.chunks.forEach(c => console.log(JSON.stringify(c))); console.log('errors', errors.length);
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
