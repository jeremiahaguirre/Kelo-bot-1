// The table of a day (or a week) that scripts/play-check.cjs --diary wrote down:  node scripts/day-table.mjs <out dir> [--rows] [--sum]
// --sum (default): his day in numbers; --rows: every spell of it, from when to when, what he picked and why, how it ended, seconds standing free, walking.
import fs from 'node:fs';
const dir = process.argv[2], rows = process.argv.includes('--rows'), L = fs.readFileSync(dir + '/log.txt', 'utf8').split('\n');
const E = []; for (const l of L) { const m = / DAY (\w+) (\{.*)$/.exec(l); if (m) try { E.push({ k: m[1], ...JSON.parse(m[2]) }); } catch { /* a line cut short */ } }
const spells = []; let cur = null; const open = new Map(), zero = () => ({ idle: 0, work: 0, foot: 0, u: 0, ride: 0 }), add = (a, b) => { for (const k in b) a[k] += b[k] || 0; };
const all = { ...zero() }, acts = {}, places = {}, cards = {}, wants = {}, standing = [], hours = [], asks = [], answers = [], sleeps = [], seen = {}, soon = []; let last = null, atNet = false, net = 0, now = null;
// The same pastime again within three hours of his day (5400 s of the clock)
const PAST = [['campfire story', /^Telling (stories|a story)/], ['rowing', /\b[Rr]owing|rowboat/], ['balloon', /^(Flying|Lifting off in) the .*balloon(?! home)/i], ['scooter practice', /^Practising riding the e-scooter/], ['lake', /^Sitting by the lake|^Watching the lake|^Taking it easy by the lake/], ['overlook', /^Looking out over/], ['vein', /^A close look at the gold/], ['pit', /^Looking down into/], ['garden', /^Looking over the garden/], ['wind sock', /^Watching the wind sock/], ['flowers', /^Looking closely/], ['cafe', /^Going to Bean/], ['sofa', /^Taking it easy on his sofa/], ['reading', /^Reading on the couch/]];
// (called up from a seat and back on it within three minutes: one sit, js/readydeeds.js EASY_BACK_MS)
// The same job begun again: a card for a job on a thing ("Seeding the north field"), up again after he had picked something else or stood idle for a minute between
const JOB = /^(?!Walking|Going|Heading|Driving|Practising|Bringing|Taking|Retrieving|Ordering|Looking|Watching|Sitting|Thinking|Parking|Wheeling|Unplugging|Opening|Shutting|Putting|Storing|Checking|Scanning|Placing|Evolving|Reading|Rowing|Telling|Getting|Unwrapping|Flying|Eating|Lifting|Tidy|Planning|Packing|Plugging|Peeling|Pulling)[A-Z][a-z]+ing\b.* (the|a|an|his) /, left = {}, jobs = {}, plugs = [], pickOf = {}; let picks = 0;
const start = (e, why) => { picks++; if (cur) cur.to = e.h; cur = { from: e.h, to: e.h, t: e.t, why, at: e.at || '', cards: [], end: '', ...zero() }; spells.push(cur); };
for (const e of E) {
  if (e.k === 'CARD' && JOB.test(e.c)) { const q = jobs[e.c]; if (!q) jobs[e.c] = { at: [e.h], t: e.t, picks }; else { if (e.t - q.t > 60 && picks !== q.picks) q.at.push(e.h); q.t = e.t; q.picks = picks; } }
  if (e.k === 'CARD') {
    if (last) { add(all, e.was); if (cur) add(cur, e.was); const c = cards[last.c] = cards[last.c] || { n: 0, s: 0, idle: 0 }; c.n++; c.s += e.was.idle + e.was.work + e.was.foot + e.was.ride; c.idle += e.was.idle; if (e.was.idle >= 40) standing.push([e.was.idle, last.h, last.at, last.c]); }
    if (!cur) start(e, 'begin'); if (cur.cards[cur.cards.length - 1] !== e.c) cur.cards.push(e.c); if (!last || last.place !== e.place) places[e.place] = (places[e.place] || 0) + 1; last = e;
  } else if (e.k === 'ACT') { start(e, e.key); open.set(e.id, cur); }
  else if (e.k === 'END') { const s = open.get(e.id); if (s) s.end = e.r + (e.s === undefined ? '' : ` ${e.s}s`); const a = acts[e.key] = acts[e.key] || { ok: 0, no: 0, s: 0, uNo: 0, why: {} }; if (/^(ok|found|dug|running|curing)$|^\{/.test(e.r)) a.ok++; else { a.no++; a.uNo += e.u || 0; a.why[e.r] = (a.why[e.r] || 0) + 1; } a.s += e.s || 0; }
  else if (e.k === 'WANT') { const w = /^(Welding|Off to weld|Planning to weld)/.test(e.w) ? 'Welding ...' : e.w; wants[w] = (wants[w] || 0) + 1; if (!cur || cur.t !== e.t) start(e, 'own idea'); cur.why += ': ' + e.w; }
  else if (e.k === 'HOUR') hours.push(e); else if (e.k === 'ASK') asks.push(e); else if (e.k === 'ANSWER') answers.push(e); else if (e.k === 'SLEEP') sleeps.push(e);
  if (e.k === 'CARD') { const v = /NetNode/.test(e.place) && !/^on the way/.test(e.place); if (v && !atNet) net++; atNet = v; const p = PAST.find(p => p[1].test(e.c)); if (e.c.startsWith('Plugging the e-scooter')) plugs.push(e.h); if (p && now !== p[0] && !(/balloon|rowing|scooter/.test(p[0]) && pickOf[p[0]] === picks) && !(/^Taking it easy/.test(e.c) && e.t - left[p[0]] < 180)) { if (seen[p[0]] !== undefined && e.t - seen[p[0]] < 5400) soon.push(`${p[0]} ${e.h} (${Math.round((e.t - seen[p[0]]) / 60)} min)`); } if (p) { seen[p[0]] = e.t; pickOf[p[0]] = picks; } if (now && now !== (p && p[0])) left[now] = e.t; now = p && p[0]; }
}
if (cur) cur.to = E[E.length - 1].h;
const top = (o, n, f = v => v) => Object.entries(o).sort((a, b) => f(b[1]) - f(a[1])).slice(0, n), min = s => (s / 60).toFixed(0);
if (rows) for (const s of spells) console.log(`| ${s.from}-${s.to} | ${s.why.slice(0, 70)} | ${s.cards.slice(0, 6).map(c => c.slice(0, 45)).join(' > ')}${s.cards.length > 6 ? ' > +' + (s.cards.length - 6) : ''} | ${s.end || '-'} | ${s.idle} | ${s.work} | ${s.foot} | ${s.ride} |`);
else {
  const t = all.idle + all.work + all.foot + all.ride; console.log(`${dir}: ${E[0].h} to ${E[E.length - 1].h}, ${min(t)} min of play: standing free ${min(all.idle)}, at work or busy ${min(all.work)}, on foot ${min(all.foot)} (${Math.round(all.u)} u), riding ${min(all.ride)}`);
  console.log('picked: ' + top(acts, 40, a => a.ok + a.no).map(([k, a]) => `${k} ${a.ok} ok${a.no ? '/' + a.no + ' no (' + top(a.why, 2).map(w => w.join(' ')).join(', ') + (a.uNo > 30 ? ', ' + a.uNo + ' u for nothing' : '') + ')' : ''} ${min(a.s)}m`).join('; '));
  console.log('own ideas: ' + top(wants, 14).map(w => w.join(' x')).join('; '));
  console.log('places come to: ' + top(places, 9).map(w => w.join(' x')).join('; '));
  console.log('cards by minutes: ' + top(cards, 22, c => c.s).map(([k, c]) => `${k} x${c.n} ${min(c.s)}m`).join('; '));
  console.log(`stood free 40 s or more: ${standing.length} times, ${min(standing.reduce((a, s) => a + s[0], 0))} min; longest: ` + standing.sort((a, b) => b[0] - a[0]).slice(0, 6).map(s => s.join(' ')).join('; '));
  console.log(`asked for ${asks.length}: ` + asks.slice(0, 12).map(a => a.w).join('; '));
  console.log(`came to NetNode ${net} times; the same pastime again within 3 hours ${soon.length}: ${soon.slice(0, 14).join('; ')}; e-scooter plugged in ${plugs.length}: ${plugs.join(', ')}`);
  { const J = Object.entries(jobs).filter(([, q]) => q.at.length > 1).sort((a, b) => b[1].at.length - a[1].at.length); console.log(`the same job begun again: ${J.reduce((n, [, q]) => n + q.at.length - 1, 0)}${J.length ? ': ' + J.slice(0, 8).map(([c, q]) => `${c} x${q.at.length} (${q.at.slice(0, 8).join(', ')})`).join('; ') : ''}`); }
  console.log(`answered ${answers.filter(a => a.ok).length} letters (${answers.filter(a => !a.ok).length} not taken: ${answers.filter(a => !a.ok).slice(0, 4).map(a => a.w + ' ' + a.how).join('; ')}); slept ${sleeps.length}: ${sleeps.map(e => e.h + ' at ' + e.at).join('; ')}`);
  { const st = E.filter(e => e.k === 'STALE'), by = {}; for (const e of st) by[e.c] = (by[e.c] || 0) + 1; console.log(`cards over things that were over (2.5 s and more): ${st.length}, ${Math.round(E.filter(e => e.k === 'STALEEND').reduce((a, e) => a + e.s, 0))} s: ` + top(by, 8).map(w => w.join(' x')).join('; ')); }
  if (hours.length) { const a = hours[0], b = hours[hours.length - 1]; console.log(`first: money ${a.money} needs ${a.needs} things ${a.things} made ${a.made} projects ${a.projects}; last: money ${b.money} needs ${b.needs} things ${b.things} made ${b.made} projects ${b.projects}; open: ${b.open.join(', ')}`); }
}
