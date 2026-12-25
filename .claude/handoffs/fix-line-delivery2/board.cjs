// The board line's job in a new game that has all six machines in place, to a finished board: node board.cjs <_site> [seed]   (scripts/pop-check.cjs back-pcbline: what runs by itself is over at once)
const path = require('path'), S = path.resolve(__dirname, '../../../scripts') + '/', { run } = require(S + 'pop-check.cjs'), P = require(S + 'solid-parts.cjs'), { serve } = require(S + 'perf-lib.cjs'), { chromium } = require('playwright');
if (process.argv[3]) process.env.SEED = process.argv[3];
const q = P['back-pcbline'], src = q.play.toString().replace('i < 6', 'i < 20');
P.board = { ...q, game: 6000, play: { toString: () => `async t => { lineNewGame(); LINE_ORDER.forEach(k => { lineRecord()[k] = { at: 'placed' }; }); buildWorkshop3D(); lineShow(); await wsBuildUpperAhead(2); await t.wait(2000);
  const moods = []; keloFrameHooks.push({ fn: () => { const m = state.moodTitle; if (moods.at(-1) !== m) moods.push(m); } });
  await t.step('line', async () => JSON.stringify([lineRecord(), LINE_ORDER.filter(k => wsModels[k]).length + ' of 6 stand', linePending()]), 1000);
  await (${src})(t);
  await t.step('end', async () => JSON.stringify({ made: (workshopState().made || []).map(m => m.name), going: workshopState().going && workshopState().going.key, cycles: workshopState().cycles.length, free: keloIsFree(), line: lineRecord() }), 1000);
  await t.step('card', async () => moods.join(' / ').slice(0, 1500), 1000); }` } };
(async () => { const s = await serve(path.resolve(process.argv[2])), b = await chromium.launch(), r = await run(b, 'http://127.0.0.1:' + s.address().port, 'board');
  console.log('game s', r.game, 'real s', r.real, 'errors', r.errors.length, r.errors.join('|'), r.fail || '', 'whole', r.whole); r.log.forEach(l => console.log(`${l.s} s ${l.what}: ${l.end}`));
  console.log('POPS', JSON.stringify(r).length, Object.keys(r).join()); require('fs').writeFileSync(process.env.OUT || '/dev/null', JSON.stringify(r)); await b.close(); s.close(); })().catch(e => { console.error(e); process.exit(1); });
