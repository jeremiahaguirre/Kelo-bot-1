'use strict';
// Real 3D models (js/realmodels.js): every file is there, is valid glTF-Binary, has the shape its stated
// real size says, and each name pattern picks the right items and leaves the wrong ones alone.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'js/realmodels.js'), 'utf8');
const REAL_MODELS = vm.runInNewContext(src + '\n;REAL_MODELS', { Math, THREE: {}, document: {} });
const modelFor = name => REAL_MODELS.find(e => e.re.test(name.toLowerCase())) || null;

// --- a small GLB reader: the JSON chunk, and the bounding box of every mesh in the default scene ----
function readGlb(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'glTF', `${file}: magic`);
  assert.equal(b.readUInt32LE(4), 2, `${file}: glTF version 2`);
  assert.equal(b.readUInt32LE(8), b.length, `${file}: length in the header`);
  const jsonLen = b.readUInt32LE(12);
  assert.equal(b.readUInt32LE(16), 0x4e4f534a, `${file}: first chunk is JSON`);
  const json = JSON.parse(b.toString('utf8', 20, 20 + jsonLen));
  assert.equal(String(json.asset && json.asset.version), '2.0');
  return json;
}

const mul = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};
function nodeMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale || [1, 1, 1];
  const [tx, ty, tz] = n.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1
  ];
}
// Normalised integer positions (KHR_mesh_quantization) are stored as integers; min/max are raw too
const NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
function boundingBox(json) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const visit = (i, parent) => {
    const n = json.nodes[i];
    const m = mul(parent, nodeMatrix(n));
    if (n.mesh !== undefined) {
      for (const p of json.meshes[n.mesh].primitives) {
        const acc = json.accessors[p.attributes.POSITION];
        assert.ok(acc.min && acc.max, 'POSITION accessors carry min and max');
        const d = acc.normalized ? NORM[acc.componentType] : 1;
        const mn = acc.min.map(v => v / d), mx = acc.max.map(v => v / d);
        for (let c = 0; c < 8; c++) {
          const v = [c & 1 ? mx[0] : mn[0], c & 2 ? mx[1] : mn[1], c & 4 ? mx[2] : mn[2]];
          for (let r = 0; r < 3; r++) {
            const w = m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r];
            lo[r] = Math.min(lo[r], w); hi[r] = Math.max(hi[r], w);
          }
        }
      }
    }
    (n.children || []).forEach(ch => visit(ch, m));
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  json.scenes[json.scene || 0].nodes.forEach(i => visit(i, I));
  return hi.map((h, r) => h - lo[r]);
}

// Real dimensions (metres, any order) of the models made for the game in Blender. Scaled so its longest
// side is the entry's metres, each model's three sides must match these within 15%.
const REAL_DIMENSIONS = {
  // the two chairs, measured in the game: seat 0.45 m (ray cast at the seat's middle), back 0.88 m
  'chair.glb': [1.06, 0.88, 0.73],
  'armchair.glb': [1.06, 0.88, 0.73],
  // a 4 m street lantern column
  'street-lantern.glb': [4.0, 2.42, 0.72],
  'items/claw-hammer.glb': [0.33, 0.14, 0.035],
  'items/shovel.glb': [1.3, 0.23, 0.042],
  'items/loppers.glb': [0.715, 0.187, 0.039],
  'items/post-driver.glb': [0.461, 1.099, 0.218], 'items/landscape-rake.glb': [0.61, 1.695, 0.112], 'items/asphalt-rake.glb': [0.61, 1.858, 0.135], 'items/garden-rake.glb': [0.4, 1.595, 0.086],
  'items/fishing-net.glb': [0.681, 0.271, 0.347], 'items/brass-bell.glb': [0.171, 0.091, 0.091], 'items/plastic-crate.glb': [0.6, 0.3, 0.4],
  'items/hen.glb': [0.49, 0.48, 0.272], 'items/net-wrap.glb': [1.242, 0.281, 0.281], 'items/steel-columns-stair.glb': [4.01, 0.28, 1.744], 'items/steel-girders.glb': [16, 0.51, 0.9],
  'items/garden-hoe.glb': [0.16, 1.492, 0.142], 'items/pitchfork.glb': [0.209, 1.4, 0.052],
  'items/hand-saw.glb': [0.66, 0.18, 0.03],
  'items/cordless-drill.glb': [0.26, 0.23, 0.075],
  'items/axe.glb': [0.76, 0.19, 0.035],
  'items/telescope.glb': [1.4, 1.02, 0.66],
  'items/filament-spool.glb': [0.2, 0.2, 0.065],
  'items/box-kite.glb': [0.9, 0.31, 0.31],
  'items/juggling-balls.glb': [0.14, 0.13, 0.068],
  'items/watering-can.glb': [0.54, 0.37, 0.2],
  'items/snowshoes.glb': [0.77, 0.5, 0.047],
  'items/skateboard.glb': [0.8, 0.202, 0.142],
  'items/seed-packet.glb': [0.14, 0.09, 0.008],
  'items/soldering-iron.glb': [0.23, 0.14, 0.09],
  'items/climbing-rope.glb': [0.36, 0.35, 0.065],
  'items/chalk-bag.glb': [0.17, 0.15, 0.135],
  'items/spray-paint.glb': [0.2, 0.067, 0.067],
  'items/binoculars.glb': [0.15, 0.12, 0.052],
  'items/compass.glb': [0.1, 0.06, 0.012],
  'items/fishing-rod.glb': [2.1, 0.132, 0.053],
  'items/ukulele.glb': [0.53, 0.163, 0.074],
  'items/feed-sack.glb': [0.65, 0.423, 0.2],
  'items/egg-flat.glb': [0.31, 0.31, 0.072],
  'items/hen-hopper.glb': [1.217, 0.6, 0.374],
  'items/nest-egg-tray.glb': [2.304, 0.219, 0.175],
  'items/treat-pouch.glb': [0.3, 0.2, 0.09],
  'items/wooden-crate.glb': [0.62, 0.42, 0.42],
  'items/fastener-box.glb': [0.125, 0.12, 0.111],
  'items/mug.glb': [0.122, 0.095, 0.082],
  'items/snow-globe.glb': [0.11, 0.098, 0.098],
  'items/beach-ball.glb': [0.4, 0.4, 0.4],
  'items/cooler.glb': [0.46, 0.32, 0.31],
  'items/beach-umbrella.glb': [2.0, 1.78, 1.78], 'items/rolled-beach-umbrella.glb': [1.066, 0.138, 0.107], 'items/ice-auger.glb': [1.2, 0.231, 0.15], 'items/mirror-sunglasses.glb': [0.148, 0.146, 0.052],
  'items/sand-bucket.glb': [0.26, 0.18, 0.18],
  'items/postcards.glb': [0.19, 0.156, 0.004],
  'items/surf-wax.glb': [0.09, 0.09, 0.026],
  'items/yo-yo.glb': [0.12, 0.058, 0.027],
  'items/kaleidoscope.glb': [0.25, 0.05, 0.05],
  'items/toolbox.glb': [0.5, 0.24, 0.23],
  'items/jerry-can.glb': [0.475, 0.36, 0.17],
  'items/lantern.glb': [0.3, 0.15, 0.15],
  'items/camera-drone.glb': [0.21, 0.19, 0.057],
  'items/thermos.glb': [0.3, 0.088, 0.088],
  'items/book.glb': [0.24, 0.176, 0.036],
  'items/bluetooth-speaker.glb': [0.2, 0.075, 0.072],
  'items/game-console.glb': [0.16, 0.072, 0.03],
  'items/terracotta-planter.glb': [0.2, 0.2, 0.194],
  'items/ceramic-vase.glb': [0.26, 0.164, 0.16],
  'items/battery-pack.glb': [0.16, 0.1, 0.018],
  'items/beach-towel.glb': [0.78, 0.16, 0.16],
  'items/watercolour-set.glb': [0.21, 0.14, 0.1],
  'items/wind-up-frog.glb': [0.08, 0.071, 0.054],
  'items/puzzle-cube.glb': [0.06, 0.06, 0.06],
  'items/field-microphone.glb': [0.3, 0.14, 0.078],
  'items/whistle.glb': [0.06, 0.027, 0.022],
  'items/clapperboard.glb': [0.21, 0.179, 0.022],
  'items/ball-cap.glb': [0.26, 0.181, 0.14],
  'items/surfboard.glb': [2.74, 0.557, 0.228],
  'items/boogie-board.glb': [1.23, 0.55, 0.055],
  'items/t-shirt.glb': [0.3, 0.23, 0.036],
  'items/throw-blanket.glb': [0.45, 0.32, 0.1],
  'items/rug.glb': [1.58, 0.9, 0.012],
  'items/star-magnet.glb': [0.06, 0.06, 0.007],
  'items/pier-lure.glb': [0.113, 0.029, 0.014],
  'items/fedora.glb': [0.32, 0.32, 0.125],
  'items/sun-visor.glb': [0.275, 0.17, 0.04],
  'items/scarf.glb': [0.33, 0.18, 0.04],
  'items/headphones.glb': [0.19, 0.186, 0.067],
  'items/smartwatch.glb': [0.244, 0.042, 0.012],
  'items/workbench.glb': [1.5, 0.91, 0.8],
  'items/shelving-unit.glb': [1.8, 0.9, 0.4],
  'items/bed.glb': [2.03, 1.0, 1.0],
  'items/trash-can.glb': [0.65, 0.362, 0.304],
  'items/wheelie-bin.glb': [1.05, 0.77, 0.59],
  'items/fire-hydrant.glb': [0.82, 0.442, 0.43],
  'items/barrel.glb': [0.88, 0.68, 0.68],
  'items/wardrobe.glb': [2.0, 1.04, 0.64],
  'items/washing-machine.glb': [0.85, 0.627, 0.6],
  'items/steel-pipe.glb': [3.05, 0.0603, 0.0603],
  'items/wheelbarrow.glb': [1.46, 0.672, 0.614],
  'items/dining-chair.glb': [0.885, 0.52, 0.46],
  'items/combination-wrench.glb': [0.318, 0.051, 0.009],
  'items/filter-wrench.glb': [0.34, 0.123, 0.034],
  'items/hd-oil-filter.glb': [0.302, 0.1184, 0.1184],
  'items/oil-jug.glb': [0.327, 0.208, 0.097],
  'items/oil-funnel.glb': [0.22, 0.179, 0.152],
  'items/engine-dipstick.glb': [0.6, 0.044, 0.017],
  'items/oil-drain-pan.glb': [0.876, 0.527, 0.14],
  'items/oil-drum.glb': [0.876, 0.584, 0.584],
  'items/wheel-chock.glb': [0.254, 0.203, 0.1535],
  'items/ice-cream-cone-mint.glb': [0.166, 0.066, 0.065],
  'items/ice-cream-cone-strawberry.glb': [0.166, 0.066, 0.065],
  // (with the scoops: the cup alone is 0.0984 across, the mug 0.1556 high and 0.127 with its handle)
  'items/ice-cream-cup-mint.glb': [0.104, 0.104, 0.0984],
  'items/root-beer-float.glb': [0.193, 0.127, 0.0889],
  'items/split-firewood.glb': [0.48, 0.425, 0.422],
  'items/supply-tote.glb': [0.457, 0.28, 0.152],
  'items/car-keys.glb': [0.159, 0.042, 0.014],
  'items/soup-bowl.glb': [0.212, 0.16, 0.09],
  'items/pie-slice.glb': [0.1143, 0.0875, 0.038],
  'items/cross-country-skis.glb': [1.97, 0.176, 0.104],
  'items/baseball-glove.glb': [0.317, 0.275, 0.1],
  'items/welding-gloves.glb': [0.298, 0.249, 0.03],
  'items/tig-torch.glb': [0.202, 0.092, 0.028],
  'items/soft-pretzel.glb': [0.155, 0.121, 0.037],
  'items/fish-tacos.glb': [0.2, 0.13, 0.075],
  'items/corn-dog.glb': [0.216, 0.045, 0.048],
  'items/funnel-cake.glb': [0.229, 0.229, 0.045],
  'items/salad-bowl.glb': [0.185, 0.185, 0.098],
  'items/crepe-cone.glb': [0.197, 0.098, 0.062],
  'items/steel-railing.glb': [1.5, 1.07, 0.1],
  'items/timber-piling.glb': [3.0, 0.203, 0.203],
  'items/grade-stakes.glb': [0.621, 0.2, 0.165],
  'items/concrete-bag.glb': [0.483, 0.318, 0.114],
  'items/chemical-tote.glb': [0.66, 0.606, 0.508],
  'items/round-bale.glb': [1.524, 1.524, 1.22]
};
// (from 2026-12-21 a new model is held to 5%)
const WITHIN_5 = new Set(['items/combination-wrench.glb', 'items/filter-wrench.glb', 'items/hd-oil-filter.glb', 'items/oil-jug.glb', 'items/oil-funnel.glb', 'items/engine-dipstick.glb', 'items/oil-drain-pan.glb', 'items/oil-drum.glb', 'items/wheel-chock.glb', 'items/ice-cream-cone-mint.glb', 'items/ice-cream-cone-strawberry.glb', 'items/ice-cream-cup-mint.glb', 'items/root-beer-float.glb', 'items/split-firewood.glb', 'items/supply-tote.glb', 'items/car-keys.glb', 'items/soup-bowl.glb', 'items/pie-slice.glb', 'items/cross-country-skis.glb', 'items/welding-gloves.glb', 'items/tig-torch.glb', 'items/soft-pretzel.glb', 'items/steel-railing.glb', 'items/timber-piling.glb', 'items/grade-stakes.glb', 'items/concrete-bag.glb', 'items/chemical-tote.glb', 'items/round-bale.glb']);

describe('real models: files', () => {
  for (const e of REAL_MODELS) {
    it(`${e.file} exists, is valid glTF and is ${e.metres} m at its longest`, () => {
      const file = path.join(ROOT, 'assets/models', e.file);
      assert.ok(fs.existsSync(file), `${e.file} is missing`);
      const json = readGlb(file);
      assert.ok(json.meshes && json.meshes.length, 'has meshes');
      const size = boundingBox(json);
      const longest = Math.max(...size);
      assert.ok(longest > 0 && Number.isFinite(longest), 'has a size');
      const scaled = size.map(v => v * e.metres / longest).sort((a, b) => b - a);
      assert.ok(Math.abs(scaled[0] - e.metres) < 1e-9);
      // Nothing comes out as a flat card or a needle once it is life size
      assert.ok(scaled[2] > 0.001, `${e.file}: thinnest side ${scaled[2]} m`);
      const real = REAL_DIMENSIONS[e.file];
      if (real) {
        const want = [...real].sort((a, b) => b - a).map(v => v * e.metres / Math.max(...real));
        assert.ok(Math.abs(Math.max(...real) - e.metres) < 0.005, `${e.file}: REAL_MODELS metres ${e.metres} is its real size ${Math.max(...real)}`);
        scaled.forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= want[i] * (WITHIN_5.has(e.file) ? 0.05 : 0.15),
          `${e.file}: side ${i} is ${v.toFixed(3)} m, real ${want[i]} m`));
        if (e.file.startsWith('items/')) assert.ok(fs.statSync(file).size < 300 * 1024, `${e.file}: small enough for the web`);
      }
    });
  }
  it('one file, one size: a loaded file is cached and scaled once, so entries sharing a file must share metres', () => {
    const seen = new Map();
    for (const e of REAL_MODELS) {
      if (seen.has(e.file)) assert.equal(e.metres, seen.get(e.file), `${e.file} is listed with two sizes`);
      seen.set(e.file, e.metres);
    }
  });
  it('every made-in-Blender model is listed in REAL_MODELS and in LICENSES.md', () => {
    const licences = fs.readFileSync(path.join(ROOT, 'assets/LICENSES.md'), 'utf8');
    for (const file of Object.keys(REAL_DIMENSIONS)) {
      assert.ok(REAL_MODELS.some(e => e.file === file), `${file} in REAL_MODELS`);
      assert.ok(licences.includes('`' + file + '`'), `${file} in LICENSES.md`);
    }
  });
});

it('the oil drain pan keeps its oil as its own part, below the rim, for the game to raise', () => {
  const json = readGlb(path.join(ROOT, 'assets/models/items/oil-drain-pan.glb'));
  assert.ok(json.nodes.some(n => n.name === 'oil' && n.mesh !== undefined));
});

describe('real models: names', () => {
  const cases = {
    'items/combination-wrench.glb': { yes: ['A combination wrench'], no: ['Combination wrench set (3/8–3/4 in.)', 'Torque wrench (inch-pounds)'] },
    'items/filter-wrench.glb': { yes: ['An oil filter wrench'], no: ['An oil filter'] },
    'items/hd-oil-filter.glb': { yes: ['A heavy-duty oil filter'], no: ['An oil filter'] },
    'items/oil-jug.glb': { yes: ['A jug of engine oil', 'A jug of 15W-40 engine oil'], no: ['A bottle of motor oil', 'A jug of binder-jet liquid binder'] },
    'items/oil-funnel.glb': { yes: ['An oil funnel', 'funnel'], no: ['A funnel cake'] },
    'items/engine-dipstick.glb': { yes: ['An engine dipstick'], no: ['A stick'] },
    'items/oil-drain-pan.glb': { yes: ['An oil drain pan'], no: ['A frying pan'] },
    'items/oil-drum.glb': { yes: ['A waste oil drum'], no: ['A drum of jet fuel', 'A snare drum'] },
    'items/wheel-chock.glb': { yes: ['A wheel chock', 'Wheel chocks'], no: ['A wheel'] },
    'items/ice-cream-cone-mint.glb': { yes: ['Mint chip ice cream cone'], no: ['Strawberry ice cream cone', 'A traffic cone'] },
    'items/ice-cream-cup-mint.glb': { yes: ['mint chip cup'], no: ['Mint chip ice cream cone', 'A paper cup', 'A cup of mint tea'] },
    'items/root-beer-float.glb': { yes: ['root beer float'], no: ['A root beer', 'A fishing float'] },
    'items/ice-cream-cone-strawberry.glb': { yes: ['strawberry waffle cone', 'Ice cream cone'], no: ['Mint chip ice cream cone', 'A traffic cone', 'A tub of ice cream'] },
    'items/split-firewood.glb': {
      yes: ['Split firewood', 'Firewood logs'],
      no: ['A firewood rack', 'A log splitter', 'Pine planks']
    },
    'items/supply-tote.glb': {
      yes: ['A tote of workshop supplies'],
      no: ['A tote bag', 'Urea fertilizer 46-0-0 (1 t tote)']
    },
    'items/car-keys.glb': {
      yes: ['keys', 'A set of car keys', 'The truck key'],
      no: ['A set of hex keys', 'Piano keys', 'Allen keys', 'A keyboard', 'A key lime pie']
    },
    'items/soup-bowl.glb': {
      yes: ['a bowl of soup', 'Tomato and carrot soup'],
      no: ['A bowl of ramen', 'A soup pot', 'A soup spoon', 'A can of soup']
    },
    'items/pie-slice.glb': {
      yes: ['a slice of peach pie', 'A slice of pie'],
      no: ['A peach pie', 'A slice of pizza', 'Butter tarts']
    },
    'items/cross-country-skis.glb': {
      yes: ['A pair of cross-country skis', 'Skis'],
      no: ['Ski goggles', 'Water skis', 'A jet ski', 'Ski boots']
    },
    'items/welding-gloves.glb': {
      yes: ['A pair of leather welding gloves', "Welder's gauntlets"],
      no: ['A box of nitrile gloves', 'A baseball glove']
    },
    'items/tig-torch.glb': {
      yes: ['TIG torch'],
      no: ['TIG torch lead', 'A blow torch', 'A flashlight']
    },
    'items/soft-pretzel.glb': {
      yes: ['Pretzel', 'Salted pretzel'],
      no: ['Pretzel sticks', 'A bag of pretzels']
    },
    'items/corn-dog.glb': { yes: ['corn dog', 'Corndogs'], no: ['A cob of corn', 'A hot dog'] },
    'items/funnel-cake.glb': { yes: ['funnel cake'], no: ['Kitchen funnel', 'A cake'] },
    'items/salad-bowl.glb': { yes: ['Garden salad', 'Greek salad'], no: ['Salad bowl', 'Salad spinner', 'Salad dressing'] },
    'items/crepe-cone.glb': { yes: ['Strawberry crepe', 'A crêpe'], no: ['Crepe pan', 'Crepe paper'] },
    'items/fish-tacos.glb': {
      yes: ['fish tacos', 'A taco'],
      no: ['A fish', 'A packet of taco seasoning']
    },
    'items/steel-railing.glb': {
      yes: ['7 steel railing sections (1.5 m)', '22 steel railing sections (1.5 m)'],
      no: ['2 steel edge girders (16 m)', 'A steel bar']
    },
    'items/timber-piling.glb': {
      yes: ['8 pressure-treated pilings'],
      no: ['Pressure-treated fence posts 4 in × 8 ft (bundle of 50)']
    },
    'items/grade-stakes.glb': {
      yes: ['A bundle of 100 wooden grade stakes and lath', 'Survey stakes and flagging tape (bundle of 100)'],
      no: ['A set of concrete form boards and stakes']
    },
    'items/concrete-bag.glb': {
      yes: ['1,530 bags of concrete mix (80 lb)', 'A bag of cement', 'A bag of mortar'],
      no: ['A bag of sand', 'Concrete blocks', 'A load of concrete']
    },
    'items/chemical-tote.glb': {
      yes: ['Glyphosate 540 herbicide (115 L tote)'],
      no: ['Lambda-cyhalothrin insecticide (10 L jug)', 'Urea fertilizer 46-0-0 (1 t tote)']
    },
    'items/round-bale.glb': {
      yes: ['Grass-alfalfa round bales from a neighbour, delivered (10 bales, 4.5 t)'],
      no: ['Round-bale net wrap (roll, about 350 bales)', 'A 4 × 5 ft round baler with net wrap', 'A 9 m flat hay wagon and a bale spear for the loader']
    },
    'items/claw-hammer.glb': {
      yes: ['A claw hammer', 'hammer', 'A framing hammer'],
      no: ['A jackhammer', 'A sledgehammer', 'A hammer drill', 'A toy hammer', 'A rubber mallet', 'A hammock']
    },
    'items/landscape-rake.glb': { yes: ['A landscape rake', 'A gravel rake'], no: ['An asphalt rake', 'A hay rake'] },
    'items/loppers.glb': { yes: ['Pruning shears and loppers', 'Bypass pruning shears, loppers and a pruning saw', 'Loppers'], no: ['A toy pair of loppers', 'Pruning shears', 'Scissors'] },
    'items/post-driver.glb': { yes: ['A gas-powered fence post driver', 'A post driver', 'A post pounder'], no: ['A tractor-mounted post driver', 'A toy post driver', 'A fence post', 'An impact driver'] },
    'items/asphalt-rake.glb': { yes: ['An asphalt rake'], no: ['A landscape rake', 'A load of hot-mix asphalt'] },
    'items/garden-rake.glb': { yes: ['A garden rake', 'A rake'], no: ['A hay rake', 'Brake pads', 'A landscape rake'] },
    'items/fishing-net.glb': { yes: ['A fishing net', 'A landing net'], no: ['A fishing rod', 'Round-bale net wrap (roll, about 350 bales)'] },
    'items/brass-bell.glb': { yes: ['A brass bell', 'A hand bell'], no: ['A bell pepper', 'A kettlebell', 'A bicycle bell'] },
    'items/plastic-crate.glb': { yes: ['A plastic crate'], no: ['A wooden crate', 'A crate of reclaimed cedar'] },
    'items/hen.glb': { yes: ['Point-of-lay ISA Brown hens (20 weeks)', 'A hen'], no: ['A hen house', 'Chicken soup', 'Hen feed', 'A wrench'] },
    'items/net-wrap.glb': { yes: ['Round-bale net wrap (roll, about 350 bales)'], no: ['A 4 × 5 ft round baler with net wrap', 'Bubble wrap'] },
    'items/steel-columns-stair.glb': { yes: ['2 steel columns and a steel stair'], no: ['A steel stool'] },
    'items/steel-girders.glb': { yes: ['2 steel edge girders (16 m)'], no: ['Steel railing sections'] },
    'items/garden-hoe.glb': { yes: ['A garden hoe'], no: ['A backhoe', 'A pair of shoes'] },
    'items/pitchfork.glb': { yes: ['A pitchfork', 'A manure fork'], no: ['Knives and forks', 'A bike fork'] },
    'items/shovel.glb': {
      yes: ['A sturdy shovel', 'A garden spade', 'shovel'],
      no: ['A snow shovel', 'Sand bucket and spade', 'A pail and shovel', 'A power shovel', 'Shovelnose sturgeon']
    },
    'items/hand-saw.glb': {
      yes: ['A hand saw', 'A handsaw', 'A crosscut saw'],
      no: ['A chainsaw', 'A chain saw', 'A circular saw', 'A table saw', 'A jigsaw', 'A hacksaw blade', 'A seesaw', 'Saw blades', 'A sawhorse']
    },
    'items/cordless-drill.glb': {
      yes: ['A cordless drill', 'A high-torque diamond drill', 'A power drill'],
      no: ['A set of drill bits', 'A drill press', 'A hammer drill', 'A rock drill', 'Drilling rig', 'A fire drill']
    },
    'items/axe.glb': {
      yes: ['An axe', 'A hatchet', 'A felling axe'],
      no: ['A pickaxe', 'A pick axe', 'An ice axe', 'A throwing axe', 'A trailer axle']
    },
    'items/telescope.glb': {
      yes: ['A brass telescope', 'A telescope', 'A reflecting telescope'],
      no: ['A radio telescope', 'A toy telescope', 'A pocket telescope', 'A telescope lens', 'A space telescope']
    },
    'items/filament-spool.glb': {
      yes: ['A spool of PLA filament', 'PETG filament', '3D printer filament'],
      no: ['A filament light bulb', 'An LED filament lamp', 'Tungsten filament']
    },
    'items/box-kite.glb': {
      yes: ['A box kite', 'A kite', 'Two kites'],
      no: ['Kitesurfing gear', 'A kiteboard', 'A red kite feather', 'Kite string', 'A kite kit', 'Kiteboarding']
    },
    'items/juggling-balls.glb': {
      yes: ['A set of juggling balls', 'Juggling balls', 'A juggling ball'],
      no: ['Juggling clubs', 'A tennis ball', 'A beach ball']
    },
    'items/watering-can.glb': {
      yes: ['A watering can', 'A galvanised watering can'],
      no: ['A watering hose', 'A can of spray paint', 'A watering schedule']
    },
    'items/skateboard.glb': { yes: ['A skateboard', 'Surfside skateboard', 'A longboard skateboard'], no: ['A skateboard helmet', 'A surfboard'] },
    'items/snowshoes.glb': {
      yes: ['A pair of snowshoes', 'Snow shoes', 'A snowshoe'],
      no: ['A pair of shoes', 'A snow shovel', 'Snow boots']
    },
    'items/seed-packet.glb': {
      yes: ['A packet of tree seeds', 'A packet of vegetable seeds', 'Seed packets', 'A pack of sunflower seeds'],
      no: ['A bag of birdseed', 'A sack of grass seed', 'A seed drill', 'A seed tray', 'Seed bombs']
    },
    'items/soldering-iron.glb': {
      yes: ['A soldering iron', 'A soldering station'],
      no: ['A clothes iron', 'Solder wire', 'A waffle iron']
    },
    'items/climbing-rope.glb': {
      yes: ['Climbing rope and carabiners', 'A climbing rope', 'A coil of rope', 'A 60 m dynamic rope'],
      no: ['A jump rope', 'A tow rope', 'A rope swing', 'A rope ladder']
    },
    'items/chalk-bag.glb': {
      yes: ['Climbing chalk', 'A chalk bag', 'A bag of chalk', 'A chalk ball'],
      no: ['Sidewalk chalk', 'A box of chalk', 'A chalkboard']
    },
    'items/spray-paint.glb': {
      yes: ['A can of spray paint', 'Spray paint', 'Spray cans', 'An aerosol can'],
      no: ['A spray paint gun', 'A spray bottle', 'A paint booth', 'A tin of paint']
    },
    'items/binoculars.glb': {
      yes: ['A pair of binoculars', 'Binoculars', 'Field glasses'],
      no: ['A binocular microscope', 'A telescope']
    },
    'items/compass.glb': {
      yes: ['A compass', 'A hiking compass'],
      no: ['A drawing compass', 'A pair of compasses', 'A compass plant', 'A geometry compass set']
    },
    'items/fishing-rod.glb': {
      yes: ['A fishing rod', 'A fly rod', 'A fishing pole'],
      no: ['A fishing rod holder', 'A fishing net', 'A curtain rod']
    },
    'items/ukulele.glb': {
      yes: ['A ukulele', 'A concert ukulele'],
      no: ['A guitar', 'A banjo', 'Duke Ellington records']
    },
    'items/feed-sack.glb': {
      yes: ['A bag of all-purpose fertilizer', 'A sack of chicken feed', 'A bag of potting soil', 'A bag of tree seeds', 'A bag of compost'],
      no: ['A bag of sand', 'A bag of river clay', 'A sack of rice', 'A bag of nails', 'A sleeping bag', 'A tote bag', 'A bag of chalk', 'A bag of fish food', 'A bag of dog treats']
    },
    'items/treat-pouch.glb': {
      yes: ['A bag of birdseed', 'A bag of dog treats', 'A pouch of cat treats', 'A bag of bird seed'],
      no: ['A bag of all-purpose fertilizer', 'A treat for Kelo', 'A birdhouse']
    },
    'items/wooden-crate.glb': {
      yes: ['A crate of reclaimed cedar', 'A crate of rare marble', 'A wooden crate'],
      no: ['A milk crate', 'A dog crate', 'A plastic crate', 'An egg crate', 'Crate training treats']
    },
    'items/fastener-box.glb': {
      yes: ['A box of wood screws', 'A box of nails', 'A pack of rivets', 'A box of washers'],
      no: ['A box of chalk', 'A toolbox', 'A box kite', 'A box of crayons']
    },
    'items/mug.glb': {
      yes: ['Palm tree mug', 'A coffee mug', 'Two mugs'],
      no: ['A mug of tea', 'A mug rack', 'A mug warmer', 'A mugshot']
    },
    'items/snow-globe.glb': {
      yes: ['LA snow globe', 'A snowglobe'],
      no: ['A globe', 'A snow shovel']
    },
    'items/beach-ball.glb': {
      yes: ['Beach ball', 'An inflatable beach ball'],
      no: ['A soccer ball', 'A beach umbrella', 'A ball of yarn']
    },
    'items/cooler.glb': {
      yes: ['Little cooler', 'A picnic cooler', 'An ice chest', 'A cool box'],
      no: ['A water cooler', 'A wine cooler', 'A commercial cooler cabinet', 'An air cooler', 'A CPU cooler']
    },
    'items/rolled-beach-umbrella.glb': { yes: ['Striped beach umbrella'], no: ['A beach umbrella', 'A patio umbrella'] },
    'items/ice-auger.glb': { yes: ['A hand ice auger', 'An ice auger'], no: ['A soil auger', 'An auger bit', 'A drill'] },
    'items/mirror-sunglasses.glb': { yes: ['Mirrored sunglasses'], no: ['Gold-rim sunglasses', 'A mirror'] },
    'items/beach-umbrella.glb': {
      yes: ['A beach umbrella', 'A patio umbrella', 'A parasol'],
      no: ['A cocktail umbrella', 'An umbrella stand', 'A rain umbrella']
    },
    'items/sand-bucket.glb': {
      yes: ['Sand bucket and spade', 'A pail and shovel', 'A beach bucket'],
      no: ['A bucket of paint', 'A bag of sand', 'A sturdy shovel']
    },
    'items/postcards.glb': {
      yes: ['Set of LA postcards', 'A postcard', 'Post cards from Kelowna'],
      no: ['A postcard rack', 'A postage stamp', 'A post office box']
    },
    'items/surf-wax.glb': {
      yes: ['Bar of surf wax', 'Surf wax', 'Board wax'],
      no: ['A surfboard', 'Wax crayons', 'A candle']
    },
    'items/yo-yo.glb': {
      yes: ['A yo-yo', 'Two yoyos'],
      no: ['A yoga mat', 'Yoyogi park map']
    },
    'items/kaleidoscope.glb': {
      yes: ['A kaleidoscope'],
      no: ['A telescope', 'A microscope']
    },
    'items/toolbox.glb': {
      yes: ['A toolbox', 'A tool box', 'A rolling tool chest'],
      no: ['A box of nails', 'A tool belt']
    },
    'items/jerry-can.glb': {
      yes: ['A jerry can of diesel', 'A gas can', 'A can of petrol', 'Two fuel cans'],
      no: ['A can of spray paint', 'A watering can', 'A gas cylinder', 'A diesel generator']
    },
    'items/lantern.glb': {
      yes: ['A lantern', 'Wrought-iron lantern', 'A welded steel lantern'],
      no: ['A lantern post', 'A paper lantern', 'A sky lantern', 'A jack-o-lantern']
    },
    'items/camera-drone.glb': {
      yes: ['Pocket camera drone', 'A drone'],
      no: ['A camera', 'A drone bee']
    },
    'items/thermos.glb': {
      yes: ['A thermos of hot cocoa', 'A vacuum flask', 'A thermos'],
      no: ['A hip flask', 'A water bottle', 'A thermometer']
    },
    'items/book.glb': {
      yes: ['A good book', 'A book about birds', 'Two books'],
      no: ['A bookshelf', 'An e-book reader', 'An audiobook', 'A notebook', 'A sketchbook', 'A booklet', 'A bookmark']
    },
    'items/bluetooth-speaker.glb': {
      yes: ['Little Bluetooth speaker', 'A portable speaker', 'A wireless speaker'],
      no: ['A guest speaker', 'A speaker stand', 'A pair of studio monitors']
    },
    'items/game-console.glb': {
      yes: ['Retro handheld game console', 'A handheld console', 'A portable games console'],
      no: ['A game of chess', 'A console table', 'A board game']
    },
    'items/ceramic-vase.glb': {
      yes: ['Ceramic vase', 'Hand-painted tile vase', 'A Talavera vase', 'Two pottery vases'],
      no: ['A vase of flowers', 'A glass vase', 'A ceramic vase of roses', 'A ceramic mug']
    },
    'items/terracotta-planter.glb': {
      yes: ['Terracotta planter', 'A flower pot', 'A little planter', 'Clay pots'],
      no: ['Raised Cedar Planters', 'A planter box', 'A hanging planter', 'A seed planter', 'A potted plant']
    },
    'items/battery-pack.glb': {
      yes: ['A pack of AA batteries', 'AAA batteries', 'A box of batteries'],
      no: ['A car battery', 'A battery charger', 'A solar LED lamp kit']
    },
    'items/beach-towel.glb': {
      yes: ['Big beach towel', 'A bath towel', 'Two towels'],
      no: ['A towel rack', 'Paper towels', 'A towel hook']
    },
    'items/watercolour-set.glb': {
      yes: ['A watercolour paint set', 'A watercolor set', 'A paint box', 'A set of watercolours'],
      no: ['A can of spray paint', 'A tin of paint', 'A paint brush']
    },
    'items/wind-up-frog.glb': {
      yes: ['A wind-up frog', 'A clockwork toy', 'A windup frog'],
      no: ['A frog', 'A wind chime', 'A wind-up radio']
    },
    'items/puzzle-cube.glb': {
      yes: ['A 3D puzzle cube', 'A wooden puzzle', 'Puzzle cubes'],
      no: ['A jigsaw puzzle', 'A cube of ice', 'A crossword puzzle book']
    },
    'items/field-microphone.glb': {
      yes: ['A field microphone', 'A microphone', 'A shotgun mic'],
      no: ['A microphone stand', 'A microscope', 'A mimic octopus']
    },
    'items/whistle.glb': {
      yes: ['A loud little whistle', 'A whistle', 'A pea whistle'],
      no: ['A whistling kettle', 'A tin whistle', 'A penny whistle', 'A steam whistle']
    },
    'items/clapperboard.glb': {
      yes: ['Mini clapperboard', 'A clapper board', 'A film slate'],
      no: ['Clapboard siding', 'A chalkboard', 'A slate roof tile']
    },
    'items/ball-cap.glb': {
      yes: ['Maroon ball cap', 'A baseball cap', 'A trucker cap'],
      no: ['A bottle cap', 'A lens cap', 'A swim cap', 'A fuel cap', 'A capybara', 'An ice cap']
    },
    'items/surfboard.glb': { yes: ['Pacific Surf Co. longboard', 'A surfboard', 'A surf board'], no: ['A longboard skateboard', 'Surfside skateboard', 'A paddle board'] },
    'items/boogie-board.glb': { yes: ['Boogie board', 'A bodyboard'], no: ['A surfboard', 'A boogie dance lesson'] },
    'items/t-shirt.glb': { yes: ['Pacific Surf Co. T-shirt', 'Star Lane T-shirt', 'A tee shirt'], no: ['A golf tee', 'A shirt box', 'Sunset Threads'] },
    'items/throw-blanket.glb': { yes: ['Hand-loomed throw blanket', 'A warm blanket', 'A patchwork quilt'], no: ['An electric blanket', 'A horse blanket', 'A fire blanket'] },
    'items/rug.glb': { yes: ['Woven wool rug', 'A doormat', 'Two rugs'], no: ['A rugby ball', 'A rugged phone case'] },
    'items/star-magnet.glb': { yes: ['Walk of Fame star magnet', 'A fridge magnet'], no: ['A horseshoe magnet', 'A magnetic compass'] },
    'items/pier-lure.glb': { yes: ['Brass pier lure souvenir', 'A fishing lure', 'Pier lure souvenir'], no: ['A fishing rod', 'An allure perfume'] },
    'items/fedora.glb': { yes: ['Charcoal fedora with a maroon band', 'A top hat', 'A cowboy hat', 'A sun hat'], no: ['A hard hat', 'A hat stand', 'Maroon ball cap'] },
    'items/sun-visor.glb': { yes: ['Boardwalk sun visor', 'A visor'], no: ['cyan holo-visor & fleet badge', 'A welding helmet visor', 'A car sun visor clip'] },
    'items/scarf.glb': { yes: ['A warm scarf', 'Gold silk neck scarf', 'A bandana', 'A neckerchief'], no: ['A scar on the hull', 'Scarface poster'] },
    'items/headphones.glb': { yes: ['Noise-cancelling headphones', 'A comms headset', 'Ear muffs'], no: ['A headlamp', 'A phone'] },
    'items/smartwatch.glb': { yes: ['Smartwatch', 'A wristwatch', 'A pocket watch'], no: ['A watchtower', 'A bird watching guide', 'A night watch shift'] },
    'items/workbench.glb': { yes: ['A workbench', 'A work bench'], no: ['A park bench', 'A bench vice'] },
    'items/shelving-unit.glb': { yes: ['A shelf', 'Steel shelving', 'A shelving unit', 'Two shelves'], no: ['A bookshelf', 'A floating wall shelf', 'A shelf bracket'] },
    'items/bed.glb': { yes: ['A bed', 'A single bed', 'Two beds'], no: ['A raised garden bed', 'A flower bed', 'A truck bed liner', 'Bedside lamp', 'A seed bed', 'Bedding plants'] },
    'items/trash-can.glb': { yes: ['A trash can', 'A pedal bin', 'A waste basket', 'A garbage can'], no: ['A wheelie bin', 'A litter bin bag', 'A can of spray paint'] },
    'items/wheelie-bin.glb': { yes: ['A wheelie bin', 'A recycling bin', 'A compost bin'], no: ['A trash can', 'A bin liner'] },
    'items/fire-hydrant.glb': { yes: ['A fire hydrant', 'A hydrant'], no: ['A fire extinguisher', 'A hydrangea'] },
    'items/barrel.glb': { yes: ['A barrel', 'An oak cask', 'A keg'], no: ['A rain barrel', 'An oil drum', 'A gun barrel', 'A fuel barrel'] },
    'items/wardrobe.glb': { yes: ['A wardrobe', 'An armoire'], no: ['studio wardrobe', 'A wardrobe malfunction studio'] },
    'items/washing-machine.glb': { yes: ['A washing machine', 'A tumble dryer', 'A washer-dryer'], no: ['AN960-10 washers', 'A pressure washer', 'A box of washers'] },
    'items/steel-pipe.glb': { yes: ['Steel 2 in. schedule-40 mast pipe, 10 ft', 'A steel pipe', 'Galvanized pipe'], no: ['Corrugated steel culvert pipe 600 mm × 6 m', 'Diesel tank vent pipe', 'Copper pipes', 'A length of PVC pipe', 'Bitumen pipe elbow'] },
    'items/wheelbarrow.glb': { yes: ['A wheelbarrow', 'A wheel barrow'], no: ['A barrow of compost bins', 'A wheel'] },
    'items/dining-chair.glb': { yes: ['A chair', 'A wooden chair', 'Two dining chairs', 'A desk chair', 'A kitchen chair'], no: ['A lounge chair', 'An armchair', 'A deck chair', 'A high chair', 'A camp chair'] },
    'chair.glb': { yes: ['A lounge chair', 'An accent chair', 'A reading chair', 'A velvet chair'], no: ['A chair', 'A dining chair', 'An armchair'] }
  };
  for (const [file, { yes, no }] of Object.entries(cases)) {
    it(`${file}: matches its items and nothing else`, () => {
      yes.forEach(n => assert.equal((modelFor(n) || {}).file, file, `"${n}" should use ${file}`));
      no.forEach(n => assert.notEqual((modelFor(n) || {}).file, file, `"${n}" must not use ${file}`));
    });
  }
  it('a "this and that" shown by one model stays one item; real lists still split', () => {
    const { createGameContext, runInCtx } = require('./harness');
    const ctx = createGameContext(['js/items3d.js', 'js/realmodels.js']);
    const split = n => JSON.parse(runInCtx(ctx, `JSON.stringify(splitItemList(${JSON.stringify(n)}))`));
    assert.equal(split('sand bucket and spade'), null);
    assert.equal(split('climbing rope and carabiners'), null);
    assert.deepEqual(split('a claw hammer and a hand saw'), ['a claw hammer', 'a hand saw']);
    assert.deepEqual(split('a climbing rope and a hand saw'), ['a climbing rope', 'a hand saw']);
  });
  it('a farm machine is one thing by the name it is ordered by ("... a 20 ft box and roll tarp" was a small truck beside a tarp)', () => {
    const { createGameContext, runInCtx } = require('./harness');
    const ctx = createGameContext(['js/items3d.js', 'js/itemmodels.js', 'js/softitems.js', 'js/realmodels.js', 'js/farmdata.js', 'js/farmmodels.js']);
    assert.deepEqual(JSON.parse(runInCtx(ctx, `JSON.stringify(['tractor', 'bigtractor', 'combine', 'truck'].filter(k => splitItemList(FARM_MACHINES[k].ask)))`)), []);
  });
  it('the quarry machines (vehicles branch) pick up no item model', () => {
    for (const n of ['A mobile jaw crusher', 'A vibrating screen plant with stackers', 'Mobile jaw crusher', 'Crusher', 'Crushed ice'])
      assert.equal(modelFor(n), null, `"${n}" must not match an item pattern`);
  });
  it('existing patterns are not taken over by the new ones', () => {
    assert.equal(modelFor('A pair of sneakers').file, 'sneaker.glb');
    assert.equal(modelFor('A table lamp').file, 'table-lamp.glb');
    assert.equal(modelFor('Crushed ice'), null);
    assert.equal(modelFor('A pair of snow boots'), null);
    assert.equal(modelFor('A camera').file, 'antique-camera.glb');
    assert.equal(modelFor('A lantern post').file, 'street-lantern.glb');
  });
});

describe('LA street furniture at real size (js/lacity.js, geometry in metres, scaled by LA_U)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/lacity.js'), 'utf8');
  it('park bench: seat top 0.42-0.5 m, back top 0.8-0.95 m', () => {
    const seat = src.match(/const seat = new THREE\.BoxGeometry\(2\.0, ([\d.]+), [\d.]+\)\.translate\(0, ([\d.]+), 0\), back = new THREE\.BoxGeometry\(2\.0, ([\d.]+), [\d.]+\)\.translate\(0, ([\d.]+),/);
    assert.ok(seat, 'bench geometry found');
    const seatTop = +seat[2] + seat[1] / 2, backTop = +seat[4] + seat[3] / 2;
    assert.ok(seatTop >= 0.42 && seatTop <= 0.5, `seat top ${seatTop} m`);
    assert.ok(backTop >= 0.8 && backTop <= 0.95, `back top ${backTop} m`);
  });
  it('litter bin: 0.9-1.1 m tall', () => {
    const dome = src.match(/new THREE\.SphereGeometry\(([\d.]+), 10, 6, 0, Math\.PI \* 2, 0, Math\.PI \/ 2\)\.translate\(1\.6, ([\d.]+), 0\)/);
    assert.ok(dome, 'bin geometry found');
    const top = +dome[2] + +dome[1];
    assert.ok(top >= 0.9 && top <= 1.1, `bin top ${top} m`);
  });
});

describe('LA station platform waste bin at real size (js/lamap.js, world units, 1.6 per metre)', () => {
  it('0.9-1.0 m tall, standing on the platform', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/lamap.js'), 'utf8');
    const m = src.match(/laCyl\(g, ([\d.]+), ([\d.]+), ([\d.]+), M\.concreteDark, bx, PY \+ ([\d.]+), z \+ 2\.2, 10\)/);
    assert.ok(m, 'bin geometry found');
    const h = +m[3] / 1.6, bottom = (+m[4] - m[3] / 2) / 1.6;
    assert.ok(h >= 0.9 && h <= 1.0, `bin ${h} m tall`);
    assert.ok(Math.abs(bottom) < 0.01, `bin bottom ${bottom} m off the platform`);
  });
});
