'use strict';

// How can a thing stand in the world and be in no list (BUG-682)? By its name: js/solid.js leaves out what is air or a soft plant, and it knew them by pieces of
// words. The pastures' fences were soft plants (meadow), the paver's screed reeds, every seat the sea, every drain the rain: he and every vehicle went through them.
// Here every name in the models and in the code is read: one that is passed must be known here, looked at by somebody. The world as it stands: scripts/unlisted.cjs.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { loadBundle } = require('./bundle-sandbox');
const root = path.join(__dirname, '..');

const { run } = loadBundle();
const passed = names => JSON.parse(run(`JSON.stringify(${JSON.stringify(names)}.filter(n => SOLID_AIR.test(solidWords(n)) || SOLID_PASS.some(p => p[0].test(solidWords(n)))))`));

function modelNames() {
  const out = new Map(), walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (f !== 'kelo') walk(p); continue; } if (!f.endsWith('.glb')) continue;
    const h = Buffer.alloc(20), fd = fs.openSync(p, 'r'); fs.readSync(fd, h, 0, 20, 0); if (h.toString('latin1', 0, 4) === 'glTF') { const b = Buffer.alloc(h.readUInt32LE(12)); fs.readSync(fd, b, 0, b.length, 20); for (const q of JSON.parse(b.toString('utf8')).nodes || []) if (q.mesh !== undefined && q.name) out.set(q.name, f); } fs.closeSync(fd); } };
  walk(path.join(root, 'assets/models')); return out;
}
function codeNames() { const out = new Map(); for (const f of fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'))) for (const m of fs.readFileSync(path.join(root, 'js', f), 'utf8').matchAll(/\.name = (['"`])([^'"`$\n]+)\1/g)) out.set(m[2], f); return out; }

// What may be passed, each for its reason: looked at on 2026-12-29
const KNOWN = [
  [/^grass$/, 'a tuft of wild oats on the dry land round LA (js/laland.js)'],
  [/^water stream$/, 'the water from a tap (js/plantcare.js): wet'],
  [/^crop[ex]?_|^farmCrop|^reeds_|^tool__(tuft_straw|heap_own|potato_own)|^stock__flour_straw|^planeStrip grass|^body__house_grass|^meadow(Paths|Trees|Shrubs)|^Flowers1|^flower[0-2]$/, 'plants, loose straw and crop'],
  [/(^|_)glow(_|$)|Glow$|_own\.glow$/, 'a lamp\'s light'],
  [/^la-ph-flame$/, 'gas flames over their stones: light, and the table and the bowl round them are solid (js/lapenthouselook.js)'],
  [/curtain/, 'cloth that gives way'],
  [/^(choreGround|farLands|outerLands|farmGround|footprints|northPatch|road |roadSurfaces|la-ground-surf)/, 'the ground'],
  [/^(farmSnow|snowSheet|farmCoop:dust|farmHouse:water|solarDust|solarWater|la-sea|la-surf-foam|drill dust|soft dust|shadow|weldShadow|cloudPuffs)|_own\.water$|^water$|^(pool|spa)_water__ph_water$|^(rooms|far|floor)__ph_water$|^flame_/, 'snow, wet, dust, shadow'],
  [/^(la-surf-leash-coils|la-surf-wax|surf-wax|surfboard|la-surfboard-afloat|snowGear-|snowShovel|snow-globe)/, 'in his hands or on him, or small'],
  [/^(la-sky-lounge|roof__\w+_sky|la-train-bellows)/, 'glass high in a roof; what he walks through in the train']
];

describe('what is left out by its name', () => {
  it('nothing is passed by its name that nobody has looked at', () => {
    const all = new Map([...modelNames(), ...codeNames()]); assert.ok(all.size > 4000, 'names read: ' + all.size);
    const bad = passed([...all.keys()]).filter(n => !KNOWN.some(k => k[0].test(n))).map(n => `${n} (${all.get(n)})`);
    assert.deepEqual(bad, [], 'He and every vehicle go through these. Is it soft, wet, light or ground? Then it goes into KNOWN with its reason; else its name, or the rule in js/solid.js, is wrong');
  });
  it('a word inside another word is not that word', () => {
    const solid = ['meadowFences', 'meadowRocks', 'screed_paint_yellow', 'body_seat', 'hv-seat', 'fit__drain_steel.dark', 'stock__roller_straw.grain', 'body_water_tank', 'gantry__smoked', 'lid_lid_smoke', 'dust_box', 'fit__sofa~5_cotton.wheat', 'A row-crop tractor, 180 hp (MFWD)', 'oval-tufted-chair_legs-frame', 'roof__nn_skylight', 'rail_beam', 'watering-can'];
    assert.deepEqual(passed(solid), []);
    const soft = ['meadowShrubs', 'meadowPaths', 'farmCropStand:f1', 'crop_wheat_ripe_plant', 'crope_corn_any_plant', 'reeds_leaves', 'farmSnow:barn', 'solarWater', 'cloudPuffs', 'weldShadow', 'outerLands', 'northPatch shore', 'road drain', 'strip door', 'smoke'];
    assert.deepEqual(passed(soft), soft);
  });
  it('the checker reads names the same way, so that it is blind to none of them', () => {
    const src = fs.readFileSync(path.join(root, 'scripts/solid-page.js'), 'utf8'), at = src.indexOf('  const words = n =>'), end = src.indexOf('  ];', src.indexOf('  const PASS = ['));
    const C = new Function(src.slice(at, end + 4) + '; return n => AIR.test(words(n)) || PASS.some(p => p[0].test(words(n)));')();
    for (const n of ['meadowFences', 'meadowRocks', 'screed_paint_yellow < A paver', 'body_seat', 'body_water_tank', 'fit__drain_steel.dark', 'gantry__smoked', 'body < A row-crop tractor, 180 hp (MFWD)']) assert.equal(C(n), false, n);
    for (const n of ['meadowShrubs', 'farmCropStand:f1', 'outerLands < outerLands', 'roadSurfaces', 'reeds_leaves', 'farm2Plants', 'cloudPuffs']) assert.equal(C(n), true, n);
  });
});

describe('the pastures\' fences', () => {
  const W = (a, b, wide = 0.6) => JSON.parse(run(`JSON.stringify((() => { meadowLife.la = false; return meadowFenceWay({ x: ${a[0]}, z: ${a[1]} }, { x: ${b[0]}, z: ${b[1]} }, ${wide}); })())`));
  const near = pts => run(`(() => { const P = ${JSON.stringify(pts)}.map(([x, z]) => ({ x, z })), K = MEADOW.pastures.flatMap(q => meadowWayPieces(q).runs); let d = 99; for (let i = 1; i < P.length; i++) for (const r of K) d = Math.min(d, meadowGapTo(P[i - 1], P[i], r)); return d; })()`);
  it('no rail in the way: nothing is changed', () => { assert.equal(W([4, -9], [30, -60]), null); assert.equal(W([-90, -175], [-90, -150]), null, 'straight through the gate'); });
  it('round one, into one and out of one: clear of every rail', () => {
    for (const [a, b] of [[[-40, -130], [-135, -130]], [[-70, -175], [-70, -150]], [[-90, -140], [-90, -95]], [[240, -350], [320, -350]]]) { const w = W(a, b); assert.ok(w && w.length, `${a} to ${b}`); const d = near([a, ...w.map(q => [q.x, q.z]), b]); assert.ok(d > 0.55, `${a} to ${b}: ${d.toFixed(2)} from a rail`); }
  });
  it('they stand there though the camera is far off, and are gone with their pasture while LA is on', () => {
    const src = fs.readFileSync(path.join(root, 'js/meadowlife.js'), 'utf8'); assert.equal((src.match(/userData\.solidKept = true/g) || []).length, 2);
    assert.equal(run(`(() => { const cut = meadowPastureCutByLa; meadowPastureCutByLa = () => true; meadowLife.la = true; const r = meadowFenceWay({ x: -40, z: -130 }, { x: -135, z: -130 }); meadowPastureCutByLa = cut; meadowLife.la = false; return r === null; })()`), true);
  });
});
