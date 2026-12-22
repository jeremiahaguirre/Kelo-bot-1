// Writes the north building's sizes from the game (js/workshopbuilding.js NORTH_BUILDING, js/workshopnorth.js
// northStairGeom/northLiftCar/northBuildingColumns/northDeckPanels) to north_building.json (game units, 1.6 a
// metre), so the Blender script builds the same building the game lays out.  node tools/blender/workshop/north_building_spec.cjs
'use strict';
const fs = require('fs'), path = require('path');
const { loadBundle } = require(path.join(__dirname, '..', '..', '..', 'tests', 'bundle-sandbox'));
const { run } = loadBundle();
const spec = JSON.parse(run(`JSON.stringify({ B: NORTH_BUILDING, car: northLiftCar(), stair: northStairGeom(), cols: northBuildingColumns(), decks: northDeckPanels(), walls: northWallSpec(), bay: northBayWallSpec(), beams: northDeckBeams() })`));
fs.writeFileSync(path.join(__dirname, 'north_building.json'), JSON.stringify(spec, null, 1) + '\n');
console.log('north_building.json', Object.keys(spec));
