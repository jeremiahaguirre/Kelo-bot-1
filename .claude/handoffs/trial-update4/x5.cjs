const V = require('./solid-parts-vehicles.cjs'), one = (base, a) => ({ ...V[base], arg: { ...V[base].arg, ...a } });
const gr = 'A motor grader with a 14 ft moldboard', du = 'A dump truck', so = 'A single-drum vibratory soil compactor', dz = 'A bulldozer', ex = 'A KX308 excavator', LL = V.v7.arg.ll;
module.exports = { gb: one('v4b', { fleet: [gr, du, so, dz, ex], trips: [[gr, [60, -120], 'home'], [du, [60, -120], 'home'], [so, [60, -120], 'home']] }) };
