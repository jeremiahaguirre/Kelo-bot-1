'use strict';

// His step up to a thing goes by where it stands, also when the bench it stands on was put up a moment ago and no picture has been
// drawn since (js/garage.js garageStepTo). The new bench then still lay at 0,0 of the map for the sum: with his new 3D printer in his
// arms he walked out of the Workshop to 0,0, 56 u away, and was shut in there from 7:18 to the end of the morning.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');

const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'garage.js'), 'utf8');
const from = src.indexOf('async function garageStepTo('), fn = src.slice(from, src.indexOf('\n    }', from) + 6);

async function stepTo(drawn) {
  const scene = new THREE.Scene(), site = new THREE.Group(), kelo = new THREE.Group(), bench = new THREE.Group(), printer = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6));
  site.position.set(53.5, 0, -7.1); kelo.position.set(56, 0, -3.4); bench.position.set(56, 0, -0.5); printer.position.set(0, 1.4, 0); printer.visible = false;
  scene.add(site, kelo); scene.updateMatrixWorld(true);
  bench.add(printer); scene.add(bench); if (drawn) scene.updateMatrixWorld(true);
  const walks = [], ctx = { site: { group: site }, walk: async (x, z) => { walks.push([x + site.position.x, z + site.position.z]); }, face() {} };
  const run = new Function('THREE', 'keloGroup', 'wsRouteInside', 'garageTurnTo', 'GARAGE_SIDE_STEP', 'GARAGE_REACH_STEP', 'GARAGE_SIDE_LEAST', `${fn}; return garageStepTo;`)(THREE, kelo, async () => true, async () => {}, 0.9, 0.4, 0.6);
  await run(ctx, printer, null);
  return walks;
}

describe('his step to a thing on a bench that was only just put up', () => {
  it('goes to the bench, not to 0,0 of the map', async () => {
    const [at] = await stepTo(false);
    assert.ok(at, 'he takes a step');
    assert.ok(Math.hypot(at[0] - 56, at[1] + 0.5) < 1.2, `he walks to ${at.map(v => v.toFixed(1))}, the bench stands at 56,-0.5`);
  });
  it('is the same step as when a picture was drawn in between', async () => {
    assert.deepEqual(await stepTo(false), await stepTo(true));
  });
});
