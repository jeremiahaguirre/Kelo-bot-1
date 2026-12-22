// one plasma job, start to finish, by the game's own routine; the clock stepped at 1/30 s a frame
await Promise.all(['plasma-table.glb'].map(f => woodGlb(f).promise));
for (let i = 0; i < 60 && !keloIsFree(); i++) await wait(100);
const R = { busy: !keloIsFree(), frames: 0, maxHand: 0, big: [], says: [], gjump: 0 };
inSnow = () => false; if (window.HOUR_MS) wsWorldHourMs = () => window.HOUR_MS;   // (else the game's own time)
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
  // (what he carries: how far each palm is from its box, while he holds it and nothing is being handed over)
  if (carriedObject && carriedObject.userData.wshPiece) { const bx = new THREE.Box3().setFromObject(carriedObject), pl = ['right', 'left'].map(nm => bx.distanceToPoint(weldPalmWorld(V(0, 0, 0), weldGloveHand(nm))) / 1.6 * 100); const e = (R.carry = R.carry || {})[say] = (R.carry[say] || { n: 0, near: 0, far: 0, worst: 0 }); e.n++; const nr = Math.min(...pl), fr = Math.max(...pl); e.near += nr; e.far += fr; if (fr > e.worst) { e.worst = r2(fr); e.at = [state.isWalking, keloHandoffBusy(), bx.min.toArray().map((v, i) => r2(v - k.toArray()[i]))]; } if (/Setting|Onto|Laying/.test(say) && state.isWalking && !(shots.carry > 40)) { shots.carry = (shots.carry || 0) + 1; if (shots.carry % 12 === 1) await shootW('carry-' + shots.carry, V(k.x + 1.6, k.y + 1.8, k.z + 2.6), V(k.x, k.y + 1, k.z), 45); } }
  if (window.MODE === 'trace' && /^Cutting|^Writing/.test(say)) { const q = f && f(), K = keloIK, pr = q && q.r ? weldPalmWorld(V(0,0,0), keloRightHand).distanceTo(q.r) / 1.6 * 100 : -1; const T = R.trace = R.trace || [], t = (performance.now() - t0) / 1000, far = pr > 20; if (far !== R.wasFar) { R.wasFar = far; T.push([r2(t), r2(pr), r2(K.reachWR), keloClip.cur && (keloClip.cur.name || keloClip.cur.A && keloClip.cur.A.name), keloAnim.mode, state.microPose, r2(k.x - S.x), r2(k.z - S.z), r2(keloGroup.rotation.y), state.isWalking, f === (R.f0 = R.f0 || f)]); } if (/^Cutting/.test(say)) { R.cut0 = R.cut0 || t; if (t - R.cut0 > 60) return R; } }
  const key = /^Cutting/.test(say) ? (u && u.arc.visible ? 'cutting' : 'console') : /stack/.test(say) ? 'stack' : /Laying/.test(say) ? 'laying' : /Setting/.test(say) ? 'setting' : /skeleton/.test(say) ? 'skeleton' : null;
  if (key && m) { shots[key] = (shots[key] || 0) + 1; if (shots[key] === 12) await shoot('pl-' + key, [6.0, 2.9, -11.4], [4.1, 1.2, -13.8], 48); }
}
Object.values(R.carry || {}).forEach(e => { e.near = r2(e.near / e.n); e.far = r2(e.far / e.n); });
R.frames = n; R.fps = r2(n / ((performance.now() - t0) / 1000)); R.done = done; R.made = (state.workshop.made || []).slice(-1); R.cycles = (state.workshop.cycles || []).map(c => [c.key, c.durMs]); R.glb = !!wsModels.plasma?.userData.glb; R.pos = [r2(keloGroup.position.x - S.x), r2(keloGroup.position.z - S.z)]; R.shots = shots;
return R;
