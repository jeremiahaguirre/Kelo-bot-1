// The clock of scripts/solid-check.cjs with a second way to run, for scripts that measure how long a frame takes (hitches, set-off, grass-late, same-ways): C.honest = true: the real
// time within a frame counts, and a frame that takes long is long in the game too. Kept out of solid-check.cjs, which is frozen while live is counted. Fails when that clock's text changes.
const { CLOCK } = require('./solid-check.cjs'); let text = String(CLOCK);
const put = (a, b) => { if (text.split(a).length !== 2) throw new Error('clock-honest.cjs: solid-check.cjs reads otherwise now: ' + a.slice(0, 60)); text = text.replace(a, () => b); };
put('performance.now = () => now + Math.min(40, looks++ * 0.008);', 'performance.now = () => (C.honest ? now + real() - C.base : now + Math.min(40, looks++ * 0.008));');
// (four slices of timers and then the frame, each with all that hangs on it done before the next; C.frame gets when they began and ended, in real ms)
put('  C.go = async ms => {', `  C.honest = false; C.base = 0; C.frame = null;
  const slice = async f => { const a = C.base = real(); f(); await breathe(); const b = real(); now += b - a; C.base = b; return [a, b]; };
  C.goHonest = async ms => {
    const v0 = now, T = []; C.base = real(); s = Math.imul(++turn, 0x9E3779B1) + seed >>> 0;
    for (let i = 1; i <= 4; i++) { now = Math.max(now, v0 + ms * i / 4); const due = [...timers].filter(([, t]) => t.at <= now).sort((x, y) => x[1].at - y[1].at || x[0] - y[0]); if (due.length) T.push(await slice(() => { for (const [k, t] of due) { if (!timers.has(k)) continue; if (t.e) t.at = Math.max(now, t.at + t.e); else timers.delete(k); call(t.f, t.a); } })); if (out) { await C.idle(); C.base = real(); } }
    T.push(await slice(() => { const fr = frames, at = now; frames = []; for (const [, f] of fr) call(f, [at]); })); if (C.frame) C.frame(T); if (out) await C.idle(); C.base = real();
  };
  C.go = async ms => { if (C.honest) return C.goHonest(ms);`);
module.exports = { CLOCK: (0, eval)('(' + text + ')') };
