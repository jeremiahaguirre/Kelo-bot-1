'use strict';

// js/wildlife.js: real sizes, where deer may stand, flight lines clear of buildings, perches on the outer
// crown, the daily and seasonal rhythm, and the field guide listing only animals that exist.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function wildCtx() {
  const ctx = createGameContext(['js/sitedata.js', 'js/wildlife.js']);
  runInCtx(ctx, `
    var TOWN = { ...SITE.town };
    var WATER_LEVEL = -0.18;
    var worldObstacles = [];
    var valleyTrees = [];
    var randRange = (a, b) => a + Math.random() * (b - a);
    var pick = arr => arr[Math.floor(Math.random() * arr.length)];
    function getAnalyticalGroundHeight(x, z) { return z > 7.5 ? -1 : 0.3; }
    function waterDepthAt(p) { return p.z > 7.5 ? 1 : -1; }
  `);
  return ctx;
}
const J = (ctx, code) => JSON.parse(runInCtx(ctx, `JSON.stringify(${code})`));

describe('wildlife: real sizes', () => {
  it('scales each songbird to its real length and wingspan (1.6 units = 1 m)', () => {
    const ctx = wildCtx();
    const rows = J(ctx, `WILD_BIRD_SPECIES.map(sp => { const k = wildBirdScale(sp); return { name: sp.name, L: sp.lengthM, S: sp.spanM,
      len: WILD_BIRD_MODEL.length * k.s / 1.6, span: 2 * (WILD_BIRD_MODEL.pivot + WILD_BIRD_MODEL.reach * k.ws) * k.s / 1.6 }; })`);
    for (const r of rows) {
      assert.ok(Math.abs(r.len - r.L) < 1e-9, `${r.name} length ${r.len}`);
      assert.ok(Math.abs(r.span - r.S) < 1e-9, `${r.name} span ${r.span}`);
    }
    const by = Object.fromEntries(rows.map(r => [r.name, r]));
    // Field-guide ranges (Cornell Lab, recall): a chickadee is about half a robin's length, a jay the largest
    assert.ok(by['Black-capped chickadee'].len >= 0.12 && by['Black-capped chickadee'].len <= 0.15);
    assert.ok(by['American robin'].len >= 0.20 && by['American robin'].len <= 0.28);
    assert.ok(by["Steller's jay"].len >= 0.30 && by["Steller's jay"].len <= 0.34);
    assert.ok(by['Black-capped chickadee'].len / by['American robin'].len < 0.6);
  });
});

describe('wildlife: where deer may stand', () => {
  it('keeps them off the town, campus, roads and lake, and the ranges have plenty of open ground', () => {
    const ctx = wildCtx();
    assert.equal(J(ctx, 'wildSpotOk(-9.5, -4.6)'), false, 'in town');
    assert.equal(J(ctx, 'wildSpotOk(50, -10)'), false, 'on the Workshop campus');
    assert.equal(J(ctx, 'wildSpotOk(-60, -9)'), false, 'on West Road');
    assert.equal(J(ctx, 'wildSpotOk(-100, -62)'), false, 'in the balloon field');
    assert.equal(J(ctx, 'wildSpotOk(-80, 9)'), false, 'in the lake');
    assert.equal(J(ctx, 'wildSpotOk(-160, -110)'), true, 'open West Meadow');
    const shares = J(ctx, `WILD_DEER_RANGES.map(R => { let ok = 0, n = 0; for (let x = R.minX; x <= R.maxX; x += 3) for (let z = R.minZ; z <= R.maxZ; z += 3) { n++; if (wildSpotOk(x, z)) ok++; } return ok / n; })`);
    assert.ok(shares[0] > 0.6, `West Meadow open share ${shares[0]}`);
    assert.ok(shares[1] > 0.6, `north meadow open share ${shares[1]}`);
  });

  it('only ever hands out checked spots, and none at all when nothing fits', () => {
    const ctx = wildCtx();
    const spots = J(ctx, 'Array.from({ length: 30 }, () => { const s = wildRandomSpot(WILD_DEER_RANGES[0]); return s && wildSpotOk(s.x, s.z); })');
    assert.ok(spots.every(Boolean));
    assert.equal(J(ctx, 'wildRandomSpot({ minX: -10, maxX: 0, minZ: -10, maxZ: 0 })'), null, 'a box inside the town has no spot');
  });
});

describe('wildlife: birds never fly through buildings', () => {
  it('rejects a flight line over the town and accepts one over the meadow', () => {
    const ctx = wildCtx();
    assert.equal(J(ctx, 'wildFlightClear(-60, -10, 30, -10)'), false);
    assert.equal(J(ctx, 'wildFlightClear(-110, -60, -40, -10)'), true);
    const wps = J(ctx, 'Array.from({ length: 40 }, () => { const w = wildSkyWaypoint(new THREE.Vector3(-80, 10, -30)); return { x: w.x, y: w.y, z: w.z, built: wildInBuilt(w.x, w.z, 0) }; })');
    for (const w of wps) {
      assert.equal(w.built, false);
      assert.ok(w.y - 0.3 >= 8 * 1.6 - 1e-9 && w.y - 0.3 <= 16 * 1.6 + 1e-9, `waypoint height ${w.y}`);
    }
  });
});

describe('wildlife: tree perches', () => {
  it('puts perches on the outer crown in the upper half of the tree, not at the trunk', () => {
    const ctx = wildCtx();
    const rows = J(ctx, `(() => { const tree = { _wildCrown: { cx: 0, cz: 0, base: 0, top: 4, h: 4, rx: 1.3, rz: 1.3 } };
      return Array.from({ length: 50 }, () => { const p = wildCrownPerch(tree, new THREE.Vector3()); return { r: Math.hypot(p.x, p.z), y: p.y }; }); })()`);
    for (const p of rows) {
      assert.ok(p.y > 2.7 && p.y < 4, `height ${p.y}`);
      assert.ok(p.r > 0.35, `distance from the trunk ${p.r}`);
    }
    assert.ok(rows.filter(p => p.r > 0.8).length > 25, 'most perches sit well out from the trunk');
  });
});

describe('wildlife: daily and seasonal rhythm', () => {
  it('follows the seasons: migrants, antlers, flock sizes and fireflies', () => {
    const ctx = wildCtx();
    const winter = J(ctx, 'wildBirdsInSeason(15).map(s => s.name)');
    const summer = J(ctx, 'wildBirdsInSeason(190).map(s => s.name)');
    assert.ok(!winter.includes('Western meadowlark') && summer.includes('Western meadowlark'));
    assert.ok(winter.includes('Black-capped chickadee') && winter.includes("Steller's jay"));
    assert.deepEqual(J(ctx, 'wildAntlerStage(40)'), { show: false, grow: 0, velvet: false }, 'shed in late winter');
    assert.equal(J(ctx, 'wildAntlerStage(150)').velvet, true, 'in velvet in early summer');
    assert.deepEqual(J(ctx, 'wildAntlerStage(300)'), { show: true, grow: 1, velvet: false }, 'hard antlers in autumn');
    assert.ok(J(ctx, 'wildFlockSize(150)') < J(ctx, 'wildFlockSize(330)'), 'pairs in the nesting season, flocks in winter');
    assert.equal(J(ctx, 'wildFirefliesOut({ dayOfYear: 190, dark: 0.8, rain: false })'), true);
    assert.equal(J(ctx, 'wildFirefliesOut({ dayOfYear: 20, dark: 0.8, rain: false })'), false, 'never in winter');
    assert.equal(J(ctx, 'wildFirefliesOut({ dayOfYear: 190, dark: 0.8, rain: true })'), false, 'not in rain');
    assert.equal(J(ctx, 'wildFirefliesOut({ dayOfYear: 190, dark: 0.1, rain: false })'), false, 'not by day');
  });

  it('uses real-world speeds and distances for the deer', () => {
    const ctx = wildCtx();
    const D = J(ctx, 'WILD_DEER');
    assert.ok(D.walk / 1.6 >= 1 && D.walk / 1.6 <= 1.5, 'walk 1-1.5 m/s');
    assert.ok(D.stot / 1.6 >= 8, 'stotting at 8+ m/s');
    assert.ok(D.flee / 1.6 >= 20 && D.alert > D.flee, 'they flee at 20+ m and look up sooner');
    assert.ok(D.run[0] / 1.6 >= 50, 'and run well clear');
    assert.ok(D.studyStop < D.flee && D.studyStop > D.quietFlee, 'he watches from between the creeping and walking flight distances');
  });
});

describe('field guide: only animals that live in his world', () => {
  it('lists the real wildlife and none of the animals that never appear', () => {
    const ctx = createGameContext(['js/longterm-data.js']);
    const ids = J(ctx, 'globalThis.keloLongTermApi.FIELD_SPECIES.map(s => s.id)');
    for (const gone of ['eagle', 'fox', 'whale']) assert.ok(!ids.includes(gone), gone);
    for (const id of ['mule_deer', 'robin', 'chickadee', 'stellers_jay', 'meadowlark', 'red_tailed_hawk', 'western_gull', 'aurora', 'meteor']) assert.ok(ids.includes(id), id);
    const w = wildCtx();
    const guideIds = J(w, 'Object.values(WILD_GUIDE_IDS)');
    for (const id of guideIds) assert.ok(ids.includes(id), `wildlife writes ${id}, which the guide lists`);
  });
});

describe('fishing: real fish, no casting onto ice', () => {
  function fishCtx(frozen) {
    const ctx = createGameContext([], { MAP_LAYOUT: { stove: { x: 0, z: 0 }, campfire: { x: 0, z: 0 } } });
    runInCtx(ctx, `var state = {}; var sleep = () => Promise.resolve(); var lakeFrozen = () => ${frozen}; var spoke = []; var renderAllUI = () => spoke.push(state.speechBubble);`);
    runInCtx(ctx, require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'pastimes.js'), 'utf8'));
    return ctx;
  }
  it('gives each species a real length for its weight', () => {
    const ctx = fishCtx(false);
    const rows = J(ctx, 'LAKE_FISH.map(f => ({ n: f.name, lo: pastimeFishLength(f, f.weight[0]) * 100, hi: pastimeFishLength(f, f.weight[1]) * 100 }))');
    const by = Object.fromEntries(rows.map(r => [r.n, r]));
    assert.ok(by['yellow perch'].lo > 15 && by['yellow perch'].hi < 35, JSON.stringify(by['yellow perch']));
    assert.ok(by['rainbow trout'].lo > 30 && by['rainbow trout'].hi < 70, JSON.stringify(by['rainbow trout']));
    assert.ok(by.burbot.hi > by['lake whitefish'].hi, 'the burbot is the long one');
  });
  it('does not go out onto a frozen lake', async () => {
    const ctx = fishCtx(true);
    runInCtx(ctx, 'state.isBusy = false; state.isBuilding = false; state.isPracticing = false; state.isSleeping = false; state.isCollectingMail = false;');
    const ok = await runInCtx(ctx, 'goFishing()');
    assert.equal(ok, false);
    assert.match(J(ctx, 'spoke.join(" ")'), /frozen/);
    assert.equal(J(ctx, 'state.isPracticing'), false);
  });
});

describe('fishing: animations finish in a hidden tab', () => {
  it('ends the lift-in even when no frame is ever drawn', async () => {
    const ctx = createGameContext([], { MAP_LAYOUT: { stove: { x: 0, z: 0 }, campfire: { x: 0, z: 0 } } });
    runInCtx(ctx, 'var state = {}; var sleep = () => Promise.resolve(); document.hidden = true;');
    // (js/scene.js's own frame waiters, keloClock and keloTween)
    const scene = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'scene.js'), 'utf8');
    runInCtx(ctx, scene.slice(scene.indexOf('var keloFrameWaiters'), scene.indexOf('function runKeloFrameHooks')));
    runInCtx(ctx, require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'pastimes.js'), 'utf8'));
    // (the harness's requestAnimationFrame never calls back, like a hidden tab)
    const t0 = Date.now();
    const last = await runInCtx(ctx, 'new Promise(r => { let u = -1; pastimeAnimate(200, v => { u = v; }).then(() => r(u)); })');
    assert.equal(last, 1);
    assert.ok(Date.now() - t0 < 1500);
  });
});
