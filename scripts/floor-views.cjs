// Pictures of every floor and ground from standing height (1.68 m), the same spots on every build (before/after).
//   npm run build:site && node scripts/floor-views.cjs <siteDir> <outDir> [level] [valley|la] [hour] [names,or,all]
// Writes <name>.jpg each and sheet-N.jpg contact sheets (needs ImageMagick for those). WET=1: rain-wet ground. SEASON=Winter: snow. W, H: size.
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, LEVEL = 'high', WHERE = 'valley', HOUR = '12.5', NAMES = 'all'] = process.argv.slice(2);
// name: [x, z, look x, look z, floor height ('g' the ground there), eye height in metres if not standing]
const VALLEY = {
  in_cafe: [-19, 6.6, -19, 0.2, 0.3], in_cyber: [-1.8, 8, -1.8, 1.4, 0.3], in_post_office: [11.1, 8, 11.1, 1, 0.3],
  house: [-7.2, -12.9, -11.5, -16.6, 0.7], porch: [-9.5, -8.4, -9.5, -12, 'g'], storehouse: [9.6, -12.9, 9.6, -17.5, 0.12], museum: [-23, -13.2, -23, -17, 0.4], cafe: [-19, 2.9, -19, -2, 0.1], netnode: [-1.8, 4.2, -1.8, -0.5, 0.1], postoffice: [11.1, 4.2, 11.1, -0.5, 0.1],
  workshop1: [57, -3, 50, -10, 0.17], workshop2: [58, -2, 50, -10, 5.45], workshop3: [58, -2, 50, -10, 13.05], wing: [40, -10, 30, -20, 0.17],
  north1: [46, -40, 34, -52, 0.17], north2: [46, -40, 34, -52, 7.25], north3: [46, -40, 34, -52, 13.65], north4: [46, -40, 34, -52, 20.05], northbay: [44, -76, 38, -84, 0.17],
  hangar: [50, -116, 38, -128, 0.12], garagehall: [98, -118, 88, -128, 0.12], northyard: [66, -108, 58, -120, 'g'], roadjoin: [60, -104, 66, -92, 'g'],
  townyard: [0, 11, -6, 4, 'g'], townpath: [-6, 8.5, -10, 0, 'g'], helipad: [6, -4, -2, -13, 'g'], footpath: [2, -6, 8, -11, 'g'], campusyard: [70, -20, 60, -14, 'g'], northpatch: [62, -80, 52, -92, 'g'],
  eastroad: [86, -40, 84, -56, 'g'], roadlong: [120, -57, 146, -57.5, 'g'], roadabove: [100, -60, 112, -70, 'g', 14], groundabove: [-6, 12, -6, -4, 'g', 22], runway: [10, -180, 10, -200, 'g'], plantyard: [180, -40, 196, -30, 'g'], fueldepot: [2, -130, -6, -140, 0.4],
  meadow: [-60, -60, -70, -72, 'g'], forest: [-120, -90, -130, -100, 'g'], quarry: [-215, -190, -230, -205, 'g'], lakeshore: [-20, 34, -26, 44, 'g'], garden: [-7, 5, -11.5, 1, 'g'], campfire: [-29, -9, -34, -13, 'g'], farm: [-150, -40, -160, -52, 'g'],
  dock: [10.5, 9.5, 10.5, 17, 0.55], boathouse: [-62, 17, -62, 10, 0.5], railstation: [104, -80, 104, -94, 'g'], minepit: [-40, -4, -48, 1, 'g'], hills: [-100, -200, -120, -220, 'g']
};
const LA = {
  street: [73, 40, 73, 20, 0.05], crossing: [70, 62, 84, 74, 0.05], pavement: [100, -186, 112, -190, 0.12], boulevard: [40, -176, 60, -180, 0.05], hollywood: [-88, -186, -78, -192, 0.12], walkabove: [40, -170, 60, -186, 0.05, 14],
  downtown: [165, 10, 172, -4, 0.12], plaza: [150, -24, 160, -34, 0.12], bankpave: [110, 166, 104, 158, 0.12], parklawn: [-40, 215, -54, 230, 0.05], parkpath: [-54, 214, -54, 232, 0.05], parkdirt: [-110, 232, -118, 226, 0.05], studiolot: [-41, -30, -34, -44, 0.05], studiosouth: [-60, 90, -50, 98, 0.05], stage: [-39, 126, -36, 142, 0.05], backlot: [-90, -51, -100, -58, 0.05],
  carlot: [170, 262, 180, 272, 0.05], beachparking: [-230, 240, -226, 256, 0.05], promenade: [-255, 100, -258, 122, 0.12], boards: [-278, 60, -278, 80, 0.1], bikepath: [-274, 60, -276, 76, 0.05], beach: [-300, 90, -314, 100, 0.05], shore: [-352, 100, -366, 108, 'g'], pier: [-330, -26, -345, -24, 1.7], pierend: [-410, -82, -425, -84, 1.7], groin: [-390, 306, -404, 306, 1.7],
  hallfloor: [290, 128, 300, 134, 0.5], platform: [340, 160, 344, 176, 0.9], tracks: [346, 150, 348, 170, 0], stationfront: [276, 120, 284, 128, 0.12],
  sunsetthreads: [-88, -202, -90, -214, 0.15], brightbyte: [3, -202, 1, -214, 0.15], casaluz: [94, -202, 92, -214, 0.15], starlane: [191, -202, 189, -214, 0.15], motors: [185, 218, 190, 228, 0.15], motorsback: [174, 244, 180, 252, 0.15],
  arcade: [-223, -76, -226, -88, 0.15], pacificsurf: [-230, 77, -222, 77, 0.15], icecream: [-230, 99.7, -222, 99.7, 0.15], beachgear: [-230, 122.3, -222, 122.3, 0.15], bikerental: [-230, 145, -222, 145, 0.15], casting: [-80, 13, -82, 3, 0.15], costume: [27, 13, 26, 5, 0.15],
  officelobby: [152, 85, 152, 73, 0.3], bank: [110, 146, 108, 138, 0.15], cafe: [216, 155, 224, 156, 0.4], towerlobby: [138, -83, 146, -88, 0.2], skylounge: [138, -82, 136, -92, 65.6], penthouse: [222, -92, 220, -102, 57.7], pentterrace: [222, -88, 226, -80, 57.7], skydeck: [138, -80, 134, -74, 65.6], hills: [60, -262, 66, -282, 'g']
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE_DIR)), la = WHERE === 'la', V = la ? LA : VALLEY;
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 3000, width: Number(process.env.W || 640), height: Number(process.env.H || 400), seed: 7 });
  if (la) { await page.evaluate(async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter(); }); await page.waitForTimeout(9000); }
  await page.evaluate(() => { window.__rw = renderWorld; renderWorld = () => {}; try { decideNextAction = async () => {}; } catch (e) {} });
  const want = NAMES === 'all' ? Object.keys(V) : NAMES.split(',');
  for (const name of want) {
    const url = await page.evaluate(async ({ name, v, la, hour, wet, first, season }) => {
      const O = la ? LA_ORIGIN : { x: 0, z: 0 }, g = (x, z) => (la ? laGroundLocal(x, z) : getIslandGroundHeight(x, z)), y = v[4] === 'g' ? g(v[0], v[1]) : v[4], ly = v[4] === 'g' ? g(v[2], v[3]) : v[4], up = (v[5] || 1.68) * 1.6;
      if (first) {
        const wn = worldNow, winter = season === 'Winter'; worldNow = function () { const r = wn.apply(this, arguments); return { ...r, hour, season, dayOfYear: winter ? 20 : 200, isNight: hour < 6 || hour > 20 }; };
        applySeasonLook(season); if (typeof snowSheet !== 'undefined' && snowSheet && !winter) snowSheet.visible = false; if (typeof snowfall !== 'undefined' && snowfall) snowfall.visible = winter;
        applySkyForHour(hour, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0);
        window.__nodraw = false; SKY_STATE.envKey = ''; updateEnvironment();
        if (la) { laLife = () => {}; laShowLayers(true); }
      }
      // (inside: the room as it is while he is in it)
      if (la) { const id = Object.keys(laWorld.shops).find(k => k.toLowerCase() === name); laInteriorLight(id ? laWorld.shops[id] : null); }
      else if (name.startsWith('in_')) { interiorShow(name.slice(3), true); interiorRooms[name.slice(3)].root.updateMatrixWorld(true); }
      if (wet) { matterWetFrame = () => { matterWet[0] = 1; }; matterWet[0] = 1; }
      const put = () => { camera.position.set(v[0] + O.x, y + up, v[1] + O.z); camera.lookAt(v[2] + O.x, ly + 0.2, v[3] + O.z); camera.updateMatrixWorld(true); if (typeof controls !== 'undefined' && controls) controls.target.set(v[2] + O.x, ly, v[3] + O.z); };
      exploreCameraUpdate = () => { put(); return true; }; put();
      if (first) for (let k = 0; k < 40 && (k < 6 || (typeof surfacePhotos !== 'undefined' && Object.values(surfacePhotos).some(p => !p.ready && !p.failed))); k++) await new Promise(r => setTimeout(r, 150));
      else await new Promise(r => setTimeout(r, 250));
      for (let i = 0; i < 2; i++) { put(); if (typeof chunkFrame === 'function') chunkFrame(performance.now() + i * 300); __rw(); }
      const c = document.createElement('canvas'); c.width = renderer.domElement.width; c.height = renderer.domElement.height; c.getContext('2d').drawImage(renderer.domElement, 0, 0);
      return c.toDataURL('image/jpeg', 0.9);
    }, { name, v: V[name], la, hour: Number(HOUR), wet: Boolean(process.env.WET), first: name === want[0], season: process.env.SEASON || 'Summer' });
    fs.writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
  for (let i = 0; i < want.length; i += 12) try { execFileSync('montage', ['-label', '%t', ...want.slice(i, i + 12).map(n => path.join(OUT, n + '.jpg')), '-tile', '3x4', '-geometry', '520x325+3+3', path.join(OUT, `sheet-${i / 12 + 1}.jpg`)]); } catch (e) { console.log('no contact sheet:', String(e.message).slice(0, 80)); }
})().catch(e => { console.error(e); process.exit(1); });
