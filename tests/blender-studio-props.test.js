// Tests for sculpted CC0 Blender LA Studio Lot & Film-Set equipment GLBs (assets/models/studio/*.glb)
// and their integration in js/lastudio.js.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MODEL_DIR = path.join(ROOT, 'assets', 'models', 'studio');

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

const EXPECTED_STUDIO_PROPS = [
  {
    file: 'cinema-camera.glb',
    parts: ['Body'],
    // ARRI/Panavision cinema camera body + lens + matte box + fluid head + pan bar (~0.45 m W x ~0.55 m H x ~1.1 m L)
    sizeRange: [[0.35, 0.55], [0.45, 0.70], [0.90, 1.30]],
    maxKb: 100
  },
  {
    file: 'fresnel-light.glb',
    parts: ['Stand', 'Head'],
    // C-stand (~2.35 m tall) + ribbed Fresnel lamp housing & 4 barn doors
    sizeRange: [[0.85, 1.25], [2.45, 2.95], [0.85, 1.35]],
    minYRange: [-0.03, 0.03],
    maxKb: 100
  },
  {
    file: 'directors-chair.glb',
    parts: ['Body'],
    // Tall folding wood Hollywood director's chair (~0.60 m W x ~1.18 m H x ~0.55 m D)
    sizeRange: [[0.50, 0.72], [1.05, 1.30], [0.42, 0.65]],
    minYRange: [-0.03, 0.03],
    maxKb: 100
  },
  {
    file: 'boom-mic.glb',
    parts: ['Body'],
    // Carbon telescoping boom pole + fuzzy zeppelin blimp windscreen (~3.2 m reach)
    sizeRange: [[0.10, 0.25], [1.20, 1.65], [2.80, 3.60]],
    maxKb: 80
  },
  {
    file: 'clapperboard.glb',
    parts: ['Board', 'ClapArm'],
    // Hollywood production slate (~0.35 m W x ~0.32 m H)
    sizeRange: [[0.30, 0.42], [0.25, 0.42], [0.02, 0.08]],
    maxKb: 60
  },
  {
    file: 'grip-truck.glb',
    parts: ['Body'],
    mats: ['CabPaint', 'StripePaint'],
    // 5-ton Studio Grip & Generator Truck (8.6-9.1 m L x 3.3-3.6 m H x 2.4-2.9 m W w/ mirrors, grounded on y = 0)
    sizeRange: [[8.40, 9.20], [3.20, 3.65], [2.40, 2.95]],
    minYRange: [-0.03, 0.03],
    maxKb: 140
  }
];

describe('Blender LA studio equipment GLBs: format, real-world sizes, and articulated nodes', () => {
  for (const spec of EXPECTED_STUDIO_PROPS) {
    it(`${spec.file} is a valid real-size studio prop GLB`, () => {
      const fp = path.join(MODEL_DIR, spec.file);
      assert.ok(fs.existsSync(fp), `Missing ${fp}`);
      const { json, kb } = parseGlb(fp);
      assert.ok(kb <= spec.maxKb, `${spec.file} is ${kb.toFixed(1)} KB (limit ${spec.maxKb} KB)`);

      const names = new Set((json.nodes || []).map(n => n.name));
      for (const part of spec.parts) {
        assert.ok(names.has(part), `${spec.file} missing node "${part}"`);
      }
      if (spec.mats) {
        const matNames = new Set((json.materials || []).map(m => m.name));
        for (const m of spec.mats) {
          assert.ok(matNames.has(m), `${spec.file} missing material "${m}"`);
        }
      }
      const { lo, size } = glbWorldBounds(json);
      ['X', 'Y', 'Z'].forEach((axis, i) => {
        const [mn, mx] = spec.sizeRange[i];
        assert.ok(size[i] >= mn && size[i] <= mx,
          `${spec.file} ${axis} extent ${size[i].toFixed(3)} m outside [${mn}, ${mx}] m`);
      });
      if (spec.minYRange) {
        assert.ok(lo[1] >= spec.minYRange[0] && lo[1] <= spec.minYRange[1],
          `${spec.file} minY=${lo[1].toFixed(3)} m outside [${spec.minYRange[0]}, ${spec.minYRange[1]}] m`);
      }
    });
  }
});

describe('Blender studio prop alignment, clearances & sharp-edge normals', () => {
  it('exports split normals across 90-degree edges on hard-surface props (no pillow shading)', () => {
    const { buf, json } = parseGlb(path.join(MODEL_DIR, 'grip-truck.glb'));
    const jsonLen = buf.readUInt32LE(12);
    const binStart = 20 + jsonLen + 8;
    let axisNormals = 0;
    for (const mesh of json.meshes || []) {
      for (const prim of mesh.primitives || []) {
        const acc = json.accessors[prim.attributes.NORMAL];
        if (!acc) continue;
        const bv = json.bufferViews[acc.bufferView];
        const base = binStart + (bv.byteOffset || 0) + (acc.byteOffset || 0);
        const stride = bv.byteStride || 12;
        for (let i = 0; i < acc.count; i++) {
          const nx = Math.abs(buf.readFloatLE(base + i * stride));
          const ny = Math.abs(buf.readFloatLE(base + i * stride + 4));
          const nz = Math.abs(buf.readFloatLE(base + i * stride + 8));
          if (Math.max(nx, ny, nz) > 0.999) axisNormals++;
        }
      }
    }
    assert.ok(axisNormals >= 200, `grip-truck.glb has only ${axisNormals} axis-aligned normals (expected sharp box panels)`);
  });

  it('fresnel-light.glb Stand meets U-yoke without entering housing, and bezel clears JS glowing lens', () => {
    const { json } = parseGlb(path.join(MODEL_DIR, 'fresnel-light.glb'));
    const standNode = json.nodes.find(n => n.name === 'Stand');
    let standMinY = Infinity, standMaxY = -Infinity;
    for (const prim of json.meshes[standNode.mesh].primitives) {
      const acc = json.accessors[prim.attributes.POSITION];
      standMinY = Math.min(standMinY, acc.min[1]);
      standMaxY = Math.max(standMaxY, acc.max[1]);
    }
    assert.ok(standMinY >= -0.005 && standMinY <= 0.005, `fresnel Stand minY=${standMinY.toFixed(4)} m should sit flush on y=0`);
    assert.ok(standMaxY <= 2.105, `fresnel Stand maxY=${standMaxY.toFixed(3)} m spears above U-yoke stirrup`);

    const headNode = json.nodes.find(n => n.name === 'Head');
    const darkIdx = (json.materials || []).findIndex(m => m.name === 'FresnelDark');
    let bezelMaxZ = -Infinity;
    for (const prim of json.meshes[headNode.mesh].primitives) {
      if (prim.material !== darkIdx) continue;
      const acc = json.accessors[prim.attributes.POSITION];
      bezelMaxZ = Math.max(bezelMaxZ, acc.max[2]);
    }
    assert.ok(bezelMaxZ <= 0.215, `fresnel front bezel maxZ=${bezelMaxZ.toFixed(3)} m blocks JS glowing lens at 0.37 u (0.231 m)`);
  });

  it('directors-chair.glb backrest sits cleanly behind Stage 2 DIRECTOR sign', () => {
    const { json } = parseGlb(path.join(MODEL_DIR, 'directors-chair.glb'));
    const canvasIdx = (json.materials || []).findIndex(m => m.name === 'ChairCanvas');
    let backFrontZ = -Infinity;
    for (const mesh of json.meshes || []) {
      for (const prim of mesh.primitives || []) {
        if (prim.material !== canvasIdx) continue;
        const acc = json.accessors[prim.attributes.POSITION];
        // Backrest sits at y > 0.85 m, seat sits around y = 0.72 m; verify overall backrest clearance via minZ
        assert.ok(acc.min[2] <= -0.24, `ChairCanvas backrest minZ=${acc.min[2].toFixed(3)} m too far forward`);
        backFrontZ = Math.max(backFrontZ, acc.min[2] + 0.026);
      }
    }
    assert.ok(backFrontZ * 1.6 < -0.355, `ChairCanvas backrest front ${(backFrontZ * 1.6).toFixed(3)} u clips Stage 2 sign at -0.352 u`);
  });

  it('references all 6 studio GLBs, sets LA_LAYER, clones geometries for safe disposal, and handles mocked loaders', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js', 'lastudio.js'), 'utf8');
    for (const spec of EXPECTED_STUDIO_PROPS) {
      assert.ok(src.includes(spec.file), `js/lastudio.js missing ${spec.file}`);
    }
    assert.match(src, /function laStudioIsLive\(/);
    assert.match(src, /laOnLayers\(clone\)/);
    assert.match(src, /o\.geometry\.clone\(\)/);
    assert.match(src, /o\.geometry\.scale\(scale, scale, scale\)/);
    assert.match(src, /castLocked = true/);
    assert.match(src, /matchRendererEncoding/);
    assert.match(src, /typeof laStudioGlbLoader\.load !== 'function'/);
  });
});
