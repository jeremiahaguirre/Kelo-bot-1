'use strict';
// A building's cutaway roof can be its Blender model's roof node, a group with no material of its own
// (js/storehouse.js, house.js, museum.js push it into cutawayRoofMeshes once the model loads). The indoor
// trip (js/basements.js runIndoorTrip) set r.material.opacity on each roof, so at the Storehouse door it
// threw "Cannot set properties of undefined (setting 'opacity')" and every put-away and fetch there ended
// before he went in (reproduced live on main 6d58aee4, 2026-12-15). Every mesh under the node fades now.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

describe('indoor trip: a roof that is a model\'s group', () => {
  it('fades every mesh under it on the way in and restores it after, without throwing', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js'], { THREE });
    runInCtx(ctx, `function savePersistentBrainState() {} function renderAllUI() {} function showToast() {}`);
    loadScript(ctx, 'js/basements.js');
    runInCtx(ctx, `
      var __group = new THREE.Group(), __roofMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.95 }));
      var __roof = new THREE.Group(); __roof.add(__roofMesh); __group.add(__roof);
      cutawayRoofMeshes = [__roof];
      keloGroup = new THREE.Group();
      state.roofCutaway = false;
      basementSite = () => ({ group: __group, outside: { x: 0, z: 0 }, walkIn: [{ x: 0, z: 1 }] });
      siteToWorld = (s, x, z, y) => ({ x, z, y: y || 0 });
      getIslandGroundHeight = () => 0;
      waitForArrival = async () => { state.botPos = { x: 0, z: 0 }; };
      var __during = null;
      tripWalk = async () => { __during = __roofMesh.material.opacity; throw new Error('stop here'); };
      setEarthCut = () => {}; clearBasements = () => {};
      var __err = null;
      var __done = runIndoorTrip('storehouse', [{ mode: 'look' }]).catch(e => { __err = String(e && e.message); });`);
    await runInCtx(ctx, '__done');
    assert.equal(runInCtx(ctx, '__err'), 'stop here', 'the trip went on to the walk in (no TypeError at the roof)');
    assert.equal(runInCtx(ctx, '__during'), 0.12, 'the roof faded while he is inside');
    assert.equal(runInCtx(ctx, '__roofMesh.material.opacity'), 0.95, 'and came back after');
  });

  it('cut short on the ground floor he still walks out by the door, then the trip is tidied up', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js'], { THREE });
    runInCtx(ctx, `function savePersistentBrainState() {} function renderAllUI() {} function showToast() {}`);
    loadScript(ctx, 'js/basements.js');
    runInCtx(ctx, `
      var BASEMENT_LEVEL_DEPTH = 5;
      cutawayRoofMeshes = []; keloGroup = new THREE.Group(); state.roofCutaway = false;
      basementSite = () => ({ key: 'x', group: new THREE.Group(), floorY: 0, outside: { x: 0, z: 0 }, walkIn: [{ x: 0, z: 1 }, { x: 0, z: 3 }] });
      siteToWorld = (s, x, z, y) => ({ x, z, y: y || 0 });
      getIslandGroundHeight = () => 0; routeInside = (s, a, b) => [b];
      waitForArrival = async () => { state.botPos = { x: 0, z: 0 }; };
      var __walks = [], __active = null;
      tripWalk = async pts => {
        __walks.push(pts.map(p => p.z)); const e = pts[pts.length - 1];
        if (__walks.length === 1) { indoorTrip.pos = { x: 0, y: 0, z: 2 }; throw new Error('cut short'); }
        __active = indoorTrip.active; indoorTrip.pos = { x: e.x, y: 0, z: e.z };
      };
      setEarthCut = () => {}; clearBasements = () => {};
      var __err = null, __done = runIndoorTrip('storehouse', [{ mode: 'look' }]).catch(e => { __err = String(e && e.message); });`);
    await runInCtx(ctx, '__done');
    assert.equal(runInCtx(ctx, '__err'), 'cut short');
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__walks)')), [[0, 1, 3], [3, 3, 1, 0]]);
    assert.equal(runInCtx(ctx, '__active'), true, 'still on the trip while he walks out');
    assert.equal(runInCtx(ctx, 'indoorTrip.active'), false);
  });
});
