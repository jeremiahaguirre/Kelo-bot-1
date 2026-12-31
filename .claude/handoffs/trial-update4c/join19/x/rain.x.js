try { return await (async () => {
rainOverride = true;

const RICH = 1;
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
// A whole day in LA, 7:00 to midnight, by his own choice and home by his own choice (no ban: la-days/day.js had one): the train at 7 on a day with nothing waiting at home (longDay), then all his own. RICH: the penthouse his, every place found, money, film work before
await ensureLaLoaded(); laSetUnlocked(true, 'test'); const RICHDAY = typeof RICH !== 'undefined'; state.wallet.balance = RICHDAY ? 2400 : 60;
if (RICHDAY) { try { penthouseLongTerm().lt.laLoftUnlocked = true; } catch (e) { N('ERR penthouse', e); } state.discovered = state.discovered || {}; state.discovered.la = state.discovered.la || {}; const kd = keloHasDiscovered; keloHasDiscovered = (a, id) => a === 'la' || kd(a, id); }
const tod = () => worldNow().hour, t00 = Date.now(), needs = () => `food ${Math.round(state.fullness)} water ${Math.round(state.hydration)} energy ${Math.round(state.health)} wallet ${state.wallet.balance.toFixed(2)}`; let last = needs();
setInterval(() => { const n = needs(); if (n !== last) { const f = s => s.match(/[\d.]+/g).map(Number), a = f(last), b = f(n); if (b[0] > a[0] || b[1] > a[1] || b[b.length - 1] !== a[a.length - 1]) N('NEEDS', n, '|', state.moodTitle, '| holds', carriedObject ? carriedObject.userData.itemName || 'a thing' : 'nothing'); last = n; } }, 1000);
let act = ''; setInterval(() => { const a = laLifeNow.inAct && laState().resume ? laState().resume.wantActivity + '#' + laState().resume.at : ''; if (a !== act) { act = a; if (a) N('DOES', a.split('#')[0], 'from', laLifeNow.at, tod().toFixed(2)); } }, 300);
const W0 = console.warn; console.warn = (...a) => { if (/LA|solid|way/i.test(String(a[0]))) N('WARN', a.map(x => (x && x.message) || x).join(' ').slice(0, 200)); W0(...a); };
laLifeNow.longDay = true; let ph = ''; setInterval(() => { const p = laTrip.phase + (laTrip.busy ? '+' : ''); if (p !== ph) { ph = p; N('NOTE trip', p, tod().toFixed(2), needs()); } }, 500); let bits = ''; setInterval(() => { const h = worldNow().hour, a = [state.fullness, state.hydration, state.health].map(Math.round).join('/'); if (Math.floor(h * 4) !== Math.floor(bits * 4)) { bits = h; N('LEVEL', h.toFixed(2), 'food/water/energy', a, laTrip.phase, state.moodTitle); } }, 1000); N('NOTE start', tod().toFixed(2), needs()); laTripStart('LA check');
if (!await until(() => laTrip.phase === 'la', 900)) return 'never in LA ' + laTrip.phase; N('NOTE in LA', tod().toFixed(2), needs(), 'penthouse', (() => { try { return penthouseLongTerm().lt.laLoftUnlocked; } catch (e) { return '-'; } })());
const t9 = () => { const h = tod(); return h < 6 ? h + 24 : h; };
await until(() => laTrip.phase !== 'la' || t9() > 23.9, 40000); N('NOTE leaves LA', tod().toFixed(2), needs(), 'did', laLifeNow.did.join(' ')); const bag = laState().bag.map(b => b.name);
await until(() => (laTrip.phase === 'home' && !laTrip.busy) || t9() > 25, 4000); N('NOTE home', laTrip.phase, tod().toFixed(2), needs(), 'bag was', bag.join(', ') || 'empty', 'unstored', (state.unstoredItems || []).length); N('NOTE ledger', state.wallet.ledger.slice(0, 60).map(l => `${l.amount} ${l.what || l.label || l.source}`).join('; '));
(async () => { await until(() => t9() >= 24, 40000); N('NOTE midnight', needs(), 'unstored', (state.unstoredItems || []).map(u => u.name || u).join(', ') || 'nothing'); window.__over = true; })(); return 'home';
})(); } catch (e) { window.__notes.push('SUM ERROR ' + (e && e.stack || e)); await new Promise(r => setTimeout(r, 4000)); window.__over = true; return 'failed'; }
