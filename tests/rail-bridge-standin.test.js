'use strict';
// The road over Pass Road is never open (coordinator, 2026-12-15: the bridge models took about 19 s to come in after
// LA was switched on, and until then the span over Pass Road was a gap in the ramp): while a span's model is still
// loading, a plain deck and parapets stand in at the model's own bounds (its footprint), on the ramp's grade, and the
// models are asked for as soon as LA is on. Built here with the model's file never arriving.
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));

const R = J(`state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true });
  const asked = [];
  buildingModelFile = f => { asked.push(f); return new Promise(() => {}); };   // (never arrives)
  buildingPropModel = () => [];
  railBridgeRampMesh = () => new THREE.Group();   // (no real THREE in the sandbox: the ramps are not what is measured)
  refreshRoadSurfaces3D = () => {}; siteRefreshValley = () => {};
  scene = { add() {}, remove() {} };
  railBridgeGroup = null;
  railBridgeSync(true);
  const B = SITE.railBridge, sp = B.spans[0], S = typeof railBridgeStandIns !== 'undefined' ? railBridgeStandIns[sp.id] || null : null;
  const fp = BUILDING_FOOTPRINTS[sp.model.file];
  const ends = S ? [railBridgeRawSurfaceAt(S.x - S.len / 2, B.z), railBridgeRawSurfaceAt(S.x + S.len / 2, B.z)] : null;
  return { S, sp, B, asked, fp, ends, U: SITE.unitsPerMetre };`);

test('while the Pass Road span\'s model is loading, a drawn deck stands in for it', () => {
  assert.ok(R.S, 'no stand-in for the span while its model is pending');
  assert.strictEqual(R.S.id, 'pass_road');
});

test('the stand-in sits at the model\'s bounds: its length and width, over the whole opening, on the ramp\'s grade', () => {
  const { S, sp, B, fp, ends, U } = R;
  const hx = Math.max(...fp.map(b => Math.max(-b[0], b[2]))) * U, hz = Math.max(...fp.map(b => Math.max(-b[1], b[3]))) * U;
  assert.ok(Math.abs(S.len - 2 * hx) < 1e-6 && Math.abs(S.w - 2 * hz) < 1e-6, `${S.len} x ${S.w} vs ${2 * hx} x ${2 * hz}`);
  assert.strictEqual(S.x, sp.model.x);
  assert.strictEqual(S.z, B.z);
  // over the whole gap in the ramp (x0..x1) and so over the opening Pass Road passes through
  assert.ok(S.x - S.len / 2 <= sp.x0 + 0.1 && S.x + S.len / 2 >= sp.x1 - 0.1, `${S.x - S.len / 2}..${S.x + S.len / 2} vs ${sp.x0}..${sp.x1}`);
  // its road on the ramp's road at both ends (within 2 cm)
  const yEnd = sd => S.y + sd * Math.tan(S.tilt) * S.len / 2;
  assert.ok(Math.abs(yEnd(-1) - ends[0]) < 0.032 && Math.abs(yEnd(1) - ends[1]) < 0.032, `ends ${yEnd(-1)},${yEnd(1)} vs ${ends}`);
  assert.ok(S.parapetT > 0 && S.parapetH > 0 && S.depth === B.deckDepth);
});

test('the bridge\'s models are asked for when LA is switched on', () => {
  assert.ok(R.asked.includes(R.B.model.file) && R.asked.includes(R.sp.model.file), JSON.stringify(R.asked));
});
