// An evening in LA by his own choice, from the train (no longDay: he stays till he has had enough or it is late). RICH: the penthouse his. RAIN: moved on to the next spring day with rain in the hours RAIN = [from, to]
await ensureLaLoaded(); laSetUnlocked(true, 'test'); const RICHDAY = typeof RICH !== 'undefined'; state.wallet.balance = RICHDAY ? 2400 : 300;
if (RICHDAY) try { penthouseLongTerm().lt.laLoftUnlocked = true; } catch (e) { N('ERR penthouse', e); }
state.discovered = state.discovered || {}; const kd = keloHasDiscovered; keloHasDiscovered = (a, id) => a === 'la' || kd(a, id);
if (typeof RAIN !== 'undefined') { const C = ensureCalendar(), E = C.epoch; let k = -1; const wet = () => { const u = worldNow(); for (let h = RAIN[0]; h < RAIN[1]; h++) if (u.season !== 'Spring' || !rainForHour((u.day - 1) * 24 + h)) return false; return true; }; do C.epoch = E - ++k * WORLD_DAY_MS; while (k < 60 && !wet()); const u = worldNow(); N('NOTE rain', wet() ? 'found' : 'NONE', 'day', u.day, u.season, 'in', k, 'days', Array.from({ length: 24 }, (_, h) => (rainForHour((u.day - 1) * 24 + h) ? h : '-')).join(' ')); }
const tod = () => worldNow().hour, needs = () => `food ${Math.round(state.fullness)} water ${Math.round(state.hydration)} energy ${Math.round(state.health)} wallet ${state.wallet.balance.toFixed(2)}`, t9 = () => { const h = tod(); return h < 12 ? h + 24 : h; };
let act = '', ph = '', rn = null, q = 0; setInterval(() => {
  const a = laLifeNow.inAct && laState().resume ? laState().resume.wantActivity + '#' + laState().resume.at : ''; if (a !== act) { act = a; if (a) N('DOES', a.split('#')[0], 'from', laLifeNow.at, tod().toFixed(2)); }
  const p = laTrip.phase + (laTrip.busy ? '+' : ''); if (p !== ph) { ph = p; N('NOTE trip', p, tod().toFixed(2), needs()); }
  const r = isRaining(); if (r !== rn) { rn = r; N('NOTE raining', r, tod().toFixed(2)); }
  const h = Math.floor(tod() * 4); if (h !== q) { q = h; N('LEVEL', tod().toFixed(2), needs(), laTrip.phase, state.moodTitle, '| holds', carriedObject ? carriedObject.userData.itemName || 'a thing' : 'nothing', '| sleeping', state.isSleeping); }
}, 300);
const W0 = console.warn; console.warn = (...a) => { if (/LA|solid|way/i.test(String(a[0]))) N('WARN', a.map(x => (x && x.message) || x).join(' ').slice(0, 200)); W0(...a); };
N('NOTE start', tod().toFixed(2), needs()); laTripStart('LA check');
if (!await until(() => laTrip.phase === 'la', 900)) return 'never in LA ' + laTrip.phase;
(async () => { await until(() => laTrip.phase === 'home' && !laTrip.busy, 40000); N('NOTE home', tod().toFixed(2), needs(), 'did', laLifeNow.did.join(' ')); await wait(120000); window.__over = true; })(); return 'in LA';
