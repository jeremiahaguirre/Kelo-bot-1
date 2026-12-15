// Tests for sculpted CC0 Blender animal GLBs (assets/models/animals/*.glb)
// and their articulated wiring in js/companions.js, js/farm2models.js, and js/wildlife.js.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MODEL_DIR = path.join(ROOT, 'assets', 'models', 'animals');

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
  for (const node of json.nodes || []) {
    if (node.mesh === undefined) continue;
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

const EXPECTED_ANIMALS = [
  {
    file: 'dog.glb',
    parts: ['Body', 'Head', 'Tongue', 'Tail', 'LegFL', 'LegFR', 'LegBL', 'LegBR'],
    // Medium dog (border collie): width ~0.24-0.36 m, height ~0.58-0.75 m (incl. upright tail), length ~0.70-1.00 m
    sizeRange: [[0.20, 0.42], [0.55, 0.78], [0.68, 1.05]],
    minYRange: [-0.03, 0.03],
    maxKb: 120
  },
  {
    file: 'cat.glb',
    parts: ['Body', 'Head', 'Tail', 'LegFL', 'LegFR', 'LegBL', 'LegBR'],
    // Domestic short-hair cat: width ~0.12-0.22 m, height ~0.32-0.50 m (incl. upright tail), length ~0.35-0.55 m
    sizeRange: [[0.11, 0.24], [0.30, 0.52], [0.34, 0.56]],
    minYRange: [-0.02, 0.02],
    maxKb: 120
  },
  {
    file: 'dairy-cow.glb',
    parts: ['Body', 'Head', 'Leg'],
    // Jersey dairy cow facing +X: length ~2.1-2.7 m, height ~1.20-1.50 m, width ~0.48-0.75 m
    sizeRange: [[2.0, 2.75], [1.18, 1.52], [0.45, 0.80]],
    minYRange: [-0.04, 0.03],
    maxKb: 120
  },
  {
    file: 'beef-cow.glb',
    parts: ['Body', 'Head', 'Leg'],
    // Black Angus beef cow facing +X: length ~2.2-2.8 m, height ~1.25-1.55 m, width ~0.60-0.90 m
    sizeRange: [[2.1, 2.85], [1.22, 1.58], [0.58, 0.92]],
    minYRange: [-0.04, 0.03],
    maxKb: 120
  },
  {
    file: 'hen.glb',
    parts: ['Body', 'Head', 'Leg'],
    // ISA Brown laying hen facing +X: length ~0.38-0.56 m, height ~0.36-0.54 m, width ~0.18-0.34 m
    sizeRange: [[0.36, 0.58], [0.35, 0.55], [0.16, 0.36]],
    minYRange: [-0.02, 0.02],
    maxKb: 100
  },
  {
    file: 'mule-deer.glb',
    parts: ['Torso', 'Tail', 'Neck', 'Head', 'EarL', 'EarR', 'AntlersHard', 'AntlersVelvet',
      'UpperLegFL', 'LowerLegFL', 'UpperLegFR', 'LowerLegFR', 'UpperLegBL', 'LowerLegBL', 'UpperLegBR', 'LowerLegBR'],
    // Mule deer buck facing +Z: width (ears/antlers) ~0.40-0.68 m, height w/ antlers ~1.60-2.00 m, length ~1.20-1.55 m
    sizeRange: [[0.38, 0.72], [1.55, 2.05], [1.18, 1.60]],
    minYRange: [-0.03, 0.03],
    maxKb: 140
  },
  {
    file: 'songbird-robin.glb',
    parts: ['Body', 'Legs', 'Head', 'WingL', 'WingR'],
    sizeRange: [[0.34, 0.50], [0.09, 0.18], [0.21, 0.31]],
    minYRange: [-0.01, 0.02],
    maxKb: 100
  },
  {
    file: 'songbird-chickadee.glb',
    parts: ['Body', 'Legs', 'Head', 'WingL', 'WingR'],
    sizeRange: [[0.18, 0.28], [0.05, 0.11], [0.11, 0.18]],
    minYRange: [-0.01, 0.02],
    maxKb: 100
  },
  {
    file: 'songbird-jay.glb',
    parts: ['Body', 'Legs', 'Head', 'WingL', 'WingR'],
    sizeRange: [[0.44, 0.64], [0.14, 0.26], [0.28, 0.40]],
    minYRange: [-0.01, 0.02],
    maxKb: 100
  },
  {
    file: 'songbird-meadowlark.glb',
    parts: ['Body', 'Legs', 'Head', 'WingL', 'WingR'],
    sizeRange: [[0.30, 0.46], [0.08, 0.16], [0.19, 0.28]],
    minYRange: [-0.01, 0.02],
    maxKb: 100
  },
  {
    file: 'red-tailed-hawk.glb',
    parts: ['Body', 'WingL', 'WingR'],
    // Red-tailed hawk soaring: wingspan ~1.10-1.45 m, height ~0.10-0.25 m, length ~0.50-0.80 m
    sizeRange: [[1.10, 1.48], [0.09, 0.28], [0.48, 0.82]],
    minYRange: [-0.15, 0.05],
    maxKb: 100
  }
];

describe('Blender animal GLBs: format, real-world proportions, and articulated nodes', () => {
  for (const spec of EXPECTED_ANIMALS) {
    it(`${spec.file} is a valid real-size articulated GLB`, () => {
      const fp = path.join(MODEL_DIR, spec.file);
      assert.ok(fs.existsSync(fp), `Missing ${fp}`);
      const { json, kb } = parseGlb(fp);
      assert.ok(kb <= spec.maxKb, `${spec.file} is ${kb.toFixed(1)} KB (limit ${spec.maxKb} KB)`);

      const names = new Set((json.nodes || []).map(n => n.name));
      for (const part of spec.parts) {
        assert.ok(names.has(part), `${spec.file} missing articulated node "${part}" (has: ${[...names].join(', ')})`);
      }

      const { lo, size } = glbWorldBounds(json);
      ['X', 'Y', 'Z'].forEach((axis, i) => {
        const [mn, mx] = spec.sizeRange[i];
        assert.ok(size[i] >= mn && size[i] <= mx,
          `${spec.file} ${axis} extent ${size[i].toFixed(3)} m outside real-world range [${mn}, ${mx}] m`);
      });
      assert.ok(lo[1] >= spec.minYRange[0] && lo[1] <= spec.minYRange[1],
        `${spec.file} ground contact minY=${lo[1].toFixed(3)} m outside [${spec.minYRange[0]}, ${spec.minYRange[1]}] m`);
    });
  }
});

describe('Blender animal JS wiring: safe disposal and zero missing references', () => {
  it('js/companions.js loads dog.glb and cat.glb and protects sharedGeometry in disposal', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js', 'companions.js'), 'utf8');
    assert.match(src, /dog\.glb/);
    assert.match(src, /cat\.glb/);
    assert.match(src, /!o\.userData\.sharedGeometry/);
    assert.match(src, /matchRendererEncoding/);
  });

  it('js/farm2models.js loads dairy-cow.glb, beef-cow.glb, hen.glb and re-solves grazing poses', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js', 'farm2models.js'), 'utf8');
    assert.match(src, /dairy-cow\.glb/);
    assert.match(src, /beef-cow\.glb/);
    assert.match(src, /hen\.glb/);
    assert.match(src, /farm2LinToSrgb/);
    assert.match(src, /farm2SolvePoses\(\)/);
  });

  it('js/wildlife.js loads mule-deer, songbirds, and red-tailed-hawk GLBs with safe disposal', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js', 'wildlife.js'), 'utf8');
    for (const f of ['mule-deer.glb', 'songbird-robin.glb', 'songbird-chickadee.glb', 'songbird-jay.glb', 'songbird-meadowlark.glb', 'red-tailed-hawk.glb']) {
      assert.ok(src.includes(f), `js/wildlife.js missing ${f}`);
    }
    assert.match(src, /!o\.userData\.sharedGeometry/);
    assert.match(src, /matchRendererEncoding/);
  });

  it('dairy-cow.glb and beef-cow.glb Head meshes reach the grass (y <= 0.03 m) at a natural grazing angle', () => {
    for (const [file, neckY] of [['dairy-cow.glb', 0.98], ['beef-cow.glb', 0.98]]) {
      const { buf, json } = parseGlb(path.join(MODEL_DIR, file));
      const jsonLen = buf.readUInt32LE(12);
      const binOff = 20 + jsonLen + 8;
      const node = json.nodes.find(n => n.name === 'Head');
      const mesh = json.meshes[node.mesh];
      const pts = [];
      for (const prim of mesh.primitives) {
        const acc = json.accessors[prim.attributes.POSITION];
        const bv = json.bufferViews[acc.bufferView];
        const start = binOff + (bv.byteOffset || 0) + (acc.byteOffset || 0);
        const stride = bv.byteStride || 12;
        for (let i = 0; i < acc.count; i++) pts.push([buf.readFloatLE(start + i * stride), buf.readFloatLE(start + i * stride + 4)]);
      }
      const lowAt = phi => {
        const c = Math.cos(-phi), s = Math.sin(-phi);
        let low = Infinity;
        for (const [x, y] of pts) { const Y = neckY + x * s + y * c; if (Y < low) low = Y; }
        return low;
      };
      let lo = 0, hi = 1.6;
      for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (lowAt(m) > 0.03) lo = m; else hi = m; }
      const phi = (lo + hi) / 2;
      assert.ok(phi > 0.4 && phi < 1.4, `${file} graze angle ${phi.toFixed(3)} rad outside natural [0.4, 1.4] rad`);
      assert.ok(lowAt(phi) <= 0.035, `${file} muzzle lowestY ${lowAt(phi).toFixed(3)} m fails to reach grass`);
    }
  });
});
