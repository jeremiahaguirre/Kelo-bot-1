
;{ const base = vehClimbStart;
  vehClimbStart = function (v, dir, from, to) {
    const r = base.apply(this, arguments);
    try {
      const m = vehicleMeshes[v.id], T = vehicleTypeFor(v.name) || {}, C = m && T.mode !== 'water' && keloCabOf(m), W = window.__watch, L = W && (W.sides = W.sides || []);
      if (L && C) { const a = v.rotY || 0, p = vehClimb[dir === 'in' ? 'from' : 'to'], z = Math.sin(a) * (p.x - v.x) + Math.cos(a) * (p.z - v.z), x = Math.cos(a) * (p.x - v.x) - Math.sin(a) * (p.z - v.z), own = C.side || -1, d = drvSize(v, m), bx = m.userData.boardX === undefined ? (m.userData.seat || {}).x || 0 : m.userData.boardX;
        const oz = own * (d.half + 0.9), door = { x: v.x + Math.cos(a) * bx + Math.sin(a) * oz, z: v.z - Math.sin(a) * bx + Math.cos(a) * oz };
        const hit = worldObstacles.filter(o => (o.hw !== undefined || o.r > 0) && obstacleProbe(o, door.x, door.z).d < 0.4).map(o => [o.kind || o.name || o.id || o.label || Object.keys(o).filter(k => typeof o[k] !== 'number').slice(0, 4).join('/'), +(o.hw || o.r || 0).toFixed(1), +(o.hd || 0).toFixed(1)].join(':'));
        L.push([dir, v.name.slice(0, 22), Math.sign(z) === own ? 'own' : 'WRONG', +v.x.toFixed(1), +v.z.toFixed(1), +a.toFixed(2), 'off ' + (x - bx).toFixed(1) + ',' + (Math.abs(z) - d.half).toFixed(1), hit.join(' ')]); }
    } catch (e) { (window.__watch || {}).sideErr = String(e).slice(0, 200); }
    return r; }; }
;{ const dn = drvNote; drvNote = function (w, e) { if (w === 'own-side' || w === 'script-held') { const W = window.__watch, p = state.botPos; if (W) (W.sides = W.sides || []).push([w === 'own-side' ? 'roll' : 'held', String((state.vehicles.find(q => q.id === state.riding) || {}).name || '-').slice(0, 22), 'own', JSON.stringify(e).slice(0, 80), +p.x.toFixed(1), +p.z.toFixed(1)]); } return dn.apply(this, arguments); }; }
