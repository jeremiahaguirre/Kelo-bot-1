// Several supplies for one machine job, out of the Storehouse onto the trolley, to the Workshop's front door, the tote in his arms, and the empty trolley home (BUG-104).
// NODE_PATH=$(npm root -g) [DRY=1] node scripts/item-probes/trolley.cjs SITE PORT [warp 3] ["name|name|name"] [out.jpg]
// (rendering off, free will paused; the tool and what rides on it measured in his own frame, him against keloSim's own steps; seconds are game seconds)
const { boot } = require('./boot.cjs'), fs = require('fs');
const [, , ROOT, PORT, WARP = '3', NAMES = 'A spool of PLA filament|A pack of sandpaper|A box of wood screws', OUT = ''] = process.argv;
(async () => {
  const g = await boot({ root: ROOT, port: +PORT, w: 160, h: 100 });
  const r = await g.page.evaluate(async ({ WARP, NAMES, DRY, PICS }) => {
    if (DRY) window.snowLies = () => false;
    window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {};
    for (const k of ['runFamiliarRoutineTick', 'startProject', 'driveVehicle', 'browseInternet', 'synthesizeUnboundedExperience', 'practiseSkill', 'takeTrip', 'researchSnowTravel']) if (typeof window[k] === 'function') window[k] = async () => false;
    ensureCalendar(); state.calendar.startHour = 13.2 - (Date.now() - state.calendar.epoch) / WORLD_DAY_MS * 24; applyTimeOfDay();
    const next = () => new Promise(r => requestAnimationFrame(r)), now = () => performance.now(), U = 1.6;
    __warp(8);
    for (const t0 = now(); (!keloIsFree() || indoorTrip.active || state.isWalking) && now() - t0 < 300000;) await next();
    state.health = state.fullness = state.hydration = state.energy = 100;
    const names = NAMES.split('|'); for (const name of names) state.belongings.push({ name, at: Date.now() }); syncStoreCopies(); invalidateStoreCache();
    __warp(WARP);
    const t = trolleys.east, out = { free: trolleyFree(), marks: [], jumps: [], him: 0, slip: 0, palms: 0, deck: 0, frames: 0, gone: 0 }, t0 = now();
    let got = null, err = ''; state.isPracticing = true; trolleySupplies(names).then(q => { got = q; out.holds = jobToolInHand(); }, e => { err = e.stack; });
    let was = null, mk0 = '', shot = 0; const shots = [], cam = new THREE.PerspectiveCamera(42, 1.4, 0.05, 500);
    while (now() - t0 < 900000 && !err) {
      await next(); out.frames++;
      const T = now(), s = ((T - t0) / 1000).toFixed(0) + 's ', a = keloGroup.position.clone(), on = t.pushing && !t.easeFrom, L = on ? keloGroup.worldToLocal(t.group.position.clone()) : null, W = t.group.position.clone(), tote = t.tote && t.tote.parent === t.group ? t.tote.position.clone() : null, inside = indoorTrip.active;
      if (was && !inside && !was.inside) {
        const d = Math.hypot(a.x - was.a.x, a.z - was.a.z), most = (keloSim.steps + 1) / 60 * (on ? 4.92 : 8.6) + 0.03; if (d > most) { out.him = Math.max(out.him, +((d - most) / U * 100).toFixed(1)); out.jumps.push(s + `him ${(d / U * 100).toFixed(0)} cm in ${keloSim.steps} steps, ${state.moodTitle}`); }
        if (L && was.L) { const e = L.distanceTo(was.L) * keloGroup.scale.x / U * 100; out.slip = Math.max(out.slip, +e.toFixed(1)); if (e > 8) out.jumps.push(s + `trolley slips ${e.toFixed(0)} cm steps ${keloSim.steps} yaw ${keloMotion.yawRate.toFixed(2)}`); }
        if (!t.pushing && !was.push && W.distanceTo(was.W) > 0.1 && !/back/.test(state.moodTitle)) out.jumps.push(s + `trolley on its own ${(W.distanceTo(was.W) / U * 100).toFixed(0)} cm`);
        if (tote && was.tote) out.deck = Math.max(out.deck, +(tote.distanceTo(was.tote) * 100).toFixed(1));
      }
      if (on) { const p = trolleyPalmsOff(t) / U * 100; if (p > out.palms) { out.palms = +p.toFixed(1); out.palmsAt = s; } }
      was = { a, L, W, tote, inside, push: t.pushing };
      const mk = `${t.pushing ? 'pushing' : 'trolley stands'} @${W.x.toFixed(0)},${W.z.toFixed(0)}, tote ${t.tote ? t.tote.children.length - 1 : '-'}, holds ${jobToolInHand()}${inside ? ', indoors' : ''}`.replace(/@\S+/, m => t.pushing ? '' : m); if (mk !== mk0) { mk0 = mk; out.marks.push(s + mk); }
      if (PICS && shots.length < 9 && !inside && (t.tote || t.pushing || got) && T - shot > 7000) {
        shot = T; const y = keloGroup.rotation.y + 2.1; cam.position.set(a.x + Math.sin(y) * 5.5, a.y + 3, a.z + Math.cos(y) * 5.5); cam.lookAt(a.x + Math.sin(keloGroup.rotation.y), a.y + 0.9, a.z + Math.cos(keloGroup.rotation.y));
        renderer.setPixelRatio(1); renderer.setSize(490, 350, false); renderer.render(scene, cam); const c = document.createElement('canvas'); c.width = 490; c.height = 350; c.getContext('2d').drawImage(renderer.domElement, 0, 0); shots.push(c); was = null;
      }
      if (got && state.isPracticing) { out.gotAt = s; setCarriedObject(null); await keloHandoffSettled(); state.isPracticing = false; was = null; }
      if (got && !state.trolleyAt.east && !t.pushing && !state.isBusy) break;
    }
    Object.assign(out, { got, err, secs: Math.round((now() - t0) / 1000), jumpN: out.jumps.length, jumps: out.jumps.slice(0, 8), end: { at: state.trolleyAt, x: +t.group.position.x.toFixed(2), z: +t.group.position.z.toFixed(2) }, out: storeCopiesOut().map(c => c.name) });
    if (shots.length) { const c = document.createElement('canvas'); c.width = 1470; c.height = 1050; shots.forEach((q, i) => c.getContext('2d').drawImage(q, i % 3 * 490, Math.floor(i / 3) * 350)); out.img = c.toDataURL('image/jpeg', 0.85); }
    return out;
  }, { WARP: +WARP, NAMES, DRY: Boolean(process.env.DRY), PICS: Boolean(OUT) });
  if (r.img) { fs.writeFileSync(OUT, Buffer.from(r.img.split(',')[1], 'base64')); delete r.img; }
  console.log(JSON.stringify(r), 'errors', g.errors.length, g.errors[0] || ''); await g.close();
})().catch(e => { console.log(e.message); process.exit(1); });
