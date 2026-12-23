// Events of an ordinary day for scripts/perf-probe.cjs (PLAY_SCRIPT=scripts/play-events.js, PLAY_SET=sky|rooms|north|wood|wing|storm|night|basement|jobs|paint|print|ui|trip|train|lashops|lafree):
// in the page, his own decisions off, each step kept with its times in window.__busy, so a long frame can be matched to what
// began just before it. He is put down at the door of each place first (that jump is the script's, not the game's).
(() => {
  const B = window.__busy = [], wait = ms => new Promise(r => setTimeout(r, ms)), set = window.__playSet || 'sky';
  decideNextAction = async () => {};
  const toLA = () => step('LA', async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await wait(6000); await now();
    const walk = tripWalk, run = laRun, go = laWalkTo, k = LA_TIME_SCALE;
    tripWalk = async pts => { const q = pts[pts.length - 1]; if (indoorTrip.pos) Object.assign(indoorTrip.pos, { x: q.x, y: q.y, z: q.z }); };
    laWalkTo = async () => true; laRun = async (...a) => { LA_TIME_SCALE = 0.05; try { return await run(...a); } finally { LA_TIME_SCALE = k; } };
    const e = laHomeStation().entrance; put(e.x + 3, e.z + 3);
    try { await laTripStart('probe'); } finally { tripWalk = walk; laRun = run; laWalkTo = go; }
    return laTrip.phase;
  }, 3e5, 10000);
  const step = async (what, f, max = 20000, after = 1500) => {
    const e = { what, from: Math.round(performance.now()) }; B.push(e);
    try { e.end = String(await Promise.race([f(), wait(max).then(() => 'time up')])).slice(0, 80); } catch (x) { e.end = 'error ' + (x && x.message); }
    if (/false|cannot|undefined$/.test(e.end)) e.why = JSON.stringify({ riding: state.riding, busy: state.isBusy, practicing: state.isPracticing, sleeping: state.isSleeping, indoor: indoorTrip.active, pos: [state.botPos.x, state.botPos.z].map(Math.round), says: String(state.speechBubble).slice(0, 80) });
    await wait(after);
    e.to = Math.round(performance.now());
  };
  const free = async () => { for (let i = 0; i < 150 && !keloIsFree(); i++) await wait(200); };
  // free at this very moment (something he had begun may still be going when a step starts)
  // (keloIsFree does not know of an errand inside a building)
  const idle = () => keloIsFree() && !indoorTrip.active && !state.riding;
  const now = async () => { for (let i = 0; i < 2400 && !idle(); i++) await wait(50); return idle(); };
  const put = (x, z) => { if (state.riding) { state.riding = null; state.ridingSpeed = 1; state.ridingMode = null; } state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
  const hour = h => { const cal = ensureCalendar(), now = worldNow().hour; cal.epoch -= ((h - now + 24) % 24) / 24 * WORLD_DAY_MS; };
  const click = id => { const el = document.getElementById(id); if (!el) return 'no ' + id; el.click(); return 'clicked'; };
  const known = key => { const def = WORKSHOP_MACHINES[key], w = workshopState(); if (!def) return 'no job ' + key; w.known[def.learnAs || key] = w.known[key] = { at: Date.now(), from: [] }; w.kept = w.kept || {}; for (const k of jobNeeds(def, {})) { const s = WORKSHOP_SUPPLIES[k]; if (s && !supplyOwned(k)) { state.toolInventory.push(s.ask); w.kept[s.ask.toLowerCase()] = 1; } } return null; };
  const workshopDoor = () => { buildWorkshop3D(); const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); put(o.x, o.z); };
  const at = (n, f) => (n ? Object.keys(WORKSHOP_MACHINES).filter(k => WORKSHOP_MACHINES[k].building === 'north' && WORKSHOP_MACHINES[k].floor === f && WORKSHOP_MACHINES[k].at).slice(0, 1).map(key => ({ key }))
    : Object.keys(WORKSHOP_STATIONS).filter(k => { const s = WORKSHOP_STATIONS[k]; return s.local && !s.building && s.floor === f; }).slice(0, 1).map(k => ({ stand: workshopStationStandLocal(k) })))
    .map(o => ({ ...o, floor: f, building: n ? 'north' : undefined, act: async () => { await wait(800); return true; } }));
  const SETS = {
    // rain starts and stops, snow falls, the lamps come on (the clock run through the evening), the seasons turn
    sky: async () => {
      await step('spring', async () => trySetSeason('Spring'), 9e3, 4000);
      await step('rain starts', async () => { rainOverride = true; }, 9e3, 9000);
      await step('rain stops', async () => { rainOverride = false; }, 9e3, 5000);
      await step('dusk', async () => { hour(17.5); for (let i = 0; i < 40; i++) { ensureCalendar().epoch -= 0.1 / 24 * WORLD_DAY_MS; await wait(250); } return worldNow().hour; }, 2e4, 3000);
      await step('dawn', async () => { hour(5); for (let i = 0; i < 24; i++) { ensureCalendar().epoch -= 0.1 / 24 * WORLD_DAY_MS; await wait(250); } return worldNow().hour; }, 2e4, 2000);
      await step('winter', async () => trySetSeason('Winter'), 9e3, 12000);
    },
    rooms: async () => {
      await step('NetNode', async () => { const p = TOWN_LOCATIONS.cyber; put(p.x, p.z); for (let i = 0; i < 40 && !interiorCanStart('cyber'); i++) { put(p.x, p.z); await wait(250); } return Boolean(interiorEnsureVisit('cyber')); }, 2e4, 8000);
      await step('cafe', async () => { const v = interiorVisitNow; const p = TOWN_LOCATIONS.cafe; state.targetPos = { x: p.x, z: p.z }; if (v) await v.done; for (let i = 0; i < 40 && !interiorCanStart('cafe'); i++) { put(p.x, p.z); await wait(250); } return Boolean(interiorEnsureVisit('cafe')); }, 2e4, 8000);
      await step('house', async () => { const v = interiorVisitNow; const p = TOWN_LOCATIONS.bed; state.targetPos = { x: p.x, z: p.z }; if (v) await v.done; put(p.x, p.z); }, 2e4, 4000);
      await step('Workshop', async () => { workshopDoor(); return goIntoWorkshop({ title: 'A look round', stops: at(false, 1).concat(at(false, 2)) }); }, 9e4);
    },
    north: async () => {
      await step('north building', async () => { if (!wnBuilt.north) buildNorthBuilding3D(); const s = northBuildingSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); put(o.x, o.z); return runNorthBuildingVisit({ title: 'A look round', stops: at(true, 1).concat(at(true, 2)) }); }, 1e5);
    },
    // the woodshop and AltMill floor of the north building, then the Workshop's north wing (welding, plasma)
    wood: async () => {
      await step('north floor 3', async () => { if (!wnBuilt.north) buildNorthBuilding3D(); const s = northBuildingSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); put(o.x, o.z); return runNorthBuildingVisit({ title: 'A look round', stops: at(true, 3).concat(at(true, 4)) }); }, 13e4);
    },
    wing: async () => {
      const stops = ['migtig', 'plasma'].map(k => WORKSHOP_MACHINES[k] || WORKSHOP_STATIONS[k]).filter(m => m && m.stand).map(m => ({ stand: m.stand, floor: 1, act: async () => { await wait(2500); return true; } }));
      await step('welding wing', async () => { workshopDoor(); return stops.length + ' stops ' + await goIntoWorkshop({ title: 'A look round', stops }); }, 11e4);
    },
    // rain and a gale by day, then in the dark with every lamp of the town on, then winter
    storm: async () => {
      await step('storm', async () => { previewSeason = 'Spring'; rainOverride = true; trySetWind('gale'); }, 9e3, 14000);
      await step('storm at dusk', async () => { hour(17.5); for (let i = 0; i < 40; i++) { ensureCalendar().epoch -= 0.1 / 24 * WORLD_DAY_MS; await wait(250); } return worldNow().hour; }, 2e4, 8000);
      await step('storm ends', async () => { rainOverride = null; trySetWind('calm'); }, 9e3, 6000);
      await step('winter night', async () => trySetSeason('Winter'), 9e3, 14000);
      await step('winter day', async () => { hour(9); return worldNow().hour; }, 9e3, 9000);
    },
    // a night in town: past the lit houses, into two of them
    night: async () => {
      await step('night', async () => { hour(22); return worldNow().hour; }, 9e3, 8000);
      for (const key of Object.keys(TOWN_LOCATIONS).slice(0, 10)) await step('at ' + key, async () => { const p = TOWN_LOCATIONS[key]; put(p.x, p.z); }, 9e3, 4000);
    },
    // LA by the real train and tunnel (only the walks to it are skipped, the rides shortened), then every shop as his own LA life
    // does it: the way there, the visit to its real end. PLAY_JOBS=ids for some of them
    lashops: async () => {
      await ensureLaLoaded(); const life = laLife; laLife = async () => {}; await toLA(); laLife = life; walletEarn(20000, 'test', 'test');
      for (const id of Object.keys(laWorld.shops).filter(k => !window.__playJobs || window.__playJobs.split(',').includes(k))) await step('LA shop ' + id, async () => { const a = LA_ACTIVITIES.find(q => q.key === 'shop:' + id) || LA_ACTIVITIES.find(q => q.place === id); if (!a) return 'no activity'; laLifeNow.stop = false; await a.run(laWorld); return state.speechBubble; }, 12e5, 1500);
    },
    // ten minutes of his own will in LA
    lafree: async () => { await toLA(); await step('his own will in LA', async () => { const t = performance.now(); while (performance.now() - t < 6e5) await wait(1000); return laTrip.phase + ', did ' + JSON.stringify(laLifeNow.did.slice(-12)); }, 7e5, 500); },
    basement: async () => {
      for (const key of ['storehouse', 'museum']) await step(key + ' basement', async () => { const s = basementSite(key), o = siteToWorld(s, s.outside.x, s.outside.z, 0); put(o.x, o.z); return goIndoors(key, [{ mode: 'look', level: 1, what: 'A look round' }]); }, 40e3, 1000);
    },
    jobs: async () => {
      readyToOperate = () => true;
      for (const key of (window.__playJobs || 'migtig').split(',')) { const no = known(key); await step('job ' + key, async () => { if (no) return no; await now(); workshopDoor(); return runMachineJob(key, {}); }, 2e5); await free(); }
    },
    paint: async () => {
      paintReady = () => true;
      await step('painting', async () => { const p = TOWN_LOCATIONS.bed; await now(); put(p.x, p.z); return paintPicture('watercolour', null, {}); }, 75e3);
    },
    print: async () => {
      readyToOperate = () => true;
      state.toolInventory.push('A 3D printer', 'A spool of PLA filament'); printerState().setUp = true;
      await step('printing', async () => { await now(); put(PRINTER_STAND.x + 2, PRINTER_STAND.z + 2); return printSomething(); }, 2e5);
    },
    ui: async () => {
      for (let i = 0; i < 2; i++) {
        await step('menu opens', async () => click('btnToggleMenu'), 9e3, 1500);
        for (const t of [...new Set([...document.querySelectorAll('[data-tab]')].map(x => x.dataset.tab))]) await step('tab ' + t, async () => { document.querySelector(`[data-tab="${t}"]`).click(); return 'clicked'; }, 9e3, 900);
        await step('menu closes', async () => click('btnCloseMenu'), 9e3, 700);
        await step('shop visit', async () => { shopVisitStart('f1'); return shopVisitActive(); }, 9e3, 5000);
        await step('shop visit floor 2', async () => { shopVisitStart('f2'); return shopVisit.floor; }, 9e3, 3000);
        await step('shop visit ends', async () => { shopVisitExit(); }, 9e3, 1500);
        await step('places', async () => click('btnPlaces'), 9e3, 1000);
        await step('places close', async () => click('btnClosePlaces'), 9e3, 500);
        await step('save', async () => { state.diaryEntries.unshift({ time: 'now', location: 'here', mood: 'ok', vitals: '', text: 'x' }); savePersistentBrainStateNow(); }, 9e3, 1000);
      }
    },
    trip: async () => {
      state.belongings.push({ name: 'A pickup truck', category: 'vehicle' }); const v = registerVehicle('A pickup truck') || state.vehicles[0];
      readyToOperate = () => true; for (let i = 0; i < 50 && !vehicleMeshes[v.id]; i++) await wait(100);
      v.fuel = 100;
      await step('trip starts', async () => { await now(); put(v.x + 4, v.z + 4); const r = await takeTrip(v); return r === true ? r : r + ', so a drive: ' + await driveVehicle(v, { x: v.x > 0 ? v.x - 60 : v.x + 60, z: v.z }, 'a drive'); }, 9e4);
    }
  };
  // the first train to LA, the whole ride as it is played: from the station's door until he has stood in LA for a while
  SETS.train = async () => {
    await step('LA is loaded', async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); return laUnlocked(); }, 3e4, 3000);
    const phases = []; let was = null; const watch = setInterval(() => { if (laTrip.phase !== was) { was = laTrip.phase; B.push({ what: 'train: ' + was, from: Math.round(performance.now()) }); phases.push(was); } }, 20);
    await step('train to LA', async () => { await now(); const e = laHomeStation().entrance; put(e.x + 3, e.z + 3); return await laTripStart('probe') + ' ' + laTrip.phase; }, 24e4, 12000);
    clearInterval(watch);
  };
  (async () => { await free(); await wait(1000); await SETS[set](); B.push({ what: 'end', from: Math.round(performance.now()) }); window.__playDone = true; })();
  return set;
})();
