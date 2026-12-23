(() => { const S = window.__solid, f0 = S.frame, tr = S.tr = [], g = a => +a.toFixed(2); let k = 0; S.frame = ms => { f0(ms); const p = state.botPos; if (p.z < -96 || p.z > -92 || p.x < 33.7 || k++) return;
 const d = worldObstacles.filter(o => o.drawn && Math.abs(o.x - 53) < 9 && Math.abs(o.z + 94) < 9).map(o => g(o.x) + ',' + g(o.z)); tr.push('drawn ' + d.length + ' ' + d.join(' '));
 for (const z of [-100.6, -97, -94.1, -91, -87.4]) { const r = []; for (let x = 46; x < 60; x += 0.25) r.push(g(keloFloorAt(x, z))); tr.push('z ' + z + ': ' + r.join(' ')); } }; })()
