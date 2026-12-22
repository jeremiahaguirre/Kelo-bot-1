// Pictures of every floor and ground from standing height (1.68 m), the same spots on every build (before/after).
//   npm run build:site && node scripts/floor-views.cjs <siteDir> <outDir> [level] [valley|la] [hour] [names,or,all]
// Writes <name>.jpg each and sheet-N.jpg contact sheets (needs ImageMagick for those). WET=1: rain-wet ground. SEASON=Winter: snow. W, H: size.
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, LEVEL = 'high', WHERE = 'valley', HOUR = '12.5', NAMES = 'all'] = process.argv.slice(2);
// name: [x, z, look x, look z, floor height ('g' the ground there), eye height in metres if not standing, what to show first (SHOW)]
const VALLEY = {
  snowstreet: [-4, -7.4, -12, -7.6, 'g', 1.68, 'shovelled'], snowlane: [-12.4, 1, -13, 6, 'g', 1.68, 'shovelled'], snowdoor: [-10, -6.2, -10, -9.6, 'g', 1.68, 'shovelled'],
  in_cafe: [-19, 6.6, -19, 0.2, 0.3], in_cyber: [-1.8, 8, -1.8, 1.4, 0.3], in_post_office: [11.1, 8, 11.1, 1, 0.3],
  house: [-7.2, -12.9, -11.5, -16.6, 0.7], porch: [-9.5, -8.4, -9.5, -12, 'g'], storehouse: [9.6, -12.9, 9.6, -17.5, 0.12], museum: [-23, -13.2, -23, -17, 0.4], cafe: [-19, 2.9, -19, -2, 0.1], netnode: [-1.8, 4.2, -1.8, -0.5, 0.1], postoffice: [11.1, 4.2, 11.1, -0.5, 0.1],
  workshop1: [57, -3, 50, -10, 0.17], workshop2: [58, -2, 50, -10, 5.45], workshop3: [58, -2, 50, -10, 13.05], wing: [40, -10, 30, -20, 0.17],
  north1: [46, -40, 34, -52, 0.17], north2: [46, -40, 34, -52, 7.25], north3: [46, -40, 34, -52, 13.65], north4: [46, -40, 34, -52, 20.05], northbay: [44, -76, 38, -84, 0.17],
  // (each floor of both workshops from its other corners too: contact sheets of them all)
  workshop1b: [49, -12, 57, -3, 0.17], workshop2b: [49, -12, 58, -2, 5.45], workshop3b: [49, -12, 58, -2, 13.05], weldwing: [60.5, -17, 50, -25, 0.17],
  north1b: [33, -53, 46, -40, 0.17], north2b: [33, -53, 46, -40, 7.25], north3b: [33, -53, 46, -40, 13.65], north4b: [33, -53, 46, -40, 20.05], garagehallb: [78, -117, 90, -132, 0.12],
  hangar: [50, -116, 38, -128, 0.12], garagehall: [98, -118, 88, -128, 0.12], northyard: [66, -108, 58, -120, 'g'], roadjoin: [60, -104, 66, -92, 'g'],
  townyard: [0, 11, -6, 4, 'g'], townpath: [-6, 8.5, -10, 0, 'g'], helipad: [6, -4, -2, -13, 'g'], footpath: [2, -6, 8, -11, 'g'], campusyard: [70, -20, 60, -14, 'g'], northpatch: [62, -80, 52, -92, 'g'],
  eastroad: [86, -40, 84, -56, 'g'], roadlong: [120, -57, 146, -57.5, 'g'], roadabove: [100, -60, 112, -70, 'g', 14], groundabove: [-6, 12, -6, -4, 'g', 22], runway: [10, -180, 10, -200, 'g'], plantyard: [180, -40, 196, -30, 'g'], fueldepot: [2, -130, -6, -140, 0.4],
  meadow: [-60, -60, -70, -72, 'g'], forest: [-120, -90, -130, -100, 'g'], quarry: [-215, -190, -230, -205, 'g'], lakeshore: [-24, 8.6, -34, 9.6, 'g'], forestfloor: [-216.5, -62, -230, -66, 'g'], forestedge: [-206, -60, -222, -66, 'g'], quarryfloor: [-215, -215, -230, -228, 'g'], dug: [-40, -4, -44, -1, 'g'], garden: [-7, 5, -11.5, 1, 'g'], campfire: [-29, -9, -34, -13, 'g'], farm: [-150, -40, -160, -52, 'g'],
  dock: [10.5, 9, 10.5, 15, 0.6, 1.68, 'built'], boathouse: [-59.6, 15.8, -60, 9, 0.35, 1.68, 'built'], boatsteps: [-62, 3.6, -62, 8, 'g', 1.68, 'built'], footbridge: [0, 0, 6, 0, 0, 1.68, 'footbridge'], footstair: [0, 0, 0, 0, 0, 1.68, 'footstair'],
  base_museum: [-20, -11.6, -23, -16.4, 0, 1.68, 'base:museum'], base_store: [11, -13.2, 9, -16.6, 0, 1.68, 'base:storehouse'], housesteps: [-9.5, -5.6, -9.5, -9.6, 'g'], northlift: [28, -66.6, 28, -70, 0.2], northstair: [26, -56, 26, -61, 0.17],
  railbridge: [0, 0, 0, 0, 0, 1.68, 'railbridge'], valleystation: [0, 0, 0, 0, 0, 1.68, 'station'], railtrack: [0, 0, 0, 0, 0, 1.68, 'track'], railstation: [104, -80, 104, -94, 'g'], minepit: [-40, -4, -48, 1, 'g'], hills: [-100, -200, -120, -220, 'g']
};
const LA = {
  street: [73, 40, 73, 20, 0.05], crossing: [70, 62, 84, 74, 0.05], pavement: [100, -186, 112, -190, 0.12], boulevard: [40, -176, 60, -180, 0.05], hollywood: [-88, -186, -78, -192, 0.12], walkabove: [40, -170, 60, -186, 0.05, 14],
  downtown: [165, 10, 172, -4, 0.12], plaza: [150, -24, 160, -34, 0.12], bankpave: [110, 166, 104, 158, 0.12], parklawn: [-40, 215, -54, 230, 0.05], parkpath: [-54, 214, -54, 232, 0.05], parkdirt: [-110, 232, -118, 226, 0.05], studiolot: [-41, -30, -34, -44, 0.05], studiosouth: [-60, 90, -50, 98, 0.05], stage: [-38, 128, -44, 138, 0.05], backlot: [-90, -51, -100, -58, 0.05],
  carlot: [170, 262, 180, 272, 0.05], beachparking: [-230, 240, -226, 256, 0.05], promenade: [-255, 100, -258, 122, 0.12], boards: [-278, 60, -278, 80, 0.1], bikepath: [-274, 60, -276, 76, 0.05], beach: [-300, 90, -314, 100, 0.05], shore: [-352, 100, -366, 108, 'g'], pier: [-330, -26, -345, -24, 1.7], pierend: [-410, -82, -425, -84, 1.7], groin: [-390, 306, -404, 306, 1.7],
  hallfloor: [290, 128, 300, 134, 0.5], platform: [340, 160, 344, 176, 0.9], tracks: [346, 150, 348, 170, 0], stationfront: [276, 120, 284, 128, 0.12],
  sunsetthreads: [-88, -202, -90, -214, 0.15], brightbyte: [3, -202, 1, -214, 0.15], casaluz: [94, -202, 92, -214, 0.15], starlane: [191, -202, 189, -214, 0.15], motors: [185, 218, 190, 228, 0.15], motorsback: [174, 244, 180, 252, 0.15],
  bridgedeck: [0, 0, 0, 0, 0, 1.68, 'labridge'], bridgestair: [0, 0, 0, 0, 0, 1.68, 'labridgestair'], train: [0, 0, 0, 0, 0, 1.68, 'train'], towerlift: [0, 0, 0, 0, 0, 1.68, 'towerlift'], median: [-80, -180, -60, -180.5, 0.05],
  arcade: [-223, -76, -226, -88, 0.15], pacificsurf: [-230, 77, -222, 77, 0.15], icecream: [-230, 99.7, -222, 99.7, 0.15], beachgear: [-230, 122.3, -222, 122.3, 0.15], bikerental: [-230, 145, -222, 145, 0.15], casting: [-80, 13, -82, 3, 0.15], costume: [27, 13, 26, 5, 0.15],
  officelobby: [152, 85, 152, 73, 0.3], bank: [110, 146, 108, 138, 0.15], cafe: [216, 155, 224, 156, 0.4], towerlobby: [138, -83, 146, -88, 0.2], skylounge: [138, -82, 136, -92, 65.6], penthouse: [222, -92, 220, -102, 57.7], pentterrace: [222, -88, 226, -80, 57.7], skydeck: [138, -80, 134, -74, 65.6], hills: [60, -262, 66, -282, 'g']
};
// In the page: what a view needs built or shown; may give the camera its place { p: [x, y, z], l: [x, y, z] } (world units)
const SHOW = () => {
  const box = o => new THREE.Box3().setFromObject(o), find = f => { let r = null; scene.traverse(o => { if (!r && f(o)) r = o; }); return r; };
  const part = n => { const o = find(q => q.name === n); if (o) { o.parent.visible = true; o.parent.children.forEach(c => { c.visible = true; }); o.parent.updateMatrixWorld(true); } return o; };
  const at = (o, x, y, z) => o.localToWorld(new THREE.Vector3(x, y, z)).toArray(), eye = 1.68 * 1.6;
  window.__show = kind => {
    if (kind === 'shovelled') { // he has cleared his way half down the street, the lane and his front path
      if (!snowSheet) buildSnowSheet(); if (!snowBits) snowLoad();
      const run = (a, b, h) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2); for (let i = 0; i <= n; i++) snowClear(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, Math.atan2(b[0] - a[0], b[1] - a[1]), h); };
      run([8, -8.6], [-20, -8.6], SNOW_BLOW_HALF); run([8, -7.6], [-9, -7.4], SNOW_BLOW_HALF); run([-12.65, -4.6], [-12.65, 3], SNOW_BLOW_HALF); for (let x = -12; x < -8.3; x += 0.7) run([x, -8.8], [x + 0.2, -9.6], SNOW_SHOVEL.half);
      snowStore(); snowRefresh(); return null;
    }
    if (kind === 'built') { ['deck', 'roof and doors', 'east tower'].forEach(part); return null; }
    if (kind === 'footbridge' || kind === 'footstair') {
      const g = part('east tower').parent, d = g.children[2].children[g.children[2].children.length - 1].geometry; d.computeBoundingBox(); const b = d.boundingBox.max.y;
      if (kind === 'footbridge') return { p: at(g, 11, b + eye, 0), l: at(g, 2, b, 0) };
      return { p: at(g, 13.6, b + eye, -0.4), l: at(g, 15, b - 3, 7) };
    }
    if (kind.startsWith('base:')) { const st = basementSite(kind.slice(5)); buildBasements(st, 1); const y = st.group.position.y + levelFloorY(st, 1) * st.group.scale.y; st.group.updateMatrixWorld(true); const f = at(st.group, st.w * 0.3, levelFloorY(st, 1), st.d * 0.42), l = at(st.group, -st.w * 0.1, levelFloorY(st, 1), -st.d * 0.2); return { p: [f[0], f[1] + eye, f[2]], l }; }
    if (kind === 'railbridge') { const B = RAIL_BRIDGE; railBridgeBuild3D(); railBridgeGroup.visible = true; return { p: [B.deck.x0 + 6, B.top + eye, B.z + 1], l: [B.deck.x0 + 16, B.top, B.z - 1] }; }
    if (kind === 'station' || kind === 'track') { if (!railGroup) railBuild3D(); railGroup.visible = true; railGroup.updateMatrixWorld(true); const o = railGroup.children.find(c => /platform$/.test(c.userData.plantLabel || '')), b = box(o), x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2; return kind === 'station' ? { p: [x - 1, b.max.y + eye, z + 6], l: [x, b.max.y, z - 3] } : { p: [b.min.x - 2, b.max.y + 1, z + 30], l: [b.min.x - 2.5, b.max.y - 1.8, z + 22] }; }
    if (kind === 'labridge' || kind === 'labridgestair') { const B = laBridgePlan(laWorld.station.hall, LA_PLATFORM_Y), T = B.T, O = LA_ORIGIN, P = kind === 'labridge' ? [[B.deck.x0 + 2, B.Yd, B.zb], [B.deck.x0 + 9, B.Yd, B.zb]] : [[T.l1, B.y0, T.zA0 + 2], [T.l1, B.y0 + 1.2, T.zA0 - 4]]; return { p: [P[0][0] + O.x, P[0][1] + eye, P[0][2] + O.z], l: [P[1][0] + O.x, P[1][1], P[1][2] + O.z] }; }
    if (kind === 'train') { if (!window.__car) { const c = window.__car = laBuildCar(0, 'A').group; scene.add(c); c.position.set(LA_ORIGIN.x + 100, 60, LA_ORIGIN.z); c.traverse(o => { o.layers.enable(LA_LAYER); if (o.isMesh) o.visible = true; }); c.updateMatrixWorld(true); } return { p: at(window.__car, 6, LA_CAR.floor + eye, 0), l: at(window.__car, 0, LA_CAR.floor, 0.2) }; }
    if (kind === 'towerlift') { const L = laWorld.skyLift, g = find(o => o.name === 'la-sky-lift'), b = box(g); const c = b.getCenter(new THREE.Vector3()); return { p: [c.x, b.min.y + eye, c.z + 0.8], l: [c.x, b.min.y, c.z - 0.6] }; }
    return null;
  };
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE_DIR)), la = WHERE === 'la', V = la ? LA : VALLEY;
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 3000, width: Number(process.env.W || 640), height: Number(process.env.H || 400), seed: 7 });
  if (la) { await page.evaluate(async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter(); }); await page.waitForTimeout(9000); }
  await page.evaluate(() => { window.__rw = renderWorld; renderWorld = () => {}; try { decideNextAction = async () => {}; } catch (e) {} });
  await page.evaluate(SHOW);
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
      if (la) { const id = Object.keys(laWorld.shops).find(k => k.toLowerCase() === name), S = laWorld.studio || {};
        laInteriorLight(id ? laWorld.shops[id] : { arcade: laWorld.arcade, casting: S.offices, costume: S.costume, stage: S.stage, skylounge: laWorld.skyLounge, penthouse: laWorld.penthouse, cafe: laWorld.cafe, bank: laWorld.bank }[name] || null);
        if (name === 'stage') { S.stage.lightMat.emissiveIntensity = 2.6; S.stage.spotLights.forEach(q => { q.intensity = 52; }); laWorld.roomLight.intensity = 16; } }
      else if (name.startsWith('in_')) { interiorShow(name.slice(3), true); interiorRooms[name.slice(3)].root.updateMatrixWorld(true); }
      if (wet) { matterWetFrame = () => { matterWet[0] = 1; }; matterWet[0] = 1; }
      const H = v[6] ? __show(v[6]) : null; if (v[6] === 'railbridge') { await buildingModelFile(RAIL_BRIDGE.model.file); await new Promise(r => setTimeout(r, 1500)); }
      const put = () => { if (H) { camera.position.set(...H.p); camera.lookAt(...H.l); camera.updateMatrixWorld(true); return; } camera.position.set(v[0] + O.x, y + up, v[1] + O.z); camera.lookAt(v[2] + O.x, ly + 0.2, v[3] + O.z); camera.updateMatrixWorld(true); if (typeof controls !== 'undefined' && controls) controls.target.set(v[2] + O.x, ly, v[3] + O.z); };
      exploreCameraUpdate = () => { put(); return true; }; put();
      if (first) for (let k = 0; k < 40 && (k < 6 || (typeof surfacePhotos !== 'undefined' && Object.values(surfacePhotos).some(p => !p.ready && !p.failed))); k++) await new Promise(r => setTimeout(r, 150));
      else await new Promise(r => setTimeout(r, 250));
      for (let i = 0; i < 2; i++) { put(); if (v[6]) __show(v[6]); if (typeof chunkFrame === 'function') chunkFrame(performance.now() + i * 300); __rw(); }
      const c = document.createElement('canvas'); c.width = renderer.domElement.width; c.height = renderer.domElement.height; c.getContext('2d').drawImage(renderer.domElement, 0, 0);
      return c.toDataURL('image/jpeg', 0.9);
    }, { name, v: V[name], la, hour: Number(HOUR), wet: Boolean(process.env.WET), first: name === want[0], season: process.env.SEASON || 'Summer' });
    fs.writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
  for (let i = 0; i < want.length; i += 12) try { execFileSync('montage', ['-label', '%t', ...want.slice(i, i + 12).map(n => path.join(OUT, n + '.jpg')), '-tile', '3x4', '-geometry', '520x325+3+3', path.join(OUT, `sheet-${i / 12 + 1}.jpg`)]); } catch (e) { console.log('no contact sheet:', String(e.message).slice(0, 80)); }
})().catch(e => { console.error(e); process.exit(1); });
