'use strict';
// The Blender nature models (assets/models/nature, js/naturemodels.js): each file exists, is valid
// glTF-Binary, is the real thing's size (metres), is small enough for the web, and has every named part
// the game reads.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'js', 'naturemodels.js'), 'utf8');
const MODELS = vm.runInNewContext('(' + SRC.match(/const NATURE_MODELS = (\{[\s\S]*?\n\});/)[1] + ')');

// glTF-Binary: 12-byte header, then a JSON chunk (and a BIN chunk)
function readGlb(file) {
  const buf = fs.readFileSync(file);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'magic "glTF"');
  assert.equal(buf.readUInt32LE(4), 2, 'glTF version 2');
  assert.equal(buf.readUInt32LE(8), buf.length, 'header length matches the file');
  const jsonLen = buf.readUInt32LE(12);
  assert.equal(buf.readUInt32LE(16), 0x4e4f534a, 'first chunk is JSON');
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const binAt = 20 + jsonLen;
  assert.equal(buf.readUInt32LE(binAt + 4), 0x004e4942, 'second chunk is BIN');
  return { json, size: buf.length };
}

// Bounds of every mesh's POSITION accessor, moved by its node's translation and scale (no rotations used)
function meshBounds(json, names) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  json.nodes.filter(n => n.mesh !== undefined && (!names || names.includes(n.name))).forEach(n => {
    assert.ok(!n.rotation || n.rotation.every((v, i) => Math.abs(v - [0, 0, 0, 1][i]) < 1e-6), n.name + ' is not rotated');
    const t = n.translation || [0, 0, 0], s = n.scale || [1, 1, 1];
    json.meshes[n.mesh].primitives.forEach(p => {
      const a = json.accessors[p.attributes.POSITION];
      for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a.min[k] * s[k] + t[k]); hi[k] = Math.max(hi[k], a.max[k] * s[k] + t[k]); }
    });
  });
  return { lo, hi, size: hi.map((v, k) => v - lo[k]) };
}

function triangles(json) {
  let n = 0;
  json.meshes.forEach(m => m.primitives.forEach(p => { n += (p.indices !== undefined ? json.accessors[p.indices].count : json.accessors[p.attributes.POSITION].count) / 3; }));
  return n;
}

// The parts the game's swap code looks for, per kind and shape
const PARTS = { broadleaf: ['bark', 'leaves'], fir: ['bark', 'core', 'boughs'], boulder: [''], pebble: [''], orchard: ['bark', 'stake', 'canopy', 'fruit', 'blossom'] };

describe('nature models (Blender, assets/models/nature)', () => {
  for (const [kind, def] of Object.entries(MODELS)) {
    if (def.clumps || def.custom) continue;
    it(`${def.file}: valid glTF, real size, small, every named part`, () => {
      const file = path.join(ROOT, 'assets', 'models', 'nature', def.file);
      assert.ok(fs.existsSync(file), 'file exists: ' + def.file);
      const { json, size } = readGlb(file);
      assert.ok(size < 400 * 1024, `${def.file} is ${Math.round(size / 1024)} KB (limit 400)`);
      assert.ok(triangles(json) < 12000, `${def.file} has ${triangles(json)} triangles`);
      const names = json.nodes.map(n => n.name);
      for (const s of def.shapes) {
        assert.ok(PARTS[kind], 'the test knows the parts of ' + kind);
        const want = PARTS[kind].map(p => [kind, s, p].filter(Boolean).join('_'));
        want.forEach(n => assert.ok(names.includes(n), `${def.file} has ${n}`));
        // each shape stands on the ground (y = 0) and is the real thing's height (within 6%)
        const b = meshBounds(json, want);
        assert.ok(Math.abs(b.lo[1]) < 0.05, `${kind} ${s} stands on y = 0 (lowest ${b.lo[1].toFixed(3)})`);
        // (rocks are measured along their length, trees by their height)
        const measured = def.lengthwise ? Math.max(b.size[0], b.size[2]) : b.size[1];
        assert.ok(Math.abs(measured - def.metres) / def.metres < 0.06, `${kind} ${s} is ${measured.toFixed(2)} m, real ${def.metres} m`);
        if (def.lengthwise) assert.ok(b.size[1] < measured, `${kind} ${s} is lower than it is long`);
        // and roughly centred on its trunk
        assert.ok(Math.abs((b.lo[0] + b.hi[0]) / 2) < def.metres * 0.15 && Math.abs((b.lo[2] + b.hi[2]) / 2) < def.metres * 0.15, `${kind} ${s} is centred on its trunk`);
      }
      // leaf and bough cards carry UVs (the game's alpha-cut leaf textures)
      json.nodes.filter(n => /_(leaves|boughs)$/.test(n.name)).forEach(n => {
        json.meshes[n.mesh].primitives.forEach(p => assert.ok(p.attributes.TEXCOORD_0 !== undefined, n.name + ' has UVs'));
      });
    });
  }

  // Every crop and growth look the farm uses (js/farmdata.js stages, plus stubble), at the crop's height
  // (js/crops.js CROP_STANDS: metres), within 25 %; the finer tests are in tests/crops.test.js
  it('crops.glb: a patch for every crop and growth look, at its real height', () => {
    const def = MODELS.crops;
    const { json, size } = readGlb(path.join(ROOT, 'assets', 'models', 'nature', def.file));
    assert.ok(size < 680 * 1024, `${def.file} is ${Math.round(size / 1024)} KB`);
    const H = {
      wheat: { sprout: 0.1, leafy: 0.35, head: 0.85, turning: 0.88, ripe: 0.85 },
      canola: { sprout: 0.08, leafy: 0.3, flower: 1.2, turning: 1.3, ripe: 1.25 },
      corn: { sprout: 0.2, leafy: 0.9, head: 2.4, turning: 2.5, ripe: 2.5 },
      potato: { sprout: 0.12, leafy: 0.4, flower: 0.55, turning: 0.4, ripe: 0.15 },
      carrot: { sprout: 0.06, leafy: 0.2, head: 0.38, ripe: 0.42 },
      bean: { sprout: 0.08, leafy: 0.3, flower: 0.4, ripe: 0.45 },
      hay: { sprout: 0.15, leafy: 0.4, head: 0.65, ripe: 0.75 }
    };
    const farmdata = fs.readFileSync(path.join(ROOT, 'js', 'farmdata.js'), 'utf8');
    const looks = new Set([...farmdata.matchAll(/\[[\d.]+, '[^']+', '([a-z]+)'\]/g)].map(m => m[1]).filter(l => l !== 'bare'));
    const names = json.nodes.map(n => n.name);
    for (const crop of ['wheat', 'canola', 'corn', 'potato', 'carrot', 'squash', 'bean', 'hay']) {
      const block = farmdata.match(new RegExp(crop + ': \\{[\\s\\S]*?stages: (\\[\\[[\\s\\S]*?\\]\\])'));
      assert.ok(block, 'farmdata has stages for ' + crop);
      const cropLooks = [...block[1].matchAll(/'([a-z]+)'\]/g)].map(m => m[1]).filter(l => l !== 'bare');
      for (const look of cropLooks) {
        assert.ok(looks.has(look));
        const want = `crop_${crop}_${look}_plant`;
        assert.ok(names.includes(want), `${def.file} has ${want}`);
        if (H[crop] && H[crop][look]) {
          const b = meshBounds(json, names.filter(n => n.startsWith(`crop_${crop}_${look}_`)));
          assert.ok(Math.abs(b.lo[1]) < 0.02, `${crop} ${look} grows from y = 0`);
          assert.ok(Math.abs(b.hi[1] - H[crop][look]) / H[crop][look] < 0.25, `${crop} ${look} is ${b.hi[1].toFixed(2)} m tall, the farm's ${H[crop][look]} m`);
        }
      }
    }
    assert.ok(names.includes('crop_any_stubble_plant'), 'stubble after harvest');
  });

  it('broadleaf.glb: the meadows\' light far tree is the same 8 m tree', () => {
    const { json } = readGlb(path.join(ROOT, 'assets', 'models', 'nature', MODELS.broadleaf.file));
    const want = ['broadleaf_far_bark', 'broadleaf_far_crown'];
    want.forEach(n => assert.ok(json.nodes.some(x => x.name === n), 'has ' + n));
    const b = meshBounds(json, want);
    assert.ok(Math.abs(b.size[1] - MODELS.broadleaf.metres) / MODELS.broadleaf.metres < 0.06, `far tree ${b.size[1].toFixed(2)} m`);
    const crown = json.nodes.find(x => x.name === 'broadleaf_far_crown');
    const p = json.meshes[crown.mesh].primitives[0];
    assert.ok(json.accessors[p.indices].count / 3 <= 500, 'far crown is light (it is drawn hundreds of times)');
    assert.ok(p.attributes.TEXCOORD_0 !== undefined, 'far crown has UVs for the leaf texture');
  });

  it('valley trees go to real size through one constant, kept clear of buildings', () => {
    assert.match(SRC, /const NATURE_TREE_REAL_K = NATURE_MODELS\.broadleaf\.metres \* NATURE_UPM \/ NATURE_DRAWN_BROADLEAF_H;/);
    const ctx = { minimapBuildings: () => [{ x: 0, z: 0, w: 10, d: 10 }], Math };
    vm.createContext(ctx);
    vm.runInContext(SRC.match(/const NATURE_UPM = [^;]+;/)[0] + SRC.match(/const NATURE_MODELS = \{[\s\S]*?\n\};/)[0] + SRC.match(/const NATURE_DRAWN_BROADLEAF_H = [^;]+;/)[0] +
      SRC.match(/const NATURE_TREE_REAL_K[\s\S]*?\nfunction natureRealSizeValleyTrees/)[0].replace(/\nfunction natureRealSizeValleyTrees$/, '') + ';this.k = natureRealTreeK; this.K = NATURE_TREE_REAL_K;', ctx);
    assert.equal(ctx.K, 4);
    // 8 m in the open (4 x the drawn 2 m), smaller (but never under 1.8 x) by a wall
    assert.equal(ctx.k(100, 100), 4);
    assert.ok(ctx.k(7, 0) < 4 && ctx.k(7, 0) >= 1.8);
    assert.equal(ctx.k(5.5, 0), 1.8);
  });

  // The same real list of buildings the game uses: the minimap's, plus the world's building obstacles (the
  // Workshop, Kelo's builds), never a tree's own obstacle or a fence
  function realSizeCtx(extra = {}) {
    const ctx = Object.assign({ minimapBuildings: () => [{ x: 0, z: 0, w: 10, d: 10 }], Math, Set, worldObstacles: [], valleyTrees: [], natureRefit() { ctx.refits = (ctx.refits || 0) + 1; } }, extra);
    vm.createContext(ctx);
    vm.runInContext(SRC.match(/const NATURE_UPM = [^;]+;/)[0] + SRC.match(/const NATURE_MODELS = \{[\s\S]*?\n\};/)[0] + SRC.match(/const NATURE_DRAWN_BROADLEAF_H = [^;]+;/)[0] +
      SRC.match(/const NATURE_TREE_REAL_K[\s\S]*?\nfunction natureRecheckRealSize\(\) \{[\s\S]*?\n    \}/)[0] +
      ';this.k = natureRealTreeK; this.apply = natureRealSizeValleyTrees; this.recheck = natureRecheckRealSize;', ctx);
    return ctx;
  }
  const fakeTree = (id, x, z, s = 1) => {
    const scale = { x: s, y: s, z: s, multiplyScalar(f) { this.x *= f; this.y *= f; this.z *= f; } };
    return { id, x, z, obstacle: { x, z, r: 0.75 }, group: { scale, userData: {} } };
  };
  it('a building that is not on the minimap (the Workshop, his builds) keeps a tree smaller too', () => {
    const ctx = realSizeCtx();
    assert.equal(ctx.k(60, 0), 4, 'in the open');
    ctx.worldObstacles.push({ x: 64, z: 0, hw: 8, hd: 7.5, building: 'workshop' });
    assert.ok(ctx.k(60, 0) < 4, 'beside the Workshop');
    ctx.worldObstacles.length = 0;
    ctx.worldObstacles.push({ x: 64, z: 0, r: 2.2 });      // a build of his
    assert.ok(ctx.k(60, 0) < 4, 'beside a build of his');
    ctx.worldObstacles.length = 0;
    ctx.worldObstacles.push({ x: 61, z: 0, r: 0.75 }, { x: 62, z: 0, hw: 10, hd: 0.25 });   // must not: a fence, ...
    const t = fakeTree('tree-x', 61, 0); ctx.valleyTrees.push(t); ctx.worldObstacles.push(t.obstacle);  // ... or a tree
    assert.equal(ctx.k(60, 0), 4, 'a fence and a tree are not buildings');
  });
  it('real size is applied to the valley trees, and set again when a building comes up beside one', () => {
    const ctx = realSizeCtx();
    const open = fakeTree('tree-a', 100, 100), near = fakeTree('tree-b', 60, 0, 1.1), hosted = fakeTree('tree-c', 61, 4);
    ctx.valleyTrees.push(open, near, hosted);
    ctx.recheck();
    assert.equal(open.group.scale.y, 4);
    assert.ok(Math.abs(near.group.scale.y - 4.4) < 1e-9, 'its own variation kept (1.1 x 4)');
    // a treehouse makes its tree bigger (js/projects.js hostTree); then the Workshop goes up beside both
    hosted.group.scale.y *= 1.5;
    ctx.worldObstacles.push({ x: 64, z: 0, hw: 2, hd: 2, building: 'workshop' });
    ctx.recheck();
    assert.ok(near.group.scale.y < 4.4 && near.group.userData.natureRealK < 4, 'shrunk to clear the new building');
    assert.ok(hosted.group.scale.y < 6 && Math.abs(hosted.group.scale.y / hosted.group.userData.natureRealK - 1.5) < 1e-9, 'the treehouse tree too, keeping its own size relative to it');
    assert.equal(open.group.scale.y, 4, 'one far from it is unchanged');
  });

  it('plants.glb: a real-size meadow shrub and a cattail clump', () => {
    const { json } = readGlb(path.join(ROOT, 'assets', 'models', 'nature', 'plants.glb'));
    const shrub = meshBounds(json, ['shrub']), reeds = meshBounds(json, ['reeds_leaves', 'reeds_heads']);
    assert.ok(Math.abs(shrub.lo[1]) < 0.02 && Math.abs(reeds.lo[1]) < 0.02, 'both stand on the ground');
    assert.ok(shrub.size[1] > 1.3 && shrub.size[1] < 1.8, `shrub ${shrub.size[1].toFixed(2)} m tall (wild rose / snowberry 1-2 m)`);
    assert.ok(Math.max(shrub.size[0], shrub.size[2]) > 1.8 && Math.max(shrub.size[0], shrub.size[2]) < 2.8, 'shrub about 2.2 m across');
    assert.ok(reeds.size[1] > 1.5 && reeds.size[1] < 2.2, `reeds ${reeds.size[1].toFixed(2)} m tall (cattails 1.5-2.5 m)`);
    const shrubNode = json.nodes.find(n => n.name === 'shrub');
    assert.ok(json.meshes[shrubNode.mesh].primitives[0].attributes.TEXCOORD_0 !== undefined, 'shrub has UVs for the leaf texture');
  });

  it('hill firs at real size: the drawn 4.6-unit fir times each spot\'s size times NATURE_FOREST_REAL_K is 13-28 m', () => {
    const k = Number(SRC.match(/const NATURE_FOREST_REAL_K = ([\d.]+);/)[1]);
    const scene = fs.readFileSync(path.join(ROOT, 'js', 'scene.js'), 'utf8');
    const m = scene.match(/spots\.push\(\[x, y - 0\.4, z, ([\d.]+) \+ Math\.random\(\) \* ([\d.]+),/);
    assert.ok(m, 'the forest spot size range is where the test expects it');
    const lo = 4.6 * Number(m[1]) * k / 1.6, hi = 4.6 * (Number(m[1]) + Number(m[2])) * k / 1.6;
    assert.ok(lo > 12 && lo < 16 && hi > 24 && hi < 30, `firs ${lo.toFixed(1)}-${hi.toFixed(1)} m`);
  });

  it('a crown between the camera and its target thins, then gets its own material back', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js', 'naturefade.js'), 'utf8').replace(/\nsetInterval\([\s\S]*$/, '');
    class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
    const mkMat = () => ({ userData: { scatCard: true }, visible: true, color: { copy() {} }, clone() { const c = mkMat(); c.userData = {}; return c; } });
    const own = mkMat(), leaves = { isMesh: true, userData: { natureModel: 'broadleaf_a' }, material: own };
    const group = { parent: {}, position: { y: 0 }, scale: { y: 4 }, userData: { natureRealK: 4 }, traverse(fn) { fn(leaves); } };
    const ctx = { THREE: { Vector3: V3 }, Math, Map, Set, valleyTrees: [{ x: 0, z: 0, group }], camera: { position: new V3(-14, 9, 0) }, controls: { target: new V3(14, 9, 0) } };
    vm.createContext(ctx); vm.runInContext(src + ';this.tick = natureFadeTick;', ctx);
    ctx.tick();
    assert.notEqual(leaves.material, own, 'thinned while the crown (centred 8.8 up, 5.8 across) is in the line of sight');
    assert.equal(leaves.material.alphaHash, true);
    ctx.camera.position = new V3(-14, 40, 30); ctx.tick();
    assert.equal(leaves.material, own, 'its own material back once clear');
    // (the tree he is felling: he stands under its crown, the trunk stays whole and only the leaves thin)
    const bark = { isMesh: true, userData: { natureModel: 'broadleaf_a' }, material: { ...mkMat(), userData: {} } }, wood = bark.material;
    group.traverse = fn => { fn(leaves); fn(bark); }; ctx.camera.position = new V3(-14, 9, 0); ctx.keloGroup = { position: { x: -1.2, z: 0 } }; let work = true; ctx.fcamAtWork = () => work;
    ctx.tick(); assert.equal(bark.material, wood, 'the trunk he chops'); assert.notEqual(leaves.material, own);
    work = false; ctx.tick(); assert.notEqual(bark.material, wood, 'walking past it goes as before');
  });

  it('palm.glb: a Mexican fan palm trunk section and crown at real size', () => {
    const { json, size } = readGlb(path.join(ROOT, 'assets', 'models', 'nature', 'palm.glb'));
    assert.ok(size < 100 * 1024);
    const trunk = meshBounds(json, ['palm_trunk']), fans = meshBounds(json, ['palm_fans']), skirt = meshBounds(json, ['palm_skirt']);
    // the trunk is 1 tall (stretched to each palm's 15-22 m) and 0.5-1.0 m across with its flared foot
    assert.ok(Math.abs(trunk.size[1] - 1) < 0.01 && Math.abs(trunk.lo[1]) < 0.01, 'trunk is 1 tall from y = 0');
    assert.ok(trunk.size[0] > 0.45 && trunk.size[0] < 1.0, `trunk ${trunk.size[0].toFixed(2)} m across`);
    // the crown: fans on ~1 m petioles plus ~0.6 m blades, so about 3 m across; the dead skirt hangs below it
    assert.ok(fans.size[0] > 2.4 && fans.size[0] < 4, `crown ${fans.size[0].toFixed(2)} m across`);
    assert.ok(skirt.lo[1] < -1 && skirt.hi[1] < fans.hi[1], 'the skirt hangs under the crown');
  });

  it('rocks.glb: split flagstones for the stepping-stone path, 0.4-0.6 m across and 4-8 cm thick', () => {
    const { json } = readGlb(path.join(ROOT, 'assets', 'models', 'nature', 'rocks.glb'));
    ['flagstone_a', 'flagstone_b'].forEach(n => {
      const b = meshBounds(json, [n]), across = Math.max(b.size[0], b.size[2]);
      assert.ok(across >= 0.4 && across <= 0.6, `${n} ${across.toFixed(2)} m across`);
      assert.ok(b.size[1] >= 0.04 && b.size[1] <= 0.08 && Math.abs(b.lo[1]) < 0.01, `${n} ${b.size[1].toFixed(3)} m thick, on y = 0`);
    });
  });

  it('the loader is wired in after scatter.js and only swaps geometry', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const a = html.indexOf('js/scatter.js'), b = html.indexOf('js/naturemodels.js');
    assert.ok(a > 0 && b > a, 'naturemodels.js loads after scatter.js');
    // the seasons and the wind work on the tree's own materials, so the swap must not replace them
    // (only LA's Downtown planters get a concrete wall: LA has no seasons)
    const outsidePlanters = SRC.replace(/function natureLaPlanters[\s\S]*?\nfunction natureHookLaMerge/, '');
    assert.ok(!/\.material\s*=(?!=)/.test(outsidePlanters), 'naturemodels.js never assigns a material to a home plant');
  });
});
