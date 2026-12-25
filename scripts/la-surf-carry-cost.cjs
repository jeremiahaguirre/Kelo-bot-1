// What carrying the surfboard along LA's sand costs, builds against each other, nothing else running: he walks the same stretch without anything and with the board under his
// arm; for each frame the scripts' time and the time of the whole picture (software GL: compare, do not read as a player's). Quickest quarter of the frames, ms
//   node scripts/la-surf-carry-cost.cjs <fast|balanced|high> <siteDir> [siteDir..]
const path = require('path'), { serve, boot } = require('./perf-lib.cjs'), [LEVEL, ...SITES] = process.argv.slice(2);
(async () => {
  for (const site of SITES) {
    const { browser, page, errors } = await boot(await serve(path.resolve(site)), { level: LEVEL, width: 640, height: 360, settle: 300, nodraw: true, clock: true, seed: 5 });
    page.on('console', m => { if (/^cost/.test(m.text()) && process.env.SAY) console.log(m.text()); });
    const r = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
      for (let i = 0; i < 1500 && !(laWorld && indoorTrip.pos); i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
      const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 14, isNight: false, season: 'Summer', dayOfYear: 200 }; };
      if (typeof laSurfDay === 'function') laSurfDay = () => 2.3; if (carriedObject) setCarriedObject(null, 0, { stow: true });
      console.log('cost: in LA'); state.cameraMode = 'follow'; await wait(1500); console.log('cost: waited');
      const z = laSheet(0, 1100).z, e = laBeachEdge(z), put = x => { Object.assign(indoorTrip.pos, { x: x + LA_ORIGIN.x, y: laGroundLocal(x, z), z: z + LA_ORIGIN.z }); }, gl = renderer.getContext(), px = new Uint8Array(4), out = {};
      const RW = renderWorld; let all = [], draw = 0; renderWorld = function () { const t = __realNow(), v = RW.apply(this, arguments); if (!window.__nodraw) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } draw = __realNow() - t; return v; };
      const q = v => { v.sort((a, b) => a - b); const n = Math.ceil(v.length / 4); return +(v.slice(0, n).reduce((a, b) => a + b, 0) / n).toFixed(3); };
      for (const turn of [0, 1]) for (const what of ['nothing', 'board']) {
        put(e + 24); if (what === 'board' && !carriedObject) { setCarriedObject(await laGarmentModel('surfboard', 0xf8fafc), 0); carriedObject.userData.underArm = true; } if (what === 'nothing' && carriedObject) setCarriedObject(null, 0, { stow: true });
        await __frames(90); console.log('cost: ' + what); put(e + 24); let done = false; laWalkLocal([{ x: e + 14, z, y: laGroundLocal(e + 14, z) }]).then(() => { done = true; }); await __frames(20);
        const scripts = [], pics = []; for (let i = 0; i < 150 && !done; i++) { window.__nodraw = i % 5 !== 0; const t = __realNow(); await __frames(1); const ms = __realNow() - t; (window.__nodraw ? scripts : pics).push(window.__nodraw ? ms : draw); } window.__nodraw = true; console.log('cost: measured ' + pics.length);
        const o = out[what] = out[what] || { scripts: [], pics: [] }; o.scripts.push(...scripts); o.pics.push(...pics);
        for (let i = 0; i < 60 && !done; i++) await __frames(5);
      }
      return Object.fromEntries(Object.entries(out).map(([k, o]) => [k, { frameUndrawn: q(o.scripts), picture: q(o.pics), n: o.pics.length }]));
    });
    console.log(LEVEL, path.basename(path.dirname(path.resolve(site))) + '/' + path.basename(site), JSON.stringify(r), 'page errors', errors.length); await browser.close();
  }
  process.exit(0);
})();
