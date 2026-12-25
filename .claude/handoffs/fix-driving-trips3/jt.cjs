// jt.cjs: one job of all-jobs-list by its exact name (env J), traced as tr.cjs does; PUTS='kind,x,z,r;..' first
const L = require('./all-jobs-list.cjs'), fs = require('fs'); process.env.P = 'v9'; const pre = require('./tr.cjs').xv9.play.toString().match(/const LG=\[\][\s\S]*?\},300\); \}/)[0];
const aj = fs.readFileSync(__dirname + '/all-jobs.cjs', 'utf8'), G = aj.slice(aj.indexOf('  const wait = window.__wait'), aj.indexOf('};\nasync function open'));
const src = `async ({ step, arg, wait, free, own }) => { { ${G} } window.__cut = 200000; const prep = ${L.prepare.toString()};
  await free(60); await step('prepare', () => prep(arg.prep, wait, __put, { fresh: arg.fresh }), 300000); for (const p of arg.puts) { const v = state.vehicles.find(q => q.kind === p[0]); if (v) Object.assign(v, { x: +p[1], z: +p[2], rotY: +p[3] }); } renderVehicles3D(); await wait(1500); await free();
  
  await step('list', async () => JSON.stringify(state.vehicles.map(o => [o.kind, +o.x.toFixed(1), +o.z.toFixed(1), +(o.rotY || 0).toFixed(2), o.load || 0].join())), 1000);
  ${pre} await step(arg.j, async () => { const r = await (${process.env.RUN || "null"}); return typeof r === 'object' ? JSON.stringify(r) : r; }, ${(+process.env.JMAX || 1200) * 1000}); await step('list', async () => JSON.stringify(state.vehicles.map(o => [o.kind, +o.x.toFixed(1), +o.z.toFixed(1), +(o.rotY || 0).toFixed(2), o.load || 0].join())), 1000); await step('TRACE', async () => LG.join('\\n'), 100); }`;
module.exports = { jt: { play: { toString: () => src }, arg: { acts: L.ACTS, j: process.env.J, prep: process.env.PREP || '', fresh: Boolean(process.env.FRESH), puts: (process.env.PUTS || '').split(';').filter(Boolean).map(q => q.split(',')) }, extra: true, game: (+process.env.JMAX || 1200) + 300 } };
