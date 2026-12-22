'use strict';

// It rains and snows nowhere indoors (js/matterstate.js matterDryBoxes): the Workshop's north wing was missing, and snow fell
// round him at his work bench (BUG-193, the soft white balls in Jeremiah's video).
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

it('every room of his buildings is under a roof', () => {
  const { run } = loadReal();
  const r = JSON.parse(run(`JSON.stringify((() => {
    const y = WORKSHOP_PAD_Y + 2, dry = (x, z) => MATTER_DRY.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3] && y < b[4]), out = [];
    const spots = { 'work bench': WORK_BENCH, 'welding table': TOWN_LOCATIONS.weld, wing: { x: WORKSHOP_SITE.x + WS_WING.x, z: WORKSHOP_SITE.z + WS_WING.z }, shop: WORKSHOP_SITE, hangar: WORKSHOP_HANGAR, north: NORTH_BUILDING, 'north hangar': NORTH_HANGAR, 'garage hall': GARAGE_HALL, house: HOUSE, storehouse: STOREHOUSE };
    for (const [k, p] of Object.entries(spots)) if (!dry(p.x, p.z)) out.push(k);
    // (and all of the wing, half a metre in from its walls)
    let wet = 0; for (let x = -WS_WING.w / 2 + 0.8; x <= WS_WING.w / 2 - 0.8; x += 0.8) for (let z = -WS_WING.d / 2 + 0.8; z <= WS_WING.d / 2 - 0.8; z += 0.8) if (!dry(spots.wing.x + x, spots.wing.z + z)) wet++;
    return { out, wet, outside: dry(WORKSHOP_SITE.x + WS_WING.x, WORKSHOP_SITE.z + WS_WING.z - WS_WING.d / 2 - 1) }; })())`));
  assert.deepEqual(r, { out: [], wet: 0, outside: false });
});
