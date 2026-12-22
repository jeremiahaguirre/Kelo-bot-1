const { boot } = require('./fix-std-vehicles3-boot.cjs');
(async () => {
  const g = await boot({ port: 8968, seed: 42 });
  const r = await g.page.evaluate(async () => {
    decideNextAction = async () => {}; doWhenFree = () => false;
    const REG = n => state.vehicles.find(v => v.name === n) || (state.toolInventory.push(n), registerVehicle(n));
    const v = REG('A KX308 excavator'), ll = REG('A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer'); renderVehicles3D();
    for (let i = 0; i < 100 && !(vehicleMeshes[ll.id] && vehicleMeshes[v.id]); i++) await new Promise(r => setTimeout(r, 100));
    const cm = vehicleMeshes[v.id], vb = parkBody(v, cm), rampFoot = (LL_DECK_REAR - Math.cos(LL_RAMP.down) * LL_RAMP_LEN) * HV_U;
    const t0 = performance.now(); llLoadPlaceMaxMs = 0; const pl = await llLoadPlace(v, ll); pl.ms = Math.round(performance.now() - t0); pl.maxOne = Math.round(llLoadPlaceMaxMs); return { v: [v.x, v.z, v.rotY], vb, rampFoot, rows: [], pl };
    const out = { v: [v.x, v.z, v.rotY], vb, rampFoot, rows: [] };
    for (let r = 0; r <= 120; r += 12) for (let i = 0; i < 8; i++) { if (r === 0 && i) break;
      const c = { x: v.x + Math.cos(i * Math.PI / 4) * r, z: v.z + Math.sin(i * Math.PI / 4) * r };
      let best = null;
      for (const h of LL_TRANSPORT_HEADS) {
        const fx = Math.cos(h), fz = -Math.sin(h), ahead = vb.cx + vb.len / 2 + 1.5 * HV_U - rampFoot;
        const spot = { x: c.x + fx * ahead, z: c.z + fz * ahead }, foot = { x: spot.x + fx * rampFoot, z: spot.z + fz * rampFoot };
        let og = 0, oc = 0, n = 0; for (let k = 2; k <= -rampFoot + 6 + LL_RUN_IN; k += 3) { n++; if (openGroundAt(foot.x + fx * k, foot.z + fz * k, 2.2)) og++; if (obstacleClearAt(foot.x + fx * k, foot.z + fz * k, 2.2)) oc++; }
        let rt = null; if (og === n || oc === n) { const via = { x: spot.x + fx * 6, z: spot.z + fz * 6 }; rt = articRoute(ll, LL_ARTIC, { x: ll.x, z: ll.z, h: (ll.rotY || 0) + Math.PI / 2 }, { x: via.x, z: via.z, h: h + Math.PI / 2 }).length; }
        if (!best || og + oc > best.og + best.oc) best = { h: +h.toFixed(2), og, oc, n, rt };
        if (rt) break;
      }
      out.rows.push([r, i, Math.round(c.x), Math.round(c.z), openGroundAt(c.x, c.z, 2.2) ? 1 : 0, JSON.stringify(best)]);
    }
    return out;
  });
  console.log(JSON.stringify({ v: r.v, rampFoot: r.rampFoot, pl: r.pl })); r.rows.forEach(x => console.log(x.join(' ')));
  await g.close();
})();
