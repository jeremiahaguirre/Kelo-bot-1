// (put before a scene for --do of play-check: cat lib.js scene.js > x.js) Into LA; say(text) types in the Talk tab as Jeremiah does; every card, answer and hand is noted
const N = (...a) => window.__notes.push(a.join(' ')), rnd = () => { const p = laHere(); return p.x.toFixed(1) + ',' + p.y.toFixed(2) + ',' + p.z.toFixed(1); };
const until = async (f, s) => { for (let i = 0; i < s * 5; i++) { if (f()) return true; await wait(200); } return false; };
let lastCard = '', lastBot = (state.chatLog || []).length; window.addEventListener('unhandledrejection', e => N('ERR', String(e.reason && e.reason.stack || e.reason).slice(0, 200)));
setInterval(() => {
  const s = state.moodTitle + ' | ' + (typeof carriedObject !== 'undefined' && carriedObject ? 'holds ' + (carriedObject.userData.itemName || 'a thing') : 'empty') + ' | "' + String(state.speechBubble || '').slice(0, 80) + '"';
  const k = s.replace(/about \d+s/, ''); if (k !== lastCard) { lastCard = k; if (laWorld) N('CARD', rnd(), s); }
  const L = state.chatLog || []; if (L.length < lastBot) lastBot = L.length; while (lastBot < L.length) { const m = L[lastBot++]; if (m) N(m.isBot ? 'KELO SAYS' : 'JEREMIAH', String(m.text).slice(0, 220)); }
}, 250);
const say = async text => { document.querySelector('[data-tab="talk"]').click(); await wait(300); const i = document.getElementById('chatInput'); i.focus(); i.value = text; i.dispatchEvent(new Event('input', { bubbles: true })); await wait(200); N('TYPED', text, '| at', rnd(), '|', state.moodTitle); document.getElementById('chatForm').requestSubmit(); await wait(2500); };
const enter = async (life = true) => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); const L = laLife; if (!life) laLife = async () => {}; let g = false; for (let i = 0; i < 400 && !(g = laTripTeleport()); i++) await wait(500); await until(() => laWorld && laTrip.phase === 'la', 60); if (!life) laLife = L; return g; };
const near = async id => { const n = laWorld.places[id].node || laWorld.places[id].door; Object.assign(indoorTrip.pos, { x: n.x + LA_ORIGIN.x, z: n.z + LA_ORIGIN.z, y: n.y ?? LA_CURB }); await wait(400); };
const rode = async (id, s = 260) => { const ok = await until(() => laLifeNow.at === id && !laLifeNow.kuberRiding, s); N(ok ? 'THERE' : 'NOT THERE', id, rnd(), state.moodTitle, 'kubers', laState().kubers || 0); return ok; };
await ensureLaLoaded();
{ let o = false; Object.defineProperty(laTrip, 'overBridge', { get: () => o, set: () => { o = laTrip.phase === 'arriving-la' && false; }, configurable: true }); let last = ''; setInterval(() => { if (laTrip.phase !== 'arriving-la' || !laWorld) return; const k = rnd(); N('NOTE at', k, k === last ? 'STILL' : '', laTrip.overBridge ? 'bridge' : ''); last = k; }, 5000); }
// the ride there as Jeremiah asks for it: the button in the World tab, then all the way to the first minute in LA
await ensureLaLoaded(); laSetUnlocked(true, 'test'); await wait(500);
document.querySelector('[data-tab="world"]').click(); await wait(500); const b = document.querySelector('[data-la-go]'); N('NOTE button', Boolean(b), b && b.textContent.trim()); b.click(); await wait(300);
// the tunnel's black as the player sees it, on the game's clock (play-check hides it, and its fade runs on real time)
{ const F = laFade; let a = 0, b = 0, at = -9e9; const C = window.__clock, ease = t => { let u = t; for (let i = 0; i < 12; i++) { const x = 3 * (1 - u) * (1 - u) * u * 0.25 + 3 * (1 - u) * u * u * 0.25 + u * u * u; u -= (x - t) * 0.7; } return 3 * (1 - u) * (1 - u) * u * 0.1 + 3 * (1 - u) * u * u + u * u * u; };
  const now = () => a + (b - a) * ease(Math.max(0, Math.min(1, (C.now - at) / 700)));
  laFade = (on, t) => { a = now(); b = on ? 1 : 0; at = C.now; N('NOTE black', on ? 'ordered' : 'lifted'); return F(on, t); };
  const step = () => { const el = document.getElementById('laTunnelFade'); if (el) { el.style.setProperty('transition', 'none', 'important'); el.style.opacity = String(now()); el.style.setProperty('visibility', 'visible', 'important'); } requestAnimationFrame(step); }; step(); }
let ph = ''; setInterval(() => { const k = laTrip.phase + '/' + laTrip.cam; if (k !== ph) { ph = k; N('NOTE phase', k); } }, 100);
await until(() => laTrip.phase === 'la', 900); N('NOTE in LA'); await wait(60000); window.__over = true; return 'there';
