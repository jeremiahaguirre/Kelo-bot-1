// How wide his trunk (wings, tail and all, his arms and head left out) is beside a board under his arm: per stretch along it, the furthest out his right side reaches over a while of walking
//   TIGHT=1 (his wings folded) SKIN=ember node scripts/la-surf-girth.cjs <siteDir>
const path = require('path'), { serve, boot } = require('./perf-lib.cjs'), E = process.env;
(async () => {
  const srv = await serve(path.resolve(process.argv[2] || '_site')), { browser, page } = await boot(srv, { level: 'fast', width: 320, height: 240, settle: 300, nodraw: true, clock: true, seed: 5 });
  console.log(E.SKIN, await page.evaluate(async ([skin, E_TIGHT]) => {
    window.__warp = true; decideNextAction = async () => {}; if (skin) { equipKeloSkinLook(skin); for (const t = __realNow(); __realNow() - t < 3000;) { await __frames(1); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }
    if (E_TIGHT) { skinIndoors = () => true; await __frames(90); } const out = {}, elbow = {}, v = new THREE.Vector3(), fx = skinEffectParts(), not = new Set([keloLeftArm, keloRightArm, keloHead, keloLeftLeg, keloRightLeg]);
    for (let k = 0; k < 40; k++) { await __frames(9); keloGroup.updateMatrixWorld(true); const inv = keloGroup.matrixWorld.clone().invert(), top = keloRightArm.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).y;
      const go = (o, name) => { if (!o.visible || fx.has(o) || not.has(o)) return; const P = o.isMesh && o.geometry.attributes.position; if (P) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (v.y > top - 1.25 && v.y < top - 0.2) { const b = Math.floor(v.z / 0.25) * 0.25; if (!(out[b] && out[b][0] >= v.x)) out[b] = [+v.x.toFixed(3), +(v.y - top).toFixed(2), (o.name || o.material.name) + '<' + (o.parent.name || '')]; } } for (const c of o.children) go(c); };
      go(keloBody); }
    const inv = keloRightElbow.matrixWorld.clone().invert(), arm = o => { if (o === keloRightHand || !o.visible || fx.has(o)) return; const P = o.isMesh && o.geometry.attributes.position; if (P) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const b = Math.floor(v.y / 0.05) * 0.05; elbow[b.toFixed(2)] = Math.max(elbow[b.toFixed(2)] || 0, +Math.hypot(v.x, v.z).toFixed(3)); } for (const c of o.children) arm(c); }; arm(keloRightElbow);
    return Object.keys(out).sort((a, b) => a - b).map(k => k + ': ' + out[k].join(' ')).join('\n') + '\nforearm: ' + Object.keys(elbow).sort((a, b) => a - b).map(k => k + ':' + elbow[k]).join(' ');
  }, [E.SKIN || '', Boolean(E.TIGHT)])); await browser.close(); process.exit(0);
})();
