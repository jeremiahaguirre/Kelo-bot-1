'use strict';
// js/lalook.js: the shared street materials after rainy LA visits, and the fountains' pump on a night arrival.
// These use the real three.js (the package's 0.187, the game's version) instead of the harness stub.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createGameContext, loadScript, runInCtx } = require('./harness');

function lookContext(hour) {
  // (three's CommonJS build warns once that it is deprecated; the warning is not a failure)
  const THREE = require(path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.cjs'));
  const ctx = createGameContext([], { THREE });
  runInCtx(ctx, `
    var LA_U = 1.6, LA_LAYER = 5, LA_BUILDERS = [], laWorld = null, wetShown = 0;
    var SKY_STATE = { hour: ${hour}, night: ${hour < 6 || hour > 20 ? 1 : 0}, dusk: 0 };
    var renderer = { getDrawingBufferSize: v => v.set(1280, 800), capabilities: { getMaxAnisotropy: () => 8 } };
    function graphics() { return { normalDetail: true, shafts: false, anisotropy: 4 }; }
    // (look.js's level hook; lalook.js wraps it when it loads)
    var lookLevelExtrasRuns = 0;
    function lookApplyLevelExtras() { lookLevelExtrasRuns++; }
    var laTrip = { inLA: true };
    function laCyl(g, r0, r1, h, mat, x, y, z, seg = 12) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat); m.position.set(x, y, z); g.add(m); return m;
    }
    // the shared LA materials (lamap.js laMaterials: one set for every visit)
    var laMats = null;
    function laMaterials() {
      if (laMats) return laMats;
      const std = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: 1 });
      laMats = { asphalt: std(0x36393f, 0.92), sidewalk: std(0xf2efe9, 0.88), curb: std(0xa9a49a, 0.85), concrete: std(0xbdb8ae, 0.88), roofDeck: std(0xbab7ae, 0.74), roofCap: std(0x9e998e, 0.96), roofGravel: std(0xaea391, 0.96), castWall: std(0xaaa599, 0.9), paving: std(0xc2bcb0, 0.88),
        concreteDark: std(0x88837b, 0.9), promenade: std(0xd8d0c0, 0.9) };
      return laMats;
    }`);
  loadScript(ctx, 'js/lalook.js');
  // (the canvas pictures need a browser; plain textures stand in)
  runInCtx(ctx, 'laLookDotTexture = laLookTileTexture = laLookSheetTexture = () => new THREE.Texture();');
  return ctx;
}

const snap = `Object.fromEntries(LA_LOOK_WET_KEYS.map(k => { const m = laMaterials()[k]; return [k, [m.roughness, m.envMapIntensity, m.color.getHexString()]]; }))`;

describe('LA look: wet streets do not build up over LA visits', () => {
  it('two rainy visits, then a dry one: the street materials are as they were', () => {
    const ctx = lookContext(12);
    const before = runInCtx(ctx, snap);
    for (let visit = 0; visit < 2; visit++) {
      runInCtx(ctx, `(() => {
        const W = { group: new THREE.Group() };
        laWorld = W; laLookInit(W);
        wetShown = 1; laLookWetFrame(W);
        W.dispose(); laWorld = null;
      })()`);
      assert.deepEqual(runInCtx(ctx, snap), before, 'dry again after leaving (visit ' + (visit + 1) + ')');
    }
    const dry = runInCtx(ctx, `(() => {
      const W = { group: new THREE.Group() };
      laWorld = W; laLookInit(W);
      wetShown = 0; laLookWetFrame(W);
      return ${snap};
    })()`);
    assert.deepEqual(dry, before);
  });
  it('rain darkens and smooths the asphalt while he is there', () => {
    const ctx = lookContext(12);
    const r = runInCtx(ctx, `(() => {
      const W = { group: new THREE.Group() }, a = laMaterials().asphalt, r0 = a.roughness, l0 = a.color.r;
      laWorld = W; laLookInit(W);
      wetShown = 1; laLookWetFrame(W);
      return { r0, r1: a.roughness, l0, l1: a.color.r };
    })()`);
    assert.ok(r.r1 < r.r0 && r.l1 < r.l0, JSON.stringify(r));
  });
  it('a level change while wet starts from the dry look again', () => {
    const ctx = lookContext(12);
    const before = runInCtx(ctx, snap);
    const r = runInCtx(ctx, `(() => {
      const W = { group: new THREE.Group() };
      laWorld = W; laLookInit(W);
      wetShown = 1; laLookWetFrame(W);
      laLookWetRestore(W);   // (what laLookRefinish does first)
      return { dry: W.laLook.dry, wetAt: W.laLook.wetAt };
    })()`);
    assert.equal(r.dry, null);
    assert.equal(r.wetAt, undefined);
    assert.deepEqual(runInCtx(ctx, snap), before);
  });
});

describe('LA look: fountains on arrival', () => {
  const build = `(() => {
    const W = { group: new THREE.Group() }, g = new THREE.Group();
    laWorld = W;
    const F = laLookFountain(W, g, 0, 0);
    laLookFountainFrame(W, 100, 1 / 60);
    return { on: F.on, jets: F.jets.visible, lamps: F.lampMat.opacity };
  })()`;
  it('a night arrival (00:30) finds the pump off on the first frame', () => {
    const r = runInCtx(lookContext(0.5), build);
    assert.equal(r.on, 0);
    assert.equal(r.jets, false);
    assert.equal(r.lamps, 0);
  });
  it('a midday arrival finds it running', () => {
    const r = runInCtx(lookContext(12), build);
    assert.equal(r.on, 1);
    assert.equal(r.jets, true);
  });
});

describe('LA look: a graphics-level change and leaving LA', () => {
  it('laLookRefinish (a level change while in LA) puts the dry look back before re-finishing', () => {
    const ctx = lookContext(12);
    const before = runInCtx(ctx, snap);
    const r = runInCtx(ctx, `(() => {
      const W = { group: new THREE.Group() };
      laWorld = W; laLookInit(W);
      wetShown = 1; laLookWetFrame(W);
      const wetRough = laMaterials().asphalt.roughness;
      laLookRefinish(W);
      return { wetRough, dry: W.laLook.dry, wetAt: W.laLook.wetAt };
    })()`);
    assert.ok(r.wetRough < before.asphalt[0], 'the rain had changed the asphalt');
    assert.equal(r.dry, null);
    assert.equal(r.wetAt, undefined);
    assert.deepEqual(runInCtx(ctx, snap), before);
  });
  it('the level hook (lookApplyLevelExtras) gives LA\'s ground pictures the level\'s anisotropy', () => {
    const ctx = lookContext(12);
    const r = runInCtx(ctx, `(() => {
      const W = { group: new THREE.Group() };
      laWorld = W; laLookInit(W);
      const t = new THREE.Texture(); t.anisotropy = 1; W.laLook.textures.push(t);
      lookApplyLevelExtras();
      return { a: t.anisotropy, base: lookLevelExtrasRuns };
    })()`);
    assert.equal(r.base, 1, 'the home hook still runs');
    assert.equal(r.a, 4);
  });
  it('leaving LA (W.dispose) lets the grass ring\'s context go of that world', () => {
    const ctx = lookContext(12);
    const r = runInCtx(ctx, `(() => {
      const W = { group: new THREE.Group() };
      laWorld = W; laLookInit(W);
      const C = laLookRingCtx;
      C.W = W; C.L = W.laLook; C.lawns.push({}); C.blocks.push({});
      W.dispose(); laWorld = null;
      return { W: C.W, L: C.L, lawns: C.lawns.length, blocks: C.blocks.length };
    })()`);
    assert.equal(r.W, null);
    assert.equal(r.L, null);
    assert.equal(r.lawns, 0);
    assert.equal(r.blocks, 0);
  });
});
