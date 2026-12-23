'use strict';
// The building colliders come from the Blender models (GEMINI.md section 3, Blender rules): each script in
// tools/blender/buildings/ writes the model's pieces below head height beside its GLB, and
// scripts/building-footprints.mjs joins them into js/buildingfootprints.js, which js/buildingmodels.js
// turns into obstacles. Checked here: the joined file is current, every model has one, the boxes lie
// within the model, and the door openings stay open through the front of each building.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'assets', 'models', 'buildings');

function footprints() {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'buildingfootprints.js'), 'utf8') + ';this.F = BUILDING_FOOTPRINTS;', ctx);
  return ctx.F;
}

test('js/buildingfootprints.js is what the models\' footprint files give', () => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'building-footprints.mjs'), '--check'], { stdio: 'pipe' });
});

test('every building model has a footprint, and its boxes are real pieces of a building', () => {
  const F = footprints();
  fs.readdirSync(DIR).filter(f => f.endsWith('.glb')).forEach(f => {
    // (a building has walls; a prop such as the crate pad, a loading bay's sign, the trolley or a lamppost, one piece or more)
    const props = ['po-crate-pad.glb', 'shipping-crate.glb', 'loading-bay.glb', 'trolley.glb', 'tote-shelf.glb', 'town-lamppost.glb', 'cafe-patio-set.glb', 'rail-bridge.glb', 'pass-road-span.glb', 'wall-mirror.glb'];
    // (the casting's skid, 0.18 m high, and the skid bay's flush slab are under a step: no pieces in the way; the
    // skid's collider is its drawn box with the casting on it, js/workshopnorth.js wsSkidDraw)
    // (the book and the snow shovel are held in his hands, js/reading.js and js/snowwork.js: never in his way)
    const low = ['casting-skid.glb', 'skid-bay.glb', 'chore-book.glb', 'chore-snowshovel.glb', 'chore-ladder.glb', 'chore-brushpole.glb', 'chore-hosereel.glb',
      'sign-gooseneck.glb', 'sign-bar.glb', 'sign-flood.glb'];   // (the sign lamps: two hang on walls, the flood lamp's collider is its own box, js/signlamps.js)
    assert.ok(F[f] && F[f].length >= (low.includes(f) ? 0 : props.includes(f) ? 1 : 4), `${f} has a footprint`);
    F[f].forEach(b => {
      assert.ok(b[0] < b[2] && b[1] < b[3], `${f}: ${b} is a box`);
      // (the rail bridge is 26.25 m long: its parapets reach 13.1 m from its middle)
      assert.ok(b.every(v => Math.abs(v) < (f === 'rail-bridge.glb' ? 13.2 : 12)), `${f}: ${b} lies within the building`);
    });
  });
});

// Door centres along x, in the model's metres (the town buildings are drawn 1.5 m a model unit, their
// doors in INTERIOR_SPECS, js/interiors.js; the house, Museum and Storehouse doors are centred)
function doorX() {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'interiors.js'), 'utf8');
  const town = key => +src.match(new RegExp(`\\b${key}: \\{\\s*\\n[^\\n]*door: \\{ x: ([-\\d.]+), w: ([\\d.]+)`))[1] * 1.5;
  return { 'cafe.glb': town('cafe'), 'netnode.glb': town('cyber'), 'post-office.glb': town('post_office'), 'house.glb': 0, 'museum.glb': 0, 'storehouse.glb': 0 };
}

test('the front door openings stay open: a 0.6 m wide way in at each door crosses no footprint box', () => {
  const F = footprints(), D = doorX();
  Object.entries(D).forEach(([f, x]) => {
    const front = Math.max(...F[f].map(b => b[3]));
    const blocked = F[f].filter(b => b[0] < x + 0.3 && b[2] > x - 0.3 && b[3] > 0.3 && b[1] < front);
    assert.strictEqual(blocked.length, 0, `${f}: the way in at x ${x.toFixed(2)} m is blocked by ${JSON.stringify(blocked)}`);
  });
});
