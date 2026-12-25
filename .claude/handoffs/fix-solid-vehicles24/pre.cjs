// solid-cabs.cjs with PRE='js run on (v, m, U)' once the vehicle stands there: to try marks without a build
const C = require('./solid-cabs.cjs'), base = C.one;
const src = base.play.toString().replace('state.riding = null; const b0', `{ const m = vehicleMeshes[v.id]; keloCabOf(m); const w = keloCabOf(m).model; ${process.env.PRE || ''} delete m.userData.keloCab; } state.riding = null; const b0`);
exports.pre = { ...base, arg: { ...base.arg, pre: process.env.PRE || '' }, play: eval('(' + src + ')') };
