// (added to PARTS in a copy of scripts/solid-check.cjs)  each floor 1 job alone and whole: started, then each machine left running is done at once and seen to, to the last collecting (as scripts/look-live.cjs does)
const P0 = require('../../../scripts/solid-parts.cjs');
const whole = new Function('return (' + `async a => { const { step, wait, own, arg } = a; await (${P0.jobs1.play.toString()})(a); const w = workshopState();
  for (let i = 0; i < 9; i++) { const rec = (w.cycles || []).find(c => c.key === arg.jobs[0]); if (!rec) break; await wait(3000); rec.doneMs = rec.durMs; if (rec.alone) rec.startAt = Date.now() - rec.durMs - 1000; await step('back to ' + (rec.stopKey || rec.key), () => own(() => wsCollectCycle(rec)), 900000); } }` + ')')();
for (const k of ['fdm', 'sla', 'dlp', 'msla', 'ded', 'lom', 'plasma', 'migtig', 'polyjet', 'glassstudio']) module.exports['w_' + k] = { play: whole, arg: { jobs: [k] }, game: 2500 };
