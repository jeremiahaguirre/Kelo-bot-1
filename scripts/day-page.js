// In the page, for scripts/play-check.cjs --diary: his day as lines in log.txt, from which scripts/day-table.mjs makes the table of the day.
//   CARD  a new card: what it says, whether he is free, where; the seconds of the card before: standing free, standing at work, on foot (and u), riding
//   ACT / END  a kind of activity he picked (js/loopguard.js tryActivity), and how it ended: ok, or the reason
//   WANT / OUT / ASK  a decision of his own, an outcome he notes down, a request sent to the Post Office
//   ANSWER  a letter of his answered (--answer)
//   SLEEP  he fell asleep
//   HOUR  money, needs, tasks, projects, what he owns
{
  const C = window.__clock, go = C.go, N = window.__notes, sec = () => (C.now - window.__from) / 1000, j = (k, o) => N.push('DAY ' + k + ' ' + JSON.stringify({ t: +sec().toFixed(1), h: hour(), ...o }));
  const hour = () => { const h = worldNow().hour; return Math.floor(h) + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'); };
  const s = (v, n = 80) => String(v === undefined ? '-' : typeof v === 'object' ? JSON.stringify(v) : v).slice(0, n);
  const at = () => [state.botPos.x, state.botPos.z].map(v => Math.round(v)).join(',');
  let slept = false, staleS = 0, staleTold = false, card = null, sum = null, was = null, hr = -1, n = 0;
  const zero = () => ({ idle: 0, work: 0, foot: 0, u: 0, ride: 0 });
  const act = tryActivity; tryActivity = function (key, fn) { const id = ++n, t0 = sec(), u0 = total.u; j('ACT', { id, key, at: at() }); let r; try { r = act.apply(this, arguments); } catch (e) { j('END', { id, key, r: 'error ' + s(e && e.message) }); throw e; }
    const end = v => j('END', { id, key, r: v === true || v === undefined ? 'ok' : s(v), s: Math.round(sec() - t0), u: Math.round(total.u - u0) }); Promise.resolve(r).then(end, e => end('error ' + (e && e.message))); return r; };
  const note = noteDecision; noteDecision = function (t) { j('WANT', { w: s(t) }); return note.apply(this, arguments); };
  const total = zero(), asked = new Set((state.requestsToUser || []).map(r => r.id));
  const tick = dt => {
    const q = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos || state.botPos, d = was ? Math.hypot(q.x - was.x, q.z - was.z) : 0; was = { x: q.x, z: q.z }; const free = keloIsFree() && !(typeof indoorTrip !== 'undefined' && indoorTrip.active);
    if (!sum) sum = zero(); for (const a of [sum, total]) { if (state.riding) a.ride += dt; else if (d > 0.02) { a.foot += dt; a.u += Math.min(d, 6); } else if (free) a.idle += dt; else a.work += dt; }
    const c = s(state.moodTitle, 80); if (c !== card) { const o = {}; for (const k in sum) o[k] = Math.round(sum[k]); j('CARD', { c, free: +free, at: at(), place: s(currentPlaceLabel(), 40), was: o }); card = c; sum = zero(); }
    for (const r of state.requestsToUser || []) if (!asked.has(r.id)) { asked.add(r.id); j('ASK', { w: s(r.requestedGear || r.title, 100), why: s(r.why || r.question, 60) }); }
    // STALE: the card names a doing while he is free, on his feet or in a chair, in no pose, for over 2.5 s
    const over = keloIsFree() && !state.isBrowsing && !state.isWalking && !state.riding && (state.microPose || 'normal') === 'normal' && d < 0.02 && /^[A-Z][a-z]+ing\b|^Learned/.test(c) && !/^(Sitting in|Taking it easy on|Going|Heading|Walking)/.test(c);
    if (over) { staleS += dt; if (staleS > 2.5 && !staleTold) { staleTold = true; j('STALE', { c, at: at(), why: [Math.round(Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) * 10) / 10, keloClipActive(), !!carriedObject, indoorTrip.active, interiorVisitNow && [!!interiorVisitNow.readyAt, interiorVisitNow.leaving], typeof laTrip === 'undefined' ? '-' : laTrip.phase].join() }); } } else { if (staleTold) j('STALEEND', { s: +staleS.toFixed(1) }); staleS = 0; staleTold = false; }
    if (state.isSleeping && !slept) j('SLEEP', { at: at(), c }); slept = state.isSleeping;
    const h = Math.floor(sec() / 1250); if (h !== hr) { hr = h; const A = typeof agendaOpenTasks === 'function' ? agendaOpenTasks() : []; j('HOUR', { money: Math.round(Number(state.wallet && state.wallet.balance !== undefined ? state.wallet.balance : state.wallet) * 100) / 100, needs: ['health', 'fullness', 'hydration', 'happiness'].map(k => Math.round(state[k])).join('/'), open: A.map(t => s(t.title, 40) + (t.waitingFor || t.blocker ? '*' : '')).slice(0, 6), things: ownedItemNames().length, made: (state.creations || []).length, projects: s(Object.keys(state.projectsDone || {}).length || (state.projects || []).length), idle: Math.round(total.idle), foot: Math.round(total.foot), ride: Math.round(total.ride), work: Math.round(total.work) }); }
  };
  // --answer <hours>: Jeremiah answers a letter that long after it was written, by the game's own ways: the Send button (or the first answer offered) in the
  // Post Office list, sendRoadworkList and sendBomList for the lists. ANSWER lines say what went, or why not (a full post office: tried again)
  const wrote = new Map(), WAIT = (window.__answer || 0) * 1800000; let looked = 0;
  const answer = () => { if (!WAIT || C.now - looked < 10000) return; looked = C.now;
    for (const r of (state.requestsToUser || []).slice()) { if (r.fulfilled || r.declined || r.category === 'code') continue; if (!wrote.has(r.id)) { wrote.set(r.id, C.now); continue; } if (C.now - wrote.get(r.id) < WAIT) continue;
      const list = r.category === 'bomlist' ? sendBomList : r.category === 'joblist' ? sendRoadworkList : null; let how = 'list';
      if (list) { try { list(r.id); } catch (e) { how = 'error ' + (e && e.message); } }
      else { const v = menuTabVisible; menuTabVisible = () => true; try { renderRequestsTab(); } finally { menuTabVisible = v; } const b = [...document.querySelectorAll(r.isToolRequest ? '.deliver-request-btn' : '.preset-answer-btn')].find(b => b.getAttribute('data-req-id') === r.id); how = b ? 'button' : 'no button'; if (b) b.click(); }
      j('ANSWER', { w: s(r.requestedGear || r.title, 100), how, ok: +Boolean(r.fulfilled) }); wrote.set(r.id, C.now); return; } };   // (one letter each time, as by hand; a list sent in part comes up again after the same wait)
  let last = 0; C.go = async ms => { await go(ms); if (C.now - last >= 250) { const dt = Math.min(0.6, (C.now - last) / 1000); last = C.now; tick(dt); answer(); } };
}
