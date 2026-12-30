// In the page, for scripts/play-check.cjs and scripts/all-jobs.cjs --hands 1 (BUG-699): what stays in his hands though no running step wants it.
// A thing is STRAY from the moment he was free with it in his hands (the job that took it up is over) for as long as no card since then names it;
// Before every run __held.prove() puts a known thing into his hands and takes it out again in every way: not named, it throws and there is no run (the check
// was blind for two handoffs and said "0 things held"). Call it in an evaluate of its own, after a wait: that is where it went blind.
// VANISHED (below) is what was gone out of them; IN HIS HAND (__held.pops) anything at all taken out of the world or put into it at his palm, who did it by name; OFF CARD is the time a card says nothing of it while a job runs (a question, not an answer: look at the picture). __held.sum(): all over 20 s.
{
  const C = window.__clock, go = C.go, LONG = 20, S = [], small = /^(a|an|the|of|with|and|for|his|its|pair|bag|box|kg|ft|in)$/;
  const words = t => String(t || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !small.test(w)).map(w => w.replace(/(ing|es|s)$/, ''));
  const clock = () => { const h = worldNow().hour; return Math.floor(h) + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'); };
  // VANISHED: out of his hands with nothing that sets it down, hands it over, eats or stows it. Two ways: put away because he could not set it down just then
  // (walking, riding: js/kelo-handoff.js keloHandoffSwap without a step's own stow), or simply taken out of the world.
  const V = [], told = new WeakSet(), cur = new Map(); let at = 0, gain = 1, probing = false;
  const carried = () => (window.__heldBlind ? undefined : carriedObject), tool = () => (window.__heldBlind ? undefined : keloHeldTool.obj);   // (named straight: a name that is gone has to throw here. __heldBlind: to try the proof itself)
  const gone = (o, how, held) => { if (told.has(o)) return; told.add(o); const n = String(o.userData && o.userData.itemName || o.name || 'a prop').slice(0, 60); V.push({ name: n, by: (new Error().stack || '').split('\n').map(l => (l.match(/at (?:async )?(?:Object\.)?([\w$.]+) \(/) || [])[1]).filter(f => f && !/^(gone|tick|keloHandoffSwap|setCarriedObject|window|C)$/.test(f)).slice(0, 6).join(' < '), his: ownedItemNames().some(q => q.toLowerCase() === n.toLowerCase()), how, hour: clock(), at: +(C.now / 1000).toFixed(1), held: held === undefined ? null : Math.round(held), card: String(state.moodTitle || '-').slice(0, 80) }); };
  { const swap = keloHandoffSwap, timed = updateCarriedObject; let own = false; updateCarriedObject = function () { own = true; const c = carried(), n = c && c.userData.itemName; try { return timed.apply(this, arguments); } finally { own = false; if (c && n && carried() !== c && ownedItemNames().some(q => q.toLowerCase() === n.toLowerCase()) && categorizeItem(n) !== 'food') { told.delete(c); gone(c, 'put away by the clock', (cur.get(c) || {}).s); } } };
    keloHandoffSwap = function (old, obj, opts) { const r = swap.apply(this, arguments); if (old) { if (opts && opts.stow || own) told.add(old); else if (keloHand.stows.some(q => q.obj === old) || !old.parent) gone(old, 'shrunk away: he could not set it down then', (cur.get(old) || {}).s); else told.add(old); } return r; }; }
  // IN HIS HAND: whatever is taken off or put on within 20 cm of a palm and is not in (or was not in) the world a moment later
  const P = [], outs = [], ins = [], palm = [new THREE.Vector3(), new THREE.Vector3()], bx = new THREE.Box3(), wp = new THREE.Vector3(), sz = new THREE.Vector3(), PO = THREE.Object3D.prototype;
  const inWorld = o => { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === scene) return true; } return false; };
  const who = () => (new Error().stack || '').split('\n').map(l => (l.match(/at (?:async )?(?:Object\.)?([\w$.]+) \(/) || [])[1]).filter(f => f && !/^(who|PO\.|PO|C|window|Object3D|.*\.(add|attach|remove|removeFromParent|clear|tick))/.test(f)).slice(0, 5).join(' < ');
  const label = o => { let n = ''; o.traverse(c => { if (n) return; const u = c.userData || {}; n = u.itemName || u.machineKey || u.piece || u.realModelFile || u.kind || c.name || ''; }); return String(n || (o.type + ' of ' + o.children.length)).slice(0, 50); };
  const byPalm = o => { if (!o.isMesh && !o.isGroup && o.type !== 'Object3D') return 9; o.updateWorldMatrix(true, true); o.getWorldPosition(wp); if (wp.distanceTo(keloGroup.position) > 4) return 9; bx.setFromObject(o); if (bx.isEmpty()) return 9; const d = bx.getSize(sz).toArray().sort((a, b) => a - b); if (d[1] > 1.3 || d[2] < 0.02) return 9; [keloLeftHand, keloRightHand].forEach((h, i) => h.localToWorld(palm[i].set(0, -KELO_PALM, 0))); return Math.min(bx.distanceToPoint(palm[0]), bx.distanceToPoint(palm[1])) / 1.6; };
  { const rem = PO.remove, add = PO.add; let deep = 0;
    PO.remove = function (o) { if (deep || arguments.length !== 1 || !o || o.parent !== this || !inWorld(o)) return rem.apply(this, arguments); let c = null; deep++; try { if (!probing && byPalm(o) < 0.2) c = { o, name: label(o), by: who() }; } catch (e) {} finally { deep--; } const r = rem.apply(this, arguments); if (c) outs.push(c); return r; };
    PO.add = function (o) { const born = arguments.length === 1 && o && !o.parent && !probing; const r = add.apply(this, arguments); if (born && ins.length < 400 && !outs.some(q => q.o === o)) ins.push({ o, by: (this === scene || this === keloGroup || keloGroup.getObjectById(this.id)) ? who() : '' }); return r; }; }
  const pops = () => { const a = outs.splice(0), b = ins.splice(0), h = clock(), put = (how, name, by) => { const c = String(state.moodTitle || '-').slice(0, 60), q = P.find(q => q.how === how && q.name === name && q.card === c && q.by === by); if (q) q.n++; else P.push({ how, name, by, n: 1, hour: h, at: +(C.now / 1000).toFixed(1), card: c, way: ['up', 'down', 'pack'].filter(k => keloHand[k]).join() }); };
    for (const q of a) if (!inWorld(q.o)) put('gone', q.name, q.by); for (const q of b) if (inWorld(q.o)) { let d = 9; try { d = byPalm(q.o); } catch (e) {} if (d < 0.1) put('there', label(q.o), q.by); } };
  const tick = dt => {
    dt *= gain; pops();
    const c = carried(), k = tool(), now = new Set([c, k].filter(Boolean)), t = String(state.moodTitle || '-').slice(0, 80), idle = keloIsFree() && !indoorTrip.active, free = idle || probing;
    for (const [o, s] of cur) if (!now.has(o)) { s.to = +(C.now / 1000).toFixed(1); cur.delete(o); if (o === s.carried && !o.parent) gone(o, 'taken out of the world', s.s); }
    for (const o of now) {
      let s = cur.get(o); if (!s) { const u = o.userData || {}; s = { name: String(u.itemName || u.kind || o.name || 'a prop').slice(0, 60), from: +(C.now / 1000).toFixed(1), hour: clock(), s: 0, stray: 0, off: 0, cards: {}, loose: false }; Object.defineProperty(s, 'carried', { value: o === c ? o : null }); cur.set(o, s); S.push(s); }
      const w = words(s.name + ' ' + (o.userData && o.userData.itemName || '')), says = words(t).some(q => w.includes(q));
      s.s += dt; if (free) s.loose = true; if (says && !free) s.loose = false;
      if (s.loose) { s.stray += dt; s.cards[t] = (s.cards[t] || 0) + dt; if (!s.since) s.since = clock(); } else if (!says) { s.off += dt; s.cards[t] = (s.cards[t] || 0) + dt; }
    }
  };
  window.__held = { all: S, vanished: V, pops: P, async prove() {
    const was = { c: carriedObject, u: carriedUntil, k: keloHeldTool.obj, own: ownedItemNames, can: keloHandoffCan }, bad = [], P0 = {}, names = ['Zebra kite', 'Zebra flute', 'Zebra lamp', 'Zebra clock'];
    const make = n => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial())); g.userData.itemName = n; g.userData.ownSize = true; g.position.set(0, 1.05, 0.62); return (P0[n] = g); };
    const some = async n => { for (let i = 0; i < n; i++) await C.go(1000 / 30); }, need = (ok, what) => { if (!ok) bad.push(what); }, saw = (n, how) => V.some(v => v.name === n && how.test(v.how));
    probing = true;
    try {
      // held in his hands and by a tool's grip: 0.7 s of the clock counted for 40, so that the 20 s and the list itself are tried
      gain = 60; let g = make(names[0]); keloGroup.add(g); carriedObject = g; carriedUntil = 0; const k = make(names[1]); keloGroup.add(k); keloHeldTool.obj = k; await some(20); const L = this.sum().map(q => q.name);
      need(L.includes(names[0]), 'a thing carried over 20 s'); need(L.includes(names[1]), 'a tool held over 20 s'); gain = 1;
      // taken out of the world
      if (carriedObject === g) { keloGroup.remove(g); carriedObject = null; } keloGroup.remove(k); keloHeldTool.obj = null; await some(10); need(saw(names[0], /out of the world/), 'a thing taken out of the world');
      // shrunk away, and put away by the clock
      g = make(names[2]); keloGroup.add(g); carriedObject = g; carriedUntil = 0; keloHandoffCan = () => false; try { setCarriedObject(null); } finally { keloHandoffCan = was.can; } await some(10); need(saw(names[2], /shrunk/), 'a thing that shrinks away');
      g = make(names[3]); keloGroup.add(g); carriedObject = g; carriedUntil = 1; ownedItemNames = () => [names[3]]; try { updateCarriedObject(0); } finally { ownedItemNames = was.own; } need(saw(names[3], /clock/), 'a thing put away by the clock'); await some(20);
      // anything at his palm, gone or there out of the air
      probing = false; const m = make('Zebra coin'); keloRightHand.add(m); m.position.set(0, -KELO_PALM, 0); await some(12); keloRightHand.remove(m); await some(12); need(P.some(q => q.how === 'there' && q.name === 'Zebra coin'), 'a thing that appears at his palm'); need(P.some(q => q.how === 'gone' && q.name === 'Zebra coin'), 'a thing gone from his palm');
    } catch (e) { bad.push('error ' + (e && e.message)); } finally {
      probing = false; gain = 1; keloHandoffCan = was.can; ownedItemNames = was.own; for (const n in P0) { const o = P0[n]; if (o.parent) o.parent.remove(o); if (carriedObject === o) carriedObject = null; if (keloHeldTool.obj === o) keloHeldTool.obj = null; } if (was.c && !carriedObject) { carriedObject = was.c; carriedUntil = was.u; } if (was.k && !keloHeldTool.obj) keloHeldTool.obj = was.k;
    }
    this.reset(); if (bad.length) throw new Error('THE HELD-THINGS CHECK IS BLIND to: ' + bad.join(', ')); return 'the held-things check sees: held 20 s, a tool held 20 s, out of the world, shrunk, by the clock, at his palm';
  }, reset() { S.length = 0; V.length = 0; P.length = 0; outs.length = 0; ins.length = 0; cur.clear(); }, sum(what = 'stray') { return S.filter(s => s[what] > LONG).map(s => ({ ...s, s: Math.round(s.s), stray: Math.round(s.stray), off: Math.round(s.off), cards: Object.entries(s.cards).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + Math.round(v)) })); } };
  C.go = async ms => { await go(ms); if (C.now - at >= 250) { const dt = Math.min(0.5, (C.now - at) / 1000); at = C.now; tick(dt); } };
}
