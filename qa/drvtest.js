// Driving rules: SCEN=cliff|road|meet (comma list). Shots with SHOTS=1.
const SC = {
  cliff: { veh: [['A dump truck', 65.3, -21.5, Math.PI / 2]], drive: 0, to: [67.2, -6], shotAt: [30000, 70000, 110000, 150000], cam: [[84, 34, -10, 65, -24]] },
  road: { veh: [['A dump truck', 21.4, -1.2, 0]], drive: 0, to: [62, 6.5], shotAt: [60000], cam: [[44, 62, 34, 42, 3]] },
  block: { veh: [['A dump truck', 21.4, -1.2, 0], ['An excavator', 46, 4.6, 0.2]], drive: 0, to: [62, 6.5], shotAt: [40000], cam: [[46, 26, 26, 46, 5]] },
  meet: { veh: [['A dump truck', 19.5, -2.8, 0], ['An excavator', 30, -2.4, 0.3]], drive: 0, to: [44, 1.6], shotAt: [30000, 90000], cam: [[31, 30, 18, 31, -1]] }
};
module.exports = async (page, h) => {
  const list = (process.env.SCEN || 'cliff,road,meet').split(',');
  await h.ev(LV => { trySetHour(11.5); state.isPracticing = true; setGraphicsLevel(LV, true); const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(st); }, process.env.LOW ? 'fast' : 'balanced');
  for (const name of list) {
    const S = SC[name];
    const info = await h.ev(([S, name]) => {
      if (window.__iv) clearInterval(window.__iv);
      state.riding = null; state.vehicles.splice(0); renderVehicles3D(); drvLog.length = 0;
      const vs = S.veh.map(([n, x, z, r]) => { state.toolInventory.push(n); const v = registerVehicle(n); v.fuel = 80; v.x = x; v.z = z; v.rotY = r; return v; });
      renderVehicles3D();
      const v = vs[S.drive], type = vehicleTypeFor(v.name);
      state.riding = v.id; state.ridingSpeed = type.speed; state.ridingMode = type.mode; state.botPos = { x: v.x, z: v.z }; state.botRotY = v.rotY + Math.PI / 2;
      const to = { x: S.to[0], z: S.to[1] };
      state.targetPos = { ...to };
      window.__trace = { pts: [], bad: 0, hit: 0, minGap: 99 };
      window.__iv = setInterval(() => {
        state.targetPos = { ...to }; state.riding = v.id;
        const me = drvRiding(); if (!me) return;
        const p = state.botPos, hd = state.botRotY, fx = Math.sin(hd), fz = Math.cos(hd);
        window.__trace.pts.push([+p.x.toFixed(2), +p.z.toFixed(2), +hd.toFixed(2)]);
        // its four corners on bad ground? inside another vehicle?
        const px = fz, pz = -fx;
        for (const [a, b] of [[1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const cb = Math.abs(b) > 0 ? 1 : 0;
          const x = p.x + fx * a * me.len * 0.48 + px * b * me.half, z = p.z + fz * a * me.len * 0.48 + pz * b * me.half;
          if (!cb && drvBadGround(x, z)) window.__trace.bad++;
          drvOtherVehicles(me).forEach(o => { if (drvInBox(o, x, z, 0)) window.__trace.hit++; });
        }
      }, 250);
      return { id: v.id, dims: drvRiding() && { len: +drvRiding().len.toFixed(2), wid: +drvRiding().wid.toFixed(2) } };
    }, [S, name]);
    console.log('SCEN', name, JSON.stringify(info));
    const t0 = Date.now();
    let shot = 0;
    while (Date.now() - t0 < (+process.env.TMAX || 90000)) {
      await h.wait(1000);
      const el = Date.now() - t0;
      if (process.env.SHOTS && shot < S.shotAt.length && el > S.shotAt[shot]) {
        const c = S.cam[Math.min(shot, S.cam.length - 1)];
        await h.ev(c => { state.cameraMode = 'none'; camera.position.set(c[0], getAnalyticalGroundHeight(c[3], c[4]) + c[1], c[2]); controls.target.set(c[3], getAnalyticalGroundHeight(c[3], c[4]), c[4]); controls.update(); }, c);
        await h.ev(() => { if (window.__line) scene.remove(window.__line); const pts = []; window.__trace.pts.forEach(p => pts.push(new THREE.Vector3(p[0], getAnalyticalGroundHeight(p[0], p[1]) + 0.25, p[1]))); if (drvLastRoute) { pts.push(new THREE.Vector3(state.botPos.x, getAnalyticalGroundHeight(state.botPos.x, state.botPos.z) + 0.25, state.botPos.z)); } if (pts.length > 1) { const g = new THREE.BufferGeometry().setFromPoints(pts); window.__line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x00e5ff })); scene.add(window.__line); } if (window.__route) scene.remove(window.__route); if (drvLastRoute) { const q = [new THREE.Vector3(state.botPos.x, 0, state.botPos.z), ...drvLastRoute.pts.map(p => new THREE.Vector3(p.x, 0, p.z))].map(v => { v.y = getAnalyticalGroundHeight(v.x, v.z) + 0.3; return v; }); window.__route = new THREE.Line(new THREE.BufferGeometry().setFromPoints(q), new THREE.LineBasicMaterial({ color: 0xffd400 })); scene.add(window.__route); } });
        await h.wait(800); await h.shot(`drv-${name}-${shot}`); shot++;
      }
      const d = await h.ev(() => Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z));
      if (process.env.DBG) console.log('T', el, JSON.stringify(await h.ev(() => ({ r: state.riding, m: state.ridingMode, p: [state.botPos.x, state.botPos.z].map(n => +n.toFixed(2)), rot: +state.botRotY.toFixed(2), spd: +keloMotion.speed.toFixed(2), n: window.__trace.pts.length, mood: state.moodTitle, walk: state.isWalking, blk: state.walkBlocked }))));
      if (d < 1.2 && el > 3000) break;
    }
    const out = await h.ev(() => { clearInterval(window.__iv); const T = window.__trace; return { stats: drvStats, arrivedDist: +Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z).toFixed(2), samples: T.pts.length, badCorners: T.bad, hits: T.hit, log: drvLog.map(e => e.what + (e.road !== undefined ? `(road ${e.road} off ${e.offroad} found ${e.found})` : '') + (e.for ? `(${e.for})` : '') + (e.why ? `(${e.why} ${e.back})` : '')), all: window.__trace.pts.slice(-12), route: drvLastRoute && drvLastRoute.pts.map(p => [+p.x.toFixed(1), +p.z.toFixed(1)]), path: T.pts.filter((p, i) => i % 8 === 0) }; });
    console.log('RESULT', name, JSON.stringify(out));
    if (process.env.SHOTS) { await h.ev(() => { state.cameraMode = 'none'; }); await h.shot(`drv-${name}-end`); }
  }
};
