// solid-cabs.cjs with PRE='js run on (v, m, U)' once the vehicle stands there: to try marks without a build
const C = require('./solid-cabs.cjs'), base = C.one;
const src = base.play.toString().replace('state.riding = null; const b0', `{ const m = vehicleMeshes[v.id]; let w = null; m.traverse(o => { if (!w && o.userData.anchors) w = o; }); const F0 = keloCabOf(m).fold; ${process.env.PRE || ''} if (!F0) delete m.userData.keloCab; } state.riding = null; const b0`);
exports.pre = { ...base, arg: { ...base.arg, pre: process.env.PRE || '' }, play: eval('(' + src + ')') };
