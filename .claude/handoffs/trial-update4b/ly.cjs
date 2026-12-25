// ly.cjs: the paver's haul as planned (loading place out and home) for several places of one machine, in the play's own fleet. LAY='kind,x,z,r;...'
const p4 = require('./x4.cjs').p4, s = p4.play.toString(), pre = s.slice(0, s.indexOf('  // metres driven'));
const src = pre + `
  const V = k => state.vehicles.find(v => v.kind === k), ll = V('lowloader'), pv = V('paver'), home = { x: pv.x, z: pv.z, rotY: pv.rotY };
  await step('fleet', async () => state.vehicles.map(v => [v.kind, +v.x.toFixed(1), +v.z.toFixed(1)].join()).join(' | '), 1000);
  for (const l of arg.lay) { const was = []; for (const m of l.split('+')) { const q = m.split(','), so = V(q[0]); if (so) { was.push([so, so.x, so.z, so.rotY]); Object.assign(so, { x: +q[1], z: +q[2], rotY: +q[3] }); } }
   if (!arg.drop) for (const [nm, at, to] of [['out', home, { x: 72, z: -140 }], ['home', { x: 68.6, z: -132.9, rotY: 0 }, home]]) { Object.assign(pv, at); renderVehicles3D(); await wait(1200);
    await step(l + ' ' + nm, async () => { const t0 = performance.now(), p = await llLoadPlace(pv, ll, to); return JSON.stringify(p, (k, q) => typeof q === 'number' ? +q.toFixed(1) : q) + ' ' + Math.round(performance.now() - t0) + ' ms'; }, 60000); }
   if (arg.drop) await step(l + ' DROP', async () => { Object.assign(pv, home); renderVehicles3D(); await wait(300); const p = await llLoadPlace(pv, ll, { x: 72, z: -140 }); if (!p) return 'no load';
     const face = p.back ? p.rotY + Math.PI : p.rotY, vb = parkBody(pv, vehicleMeshes[pv.id]), rf = (LL_DECK_REAR - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U, ah = (p.back ? -(vb.cx - vb.len / 2) : vb.cx + vb.len / 2) + 1.5 * HV_U - rf, fx = Math.cos(face), fz = -Math.sin(face);
     const old = { x: ll.x, z: ll.z, rotY: ll.rotY }; Object.assign(ll, { x: p.x + fx * ah, z: p.z + fz * ah, rotY: face, trailerYaw: 0, load: pv.id }); Object.assign(pv, { x: p.x + fx * (ah - 11), z: p.z + fz * (ah - 11), rotY: p.rotY }); vehicleMeshes[ll.id].userData.llAxle = null; vehicleMeshes[ll.id].userData.llLastK = null; renderVehicles3D(); await wait(1200);
     const foot = { x: 72, z: -140 }, heads = llHeadsAt(foot, LL_TRANSPORT_HEADS), here = { x: ll.x, z: ll.z, h: ll.rotY + Math.PI / 2 }, gl = vb.len / 2 + 0.8 * HV_U, log = [], t0 = performance.now(); let got = null;
     const pick = async (list, tag) => { for (const q of list) { const o = await llWayOut(ll, q.d, q.h); let w = null; if (o) { const to = { x: q.w.x, z: q.w.z, h: q.h + Math.PI / 2 }; w = (await articInSlices(articWayJob(ll, LL_ARTIC.sized(ll), here, to, [to]))).length; } log.push(tag + ' ' + [q.d.x, q.d.z, q.h].map(n => n.toFixed(1)) + (o ? ' out' : ' shut') + (w ? ' way' : '')); if (o && w) return q; } return null; };
     got = await pick(llUnloadPoses(ll, foot, gl, heads, LL_SHORT_RUN, true, pv), 'site');
     if (!got) for (const c of llDropsNear(ll, pv, foot, LL_DROP.STEP)) { if (!(await llTracksOn(pv, c, foot))) { log.push('no tracks ' + [c.x, c.z].map(Math.round)); continue; } got = await pick(llUnloadPoses(ll, c, gl, llHeadsAt(c, heads), LL_SHORT_RUN, true, pv), 'at ' + [c.x, c.z].map(Math.round) + ' r' + Math.round(c.r)); if (got) break; }
     Object.assign(ll, old, { load: null }); delete ll.load; vehicleMeshes[ll.id].userData.llAxle = null; vehicleMeshes[ll.id].userData.llLastK = null; Object.assign(pv, home); renderVehicles3D(); await wait(500);
     return (got ? 'GOT ' : 'NONE ') + log.join(' ; ') + ' ' + Math.round(performance.now() - t0) + ' ms load ' + [p.x, p.z, p.rotY].map(n => +n.toFixed(1)) + (p.spare ? ' SPARE' : ''); }, 90000);
   was.forEach(([v, x, z, rotY]) => Object.assign(v, { x, z, rotY })); } }`;
module.exports = { ly: { ...p4, play: { toString: () => src }, arg: { ...p4.arg, drop: process.env.DROP, lay: (process.env.LAY || 'none').split(';') } } };
