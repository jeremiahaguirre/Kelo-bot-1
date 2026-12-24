// The page's own clock for live checks: performance.now, Date.now, timers and frames all run on it. Until window.__warp is set it is the
// real time; then every frame is 1/30 s of game time (__step ms), as fast as the machine gets through them: a steady 30 frames a second for
// everything measured, and a long walk takes a third of its time or less. It stops by itself at the end of the frame in which window.__stopWhen() is
// true; `await __frames(n)` then lets n frames go by, and it stands still again (pictures, one after the other, however long each takes). Use: await page.addInitScript(liveClock), later window.__warp = true.
module.exports = () => {
  const rNow = window.__realNow = performance.now.bind(performance), rRaf = window.requestAnimationFrame.bind(window), D0 = Date.now(), n0 = rNow(), RD = Date;
  let V = n0, seq = 1, last = rNow(), rafs = []; const timers = new Map(), ch = new MessageChannel();
  window.__step = 1000 / 30;
  performance.now = () => V;
  const now = () => Math.round(D0 + V - n0);
  window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } };
  const add = (f, ms, every, a) => { const id = seq++; timers.set(id, { f, at: V + Math.max(every ? 4 : 0, +ms || 0), every: every ? Math.max(4, +ms || 0) : 0, a }); return id; };
  window.setTimeout = (f, ms, ...a) => add(f, ms, false, a); window.setInterval = (f, ms, ...a) => add(f, ms, true, a);
  window.clearTimeout = window.clearInterval = id => { timers.delete(id); };
  window.requestAnimationFrame = f => { const id = seq++; rafs.push([id, f]); return id; }; window.cancelAnimationFrame = id => { rafs = rafs.filter(r => r[0] !== id); };
  const run = (f, a) => { try { if (typeof f === 'function') f(...a); } catch (e) { window.reportError ? reportError(e) : console.error(e); } };
  const due = () => { for (const [id, t] of [...timers].filter(([, t]) => t.at <= V).sort((x, y) => x[1].at - y[1].at)) { if (!timers.has(id)) continue; if (t.every) t.at = Math.max(V, t.at + t.every); else timers.delete(id); run(t.f, t.a); } };
  let stopped = false, left = 0, then = null;
  window.__frames = n => new Promise(q => { window.__warp = stopped = true; left = n; then = q; ch.port2.postMessage(0); });
  const frame = () => {
    const r = rNow();
    // (timers between two frames in their own order: four slices a frame)
    if (window.__warp) { const s = (window.__stepMs || window.__step) / 4; for (let i = 0; i < 4; i++) { V += s; due(); } } else { V += r - last; due(); }
    last = r; const q = rafs; rafs = []; for (const [, f] of q) run(f, [V]);
    if (window.__stopWhen && window.__stopWhen()) { window.__stopWhen = null; stopped = true; }
    if (stopped) { if (left > 0 && --left === 0 && then) { const t = then; then = null; t(); } if (left > 0) ch.port2.postMessage(0); return; }
    if (window.__warp) ch.port2.postMessage(0); else rRaf(frame);
  };
  ch.port1.onmessage = frame; rRaf(frame);
};
