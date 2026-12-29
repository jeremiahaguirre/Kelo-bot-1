// (for --do of play-check with nothing asked of him: he chooses by himself from here on, js/agent.js; the calendar runs 3 times as fast, his steps do not. Every card with
// what he holds and where, every 0.5 s; and what stood wrong: a card of carrying with empty hands)
const N = (...a) => window.__notes.push(a.join(' ')); let last = '', at = performance.now(), pt = performance.now();
setInterval(() => { const now = performance.now(); ensureCalendar().epoch -= 2 * (now - pt); pt = now; }, 1000);
const say = e => N('ERR', e); window.addEventListener('unhandledrejection', e => say(String(e.reason && e.reason.stack || e.reason).slice(0, 200)));
setInterval(() => { const p = keloGroup.position, s = state.moodTitle + ' | ' + (state.riding ? 'rides ' + ((state.vehicles.find(v => v.id === state.riding) || {}).name || '?') + ' ' : '') + (carriedObject ? 'holds ' + (carriedObject.userData.itemName || 'a thing') : 'empty hands'); if (s === last) return; const w = worldNow();
  N('CARD', Math.floor(w.hour) + ':' + String(Math.floor(w.hour % 1 * 60)).padStart(2, '0'), s, '| at', p.x.toFixed(0), p.z.toFixed(0), '| before it', ((performance.now() - at) / 1000).toFixed(0), 's | "' + String(state.speechBubble || '').slice(0, 90) + '"'); last = s; at = performance.now(); }, 500);
return 'free';
