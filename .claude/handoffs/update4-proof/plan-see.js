(async () => { __pictures(false); const out = []; let jobs = 0, was = null; const f0 = solidPlanFrame; let ms = 0;
  const C = __clock, w = function () { const t = C.real(); try { return f0(); } finally { ms += C.real() - t; if (solid.planJob && solid.planJob !== was) jobs++; was = solid.planJob; } }; keloFrameHooks.forEach(h => { if (h.fn === f0) h.fn = w; });
  for (let i = 0; i < 40; i++) { ms = 0; jobs = 0; let on = 0; const r = await __frames(100, 1000 / 60); if (solid.planJob) on = 1; const m = r.reduce((a, q) => a + q[1], 0) / 100;
    out.push([Math.round(C.now / 1000), +keloGroup.position.x.toFixed(1), +keloGroup.position.z.toFixed(1), indoorTrip.active ? 1 : 0, +(indoorTrip.pos ? indoorTrip.pos.y : 0).toFixed(1), 'solid ' + m.toFixed(2), 'plan ' + (ms / 100).toFixed(2), 'jobs ' + jobs, on, (state.moodTitle || '').slice(0, 30)].join(' ')); }
  return out; })()
