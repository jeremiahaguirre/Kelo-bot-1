// A player's clock for a slow machine: from vc.on(true) every frame is 1/60 s of game time however long it takes here (performance.now, Date, timers, frames).
// Within a frame the time runs on a fifth as fast as here (at most 8 ms), so that work spread over frames stays spread.
(() => {
  const rp = performance.now.bind(performance), rt = window.setTimeout.bind(window), raf0 = window.requestAnimationFrame.bind(window), RD = Date, base = RD.now() - rp();
  let on = false, T = 0, f0 = 0, id = 1e6; const timers = new Map(), frames = new Map();
  const now = () => on ? T + Math.min(8, (rp() - f0) * 0.2) : T + rp();
  performance.now = now;
  const wall = () => base + now();
  window.Date = new Proxy(RD, { construct: (t, a, n) => Reflect.construct(t, a.length ? a : [wall()], n), get: (t, k) => k === 'now' ? () => Math.floor(wall()) : t[k], apply: () => new RD(wall()).toString() });
  const add = (f, ms, every, a) => { const k = ++id; timers.set(k, { f, at: now() + Math.max(every ? 1 : 0, Number(ms) || 0), every: every ? Math.max(4, Number(ms) || 0) : 0, a }); return k; };
  window.setTimeout = (f, ms, ...a) => add(f, ms, false, a); window.setInterval = (f, ms, ...a) => add(f, ms, true, a);
  window.clearTimeout = window.clearInterval = k => { timers.delete(k); };
  window.requestAnimationFrame = f => { frames.set(++id, f); return id; }; window.cancelAnimationFrame = k => { frames.delete(k); };
  const call = (f, a) => { try { typeof f === 'function' ? f(...a) : (0, eval)(f); } catch (e) { rt(() => { throw e; }, 0); } };
  const due = () => { const t = now(); for (const [k, q] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (q.at <= t && timers.has(k)) { if (q.every) q.at = Math.max(t, q.at + q.every); else timers.delete(k); call(q.f, q.a); } };
  const draw = () => { const L = [...frames.values()], t = now(); frames.clear(); L.forEach(f => call(f, [t])); };
  let count = 0; const real = () => { if (on) return; due(); rt(real, 4); }, realF = () => { if (on) return; draw(); raf0(realF); };
  const ch = new MessageChannel(), step = () => { if (!on) return; count++; T += 1000 / 60; f0 = rp(); due(); draw(); if (count % 4) ch.port2.postMessage(0); else rt(step, 0); }; ch.port1.onmessage = step;
  window.vc = { on(v) { if (v === on) return; if (v) { T = now(); f0 = rp(); on = true; ch.port2.postMessage(0); } else { T = T - rp(); on = false; real(); realF(); } }, get frames() { return count; }, real: rp };
  real(); realF();
})();
