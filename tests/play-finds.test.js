// What the play of update 3 found (BUG-564 to 566): the northern lights were a flat green board over the town, "the east fields" a corner
// between two buildings, and he read about welding aluminium and had learned steel.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();

describe('found by playing the game', () => {
  it('the east fields are out past the plants, and he looks out over them', () => {
    const r = JSON.parse(run(`(() => { const s = GOAL_SPOTS.find(q => q.place === 'the east fields'), d = pbLookRound(s), f = d.face && d.face(d.spot()), farm = SITE.farmSites[0];
      return JSON.stringify({ x: s.x, z: s.z, f, farm, other: Boolean(pbLookRound(GOAL_SPOTS[0]).face) }); })()`));
    assert.ok(r.x > 250 && r.x < r.farm.minX, 'before the meadow, not in the yard');
    assert.ok(r.f.x > r.farm.minX && r.f.x < r.farm.maxX && r.f.z > r.farm.minZ && r.f.z < r.farm.maxZ, 'faces the meadow');
    assert.equal(r.other, false);
  });
  it('what he learned is what he went to read about, whatever piece he thinks of meanwhile', async () => {
    const out = await run(`(async () => { renderAllUI = () => {}; const key = 'weld_mig', keep = [waitForArrival, workAtPoint, wikiSummary];
      GROUND_JOBS[key].title = 'MIG welding aluminium'; state.jobKnowledge = {}; Object.assign(state, { isBusy: false, isBrowsing: false, isBuilding: false, isPracticing: false, isSleeping: false });
      waitForArrival = async () => true; workAtPoint = async () => { GROUND_JOBS[key].title = 'MIG welding steel'; return true; }; wikiSummary = async () => null;
      const desk = atResearchDesk; atResearchDesk = () => true;
      try { await researchJob(key); return JSON.stringify([state.moodTitle, state.webHistory[0].query]); } finally { [waitForArrival, workAtPoint, wikiSummary] = keep; atResearchDesk = desk; } })()`);
    assert.deepEqual(JSON.parse(out), ['Learned how MIG welding aluminium is done', 'How to do MIG welding aluminium']);
  });
  it('the northern lights are curtains at the far plane, no board in the air', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'longterm-world.js'), 'utf8');
    assert.ok(!/PlaneGeometry\(140, 22/.test(src));
    assert.match(src, /gl_Position = p\.xyww/);
    assert.match(src, /auroraNight\(\)/);
  });
  it('the card says he is off to weld until he is at the table, and only plans it while supplies are to come', () => {
    const say = `[weldOnTheWay('Welding "Slow Water"'), weldOnTheWay('Planning a kite'), weldOnTheWay('Welding a gate')]`;
    const [none, all, same] = JSON.parse(run(`(() => { const keep = [jobKnown, missingForJob], before = JSON.stringify(GROUND_JOBS); try { missingForJob = () => [{}]; jobKnown = () => true; const none = ${say};
      missingForJob = () => []; return JSON.stringify([none, ${say}, before === JSON.stringify(GROUND_JOBS)]); } finally { [jobKnown, missingForJob] = keep; } })()`));
    assert.deepEqual(none, ['Planning to weld "Slow Water"', 'Planning a kite', 'Planning to weld a gate']);
    assert.deepEqual(all, ['Off to weld "Slow Water"', 'Planning a kite', 'Off to weld a gate']);
    assert.equal(same, true, 'asking changes no job');
  });
  it('roads and the fuel depot\'s slab get winter\'s thin snow, floors indoors do not', () => {
    const r = JSON.parse(run(`(() => { const a = floorMaterial('asphalt', { color: 0xffffff, snow: true }), b = floorMaterial('asphalt', { color: 0xffffff }); return JSON.stringify([a, b].map(m => ['KELO_FLOOR_SNOW' in m.defines, floorInner.get(m).uniforms.keloSnow === SEASON_SNOW])); })()`));
    assert.deepEqual(r, [[true, true], [false, false]]);
  });
});
