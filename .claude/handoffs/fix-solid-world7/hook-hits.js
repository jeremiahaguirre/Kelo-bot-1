(() => { const S = window.__solid, f0 = S.frame, tr = S.tr = [], g = a => +a.toFixed(2); let last = null, n = 0;
S.frame = ms => { f0(ms); const P = keloGroup.position; let bad = null;
  for (const h of (S.hits instanceof Map ? S.hits.values() : S.hits || [])) if (!/^(seated|lying|boarding)/.test(h.how || '') && !h.vehicle) { const k = h.ms; if (h.__m !== k) { bad = h; h.__m = k; } }
  const rec = [g(performance.now() / 1000), g(P.x), g(P.y), g(P.z), state.riding ? 'ride' : '-', (state.moodTitle || '').slice(0, 40), S.step.slice(0, 30)];
  if (bad) { const v = [...(state.vehicles || [])].filter(v => vehicleMeshes[v.id]).map(v => [v.name, g(vehicleMeshes[v.id].position.x), g(vehicleMeshes[v.id].position.z), g(vehicleMeshes[v.id].rotation.y)]).filter(q => Math.hypot(q[1] - P.x, q[2] - P.z) < 8);
    if (tr.length < 300) { if (n < 1 && last) tr.push(['BEFORE', ...last]); tr.push(['HIT', bad.how, bad.what, bad.cm || bad.deep, ...rec, JSON.stringify(v)]); } n = 30; } else if (n > 0) { n--; if (n % 10 === 0) tr.push(['after', ...rec]); }
  (S.ring = S.ring || []).push(rec); if (S.ring.length > 40) S.ring.shift(); last = S.ring[0]; }; })()
