// In the page, for scripts/play-check.cjs and scripts/all-jobs.cjs --hands 1 (BUG-699): what stays in his hands though no running step wants it.
// A thing is STRAY from the moment he was free with it in his hands (the job that took it up is over) for as long as no card since then names it;
// VANISHED (below) is what was gone out of them; OFF CARD is the time a card says nothing of it while a job runs (a question, not an answer: look at the picture). __held.sum(): all over 20 s.
{
  const C = window.__clock, go = C.go, LONG = 20, S = [], small = /^(a|an|the|of|with|and|for|his|its|pair|bag|box|kg|ft|in)$/;
  const words = t => String(t || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !small.test(w)).map(w => w.replace(/(ing|es|s)$/, ''));
  const clock = () => { const h = worldNow().hour; return Math.floor(h) + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'); };
  // VANISHED: out of his hands with nothing that sets it down, hands it over, eats or stows it. Two ways: put away because he could not set it down just then
  // (walking, riding: js/kelo-handoff.js keloHandoffSwap without a step's own stow), or simply taken out of the world.
  const V = [], told = new WeakSet(), cur = new Map(); let at = 0;
  const gone = (o, how, held) => { if (told.has(o)) return; told.add(o); const n = String(o.userData && o.userData.itemName || o.name || 'a prop').slice(0, 60); V.push({ name: n, by: (new Error().stack || '').split('\n').map(l => (l.match(/at (?:async )?(?:Object\.)?([\w$.]+) \(/) || [])[1]).filter(f => f && !/^(gone|tick|keloHandoffSwap|setCarriedObject|window|C)$/.test(f)).slice(0, 6).join(' < '), his: ownedItemNames().some(q => q.toLowerCase() === n.toLowerCase()), how, hour: clock(), at: +(C.now / 1000).toFixed(1), held: held === undefined ? null : Math.round(held), card: String(state.moodTitle || '-').slice(0, 80) }); };
  { const swap = keloHandoffSwap, timed = updateCarriedObject; let own = false; updateCarriedObject = function () { own = true; const c = (typeof carriedObject !== 'undefined' ? carriedObject : undefined), n = c && c.userData.itemName; try { return timed.apply(this, arguments); } finally { own = false; if (c && n && (typeof carriedObject !== 'undefined' ? carriedObject : undefined) !== c && ownedItemNames().some(q => q.toLowerCase() === n.toLowerCase()) && categorizeItem(n) !== 'food') { told.delete(c); gone(c, 'put away by the clock', (cur.get(c) || {}).s); } } };
    keloHandoffSwap = function (old, obj, opts) { const r = swap.apply(this, arguments); if (old) { if (opts && opts.stow || own) told.add(old); else if (keloHand.stows.some(q => q.obj === old) || !old.parent) gone(old, 'shrunk away: he could not set it down then', (cur.get(old) || {}).s); else told.add(old); } return r; }; }
  const tick = dt => {
    const c = (typeof carriedObject !== 'undefined' ? carriedObject : undefined), k = (typeof keloHeldTool !== 'undefined' && keloHeldTool ? keloHeldTool.obj : undefined), now = new Set([c, k].filter(Boolean)), t = String(state.moodTitle || '-').slice(0, 80), free = keloIsFree() && !(typeof indoorTrip !== 'undefined' && indoorTrip.active);
    for (const [o, s] of cur) if (!now.has(o)) { s.to = +(C.now / 1000).toFixed(1); cur.delete(o); if (o === s.carried && !o.parent) gone(o, 'taken out of the world', s.s); }
    for (const o of now) {
      let s = cur.get(o); if (!s) { const u = o.userData || {}; s = { name: String(u.itemName || u.kind || o.name || 'a prop').slice(0, 60), from: +(C.now / 1000).toFixed(1), hour: clock(), s: 0, stray: 0, off: 0, cards: {}, loose: false }; Object.defineProperty(s, 'carried', { value: o === c ? o : null }); cur.set(o, s); S.push(s); }
      const w = words(s.name + ' ' + (o.userData && o.userData.itemName || '')), says = words(t).some(q => w.includes(q));
      s.s += dt; if (free) s.loose = true; if (says && !free) s.loose = false;
      if (s.loose) { s.stray += dt; s.cards[t] = (s.cards[t] || 0) + dt; if (!s.since) s.since = clock(); } else if (!says) { s.off += dt; s.cards[t] = (s.cards[t] || 0) + dt; }
    }
  };
  window.__held = { all: S, vanished: V, reset() { S.length = 0; V.length = 0; cur.clear(); }, sum(what = 'stray') { return S.filter(s => s[what] > LONG).map(s => ({ ...s, s: Math.round(s.s), stray: Math.round(s.stray), off: Math.round(s.off), cards: Object.entries(s.cards).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + Math.round(v)) })); } };
  C.go = async ms => { await go(ms); if (C.now - at >= 250) { const dt = Math.min(0.5, (C.now - at) / 1000); at = C.now; tick(dt); } };
}
