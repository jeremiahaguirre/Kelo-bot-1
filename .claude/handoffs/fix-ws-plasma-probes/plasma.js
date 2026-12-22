// one plasma job, start to finish, by the game's own routine; the clock stepped at 1/30 s a frame
await Promise.all(['plasma-table.glb'].map(f => woodGlb(f).promise));
for (let i = 0; i < 60 && !keloIsFree(); i++) await wait(100);
const R = { busy: !keloIsFree(), frames: 0, maxHand: 0, big: [], says: [], gjump: 0 };
inSnow = () => false; wsWorldHourMs = () => 6000;
workshopState().known.plasma = workshopState().known.plasma || { at: Date.now() };
['steelPlate', 'plasmaKit', 'weldHelmet', 'gloves'].forEach(k => { const s = WORKSHOP_SUPPLIES[k]; state.toolInventory.push(s.ask); });
R.ready = machineReady('plasma', {}, {});
let done = null, last = null, lastG = null; const t0 = performance.now();
runMachineJob('plasma', {}, 'Live').then(r => done = r, e => done = 'threw ' + e.message);
let shots = {}, n = 0; const hv = V(0, 0, 0), h2 = V(0, 0, 0);
while (done === null && performance.now() - t0 < 420000) {
  await keloNextFrame(); n++;
  const say = state.moodTitle; if (R.says[R.says.length - 1] !== say) R.says.push(say);
  const k = keloGroup.position; if (last && Math.hypot(k.x - last.x, k.z - last.z) > 0.6) R.big.push([say, r2(Math.hypot(k.x - last.x, k.z - last.z))]); last = k.clone();
  const m = wsModels.plasma, u = m && m.userData;
  if (u && u.gantry) { const p = plasmaToolAt(u); if (lastG) R.gjump = Math.max(R.gjump, Math.hypot(p.x - lastG.x, p.z - lastG.z)); lastG = p; }
  const f = typeof keloReach !== 'undefined' && keloReach ? keloReach.fn : null;
  if (f && /Cutting|sheet|plate|Lifting|Setting|scrap/.test(say)) { try { const q = f(); for (const [sd, nm] of [['r', 'right'], ['l', 'left']]) if (q && q[sd]) { const w = weldPalmWorld(V(0, 0, 0), weldGloveHand(nm)); const c = w.distanceTo(q[sd]) / 1.6 * 100; const e = (R.hands = R.hands || {})[say + ' ' + nm] = (R.hands[say + ' ' + nm] || { n: 0, end: 0, max: 0 }); e.n++; e.end = r2(c); e.max = Math.max(e.max, r2(c)); } } catch (e) { R.handErr = e.message; } }
  const key = /^Cutting/.test(say) ? (u && u.arc.visible ? 'cutting' : 'console') : /stack/.test(say) ? 'stack' : /Laying/.test(say) ? 'laying' : /Setting/.test(say) ? 'setting' : /skeleton/.test(say) ? 'skeleton' : null;
  if (key && m) { shots[key] = (shots[key] || 0) + 1; if (shots[key] === 12) await shoot('pl-' + key, [6.0, 2.9, -11.4], [4.1, 1.2, -13.8], 48); }
}
R.frames = n; R.fps = r2(n / ((performance.now() - t0) / 1000)); R.done = done; R.made = (state.workshop.made || []).slice(-1); R.cycles = (state.workshop.cycles || []).map(c => [c.key, c.durMs]); R.glb = !!wsModels.plasma?.userData.glb; R.pos = [r2(keloGroup.position.x - S.x), r2(keloGroup.position.z - S.z)]; R.shots = shots;
return R;
