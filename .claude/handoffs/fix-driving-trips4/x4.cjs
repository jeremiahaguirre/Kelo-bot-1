// x4.cjs: Driving trips #4's own parts: the paver's haul WITH a low-loader (v4b's fleet has none), BUG-522's tows, drives over the quarry's weighbridge
const V = require('./solid-parts-vehicles.cjs'), LL = V.v7.arg.ll, b = V.v4b.arg, one = (base, a) => ({ ...V[base], arg: { ...V[base].arg, ...a } });
const pick = 'A pickup truck', mix = 'A concrete mixer truck', dump = 'A dump truck';
const over = [[-152, -100], [-170, -183], [-150, -110]];
const M = { p4: one('v4b', { fleet: [...b.fleet, LL] }),
  t66: one('v6', { v: pick, from: [66, -90, 1.57] }), t20: one('v6', { v: pick, from: [20, -30, 0] }), t40: one('v6', { v: mix, fleet: [mix, 'A heavy wrecker tow truck'], from: [40, -30.4, 0] }),
  wbd: one('v4b', { fleet: [dump], trips: [[dump, ...over]] }), wbl: one('v4b', { fleet: [LL], trips: [[LL, ...over]] }) };
const gr = 'A motor grader with a 14 ft moldboard', co = 'A combine harvester, class 7 (rotary)', at = [63.5, -44, 1.776];
Object.assign(M, { tg: one('v6', { v: gr, fleet: [gr, 'A heavy wrecker tow truck'], from: at }), tc: one('v6', { v: process.env.COMB || co, fleet: ['A heavy wrecker tow truck'], from: at }),
  b1: one('v4d', { trips: [['A mountain bike', [30, 1], [-10, 6], [-20, 6], 'home']] }), b2: one('v4d', { fleet: ['An electric bicycle'], trips: [['An electric bicycle', [83, 28], 'home']] }),
  hc: one('v4b', { fleet: [dump], trips: [[dump, [74, -160], [60, -150], [100, -145], [72, -112], 'home']] }) });
for (const k of ['p4']) { const y = M[k].play.toString().replaceAll('400000', '900000'); M[k] = { ...M[k], play: { toString: () => y } }; }
module.exports = M;
if (process.env.TL && M[process.env.TL]) { const P = process.env.TL; process.env.P = 'v9'; const x = require('./tr.cjs').xv9.play.toString(), pre = x.match(/const LG=\[\][\s\S]*?\},300\); \}/)[0]; const s = M[P].play.toString(), i = s.indexOf('{', s.indexOf('=>')) + 1, y = s.slice(0, i) + pre + s.slice(i), j = y.lastIndexOf('}'), src = y.slice(0, j) + "; window.__cut=200000; await step('TRACE',async()=>LG.join('\\n'),100); " + y.slice(j); M['x' + P] = { ...M[P], play: { toString: () => src } }; }
