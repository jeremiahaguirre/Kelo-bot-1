// Tests for sculpted CC0 Blender LA vehicle GLBs (assets/models/la-vehicles/*.glb)
// and their integration in js/lamotors.js.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MODEL_DIR = path.join(ROOT, 'assets', 'models', 'la-vehicles');

function parseGlb(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.length >= 20, `${path.basename(filePath)} must be >= 20 bytes`);
  assert.equal(buf.toString('ascii', 0, 4), 'glTF', 'valid glTF magic');
  assert.equal(buf.readUInt32LE(4), 2, 'glTF version 2');
  const jsonLen = buf.readUInt32LE(12);
  assert.equal(buf.toString('ascii', 16, 20), 'JSON', 'first chunk is JSON');
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  return { buf, json, kb: buf.length / 1024 };
}

function glbWorldBounds(json) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  // (the car as it stands in the file: its wheel and its indicators are parts of their own, put on by the game)
  const apart = new Set((json.nodes || []).filter(n => /^(Wheel|Sig_)/.test(n.name)).flatMap(n => n.children || []));
  for (const [i, node] of (json.nodes || []).entries()) {
    if (node.mesh === undefined || apart.has(i)) continue;
    const t = node.translation || [0, 0, 0];
    const mesh = json.meshes[node.mesh];
    for (const prim of mesh.primitives || []) {
      const acc = json.accessors[prim.attributes.POSITION];
      if (!acc || !acc.min || !acc.max) continue;
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], acc.min[i] + t[i]);
        hi[i] = Math.max(hi[i], acc.max[i] + t[i]);
      }
    }
  }
  return { lo, hi, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] };
}

const EXPECTED_VEHICLES = [
  {
    file: 'sedan.glb',
    parts: ['Body'],
    mats: ['CarPaint', 'CarGlass'],
    // Toyota Camry XV70 body (excl. wheels): ~4.80 m L, ~1.25-1.35 m body H above clearance, ~1.8-2.25 m W w/ mirrors
    sizeRange: [[4.65, 5.00], [1.15, 1.45], [1.75, 2.30]],
    minYRange: [0.10, 0.25],
    maxKb: 260
  },
  {
    file: 'parked-sedan.glb',
    parts: ['Body', 'Cabin'],
    mats: ['CarPaint', 'CarGlass'],
    sizeRange: [[4.65, 4.95], [1.15, 1.40], [1.70, 2.20]],
    minYRange: [0.12, 0.26],
    maxKb: 110
  },
  {
    file: 'coupe.glb',
    parts: ['Body', 'Door', 'Wheel'],
    mats: ['CarPaint', 'KuberGlass', 'KuberSign'],
    // the Kuber (LA_CAR_SPECS.coupe: 4.80 m L, 1.92 m W, roof 1.45 m) with its mirrors and the sign on its roof
    sizeRange: [[4.75, 4.90], [1.40, 1.50], [2.00, 2.30]],
    minYRange: [0.11, 0.15],
    maxKb: 420
  },
  {
    file: 'pickup.glb',
    parts: ['Body'],
    mats: ['CarPaint', 'CarGlass'],
    // Ford F-150 Crew Cab body (excl. wheels): ~5.90-6.15 m L, ~1.55-1.80 m body H above 0.24 m clearance, ~2.0-2.6 m W w/ mirrors
    sizeRange: [[5.75, 6.20], [1.50, 1.85], [1.95, 2.65]],
    minYRange: [0.18, 0.35],
    maxKb: 300
  },
  {
    file: 'city-bus.glb',
    parts: ['Body'],
    mats: ['BusPaint', 'BusStripe'],
    // 40 ft New Flyer low-floor transit bus: ~12.2-12.7 m L, ~3.0-3.4 m H above 0.28 m clearance, ~2.5-3.1 m W w/ mirrors
    sizeRange: [[12.0, 12.8], [2.95, 3.45], [2.50, 3.15]],
    minYRange: [0.20, 0.40],
    maxKb: 420
  },
  {
    file: 'food-truck.glb',
    parts: ['Body'],
    mats: ['TruckPaint', 'ServingGlow'],
    // 20 ft LA step-van food truck: ~6.0-6.3 m L, ~3.0-3.4 m H, ~2.4-3.5 m W w/ awning
    sizeRange: [[5.90, 6.40], [2.95, 3.45], [2.35, 3.60]],
    minYRange: [0.18, 0.38],
    maxKb: 340
  },
  {
    file: 'car-carrier.glb',
    parts: ['Body'],
    mats: ['CarrierCab', 'CarrierSteel'],
    // Grounded Pacific Motors SE unloading bay car-carrier tractor + 2-level trailer (wheels on y = 0)
    sizeRange: [[13.8, 15.0], [2.80, 3.25], [2.15, 2.55]],
    minYRange: [-0.03, 0.03],
    maxKb: 560
  },
  {
    file: 'ebike.glb',
    parts: ['Body'],
    mats: ['BikePaint'],
    // Showroom commuter e-bike (~1.8 m L, ~0.95-1.15 m H, wheels on y = 0)
    sizeRange: [[1.65, 1.92], [0.90, 1.20], [0.45, 0.75]],
    minYRange: [-0.02, 0.03],
    maxKb: 260
  },
  {
    file: 'escooter.glb',
    parts: ['Body'],
    mats: ['ScooterPaint'],
    // Showroom electric kick scooter (~1.0-1.2 m L, ~1.05-1.25 m H, wheels on y = 0)
    sizeRange: [[0.95, 1.25], [1.00, 1.25], [0.35, 0.55]],
    minYRange: [-0.02, 0.03],
    maxKb: 140
  }
];

describe('Blender LA vehicle GLBs: format, real-world sizes, nodes, and paintable materials', () => {
  for (const spec of EXPECTED_VEHICLES) {
    it(`${spec.file} is a valid real-size GLB with expected nodes and materials`, () => {
      const fp = path.join(MODEL_DIR, spec.file);
      assert.ok(fs.existsSync(fp), `Missing ${fp}`);
      const { json, kb } = parseGlb(fp);
      assert.ok(kb <= spec.maxKb, `${spec.file} is ${kb.toFixed(1)} KB (limit ${spec.maxKb} KB)`);

      const names = new Set((json.nodes || []).map(n => n.name));
      for (const part of spec.parts) {
        assert.ok(names.has(part), `${spec.file} missing node "${part}"`);
      }

      const matNames = new Set((json.materials || []).map(m => m.name));
      for (const m of spec.mats) {
        assert.ok(matNames.has(m), `${spec.file} missing material "${m}" (has: ${[...matNames].join(', ')})`);
      }

      const { lo, size } = glbWorldBounds(json);
      ['X', 'Y', 'Z'].forEach((axis, i) => {
        const [mn, mx] = spec.sizeRange[i];
        assert.ok(size[i] >= mn && size[i] <= mx,
          `${spec.file} ${axis} extent ${size[i].toFixed(3)} m outside [${mn}, ${mx}] m`);
      });
      assert.ok(lo[1] >= spec.minYRange[0] && lo[1] <= spec.minYRange[1],
        `${spec.file} minY=${lo[1].toFixed(3)} m outside [${spec.minYRange[0]}, ${spec.minYRange[1]}] m`);
    });
  }
});

describe('Blender LA vehicle wheel-arch clearances & JS wiring in js/lamotors.js', () => {
  it('city-bus.glb BusStripe sits above the 1.07 m wheel arch crowns', () => {
    const { json } = parseGlb(path.join(MODEL_DIR, 'city-bus.glb'));
    const stripeIdx = (json.materials || []).findIndex(m => m.name === 'BusStripe');
    assert.ok(stripeIdx >= 0, 'city-bus.glb missing BusStripe material');
    let minY = Infinity;
    for (const mesh of json.meshes || []) {
      for (const prim of mesh.primitives || []) {
        if (prim.material !== stripeIdx) continue;
        const acc = json.accessors[prim.attributes.POSITION];
        if (acc && acc.min) minY = Math.min(minY, acc.min[1]);
      }
    }
    assert.ok(minY >= 1.07, `BusStripe minY=${minY.toFixed(3)} m cuts into 1.07 m wheel arches`);
  });

  it('references all 8 GLBs, guards LA exit via laIsLive, bakes LA_U scale into cloned geometries, and preserves smooth normals', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js', 'lamotors.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js', 'lalife.js'), 'utf8');   // (the Kuber: js/lalife.js)
    for (const spec of EXPECTED_VEHICLES) {
      assert.ok(src.includes(spec.file), `js/lamotors.js missing ${spec.file}`);
    }
    assert.match(src, /function laIsLive\(/);
    assert.match(src, /laOnLayers\(clone\)/);
    assert.match(src, /o\.geometry\.clone\(\)/);
    assert.match(src, /o\.geometry\.scale\(scale, scale, scale\)/);
    assert.match(src, /castLocked = true/);
    assert.match(src, /matchRendererEncoding/);
    assert.match(src, /normalizeNormals\(\)/);
  });
});
