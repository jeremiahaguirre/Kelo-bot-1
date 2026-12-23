pilotTrained = () => true; readyToOperate = () => true; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; isRaining = () => false; scheduleReturnHome = () => {};
groundworkReady = () => true; jobKnown = () => true; missingForJob = () => [];
const N = []; if (typeof drvNote === 'function') { const d0 = drvNote; drvNote = function (w, e) { N.push(w + ' ' + String(JSON.stringify(e)).slice(0, 200)); return d0.apply(this, arguments); }; }
state.vehicles.forEach(v => { if (typeof v.fuel === 'number') v.fuel = 100; });
const say = s => window.__notes.push('STEP ' + s), free = async () => { for (let i = 0; i < 900 && !keloIsFree(); i++) await wait(200); return keloIsFree(); };
const where = () => JSON.stringify({ v: state.vehicles.map(v => v.name.slice(0, 14) + ' ' + v.x.toFixed(1) + ',' + v.z.toFixed(1)), cart: pushTools.cylindercart && [pushTools.cylindercart.ax, pushTools.cylindercart.az].map(q => +(q || 0).toFixed(1)), saved: state.pushTools.cylindercart, site: state.buildProjects.map(p => [p.id, p.status, p.site && p.site.bay]) });
const job = async (n, f) => { const t = __clock.now; let r; try { r = await f(); } catch (e) { r = 'ERROR ' + e.stack; } await free(); say(n + ': ' + (typeof r === 'object' ? JSON.stringify(r) : r) + ' after ' + ((__clock.now - t) / 1000).toFixed(0) + ' s | ' + String(state.speechBubble).slice(0, 110)); return r; };
await free(); put(24, 3); say('loaded: ' + where()); await wait(3000);
await job('weld', () => runWeldJob({ title: 'a steel star', material: 'steel', x: 0, z: 0 }, 'the museum')); say('after weld: ' + where());
await job('cylinder by cart', async () => { heavySync(true); const H = heavyThings.find(q => q.key === 'cylinder'); if (!H) return 'no cylinder: ' + heavyThings.map(q => q.rec.name); state.isPracticing = true; try { return await heavyPlaceAt(H, weldGasAt(), 'studio'); } finally { state.isPracticing = false; } }); say('after cylinder: ' + where());
await job('forklift pallet', () => forkliftMovePallet());
state.poCrate = { what: 'a table saw', at: Date.now(), name: 'A table saw' }; await wait(3000); await job('forklift crate', () => forkliftFetchPoCrate()); say('drive notes: ' + N.slice(-6).join(' ; ')); say('after: ' + where()); return 'over';
