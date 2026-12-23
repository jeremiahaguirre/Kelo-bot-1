// Where in the yard can an implement stand so that its machine backs it in and drives off again, from the yard and back, without a jump?
// (@OPS@: implement keys; every spot 2 m apart, four ways round; the machine's own planner, farmRoundPath, says)
const F = farmState(), U = FARM_U; F.hitch = null; const OPS = '@OPS@'.split(','), away = ['plough', 'disc', 'drill']; for (const k in FARM_IMPLEMENTS) F.owned[k] = true;
const spot0 = farmImplParkSpot; farmImplParkSpot = k => away.includes(k) ? farmWorld(150, 40 + 25 * away.indexOf(k)) : spot0(k); farmRenderImplements(); await wait(25000);   // (out of the yard, and the map of what is drawn there made anew)
const DIR = { N: Math.PI, S: 0, E: Math.PI / 2, W: -Math.PI / 2 }, big = { plough: 1, disc: 1 };
for (const k of OPS) { const v = farmMachineOf(big[k] ? 'bigtractor' : 'tractor'), m = vehicleMeshes[v.id]; const entry = [[40, 17, 'E'], [56, 14, 'W'], [36, 24, 'N'], [35, 42, 'N'], [30, 47, 'W']]; const out = [];
  await own(() => farm2Locked(async () => { v.fuel = 95; await farmDrive(v, farmWorld(46, 17)); F.hitch = { vid: v.id, impl: k }; await wait(500);
    const me = drvRiding(), hook = m.userData.hitch.getWorldPosition(new THREE.Vector3()), d = Math.hypot(hook.x - m.position.x, hook.z - m.position.z), tool = farmTurnTool(me); console.log('~' + k + ' turnR ' + me.turnR.toFixed(1) + ' len ' + me.len.toFixed(1) + ' half ' + me.half.toFixed(1) + ' hook ' + d.toFixed(1) + ' tool ' + JSON.stringify(tool));
    const P0 = { ...state.botPos }, H0 = state.botRotY, at = (p, h, f) => { const a = state.botPos, b = state.botRotY; state.botPos = p; state.botRotY = h; try { return f(); } finally { state.botPos = a; state.botRotY = b; } };
    let n = 0; const good = [];
    const LIST = [@LIST@]; for (const [xm, dm, D] of LIST) { const h = DIR[D], t = farmWorld(xm, dm); good.push([xm, dm, D, { x: t.x + Math.sin(h) * d, z: t.z + Math.cos(h) * d }, h]); }   // (none: the whole yard, slow)
    if (!LIST.length) for (let xm = 6; xm <= 70; xm += 3) { for (let dm = 14; dm <= 54; dm += 3) for (const D in DIR) { const h = DIR[D], t = farmWorld(xm, dm), p = { x: t.x + Math.sin(h) * d, z: t.z + Math.cos(h) * d }, run = q => ({ x: p.x + Math.sin(h) * q, z: p.z + Math.cos(h) * q, h });
        const ok = at(p, h, () => { const path = []; for (let q = 0; q <= 9; q += 1.5) path.push(run(q)); return farmPathClear(me, path); }); if (ok) good.push([xm, dm, D, p, h]); } await wait(1); }
    console.log('~' + k + ' static ' + good.length + ' ' + good.map(g => g[0] + '/' + g[1] + g[2]).join(' '));
    for (const g of good) { const [xm, dm, D, p, h] = g, r = []; for (const [ex, ed, eh] of entry) { const e = farmWorld(ex, ed); const path = at(e, DIR[eh], () => farmPathClear(me, [{ ...e, h: DIR[eh] }, { ...e, h: DIR[eh] }]) ? farmRoundPath(me, p, h, 'back') : null); r.push(path ? (path.length * 0.35).toFixed(0) : path === null ? '-' : 'x'); await wait(1); } out.push(xm + '/' + dm + D + ' ' + r.join(',')); if (/\d/.test(r.join())) console.log('~' + k + ' ' + out[out.length - 1]); }
    F.hitch = null; return true; })); console.log('~' + k + ' ways: ' + out.filter(q => /\d+(,|$)/.test(q.split(' ')[1])).join(' | ')); }
