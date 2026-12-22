// One machine job to its very end by the game's own routines, on a stepped clock (1/30 s a frame, timers on it too).
//   MODE=<machine key>[:<job json>]  node ../fix-ws-plasma-probes/look.cjs job.js <shots>
// Logs: what he says, glove state changes, every take/put (his palms to the reach targets at contact), held-target gaps,
// how far he, the carried thing and the glove points move in a frame, supplies used. Pictures at the SHOT= pattern.
// MODE=@<glove stand key>: only that stand: on, a look at his hands open, gripping and in a fist, off
const T1 = {}; const AT = (window.MODE || '')[0] === '@'; const [KEY, ...rest] = (window.MODE || 'sls').replace('@', '').split(':'), JOB = rest.length ? JSON.parse(rest.join(':')) : {};
const R = { key: KEY, says: [], gloves: [], hand: [], targets: {}, carry: {}, jumps: [], gloveJumps: [], bare: {} };
state.isBusy = true; for (let i = 0; i < 200 && (indoorTrip.active || state.isWalking); i++) await wait(100);
const d0 = WORKSHOP_MACHINES[KEY]; if (!d0) return 'no machine ' + KEY;
wsLiftHeavySupplies = async (k, d, j, fetched) => ({ ok: true, light: fetched, what: '' }); wsWorldHourMs = () => window.HOUR_MS || 12000; if (typeof researchSnowTravel === 'function') researchSnowTravel = async () => false; inSnow = () => false; if (typeof snowLies === 'function') snowLies = () => false; if (typeof printFailChance === 'function') printFailChance = () => 0;
if (typeof upgradeIdleTick === 'function') upgradeIdleTick = () => {};
Object.keys(WORKSHOP_MACHINES).forEach(k => { workshopState().known[k] = workshopState().known[k] || { at: Date.now() }; });
Object.values(WORKSHOP_SUPPLIES).forEach(s => { for (let i = 0; i < 2; i++) state.toolInventory.push(s.ask); const k = String(s.ask).toLowerCase(); workshopState().kept[k] = 2; });
if (typeof nitrileLoad === 'function') await nitrileLoad().catch(() => {}); await Promise.all(Object.values(WSH_GLB).map(r => r.promise)); await wait(1500);
// the clock
const rNow = performance.now.bind(performance), rSet = window.setTimeout.bind(window); let vt = rNow(); const ep = Date.now() - vt, T0 = vt;
performance.now = () => vt; Date.now = () => Math.round(ep + vt);
let rafs = [], id = 1e6, timers = []; window.requestAnimationFrame = f => { rafs.push([++id, f]); return id; }; window.cancelAnimationFrame = i => { rafs = rafs.filter(r => r[0] !== i); };
window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: vt + (+ms || 0), f, a }); return id; }; const rClr = window.clearTimeout.bind(window); window.clearTimeout = i => { timers = timers.filter(t => t.id !== i); rClr(i); };
const chan = new MessageChannel(); let go = null; chan.port1.onmessage = () => go && go(); const yieldNow = () => new Promise(r => { go = r; chan.port2.postMessage(0); });
const P = side => weldPalmWorld(V(0, 0, 0), weldGloveHand(side)), cm = v => +(v / 1.6 * 100).toFixed(1);
const gl = () => { const f = s => s && s.left ? s.left.at[0] + s.right.at[0] : '--'; return 'nitrile ' + f(nitrileGloves) + ' weld ' + f(weldGloves) + (typeof workGloves !== 'undefined' ? ' ' + Object.keys(workGloves).map(k => k + ' ' + f(workGloves[k])).join(' ') : ''); };
let lastPos = null, lastObj = null, lastCarry = null, lastG = '', lastUp = null, lastDown = null, n = 0, busyT = 0, last = {}, shotN = {};
const sayNow = () => String(state.moodTitle || '').replace(/^[^\w]*/, '');
const lampB = window.LAMP;
const snap = async nm => { const hid = []; scene.children.forEach(o => { if (!o.isLight && o !== keloGroup && o.visible && !(o.position && /Glove/.test(o.name)) && o.name !== 'wn' && window.NEAR !== 0) { const b = new THREE.Box3(); let near = o === wsGroup || (typeof wnBuilt !== 'undefined' && (o === wnBuilt.north || o === wnBuilt.hall)) || o === carriedObject; if (!near) { o.visible = false; hid.push(o); } } }); const c = keloGroup.localToWorld(V(0, 1.25, 0.45)), a = keloGroup.rotation.y + (window.AZ ?? 2.3); await shootW(nm, c.clone().add(V(Math.sin(a) * 1.7, 0.75, Math.cos(a) * 1.7)), c, 45, 720, 480); hid.forEach(o => { o.visible = true; }); };
const step = async () => {
  await yieldNow(); vt += 1000 / 30; n++;
  const due = timers.filter(t => t.at <= vt).sort((a, b) => a.at - b.at); timers = timers.filter(t => t.at > vt); due.forEach(t => { try { t.f(...t.a); } catch (e) { R.timerErr = e.message; } });
  for (let i = 0; i < 4; i++) await Promise.resolve();
  const q = rafs; rafs = []; q.forEach(([, f]) => f(vt)); await yieldNow();
  const say = sayNow(), t = +((vt - T0) / 1000).toFixed(1); if (say !== R.say) { R.say = say; R.says.push(t + ' ' + say); }
  const g = gl(); if (g !== lastG) { R.gloves.push(t + ' ' + g + ' | ' + say); lastG = g; }
  const k = keloGroup.position; if (lastPos && Math.hypot(k.x - lastPos.x, k.z - lastPos.z) > 0.25) R.jumps.push([t, say, 'he', r2(Math.hypot(k.x - lastPos.x, k.z - lastPos.z))].join(' ')); lastPos = k.clone();
  if (T1.shot) { const nm = T1.shot; weldRig.group.children.forEach(o => { if (window.SHEET && !/Glove/.test(o.name)) o.visible = false; }); await close(nm + '-back'); await close(nm + '-palm', 'right', V(-0.2, -0.45, 0.6)); if (window.SHEET) await close(nm + '-near', 'right', V(0.16, 0.2, 0.3)); T1.shot = null; }
  if (window.SHOTS && window.FILM && /gloves/i.test(say) && weldRig.active && n % window.FILM === 0) await close('film-' + String(n).padStart(5, '0'), 'right', V(0.25, 0.7, 1.5));
  { const b = V(0, 0, 0); for (const sd of ['left', 'right']) { const q = P(sd).sub(k), key = 'pv' + sd, d = last[key] ? cm(q.distanceTo(last[key])) : 0; last[key] = q; if (d > 11 && !state.isWalking) (R.fast = R.fast || []).push([t, sd, d, gl().includes('oo') ? 'gloved' : 'bare', keloHand.up ? 'up' + keloHand.up.t.toFixed(2) : keloHand.down ? 'down' + keloHand.down.t.toFixed(2) : '-', keloClip.cur && keloClip.cur.name, 'w' + r2(keloIK['reachW' + sd[0].toUpperCase()]), say.slice(0, 30), weldRig.active ? 'rig ' + (weldRig.pose ? weldRig.pose.kind + ' ' + (weldRig.pose.side || weldRig.pose.hold) : 'none') + ' ik ' + (weldRig.ik[sd] || []).map(r2).join() + ' was ' + (last['ik' + sd] || '') + ' yaw ' + r2(keloGroup.rotation.y) : ''].join(' ')); last['ik' + sd] = (weldRig.ik[sd] || []).map(r2).join() + ' ' + (weldRig.pose ? weldRig.pose.kind : 'none') + ' y ' + r2(keloGroup.rotation.y) + ' trip ' + Boolean(indoorTrip.pose); } }
  const H = keloHand;
  for (const [nm, o] of [['take', H.up], ['put', H.down]]) if (o) {
    const rec = nm === 'take' ? lastUp : lastDown;
    if (!rec || rec.o !== o) { const r = { o, nm, t, say, item: o.obj.userData.amName || o.obj.name || o.obj.userData.itemName || '', w: 0 }; R.hand.push(r); if (nm === 'take') lastUp = r; else lastDown = r; }
    const r = nm === 'take' ? lastUp : lastDown, near = nm === 'take' ? !o.attached : !o.rest;
    if (near && _hoReach.l) { r.l = cm(P('left').distanceTo(_hoReach.l)); r.r = cm(P('right').distanceTo(_hoReach.r)); const b = new THREE.Box3().setFromObject(o.obj); r.box = [cm(b.distanceToPoint(P('left'))), cm(b.distanceToPoint(P('right')))].join('/'); r.out = cm(Math.hypot((b.min.x + b.max.x) / 2 - k.x, (b.min.z + b.max.z) / 2 - k.z)); r.up = cm((b.min.y + b.max.y) / 2 - k.y); if (window.SHOTS && !r.shot && o.t > o.contact - 0.05) { r.shot = 1; await snap(nm + '-' + R.hand.length); } }
  }
  const f = keloReach.fn; if (f) { let q2 = null; try { q2 = f(); } catch (e) {} if (q2) for (const [sd, nm] of [['l', 'left'], ['r', 'right']]) { if (keloIK['reachW' + sd.toUpperCase()] < 0.5) continue; const p = q2.isVector3 || Number.isFinite(q2.x) ? V(q2.x, q2.y, q2.z) : q2[sd]; if (!p) continue; if (state.isWalking && !keloReach.held) continue; const c = cm(P(nm).distanceTo(p)), e = R.targets[say + ' ' + nm] || (R.targets[say + ' ' + nm] = { n: 0, max: 0, sum: 0 }); e.n++; e.sum += c; e.end = c; if (c > e.max) e.max = c; } }
  if (carriedObject && carriedObject.parent === keloGroup) { const b = new THREE.Box3().setFromObject(carriedObject), pl = ['left', 'right'].map(s => cm(b.distanceToPoint(P(s)))), e = R.carry[say] || (R.carry[say] = { n: 0, near: 0, far: 0 }); e.n++; e.near = Math.max(e.near, Math.min(...pl)); e.far = Math.max(e.far, Math.max(...pl));
    const c = b.getCenter(V(0, 0, 0)); if (lastCarry && lastObj === carriedObject && c.distanceTo(lastCarry) > 0.25) R.jumps.push([t, say, 'carried', r2(c.distanceTo(lastCarry))].join(' ')); lastCarry = c; lastObj = carriedObject; } else lastObj = null;
  const sets = [nitrileGloves, weldGloves, ...(typeof workGloves !== 'undefined' ? Object.values(workGloves) : [])];
  sets.forEach((s, si) => { for (const side of ['left', 'right']) { const G = s && s[side], id2 = si + side; if (!G || !G.group.visible || G.at === 'thrown') { last[id2] = null; continue; } const a = G.parts[0].mesh.geometry.attributes.position.array, p = []; for (let i = 0; i < a.length; i += 60) p.push(a[i] + G.group.position.x - k.x, a[i + 1] + G.group.position.y, a[i + 2] + G.group.position.z - k.z); if (last[id2] && last[id2].length === p.length) { let m = 0; for (let i = 0; i < p.length; i += 3) m = Math.max(m, Math.hypot(p[i] - last[id2][i], p[i + 1] - last[id2][i + 1], p[i + 2] - last[id2][i + 2])); if (cm(m) > 14) R.gloveJumps.push([t, say, side, G.at, cm(m)].join(' ')); } last[id2] = p; } });
  if (window.SHOTS && window.SHOT && new RegExp(window.SHOT, 'i').test(say)) { shotN[say] = (shotN[say] || 0) + 1; if (shotN[say] % (window.EVERYF || 45) === 20) await snap(say.replace(/\W+/g, '-').slice(0, 30) + '-' + shotN[say]); }
};
const until = async (test, maxS) => { const e = vt + maxS * 1000; while (!test() && vt < e) await step(); return test(); };
const calm = async () => { for (let q = 0; q < 10; q++) { if (await until(() => keloIsFree() && !indoorTrip.active && !state.isWalking && !state.isBusy && !state.isPracticing && wsHandsFree(), 40)) return true; state.isBusy = state.isPracticing = false; if (carriedObject) setCarriedObject(null); } return false; };
if (KEY === 'garage' && !AT) { maintPartsMissing = () => []; const nm = window.CAR || 'A blue pickup truck'; state.belongings.push({ name: nm, category: 'vehicle' }); if (typeof invalidateOwnedCache === 'function') invalidateOwnedCache(); const v = registerVehicle(nm); if (v) { v.fuel = 100; JOB.vehicle = v; R.car = v.name + ' ' + v.kind; } else R.car = 'none'; }
state.isBusy = false; state.isPracticing = false; R.calm = await calm();
{ const p = WORKSHOP_SITE; if (state.riding) R.riding = 1; else state.botPos = { x: p.x, z: p.z + 14 }; if (!state.riding) state.targetPos = { ...state.botPos }; for (let i = 0; i < 20; i++) await step(); R.says.length = 0; lastPos = null; R.jumps.length = 0; }
if (!AT) { const d = WORKSHOP_MACHINES[KEY]; R.missing = missingSupplies(d, JOB); }
const c0 = Object.fromEntries(Object.keys(WORKSHOP_SUPPLIES).map(k => [k, typeof workshopSupplyLeft === 'function' ? workshopSupplyLeft(k) : 0]));
const close = async (nm, side = 'right', off = null) => { const keep = new Set([keloGroup, weldRig.group, ...[nitrileGloves, workGloves.heat, workGloves.cut].flatMap(q => q.left ? [q.left.group, q.right.group] : [])]), hid = []; scene.children.forEach(o => { if (!keep.has(o) && !o.isLight && o.visible) { o.visible = false; hid.push(o); } }); const c = P(side), y = keloGroup.rotation.y, o = (off || V(0.35, 0.45, 0.55)).clone().applyAxisAngle(V(0, 1, 0), y); const bg = scene.background, fg = scene.fog; scene.background = new THREE.Color(0xd9dee3); scene.fog = null; await shootW(nm, c.clone().add(o), c, window.FOV || 40, 480, 400); scene.background = bg; scene.fog = fg; hid.forEach(q => { q.visible = true; }); };
const standAct = async ctx => { const kind = d0.gloves; let t = vt; T1.on = await (kind === 'nitrile' ? nitrileOn(ctx) : workGloveOn(ctx, kind)); T1.onS = (vt - t) / 1000; T1.worn = gl();
  if (window.SHOTS) { Object.assign(weldRig, { active: true, face: keloGroup.rotation.y }); weldRig.pose = null; weldArmsAsDrawn(); for (const grip of [0, 0.5, 1]) { weldRig.pose = { kind: 'glove', worn: 'right', hold: 'left', arm: 'on', target: v => keloGroup.localToWorld(v.set(-0.3, 1.3, 0.5)), gripWorn: grip, gripHold: grip }; await ctx.wait(1500); T1.shot = 'grip-' + grip; while (T1.shot) await ctx.wait(30); } weldRig.pose = null; await ctx.wait(300); weldRig.active = false; }
  t = vt; T1.off = await (kind === 'nitrile' ? nitrileOff(ctx) : workGloveOff(ctx)); T1.offS = (vt - t) / 1000; return true; };
const sheetAct = async ctx => {   // SHEET=1: every kind on his hands (set on, not pulled on), open, round a 25 mm bar and close up
  const kinds = { nitrile: nitrileGloves, welding: weldGloves, heat: workGloves.heat, cut: workGloves.cut };
  await workGloveLoad(workGloves.heat); await workGloveLoad(workGloves.cut); await nitrileLoad(); weldGlovesLoad(); for (let i = 0; i < 200 && !weldGloves.left; i++) await ctx.wait(100);
  Object.assign(weldRig, { active: true, face: keloGroup.rotation.y }); weldArmsAsDrawn(); const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0xa8adb3, metalness: 0.7, roughness: 0.35 })); window.BAR = bar;
  for (const [kind, set] of Object.entries(kinds)) { if (!set.left) { T1[kind] = 'not loaded'; continue; }
    nitrileSettle(); state.weldSetup.glovesAt = kind === 'welding' ? 'hands' : null; weldGlovesSettle(kind === 'welding' ? 'hands' : null); Object.values(workGloves).forEach(workGloveSettle);
    if (kind === 'nitrile') ['left', 'right'].forEach(k => Object.assign(set[k], { at: 'on', sl: 0, d: 0, key: '' })); else if (set.kind) { set.st = {}; weldGlovesSettle('hands', set); }
    for (const [nm, grip] of [['open', 0], ['bar', 0.87], ['fist', 1]]) { weldRig.pose = { kind: 'glove', worn: 'right', hold: 'left', arm: 'on', target: v => keloGroup.localToWorld(v.set(-0.3, 1.3, 0.5)), gripWorn: grip, gripHold: grip }; await ctx.wait(1200);
      const h = keloRightHand; if (nm === 'bar') { h.add(bar); bar.position.set(-0.044, -0.082, 0); bar.rotation.set(Math.PI / 2, 0, 0); } T1.shot = kind + '-' + nm; while (T1.shot) await ctx.wait(30); if (bar.parent) bar.parent.remove(bar); } }
  weldRig.pose = null; nitrileSettle(); Object.values(workGloves).forEach(workGloveSettle); state.weldSetup.glovesAt = null; weldGlovesSettle(null); await ctx.wait(300); weldRig.active = false; T1.on = true; return true; };
const RUN = () => AT ? goIntoWorkshop({ title: 'glove test', stops: [{ key: KEY, floor: d0.floor, act: window.SHEET ? sheetAct : standAct }] }) : runMachineJob(KEY, JOB, 'Live');
let done = null, fails = 0; log('start', (rNow() - T0) / 1000 | 0);
for (let q = 0; q < 5; q++) { done = null; const g0 = vt; RUN().then(r => { done = r; }, e => { done = 'threw ' + e.message + e.stack.slice(0, 300); }); await until(() => done !== null, 900); if (AT ? T1.on !== undefined : done !== false || vt - g0 > 60000) break; await calm(); for (let i = 0; i < 300; i++) await step(); }
R.first = done; R.bubble = state.speechBubble; log('first visit', done, (vt - T0) / 1000 | 0, 's game', (rNow() - T0) / 1000 | 0, 's real');
for (let v = 0; v < 6 && (workshopState().cycles || []).length; v++) {
  const rec = workshopState().cycles[0]; if (rec.alone) rec.startAt = Date.now() - rec.durMs - 1000; else rec.doneMs = rec.durMs;
  await calm();
  let r = null; R.says.push('--- collect ' + rec.key); wsCollectCycle(rec).then(x => { r = x; }, e => { r = 'threw ' + e.message; }); await until(() => r !== null, 400); if (r === null) R.stuck = R.says.slice(-4); (R.collect = R.collect || []).push(r); if (r === null) break; log('collect', rec.key, r); if (r === false && ++fails > 3) break;
}
R.made = (workshopState().made || []).slice(-1).map(m => m.name || m); R.left = (workshopState().cycles || []).length; R.gameS = (vt - T0) / 1000 | 0; R.realS = (rNow() - T0) / 1000 | 0; R.frames = n; delete R.say; if (AT) R.T1 = T1;
R.hand.forEach(h => { delete h.o; delete h.w; delete h.shot; }); R.hand = R.hand.map(h => [h.t, h.nm, h.item, 'palm-target L' + h.l, 'R' + h.r, 'to box ' + h.box, 'out ' + h.out, 'up ' + h.up, '|', h.say].join(' '));
R.targets = Object.entries(R.targets).filter(([, e]) => e.end > 20 || e.max > 45).map(([k, e]) => k + ' max ' + e.max + ' end ' + e.end + ' mean ' + (e.sum / e.n).toFixed(0)); R.carry = Object.entries(R.carry).filter(([, e]) => e.far > 12).map(([k, e]) => k + ' near ' + e.near + ' far ' + e.far);
if (!window.FULL) { R.says = R.says.length > 40 ? R.says.slice(0, 60) : R.says; } R.fast = (R.fast || []).slice(0, 40); R.jumps = R.jumps.filter(j => !/scooter|Heading to/.test(j)).slice(0, 10); R.gloveJumps = R.gloveJumps.slice(0, 10); delete R.bare;
R.supplies = Object.keys(c0).map(k => [k, c0[k], typeof workshopSupplyLeft === 'function' ? workshopSupplyLeft(k) : 0]).filter(a => a[1] !== a[2]).map(a => a.join(' ')).join(', ');
return R;
