'use strict';
// Where the working parts of a north building machine stand (metres from its spot on the floor, x right, y up, z toward him), from the code
// model at its real size: tools/blender/workshop/machines/marks.json, which the Blender scripts build to and tests/machine-looks.test.js holds.
//   node scripts/machine-marks.cjs
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const { createGameContext, runInCtx } = require('../tests/harness'), THREE = require('../node_modules/three');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FN = { edm: 'wireEdmModel', mjfstation: 'mjfStationModel', mjf: 'mjfPrinterModel', binder: 'binderJetModel', dmls: 'dmlsPrinterModel', ebm: 'ebmPrinterModel',
  beadblast: 'beadBlastModel', depowder: 'depowderStationModel', sls: 'slsPrinterModel', polyjet: 'polyjetPrinterModel', furnace: 'heatFurnaceModel', haasvs1: "haasVsModel('haasvs1')", haasvs3: "haasVsModel('haasvs3')", taurus: 'taurusModel', dust: 'dustCollectorModel' };
// (the CNC routers, built for their size by js/cnc.js routerModelReal: their height is the drawn one)
const ROUTERS = ['avid4896', 'avid60120', 'altmill', 'shopsaber', 'laguna'];
ROUTERS.forEach(k => { FN[k] = `WORKSHOP_MACHINES.${k}.model()`; });
const make = key => FN[key].endsWith(')') ? FN[key] : FN[key] + '()';
function machineContext() {
  const ctx = createGameContext(['js/signs.js', 'js/machinemodels.js', 'js/gmcasting.js'], { THREE });
  runInCtx(ctx, `function perfEvery() {} var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {}; function registerWorkshopMachine(def) { return (WORKSHOP_MACHINES[def.key] = { floor: 1, ...def }); }`);
  runInCtx(ctx, src('js/cnc.js'));
  ROUTERS.forEach(k => { const S = sizes()[k]; runInCtx(ctx, `WORKSHOP_MACHINES.${k}.size = { w: ${S.w * 1.6}, h: ${S.h * 1.6}, d: ${S.d * 1.6} }`); });
  return ctx;
}
const sizes = () => { const S = rows(); S.altmill.h = 1.88; return S; };   // (the AltMill's row gives it without its stand)
const rows = () => ({ haasvs3: { w: 10.1875, d: 6.78125, h: 4.24375 }, ...Object.fromEntries([...src('js/workshopnorth.js').matchAll(/\['(\w+)', ([\d.]+), ([\d.]+), ([\d.]+)/g)].map(m => [m[1], { w: +m[2], d: +m[3], h: +m[4] }])) });   // (the VS-3 stands in its own bay: HAAS_VS)
// the code model as northMachineModel stands it, but unturned on the origin
function stand(ctx, key) {
  const m = runInCtx(ctx, make(key)), S = sizes()[key], b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3());
  if (ROUTERS.includes(key)) S.h = +(s.y / 1.6).toFixed(4);
  m.scale.set(S.w * 1.6 / s.x, S.h * 1.6 / s.y, S.d * 1.6 / s.z); m.updateMatrixWorld(true);
  const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()); m.position.set(-c.x, 0, -c.z); m.updateMatrixWorld(true);
  return m;
}
const r = v => +(v / 1.6).toFixed(4);
function marksOf(m) {
  const out = {}, u = m.userData, one = (k, o) => {
    if (!o || !o.isObject3D) return; const p = o.getWorldPosition(new THREE.Vector3()), b = new THREE.Box3().setFromObject(o);
    out[k] = { at: [r(p.x), r(p.y), r(p.z)], box: b.isEmpty() ? null : [r(b.min.x), r(b.max.x), r(b.min.y), r(b.max.y), r(b.min.z), r(b.max.z)], mesh: Boolean(o.isMesh) };
  };
  Object.entries(u).forEach(([k, v]) => (Array.isArray(v) ? v.forEach((o, i) => one(k + i, o)) : one(k, v)));
  if (u.doorGrip) { const g = u.doorLeaf.localToWorld(new THREE.Vector3(u.doorGrip.x, u.doorGrip.y, u.doorGrip.z)); out.grip = { at: [r(g.x), r(g.y), r(g.z)] }; }
  if (u.plate) { const g = (u.chamber || u.tray || m).localToWorld(new THREE.Vector3(u.plate.x || 0, u.plate.y || 0, u.plate.z || 0)); out.plate = { at: [r(g.x), r(g.y), r(g.z)] }; }
  out.scale = m.scale.toArray().map(v => +v.toFixed(4)); out.origin = m.position.toArray().map(r);
  return out;
}
module.exports = { FN, machineContext, stand, marksOf, sizes, THREE };
if (require.main === module) {
  const ctx = machineContext(), S = sizes(), out = {};
  Object.keys(FN).forEach(k => { out[k] = { size: S[k], ...marksOf(stand(ctx, k)) }; });
  fs.writeFileSync(path.join(ROOT, 'tools/blender/workshop/machines/marks.json'), '{\n' + Object.entries(out).map(([k, v]) => ` "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
}
