'use strict';

// The Blender vehicle models (assets/models/vehicles/*.glb, js/vehicleglb.js): each file is valid glTF,
// is the real size, has every moving part the game drives as a named node on the drawn model's pivot,
// and stays small enough for the web.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'assets/models/vehicles');
const U = 1.6; // units a metre
const FK = 1.5 / 1.6; // the forklift's drawn units (FORKLIFT_SCALE 1.5) in metres

// Read a .glb: its JSON chunk and binary chunk
function readGlb(file) {
  const buf = fs.readFileSync(file);
  assert.equal(buf.toString('ascii', 0, 4), 'glTF', 'magic');
  assert.equal(buf.readUInt32LE(4), 2, 'glTF version 2');
  assert.equal(buf.readUInt32LE(8), buf.length, 'length in the header');
  const jsonLen = buf.readUInt32LE(12);
  assert.equal(buf.readUInt32LE(16), 0x4e4f534a, 'JSON chunk first');
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  const binAt = 20 + jsonLen;
  const bin = buf.length > binAt ? buf.subarray(binAt + 8, binAt + 8 + buf.readUInt32LE(binAt)) : null;
  json.__bin = bin;
  return { json, size: buf.length };
}

// 4x4 column-major matrices from node TRS
function trs(n) {
  if (n.matrix) return n.matrix.slice();
  const [tx, ty, tz] = n.translation || [0, 0, 0];
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale || [1, 1, 1];
  return [
    (1 - 2 * (y * y + z * z)) * sx, (2 * (x * y + z * w)) * sx, (2 * (x * z - y * w)) * sx, 0,
    (2 * (x * y - z * w)) * sy, (1 - 2 * (x * x + z * z)) * sy, (2 * (y * z + x * w)) * sy, 0,
    (2 * (x * z + y * w)) * sz, (2 * (y * z - x * w)) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1
  ];
}
function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
function apply(m, [x, y, z]) {
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
}

// A primitive's vertex positions (float32 VEC3)
function positions(json, prim) {
  const acc = json.accessors[prim.attributes.POSITION], bv = json.bufferViews[acc.bufferView];
  assert.equal(acc.componentType, 5126, 'float positions');
  const stride = bv.byteStride || 12, base = (bv.byteOffset || 0) + (acc.byteOffset || 0), out = [];
  for (let i = 0; i < acc.count; i++) {
    const o = base + i * stride;
    out.push([json.__bin.readFloatLE(o), json.__bin.readFloatLE(o + 4), json.__bin.readFloatLE(o + 8)]);
  }
  return out;
}

// Every node's world matrix, by name; and the whole model's bounding box (metres)
function sceneOf(json) {
  const world = {}, byName = {};
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const walk = (i, parent) => {
    const n = json.nodes[i], m = mul(parent, trs(n));
    world[i] = m;
    if (n.name) byName[n.name] = { node: n, m, index: i };
    if (n.mesh !== undefined) {
      json.meshes[n.mesh].primitives.forEach(p => {
        positions(json, p).forEach(q => {
          const v = apply(m, q);
          for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); }
        });
      });
    }
    (n.children || []).forEach(c => walk(c, m));
  };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  json.scenes[json.scene || 0].nodes.forEach(i => walk(i, I));
  return { byName, lo, hi, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] };
}
function subtreeBox(json, i, m) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const walk = (k, mm) => {
    const n = json.nodes[k];
    if (n.mesh !== undefined) json.meshes[n.mesh].primitives.forEach(p => positions(json, p).forEach(q => { const v = apply(mm, q); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], v[a]); hi[a] = Math.max(hi[a], v[a]); } }));
    (n.children || []).forEach(c => walk(c, mul(mm, trs(json.nodes[c]))));
  };
  walk(i, m);
  return { lo, hi, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] };
}
function subtreeTop(json, i, m) {
  const n = json.nodes[i];
  let top = -Infinity;
  if (n.mesh !== undefined) json.meshes[n.mesh].primitives.forEach(p => {
    positions(json, p).forEach(q => { top = Math.max(top, apply(m, q)[1]); });
  });
  (n.children || []).forEach(c => { top = Math.max(top, subtreeTop(json, c, mul(m, trs(json.nodes[c])))); });
  return top;
}
function triangles(json) {
  let t = 0;
  json.nodes.forEach(n => {
    if (n.mesh === undefined) return;
    json.meshes[n.mesh].primitives.forEach(p => { t += (p.indices !== undefined ? json.accessors[p.indices].count : json.accessors[p.attributes.POSITION].count) / 3; });
  });
  return t;
}

// Each model: its pivots (metres, the drawn model's own values / 1.6), the real size it must have
// (length x, height y, width z with mirrors, metres) and where that size comes from
const MODELS = {
  'pickup.glb': {
    builder: 'pickupTruckModel',
    // js/trips.js PICKUP_DIM: wheels at x +2.29 / -1.9 units (a 2.62 m wheelbase), track 1.14 units each side
    pivots: {
      wheel_FL: [2.29 / U, 0.58 / U, -1.14 / U], wheel_FR: [2.29 / U, 0.58 / U, 1.14 / U],
      wheel_RL: [-1.9 / U, 0.58 / U, -1.14 / U], wheel_RR: [-1.9 / U, 0.58 / U, 1.14 / U],
      seat: [0.4 / U, (0.88 - 0.3) / U, -0.5 / U], hitch: [-3.86 / U, 0.74 / U, 0], door: [0.985, 0, -0.8]
    },
    // 1995 Toyota regular-cab short bed (Edmunds): 4.43 m long (4.66 m with the hitch ball), 1.69 m wide
    // (2.10 m over the mirrors), 1.54 m tall (1.58 m here), 2.62 m wheelbase
    size: { len: [4.55, 4.75], height: [1.6, 1.68], width: [1.69, 2.2] },
    wheelbase: 2.62
  },
  'tractor.glb': {
    builder: 'farmTractorModel',
    // js/farmmodels.js (FARM_U metres): John Deere 6R 155 MFWD, 2.765 m wheelbase; cab floor 1.55 m
    pivots: {
      wheel_RL: [-1.3, 0.93, -0.95], wheel_RR: [-1.3, 0.93, 0.95],
      wheel_FL: [1.465, 0.66, -0.82], wheel_FR: [1.465, 0.66, 0.82],
      seat: [-0.8, 1.55 + 0.38 - 0.3 / U, 0], hitch: [-2.72, 0.6, 0], steeringWheel: [-0.41, 1.55 + 0.88, 0], door: [-0.42, 0, -0.722]
    },
    // the GLB wheel's rest rotation is the drawn one's (three.js Euler XYZ (-pi/2, -0.6, 0)), so it turns about its column
    rotations: { steeringWheel: [-0.5 * Math.cos(0.3) * Math.SQRT2, -0.5 * Math.sin(0.3) * Math.SQRT2, 0.5 * Math.sin(0.3) * Math.SQRT2, 0.5 * Math.cos(0.3) * Math.SQRT2] },
    // 6R 155 MFWD (deere.com): 4946 mm long, wheelbase 2.765 m, 480/80R42 rear tyres (1.84 m), 3026 mm high (to the cab
    // roof here 3.08 m, the beacon 3.19 m); 2.54 m over the fender lamps (2.49 m listed for the 6155R)
    // (links: the lower links and the drawbar reach that much further back since BUG-770, a tyre's clearance to the tool; what the listed 4946 mm ends at is not said: est.)
    size: { len: [4.85, 5.0], height: [3.0, 3.25], width: [2.4, 2.6] }, links: 0.42,
    wheelbase: 2.765
  },
  'compact.glb': {
    builder: 'farm2CompactModel',
    pivots: {
      wheel_RL: [-0.8, 0.62, -0.72], wheel_RR: [-0.8, 0.62, 0.72], wheel_FL: [1.0, 0.42, -0.6], wheel_FR: [1.0, 0.42, 0.6],
      seat: [-0.7, 1.15 - 0.3 / U, 0], hitch: [-1.65, 0.5, 0], steeringWheel: [-0.35, 1.65, 0]
    },
    // (est., no dimensioned sheet read: tools/blender/vehicles/compact.py) with the bucket on
    size: { len: [4.0, 4.3], height: [2.45, 2.65], width: [1.75, 1.95] },
    wheelbase: 1.8
  },
  'forklift.glb': {
    builder: 'forkliftModel',
    pivots: {
      wheel_FL: [0.55 * FK, 0.32 * FK, -0.47 * FK], wheel_FR: [0.55 * FK, 0.32 * FK, 0.47 * FK],
      wheel_RL: [-0.7 * FK, 0.26 * FK, -0.47 * FK], wheel_RR: [-0.7 * FK, 0.26 * FK, 0.47 * FK],
      mast: [1.05 * FK, 0.05 * FK, 0], mastInner: [1.05 * FK, 0.05 * FK, 0], carriage: [1.05 * FK, 0.05 * FK, 0],
      forkL: [1.05 * FK, 0.05 * FK, -0.25 * FK], forkR: [1.05 * FK, 0.05 * FK, 0.25 * FK],
      seat: [-0.3 * FK, (1.0 * U - 0.3) / U, 0]
    },
    // the drawn wheels are cylinders turned 90 degrees about x: the pivots keep that rest rotation
    rotations: { wheel_FL: [Math.SQRT1_2, 0, 0, Math.SQRT1_2], wheel_RR: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] },
    // the drawn Toyota 8FBE20U (js/forklift.js): about 1.09 m over the tyres, 1.96 m to the fork face + 1.03 m forks;
    // overhead guard 2.105 m (Toyota 8FBH25 listing); the mirrors stand out past the tyres
    size: { len: [2.9, 3.2], height: [2.2, 2.4], width: [1.05, 1.3] },
    guardTop: [2.05, 2.2]
  },
  'excavator.glb': {
    builder: 'excavatorModel',
    // js/heavymodels.js hvExcavatorModel, in metres already: the house on the slew ring, the boom, stick and
    // bucket each on its pin (a child of the one before, at its rest angle), the door, the drive sprockets
    pivots: {
      house: [0, 0.73, 0], boom: [1.05, 0.73 + 0.62, 0.22],
      stick: [1.05 + 3.12 * Math.cos(0.75) + 0.48 * Math.sin(0.75), 0.73 + 0.62 + 3.12 * Math.sin(0.75) - 0.48 * Math.cos(0.75), 0.22],
      door: [-0.43, 0.73, -1.13], wheel_SL: [-1.15, 0.33, -0.875], wheel_SR: [-1.15, 0.33, 0.875],
      seat: [0.04, 0.73 + 0.55 - 0.3 / U, -0.63]
    },
    parents: { boom: 'house', stick: 'boom', bucket: 'stick', door: 'house' },
    zRotations: { boom: 0.75, stick: -1.55, bucket: 0.35 },
    minY: -0.2, // the backfill blade rests 0.19 m into the ground, as in the drawn model
    // Kubota KX080-4 (8 t): 2.2 m wide over the tracks (the 2.3 m blade and the cab mirror stick out further), 450 mm tracks; the boom at
    // rest reaches 5.3 m ahead
    size: { len: [6.4, 7.2], height: [3.4, 4.2], width: [2.25, 2.5] },
    // the cab roof (its paint cap) 2.54 m up like the KX080-4's; adult Kelo (about 1.03 m seated) under the 1.65 m cab top
    meshTop: { name: 'house_paint_yellow_cap', range: [2.5, 2.6] },
    headroom: { cushion: 0.73 + 0.55, cabTop: 0.73 + 1.65 }
  },
  'dumptruck.glb': {
    builder: 'dumpTruckModel',
    // js/heavymodels.js hvDumpTruckModel, in metres already: steered front wheels, the two driven rear axles (dual
    // tyres, one node each), the tipping box on its rear hinge, the driver's door on its front hinge
    pivots: {
      wheel_FL: [2.95, 0.52, -1.02], wheel_FR: [2.95, 0.52, 1.02], wheel_R1: [-1.32, 0.52, 0], wheel_R2: [-2.68, 0.52, 0],
      bed: [-3.42, 1.12, 0], door: [2.03, 0, -1.15], seat: [0.98, 1.83 - 0.3 / U, -0.5]
    },
    // Mack Granite GR64F: 194 in (4.93 m) wheelbase to the middle of the tandem; a used GR64F listing: 290 in (7.37 m)
    // long, 112 in (2.84 m) to the cab roof (the stack is higher), 96 in wide (the box here 2.48 m, 3.14 m over mirrors)
    size: { len: [7.2, 7.45], height: [3.1, 3.3], width: [3.0, 3.2] },
    // the cab roof (its paint cap) 3.02 m up: 0.18 m over the listing's 2.84 m, because the drawn seat cushion is 1.83 m
    // up and adult Kelo (about 1.03 m seated) must clear the 2.9 m roof underside (a lower cab floor and seat would move
    // his seat pivot: not changed here)
    meshTop: { name: 'body_paint_red_cap', range: [2.95, 3.05] },
    headroom: { cushion: 1.83, cabTop: 2.9 }
  },
  'wrecker.glb': {
    builder: 'wreckerModel',
    // js/towtruck.js wreckerModel: the wheels, the door, the wheel-lift with its sliding beam, the boom with its own, the ropes, outriggers and jacks
    pivots: {
      wheel_FL: [3.55, 0.55, -1.04], wheel_FR: [3.55, 0.55, 1.04], wheel_R1: [-2.25, 0.55, 0], wheel_R2: [-3.6, 0.55, 0], door: [2.9, 0, -1.22], seat: [1.95, 2.03 - 0.3 / U, -0.5],
      lift: [-4.6, 0.75, 0], liftReach: [-4.6 - 0.2 * Math.cos(1.35), 0.75 + 0.2 * Math.sin(1.35), 0], boom: [-1.5, 2.55, 0], boomExt: [-4.2, 2.55, 0], ropes: [-1.95, 2.8, 0], lines: [-4.55, 2.68, 0], hook: [-4.55, 1.81, 0],
      outrig_L: [-0.595, 0.72, -1.11], outrig_R: [-0.595, 0.72, 1.11], jack_L: [-0.595, 0.52, -1.11], jack_R: [-0.595, 0.52, 1.11]
    },
    parents: { liftReach: 'lift', boomExt: 'boom', ropes: 'boom', lines: 'boomExt', hook: 'boomExt', jack_L: 'outrig_L', jack_R: 'outrig_R' },
    zRotations: { lift: -1.35 },
    // a heavy integrated wrecker (Century 5130 class: a 96 in, 2.44 m wide body) on a three-axle chassis: about 10 m long, 3.75 m to its stacks, 3.2 m over the mirrors
    size: { len: [10.1, 10.4], height: [3.6, 3.9], width: [3.1, 3.3] },
    meshTop: { name: 'body_paint_red_cap', range: [3.15, 3.25] },
    headroom: { cushion: 2.03, cabTop: 3.16 }
  },
  'combine.glb': {
    builder: 'farmCombineModel',
    // js/farmmodels.js COMBINE_DIM (metres): drive wheels, the steering wheels, the unloading auger on the tank's
    // back-left corner and its spout 6 m out along it
    pivots: {
      wheel_FL: [1.6, 0.95, -1.67], wheel_FR: [1.6, 0.95, 1.67], wheel_RL: [-3.1, 0.62, -1.2], wheel_RR: [-3.1, 0.62, 1.2],
      auger: [-2.2, 3.55, -1.58], spout: [-2.2 + 6.0, 3.55 - 0.3, -1.58], seat: [2.1, 2.75 - 0.3 / U, 0], door: [2.22, 0, -0.862]
    },
    parents: { spout: 'auger' },
    // John Deere S780 (koneviesti.fi konedata): 3.99 m wide without the header, 4.0 m high; 9.0-9.1 m long with the
    // auger folded (S770 on the same chassis: 9.1 m)
    size: { len: [8.9, 9.15], height: [3.95, 4.05], width: [3.95, 4.0] },
    headroom: { cushion: 2.75, cabTop: 3.85 }
  },
  'graintruck.glb': {
    builder: 'farmGrainTruckModel',
    // js/farmmodels.js GRAIN_DIM (metres): every wheel on its own pivot (the tandem's duals on one node a side), the box
    // on its back hinge
    pivots: {
      wheel_FL: [3.0, 0.52, -1.0], wheel_FR: [3.0, 0.52, 1.0], wheel_R1L: [-1.6, 0.52, -0.78], wheel_R1R: [-1.6, 0.52, 0.78],
      wheel_R2L: [-2.95, 0.52, -0.78], wheel_R2R: [-2.95, 0.52, 0.78], bed: [-4.8, 1.15, 0], seat: [2.2, 1.75 - 0.3 / U, -0.5], door: [2.9, 0, -1.12]
    },
    // Freightliner M2 106 day cab (106 in BBC) on a tandem with a 20 ft box: 9.0 m long, 2.44 m over the box (2.96 m over
    // the mirrors), the stack the highest point
    size: { len: [8.95, 9.05], height: [3.4, 3.6], width: [2.9, 3.0] },
    headroom: { cushion: 1.75, cabTop: 2.85 }
  },
  'tractor4wd.glb': {
    builder: 'farmTractorModel',
    // js/farmmodels.js TRACTOR4WD_DIM (metres): eight tyres (duals) each on its own pivot, the drawbar pin
    pivots: {
      wheel_FL1: [1.956, 1.03, -1.07], wheel_FL2: [1.956, 1.03, -1.845], wheel_FR1: [1.956, 1.03, 1.07], wheel_FR2: [1.956, 1.03, 1.845], wheel_RL1: [-1.956, 1.03, -1.07], wheel_RL2: [-1.956, 1.03, -1.845], wheel_RR1: [-1.956, 1.03, 1.07], wheel_RR2: [-1.956, 1.03, 1.845],
      seat: [-0.5, 2.55 - 0.3 / U, 0], hitch: [-4.08, 0.6, 0]
    },
    // John Deere 9R 490: 8.427 m long with the hitch, 3.912 m wheelbase; 9R 540 (same frame): 3.74 m to the cab top,
    // 4.40 m over the tyres
    size: { len: [8.4, 8.45], height: [3.7, 3.78], width: [4.38, 4.42] }, links: 0.055,   // (the length to the pins; the links' balls go round them)
    wheelbase: 3.912, frontWheel: 'wheel_FL1', rearWheel: 'wheel_RL1',
    headroom: { cushion: 2.55, cabTop: 3.63 }
  },
  'roller.glb': {
    builder: 'rwRollerModel',
    pivots: {
      drum_F: [2.3 / U, 0.78 / U, 0], wheel_RL: [-1.3 / U, 0.7 / U, -1.0 / U], wheel_RR: [-1.3 / U, 0.7 / U, 1.0 / U],
      seat: [-0.2 / U, (2.19 - 0.3) / U, 0]
    },
    // Cat CS34: 4.2 m long, 1.4 m wide, 2.5 m high with ROPS; drum 1.016 m x 1.27 m
    size: { len: [4.0, 4.5], height: [2.45, 2.75], width: [1.4, 2.0] }
  },
  'tandemroller.glb': {
    builder: 'rwRollerModel',
    pivots: { drum_F: [0.9, 0.36, 0], drum_R: [-0.9, 0.36, 0], seat: [0.45 / U, (2.61 - 0.3) / U, 0] },
    // Cat CB2.7: drums 1.2 m wide, 0.72 m across, wheelbase 70.9 in (1.80 m); dealers list 2.52-2.60 m long, 1.31 m
    // wide, GC ROPS 2.595 m: the canopy (2.80 m, 2.90 with the beacon) is raised so seated adult Kelo fits (est.)
    size: { len: [2.52, 2.6], height: [2.4, 2.95], width: [1.28, 1.32] }
  },
  'paver.glb': {
    builder: 'rwPaverModel',
    // js/roadworks.js PAVER_DIM, metres: the auger and the screed are the drawn parts' own nodes
    pivots: { auger: [-1.95, 0.3, 0], screed: [-2.45, 0.28, 0], seat: [-1.35, 2.0 - 0.3 / U, -0.75] },
    // Cat AP555 (dealer spec sheets): 5.9 m long paving, 3.2 m high, 2.59 m transport width (the hopper wings are
    // opened out here: 3.1 m over them)
    size: { len: [5.85, 5.95], height: [3.15, 3.25], width: [2.55, 3.35] }
  },
  'dozer.glb': {
    builder: 'rwDozerModel',
    // js/heavymodels.js hvDozerModel scaled by D6_DIM.k (1.15): the blade on its trunnions, the sprockets, the door
    pivots: {
      blade: [0.15 * 1.15, 0.4 * 1.15, 0], wheel_SL: [-0.82 * 1.15, 1.08 * 1.15, -1.04], wheel_SR: [-0.82 * 1.15, 1.08 * 1.15, 1.04],
      door: [-1.37 * 1.15, 0, -0.71 * 1.15], seat: [-0.8 * 1.15, 1.88 - 0.3 / U, 0]
    },
    minY: -0.1, // the grousers bite 0.09 m into the ground, as in the drawn model
    // Cat D6/D6 XE technical specifications (AEXQ2470): 5.44 m long with the SU blade and drawbar, 3.19 m to the cab
    // top (the beacon stands over it), SU blade 3.31 m wide (2.69 m over the tracks)
    size: { len: [5.4, 5.48], height: [3.15, 3.45], width: [3.27, 3.33] },
    meshTop: { name: 'body_paint_yellow_cap', range: [3.15, 3.22] },
    headroom: { cushion: 1.88, cabTop: 2.99 }
  },
  'grader.glb': {
    builder: 'rwGraderModel',
    // js/heavymodels.js hvGraderModel, CAT140_DIM: the front frame on the articulation joint with the steered front wheels
    // and the moldboard (resting turned 0.45 rad) on it, the two tandem axles, the cab door
    pivots: {
      front: [-0.375, 0, 0], wheel_FL: [3.523, 0.66, -1.0705], wheel_FR: [3.523, 0.66, 1.0705], wheel_R1: [-2.6 + 1.523 / 2, 0.66, 0],
      wheel_R2: [-2.6 - 1.523 / 2, 0.66, 0], blade: [-0.375 + 1.875 * (3.523 + 0.375) / (4.45 + 0.375), 0.28, 0], door: [0.05, 0, -0.79],
      seat: [-0.75, 2.0 - 0.3 / U, 0]
    },
    parents: { wheel_FL: 'front', wheel_FR: 'front', blade: 'front' },
    // Cat 140: 10.1 m push plate to ripper, 3.308 m to the cab top (the beacon over it), 3.7 m (12 ft) moldboard turned
    // 0.45 rad (3.4 m across at rest; 2.511 m over the front tyres)
    size: { len: [10.05, 10.15], height: [3.3, 3.5], width: [3.3, 3.45] },
    meshTop: { name: 'body_paint_yellow_cap', range: [3.28, 3.34] },
    headroom: { cushion: 2.0, cabTop: 3.15 }
  },
  'mixer.glb': {
    builder: 'mixerTruckModel',
    // js/plantmodels.js MIXER_DIM: the dump truck's Mack Granite cab and front end, 236 in wheelbase to the middle of the
    // tandem (52 in spread, est.), one node a side an axle for the duals, the drum (open end up), the chute, the door
    pivots: {
      wheel_FL: [2.95, 0.52, -1.02], wheel_FR: [2.95, 0.52, 1.02], wheel_R1L: [2.95 - 5.994 + 0.66, 0.52, -0.89], wheel_R1R: [2.95 - 5.994 + 0.66, 0.52, 0.89],
      wheel_R2L: [2.95 - 5.994 - 0.66, 0.52, -0.89], wheel_R2R: [2.95 - 5.994 - 0.66, 0.52, 0.89], drum: [-1.85, 2.4, 0], chute: [-4.6, 2.4, 0],
      door: [2.03, 0, -1.15], seat: [0.98, 1.83 - 0.3 / U, -0.5]
    },
    zRotations: { drum: -0.19 },
    // Mack Granite 113.5 in bumper to back of cab; overall 9.56 m (a dealer's estimate for a GU813 mixer: 30-32 ft),
    // hopper top 3.9 m (est.), 3.14 m over the mirrors
    size: { len: [9.45, 9.65], height: [3.8, 3.95], width: [3.0, 3.2] },
    headroom: { cushion: 1.83, cabTop: 2.9 }
  },
  'bike.glb': {
    builder: 'bicycleModel',
    pivots: { wheel_F: [0.85 / U, 0.346, 0], wheel_R: [-0.85 / U, 0.346, 0], seat: [-0.168, 0.745 - 0.3 / U, 0] },
    // a Trek FX 2 Disc: 700x35c wheels 0.692 m across, 1.06 m wheelbase, bars 0.62 m wide; its saddle down to him, 0.745 m up
    size: { len: [1.7, 1.85], height: [0.9, 1.0], width: [0.55, 0.7] },
    wheelbase: 1.0625, frontWheel: 'wheel_F', rearWheel: 'wheel_R'
  },
  'scooter.glb': {
    builder: 'electricScooterModel',
    // sized to him (js/gearmodels.js electricScooterModel): deck 0.134 m up, bars 0.86 m up, wheels 0.256 m across, 0.71 m apart
    pivots: { wheel_F: [0.58 / U, 0.205 / U, 0], wheel_R: [-0.56 / U, 0.205 / U, 0], steerPivot: [0.52 / U, 0.36 / U, 0], kickstand: [-0.22 / U, 0.14 / U, 0.14 / U] },
    size: { len: [0.95, 1.02], height: [0.86, 0.92], width: [0.42, 0.47] },
    wheelbase: 0.7125, frontWheel: 'wheel_F', rearWheel: 'wheel_R'
  },
  'snowmobile.glb': {
    builder: 'snowmobileModel',
    pivots: { seat: [-0.32 / U, (1.11 - 0.3) / U, 0] },
    // Ski-Doo MXZ (BRP): 2.925 m long, 1.211 m wide, 1.267 m high, 1.09 m ski stance
    size: { len: [2.85, 3.1], height: [1.18, 1.3], width: [1.15, 1.27] }
  },
  'rowboat.glb': {
    builder: 'rowboatModel',
    // js/gearmodels.js rowboatModel at ROWBOAT_SCALE (0.8 m a drawn unit): the oars turn on the oarlocks
    // (ROWBOAT_LOCK_X -1.47, y 0.52, z +-ROWBOAT_LOCK_Z 0.8 drawn: on the gunwales aft of the rowing thwart), Kelo's seat on the rowing thwart (x -0.9, y 0.13 drawn)
    pivots: { oarL: [-1.47 * 0.8, 0.52 * 0.8, 0.8 * 0.8], oarR: [-1.47 * 0.8, 0.52 * 0.8, -0.8 * 0.8], seat: [-0.9 * 0.8, (0.13 + 0.1775) * 0.8 - 0.3 / U, 0] },   // on the rowing thwart's top (ROWBOAT_THWART_TOP over the floorboards)
    // Lowe V1260: 3.68 m long (+ the gunwale caps); 0.96 m from the keel to the oar grips; 4.6 m across the oars at
    // the oarlocks (the hull itself 1.52 m: checked below); the keel 0.32 m under the boat's origin (it floats: js/vehicles.js)
    size: { len: [3.68, 3.76], height: [0.9, 1.0], width: [4.5, 4.7] }, minY: -0.33
  },
  'canoe.glb': {
    builder: 'canoeBoatModel',
    // js/gearmodels.js CANOE_DIM (metres x 1.6): the paddle's pivot is its T-grip in his hands (seatX + 0.3, keel + seatY
    // + 0.6, -0.1), Kelo's seat on the stern seat (seatX, keel + seatY, less KELO_SIT_OFFSET)
    pivots: { paddle: [-1.32, 0.85, -0.1], seat: [-1.62, 0.25 - 0.3 / U, 0] },
    // its rest rotation turns the shaft (its own x) to the stroke (js/gearmodels.js paddleCanoeAxes)
    rotations: { paddle: (() => { const d = [0.2, -1, -0.6], n = Math.hypot(...d), x = d.map(v => v / n), w = [0, x[2], -x[1]], wn = Math.hypot(...w), z = w.map(v => v / wn), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      const m = [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]], qw = Math.sqrt(1 + m[0][0] + m[1][1] + m[2][2]) / 2;
      return [(m[2][1] - m[1][2]) / (4 * qw), (m[0][2] - m[2][0]) / (4 * qw), (m[1][0] - m[0][1]) / (4 * qw), qw]; })() },
    // Old Town Discovery 158: 4.775 m (+ the gunwales' round); 0.55 m bow height over the keel plus the paddle held up
    // and its blade in the water (the keel 0.02 m under the origin, the blade 0.43 m); 1.39 m across with the paddle
    size: { len: [4.775, 4.82], height: [1.25, 1.4], width: [1.3, 1.45] }, minY: -0.45
  },
  'kayak.glb': {
    builder: 'kayakBoatModel',
    // js/gearmodels.js KAYAK_DIM: the paddle's pivot is the shaft's middle in front of his chest, the seat on the seat pad
    pivots: { paddle: [-0.08, 0.51, 0], seat: [-0.5, 0.09 - 0.3 / U, 0] },
    // Wilderness Systems Pungo 120: 3.71 m long; 2.3 m across the paddle (est. 230 cm); the paddle 0.42 m over the seat
    size: { len: [3.7, 3.73], height: [0.55, 0.65], width: [2.28, 2.32] }, minY: -0.03
  },
  'helicopter.glb': {
    builder: 'helicopterModel',
    // js/gearmodels.js HELI_DIM: the rotor hub over the mast, the tail rotor 4.39 m behind it, the right seat (R22 solo)
    pivots: { rotor: [0, 2.62, 0], tailRotor: [-4.39, 1.55, 0.22], seat: [0.15, 0.85 - 0.3 / U, 0.28], door: [0.556, 0, 0.585] },
    // Robinson R22 Beta II: 8.76 m long with the rotors (AOPA), rotor 7.67 m across, 2.72 m high
    size: { len: [8.7, 8.8], height: [2.6, 2.75], width: [1.9, 2.0] } // (the blades rest fore and aft; 1.92 m over the skids)
  },
  'balloon.glb': {
    builder: 'hotAirBalloonModel',
    pivots: { seat: [0, (0.75 - 0.3) / U, 0] },
    // Cameron O-77 (about 2,195 m³): 16.8 m across, 24.4 m from the basket to the crown
    size: { len: [16.7, 17.0], height: [24.3, 24.5], width: [16.7, 17.0] }
  },
  'crusher.glb': {
    builder: 'quarryCrusherModel',
    // js/quarryplant.js QP_CRUSHER: the swing jaw and the flywheels' shaft
    pivots: { jaw: [0.15, 3.05, 0], flywheels: [0.55, 2.55, 0] },
    // Metso Lokotrack LT106: 15.2 m long, 2.8 m wide, 3.4 m high in transport (+0.1 m: the beacon)
    // (the machine itself; the ladder on its left, down for work, stands out past it: out, est.)
    size: { len: [15.0, 15.3], height: [3.3, 3.5], width: [2.7, 2.9] }, ladder: { side: 1.48, out: 0.26 }
  },
  'screenplant.glb': {
    builder: 'quarryScreenModel',
    // the screen box, and the three conveyors on their hinges (folded for the road by quarryScreenFold)
    pivots: { deck: [0.8, 2.2, 0], conv_tail: [-3.0, 1.3, 0], conv_mid: [-0.8, 1.2, 1.0], conv_fines: [-0.8, 1.2, -1.0] },
    zRotations: { deck: 0.3 },
    // Powerscreen Chieftain 2100X (three decks): 18.7 m x 3.0 m x 3.47 m in transport; here with its short tail and
    // side conveyors out to the stackers (16.2 m long, 10.4 m across them)
    size: { len: [15.5, 18.7], height: [3.3, 4.4], width: [9.5, 10.6] }
  },
  'quarryramp.glb': {
    builder: 'quarryRampModel', pivots: {},
    // 4.0 m between walls of 0.8 m blocks, four courses high and their knobs, 7.0 m level and 2.75 m down at 15 %
    size: { len: [25.2, 25.8], height: [3.2, 3.35], width: [5.55, 5.65] }
  },
  'rockdrill.glb': {
    builder: 'quarryDrillModel',
    // js/quarrydrill.js QD: the feed upright on its pivot, under it the hammer with a steel in it, the second steel in the rack, the foot
    pivots: { feed: [1.65, 1.45, 0.18], hammer: [1.65, 3.96, 0.18], rod1: [1.65, 3.96, 0.18], rod2: [1.65, 3.96, 0.415], foot: [1.65, 0.2, 0.18], lever_L: [-1.56, 0.81, -1.13], lever_R: [-1.56, 0.81, -0.73] },
    parents: { hammer: 'feed', rod1: 'feed', rod2: 'feed', foot: 'feed' },
    // drilling, its feed up (est. 5.47 m); on the move: tests/rock-drill.test.js
    size: { len: [3.8, 3.95], height: [5.7, 5.85], width: [2.45, 2.55] }
  }
};

describe('Blender vehicle models (assets/models/vehicles)', () => {
  for (const [file, spec] of Object.entries(MODELS)) {
    describe(file, () => {
      const full = path.join(DIR, file);
      it('exists, is valid glTF 2.0 and is small enough for the web', () => {
        assert.ok(fs.existsSync(full), full);
        const { json, size } = readGlb(full);
        assert.ok(json.asset && json.asset.version === '2.0');
        assert.ok(size < 560 * 1024, `${file} is ${Math.round(size / 1024)} KB`);
        assert.ok(triangles(json) < 20000, `${file} has ${triangles(json)} triangles`);
        (json.images || []).forEach(img => assert.ok(img.bufferView !== undefined, 'textures are embedded, not fetched'));
      });
      it('has the body and every moving part and marker on the drawn model\'s pivot', () => {
        const { json } = readGlb(full);
        const sc = sceneOf(json);
        assert.ok(sc.byName.body, 'a body node');
        for (const [name, want] of Object.entries(spec.pivots)) {
          const n = sc.byName[name];
          assert.ok(n, `node ${name}`);
          const got = [n.m[12], n.m[13], n.m[14]];
          const d = Math.hypot(got[0] - want[0], got[1] - want[1], got[2] - want[2]);
          assert.ok(d < 0.01, `${name} at ${got.map(v => v.toFixed(3))} should be at ${want.map(v => v.toFixed(3))}`);
        }
        for (const [name, parent] of Object.entries(spec.parents || {})) {
          assert.ok((sc.byName[parent].node.children || []).includes(sc.byName[name].index), `${name} hangs on ${parent}`);
        }
        for (const [name, a] of Object.entries(spec.zRotations || {})) {
          const r = sc.byName[name].node.rotation || [0, 0, 0, 1];
          assert.ok(Math.abs(r[0]) < 1e-4 && Math.abs(r[1]) < 1e-4 && Math.abs(2 * Math.atan2(r[2], r[3]) - a) < 1e-3, `${name} rests at ${a} rad about z (got ${r})`);
        }
        for (const [name, q] of Object.entries(spec.rotations || {})) {
          const r = sc.byName[name].node.rotation || [0, 0, 0, 1];
          const dot = Math.abs(r[0] * q[0] + r[1] * q[1] + r[2] * q[2] + r[3] * q[3]);
          assert.ok(dot > 0.999, `${name} rest rotation ${r} should be ${q}`);
        }
        // moving parts carry meshes of their own
        Object.keys(spec.pivots).filter(n => !/^(seat|hitch)$/.test(n)).forEach(name => {
          const node = sc.byName[name].node;
          assert.ok((node.children || []).some(c => json.nodes[c].mesh !== undefined), `${name} has meshes`);
        });
      });
      it('is the real size', () => {
        const { json } = readGlb(full);
        const sc = sceneOf(json);
        let [len, height, width] = sc.size;
        if (spec.ladder) { const out = -sc.lo[2] - spec.ladder.side; assert.ok(out > 0.1 && out <= spec.ladder.out, `ladder ${out.toFixed(2)} m out`); width -= out; }
        len -= spec.links || 0;
        assert.ok(len >= spec.size.len[0] && len <= spec.size.len[1], `length ${len.toFixed(2)} m`);
        assert.ok(height >= spec.size.height[0] && height <= spec.size.height[1], `height ${height.toFixed(2)} m`);
        assert.ok(width >= spec.size.width[0] && width <= spec.size.width[1], `width ${width.toFixed(2)} m`);
        assert.ok(sc.lo[1] > (spec.minY !== undefined ? spec.minY : -0.04), `stands on the ground (lowest point ${sc.lo[1].toFixed(3)} m)`);
        if (spec.wheelbase) {
          const wb = sc.byName[spec.frontWheel || 'wheel_FL'].m[12] - sc.byName[spec.rearWheel || 'wheel_RL'].m[12];
          assert.ok(Math.abs(wb - spec.wheelbase) < 0.03, `wheelbase ${wb.toFixed(3)} m`);
        }
        if (spec.meshTop) {
          const n = sc.byName[spec.meshTop.name];
          assert.ok(n, spec.meshTop.name);
          const top = subtreeTop(json, n.index, n.m);
          assert.ok(top >= spec.meshTop.range[0] && top <= spec.meshTop.range[1], `${spec.meshTop.name} top ${top.toFixed(3)} m`);
        }
        if (spec.headroom) assert.ok(spec.headroom.cushion + 1.03 < spec.headroom.cabTop - 0.02, 'adult Kelo fits under the cab top');
        if (spec.guardTop) {
          // the overhead guard is the top of the body (the mast is a part of its own)
          const top = subtreeTop(json, sc.byName.body.index, sc.byName.body.m);
          assert.ok(top >= spec.guardTop[0] && top <= spec.guardTop[1], `overhead guard top ${top.toFixed(3)} m`);
        }
      });
    });
  }

  it('js/vehicleglb.js is loaded after every model builder it wraps, and wraps each one', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const at = f => html.indexOf(`src="./js/${f}"`);
    assert.ok(at('vehicleglb.js') > 0, 'vehicleglb.js is in index.html');
    ['trips.js', 'forklift.js', 'heavymodels.js', 'farmmodels.js', 'roadworks.js'].forEach(f => assert.ok(at(f) > 0 && at(f) < at('vehicleglb.js'), `${f} loads before vehicleglb.js`));
    const src = fs.readFileSync(path.join(ROOT, 'js/vehicleglb.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/towtruck.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/quarrydrill.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/quarryramp.js'), 'utf8');   // (the recovery truck's and the rock drill's builders are loaded after it, and wrapped there)
    Object.entries(MODELS).forEach(([file, spec]) => {
      assert.match(src, new RegExp(`${spec.builder} = vglbWrapBuilder\\(${spec.builder},[^\\n]*'${file.replace('.', '\\.')}'`), `${spec.builder} gets ${file}`);
    });
  });

  it('the drawn pickup (js/trips.js PICKUP_DIM) is the real size and matches its Blender model', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/trips.js'), 'utf8');
    const D = Function('return ' + src.match(/const PICKUP_DIM = (\{[^}]*\})/)[1])();
    assert.ok(Math.abs((D.fx - D.rx) / U - 2.62) < 0.02, 'wheelbase 2.62 m (1995 Toyota regular cab)');
    assert.ok(Math.abs((D.front - D.rear) / U - 4.43) < 0.03, 'bumper to bumper 4.43 m');
    assert.ok(Math.abs(D.half * 2 / U - 1.69) < 0.02, 'body 1.69 m wide');
    assert.ok(D.track + 0.33 / 2 < D.half, 'the wheels sit inside the body');
    assert.ok(D.roof / U > 1.5 && D.roof / U < 1.65, 'roof about 1.54-1.64 m');
    // adult Kelo (js/kelo-body.js on fix/std-blender-kelo: hip 0.92 m, head top 1.855 m) sits about 1.03 m tall
    // over the cushion: his head clears the roof's underside (the roof panel is 0.06 m thick)
    assert.ok(D.cushion / U + 1.03 < D.roof / U - 0.05, 'adult Kelo fits under the roof');
    const { json } = readGlb(path.join(DIR, 'pickup.glb'));
    const sc = sceneOf(json);
    assert.ok(Math.abs(sc.byName.wheel_FL.m[12] - D.fx / U) < 0.005 && Math.abs(sc.byName.wheel_RL.m[12] - D.rx / U) < 0.005, 'GLB wheels on PICKUP_DIM');
    assert.ok(Math.abs(sc.byName.hitch.m[12] - D.hitchX / U) < 0.005, 'GLB hitch on PICKUP_DIM.hitchX');
  });

  it('the tandem roller is a real-size Cat CB2.7 (drawn, Blender and the driving width agree)', () => {
    const { json } = readGlb(path.join(DIR, 'tandemroller.glb'));
    const sc = sceneOf(json);
    const F = sc.byName.drum_F.m, R = sc.byName.drum_R.m;
    assert.ok(Math.abs(F[12] - R[12] - 1.80) < 0.02, `wheelbase ${(F[12] - R[12]).toFixed(3)} m (70.9 in)`);
    assert.ok(Math.abs(F[13] - 0.36) < 0.005 && Math.abs(R[13] - 0.36) < 0.005, 'drums 0.72 m across, resting on the ground');
    const [len, , width] = sc.size;
    assert.ok(len > 2.52 && len < 2.6 && Math.abs(width - 1.31) < 0.01, `${len.toFixed(3)} x ${width.toFixed(3)} m (2.52-2.60 x 1.31)`);
    assert.ok(sc.lo[1] > -0.005 && sc.lo[1] < 0.005, 'its lowest point is on the ground');
    // the drawn fallback: the same drums on the same pivots
    const src = fs.readFileSync(path.join(ROOT, 'js/roadworks.js'), 'utf8');
    const t = src.slice(src.indexOf('function rwRollerModel'), src.indexOf('// Single smooth drum'));
    assert.match(t, /\[1\.44, -1\.44\]\.forEach/, 'drawn drum pivots at +-0.9 m');
    assert.match(t, /rwDrum\(0\.576, 1\.92\), x, 0\.576, 0/, 'drawn drums 0.72 m across, 1.2 m wide');
    // the width the driving grid keeps clear is the model's
    const drv = fs.readFileSync(path.join(ROOT, 'js/driving.js'), 'utf8');
    const w = Number(drv.match(/tandemroller: ([\d.]+)/)[1]);
    assert.ok(Math.abs(w - width) < 0.01, `driving width ${w} m = the model's ${width.toFixed(3)} m`);
  });

  it('the dump truck is a Mack Granite day cab: wheelbase, bumper to back of cab, wheels on the ground, drawn cab roof', () => {
    const { json } = readGlb(path.join(DIR, 'dumptruck.glb'));
    const sc = sceneOf(json);
    const x = n => sc.byName[n].m[12];
    const wb = x('wheel_FL') - (x('wheel_R1') + x('wheel_R2')) / 2;
    assert.ok(Math.abs(wb - 4.93) < 0.03, `wheelbase to the middle of the tandem ${wb.toFixed(3)} m (194 in)`);
    assert.ok(Math.abs(x('wheel_R1') - x('wheel_R2') - 1.36) < 0.05, 'tandem spread about 1.36 m');
    // bumper to back of cab 113.5 in (2.88 m, macktrucks.com Granite page): the front of the model to the cab's back wall
    const bbc = sc.hi[0] - 0.62;
    assert.ok(bbc > 2.85 && bbc < 3.0, `bumper to back of cab ${bbc.toFixed(3)} m`);
    // every wheel node: the tyre's lowest point is on the ground (y 0), within the tread lugs' 1 cm
    ['wheel_FL', 'wheel_FR', 'wheel_R1', 'wheel_R2'].forEach(n => {
      const bottom = sc.byName[n].m[13] - 0.52;
      assert.ok(Math.abs(bottom) < 0.005, `${n} axle 0.52 m up (tyre bottom ${bottom.toFixed(3)} m)`);
    });
    assert.ok(sc.lo[1] > -0.015 && sc.lo[1] < 0.005, `lowest point ${sc.lo[1].toFixed(3)} m: the tread touches the ground`);
    // the drawn fallback has the same roof (so he fits when the file has not loaded)
    const src = fs.readFileSync(path.join(ROOT, 'js/heavymodels.js'), 'utf8');
    const roofY = Number(src.match(/function hvDumpTruckModel[\s\S]*?roofY = ([\d.]+)/)[1]);
    assert.ok(Math.abs(roofY - 2.9) < 1e-6 && 1.83 + 1.03 < roofY - 0.02, `drawn roof underside ${roofY} m`);
  });

  it('the drawn combine (js/farmmodels.js COMBINE_DIM) is an S780 and matches its Blender model', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/farmmodels.js'), 'utf8');
    const D = Function('return ' + src.match(/const COMBINE_DIM = (\{[^}]*\})/)[1])();
    assert.ok(Math.abs((D.fz + D.fw / 2) * 2 - 3.99) < 0.02, `${((D.fz + D.fw / 2) * 2).toFixed(2)} m over the drive tyres (S780: 3.99 m)`);
    assert.ok(Math.abs(D.roof + 0.15 - 4.0) < 0.02, 'cab roof 4.0 m up (S780: 4.0 m)');
    assert.ok(D.cushion + 1.03 < D.roof - 0.02, 'adult Kelo fits under the cab roof');
    assert.ok(Math.abs(D.augerX + D.augerLen + 0.2 - 4.0) < 0.01, 'the folded auger\'s spout is the front end (9.0 m long)');
    // the spout is over a grain truck's box when the auger swings out (about 95 degrees): out past the drive tyres,
    // and higher than the grain truck's box top (js/farmmodels.js farmGrainTruckModel: 1.15 + 1.4 m)
    const out = -D.augerZ + D.augerLen * Math.sin(Math.PI / 2 * 0.95);
    assert.ok(out > D.fz + D.fw / 2 + 2.6, `spout ${out.toFixed(2)} m out to the side`);
    assert.ok(D.augerY - 0.3 - 0.3 > 1.15 + 1.4 + 0.2, 'the spout clears a grain truck box');
    const { json } = readGlb(path.join(DIR, 'combine.glb'));
    const sc = sceneOf(json);
    ['wheel_FL', 'wheel_RL'].forEach(n => assert.ok(Math.abs(sc.byName[n].m[13] - (n === 'wheel_FL' ? D.fr : D.rr)) < 0.005, `${n} radius on the ground`));
    assert.ok(Math.abs(sc.lo[1]) < 0.01, `lowest point ${sc.lo[1].toFixed(3)} m: the tyres touch the ground`);
  });

  it('the drawn grain truck (js/farmmodels.js GRAIN_DIM) is an M2 106 day cab with a 20 ft box and matches its Blender model', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/farmmodels.js'), 'utf8');
    const D = Function('return ' + src.match(/const GRAIN_DIM = (\{[^}]*\})/)[1])();
    assert.ok(Math.abs(D.front - D.cabBack - 2.692) < 0.01, `bumper to back of cab ${(D.front - D.cabBack).toFixed(3)} m (106 in)`);
    assert.ok(Math.abs(D.boxLen - 6.1) < 0.01, '20 ft box');
    assert.ok(D.bedX + D.boxLen < D.cabBack - 0.1, 'the box clears the back of the cab');
    assert.ok(D.cushion + 1.03 < D.roof - 0.02, 'adult Kelo fits under the cab roof');
    const { json } = readGlb(path.join(DIR, 'graintruck.glb'));
    const sc = sceneOf(json);
    assert.ok(Math.abs(sc.hi[0] - D.front) < 0.01, `GLB bumper face at ${sc.hi[0].toFixed(3)} m`);
    const wb = sc.byName.wheel_FL.m[12] - (sc.byName.wheel_R1L.m[12] + sc.byName.wheel_R2L.m[12]) / 2;
    assert.ok(Math.abs(wb - (D.fx - (D.r1 + D.r2) / 2)) < 0.005, `wheelbase ${wb.toFixed(3)} m`);
    ['wheel_FL', 'wheel_R1L', 'wheel_R2R'].forEach(n => assert.ok(Math.abs(sc.byName[n].m[13] - D.wr) < 0.005, `${n} axle at the tyre radius`));
    assert.ok(sc.lo[1] > -0.015 && sc.lo[1] < 0.005, `lowest point ${sc.lo[1].toFixed(3)} m: the tread touches the ground`);
  });

  it('the drawn 4WD tractor (js/farmmodels.js TRACTOR4WD_DIM) is a 9R 490 and matches its Blender model', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/farmmodels.js'), 'utf8');
    const D = Function('return ' + src.match(/const TRACTOR4WD_DIM = (\{[^}]*\})/)[1])();
    assert.ok(Math.abs(D.ax * 2 - 3.912) < 0.005, 'wheelbase 3.912 m');
    assert.ok(Math.abs(D.front - D.rear - 7.945) < 0.01, `${(D.front - D.rear).toFixed(3)} m with the front weights`);
    assert.ok(Math.abs(D.front - D.hitchX - 8.427) < 0.01, `${(D.front - D.hitchX).toFixed(3)} m with the hitch`);
    assert.ok(Math.abs(D.r * 2 - 2.06) < 0.02, '710/70R42 tyres, 2.06 m across');
    assert.ok(Math.abs((D.dz[1] + D.tw / 2) * 2 - 4.4) < 0.01, '4.40 m over the duals');
    assert.ok(D.dz[1] - D.dz[0] > D.tw, 'the dual tyres do not overlap');
    assert.ok(D.cushion + 1.03 < D.roof - 0.02, 'adult Kelo fits under the cab roof');
    const { json } = readGlb(path.join(DIR, 'tractor4wd.glb'));
    const sc = sceneOf(json);
    assert.ok(Math.abs(sc.byName.hitch.m[12] - D.hitchX) < 0.005, 'GLB hitch on TRACTOR4WD_DIM.hitchX');
    assert.ok(Math.abs(sc.lo[1]) < 0.01, `lowest point ${sc.lo[1].toFixed(3)} m: the tyres touch the ground`);
    // the drawn model's hitch and size (js/farmmodels.js, measured from its own geometry by the game) follow the dims
    assert.match(src, /hitch\.position\.set\(D\.hitchX \* U, D\.hitchY \* U, 0\)/);
  });

  // Cab interiors (GEMINI.md section 3 "Real cab interiors"): the controls are their own nodes (ctl_*) and the anchors
  // (mark_*) sit where a real driver's body meets them: H-point, eyes, hands on the wheel, feet on the pedals
  const CABS = {
    'dumptruck.glb': { floor: 1.32, cushion: 1.83, roof: 2.9, cabX: [0.62, 2.08], halfW: 1.15, belt: 1.98, wheelR: [0.24, 0.26], pedals: ['brake', 'throttle'] },
    // the recovery truck: the low-loader's cab, 9 cm longer; the boom's lever right of his seat
    'wrecker.glb': { floor: 1.5, cushion: 2.03, roof: 3.06, cabX: [1.36, 2.95], halfW: 1.22, belt: 2.24, wheelR: [0.24, 0.26], pedals: ['brake', 'throttle'], hands: ['boom_grip'] },
    // John Deere S700 cab (est. from photos, no sheet): seat on the centre line, 15 in wheel on a tilting pedestal,
    // two brake pedals right of the column, the CommandPro lever at the front of the right armrest
    'combine.glb': { floor: 2.3, cushion: 2.75, roof: 3.85, cabX: [1.5, 3.1], halfW: 0.85, belt: 2.95, wheelR: [0.18, 0.2], pedals: ['brake_L', 'brake_R'], hands: ['hydro_grip'] },
    // Freightliner M2 106 day cab (est. from the driver's manual pictures): 18 in wheel, suspended brake, floor-hinged
    // throttle, the box-hoist lever right of the driver's seat
    'graintruck.glb': { floor: 1.25, cushion: 1.75, roof: 2.85, cabX: [1.45, 2.95], halfW: 1.12, belt: 1.95, wheelR: [0.22, 0.24], pedals: ['brake', 'throttle'], hands: ['hoist_grip'] },
    // John Deere 9R CommandView III (est. from photos): seat on the centre line, 15 in wheel on a tilting pedestal,
    // clutch left of the column, brake and foot throttle right of it, the transmission lever and SCVs on the CommandARM
    'tractor4wd.glb': { floor: 2.1, cushion: 2.55, roof: 3.63, cabX: [-1.3, 0.5], halfW: 0.85, belt: 2.85, wheelR: [0.18, 0.2], pedals: ['clutch', 'brake', 'throttle'], hands: ['shift_grip', 'scv_grip'] },
    // Kubota KX080-4 (est. from the operator's manual pictures): the cab on the house's left, a joystick on each
    // armrest console, two travel levers with pedals in front of the seat, the swing pedal right of them
    'excavator.glb': { floor: 0.93, cushion: 1.28, roof: 2.38, cabX: [-0.48, 0.98], cabZ: -0.63, halfW: 0.49, belt: 1.47, hFloor: [0.4, 0.55], pedalX: [0.55, 0.85],
      pedals: ['travel_L', 'travel_R', 'swing'], hands: ['joy_L_grip', 'joy_R_grip', 'travel_L_grip', 'travel_R_grip', 'blade_grip', 'lock_grip'] },
    // Cat CS34 (est. from pictures): 15 in wheel on a narrow pedestal, the propel lever on the right armrest, no pedals
    'roller.glb': { floor: 0.95, cushion: 2.19 / U, roof: 2.42, cabX: [-0.62, 0.55], halfW: 0.7, belt: 1.61, hFloor: [0.45, 0.6], wheelR: [0.18, 0.2], pedals: [], hands: ['propel_grip'] },
    // Cat CB2.7 (est. from pictures): open platform under a ROPS canopy, 15 in wheel on a pedestal, propel lever on the
    // right armrest, no pedals; the belt here is the side rails' top
    // Toyota 8FBE (est. from pictures; seat about 1.0 m, guard 2.05-2.1 m like a Linde E20 sheet): 13 in wheel with a
    // spinner on a steep column, hydraulic levers on the cowl's right, brake and accelerator pedals close in front
    'forklift.glb': { floor: 0.565, cushion: 1.0, roof: 2.053, cabX: [-0.7, 0.42], halfW: 0.47, belt: 1.153, pedalX: [0.5, 0.8], wheelR: [0.15, 0.17], pedals: ['brake', 'throttle'],
      hands: ['lift_grip', 'tilt_grip', 'sideshift_grip', 'direction_grip', 'parkbrake_grip'] },
    // 1995 Toyota regular cab (est. from pictures): bench seat at PICKUP_DIM.cushion, 15 in wheel, clutch, brake and
    // accelerator, a floor gear lever, the parking-brake handle under the dash; a car's hips sit low over its floor
    'pickup.glb': { floor: 0.41, cushion: 0.55, roof: 1.58, cabX: [-0.3, 1.0], cabZ: -0.5 / U, halfW: 0.845, belt: 1.0, hFloor: [0.2, 0.3], pedalX: [0.6, 0.85], wheelR: [0.18, 0.2],
      pedals: ['clutch', 'brake', 'throttle'], hands: ['shift_grip', 'parkbrake_grip'] },
    // Robinson R22 (est. from pictures, POH): the pilot on the right, T-bar cyclic, collective with the twist-grip
    // throttle between the seats, two anti-torque pedals; no wheel
    'helicopter.glb': { floor: 0.69, cushion: 0.85, roof: 2.08, cabX: [-0.6, 1.2], cabZ: 0.28, halfW: 0.62, belt: 1.05, hFloor: [0.2, 0.35], pedals: ['L', 'R'], hands: ['cyclic_grip', 'collective_grip'] },
    // John Deere 6R (est. from pictures): air seat on the rear axle, CommandARM on the right (transmission lever, hand
    // throttle, hitch dial), reverser stalk left of the column, clutch, two brake pedals, a floor-hinged foot throttle;
    // the wheel is the drawn model's steeringWheel node (it turns there), not a ctl_
    'tractor.glb': { floor: 1.5, cushion: 1.93, roof: 2.89, cabX: [-1.43, 0.13], halfW: 0.7, belt: 1.98, hFloor: [0.45, 0.6], wheelR: [0.18, 0.2], wheelNode: 'steeringWheel',
      pedals: ['clutch', 'brake_L', 'brake_R', 'throttle'], hands: ['reverser_grip', 'transmission_grip', 'handthrottle_grip', 'hitch_grip'] },
    // Kitfox (est. from pictures): centre stick, two rudder pedals, throttle lever left of the seat; a light airplane's
    // hips sit low over its floor tubes. Its controls are inside their build pieces' nodes (vglbApplyStaged)
    // (Kitfox Series 7 size: the cushion 0.487 m, the floor tubes 0.337 m, the cabin top 1.55 m, the windows' sill 0.81 m)
    'ultralight.glb': { floor: 0.337, cushion: 0.487, roof: 1.55, cabX: [-0.55, 0.8], halfW: 0.36, belt: 0.81, hFloor: [0.15, 0.35], pedalX: [0.85, 1.1],
      pedals: ['L', 'R'], hands: ['stick_grip', 'throttle_grip'] },
    // Ski-Doo MXZ (est. from pictures): handlebar with the thumb throttle on the right, brake lever on the left, feet on
    // the running boards; an open seat (no roof: the cab checks use generous bounds)
    'snowmobile.glb': { floor: 0.3125, cushion: 0.69, roof: 3, cabX: [-1.5, 1.5], halfW: 0.6, belt: 0.9, hFloor: [0.4, 0.55], pedals: [], hands: ['grip_L', 'grip_R', 'throttle', 'brake'] },
    // Cat AP555 (est. from pictures): the left seat's console with a 14 in. wheel, propel and screed levers, throttle
    // dial; no pedals
    'paver.glb': { floor: 1.55, cushion: 2.0, roof: 3.1, cabX: [-1.95, -0.75], cabZ: -0.75, halfW: 1.275, belt: 2.45, hFloor: [0.5, 0.6], wheelR: [0.17, 0.19],
      pedals: [], hands: ['propel_grip', 'screed_grip'] },
    // Cat D6 (est. from pictures): the seat between two armrest consoles, the steering/direction joystick on the left,
    // the blade joystick on the right, decelerator and brake pedals; a dozer's seat sits low over its floor
    'dozer.glb': { floor: 1.5525, cushion: 1.88, roof: 2.99, cabX: [-1.633, -0.184], halfW: 0.805, belt: 1.6, hFloor: [0.4, 0.55],
      pedals: ['decel', 'brake'], hands: ['steer_grip', 'blade_grip'] },
    // Cat 140 lever steer (est. from pictures): 15 in wheel on the steering pedestal, four implement levers each side
    // of it, inching, brake and throttle pedals
    'grader.glb': { floor: 1.5, cushion: 2.0, roof: 3.15, cabX: [-1.55, 0.3], halfW: 0.78, belt: 1.6, wheelR: [0.18, 0.2], pedals: ['inch', 'brake', 'throttle'],
      hands: ['lever_L1_grip', 'lever_L2_grip', 'lever_L3_grip', 'lever_L4_grip', 'lever_R1_grip', 'lever_R2_grip', 'lever_R3_grip', 'lever_R4_grip'] },
    // the dump truck's Mack Granite cab; the drum control lever by his right hand
    'mixer.glb': { floor: 1.32, cushion: 1.83, roof: 2.9, cabX: [0.62, 2.08], halfW: 1.15, belt: 1.98, wheelR: [0.24, 0.26], pedals: ['brake', 'throttle'], hands: ['drum_grip'] },
    'tandemroller.glb': { floor: 1.23, cushion: 2.61 / U, roof: 2.72, cabX: [-0.25, 0.85], halfW: 0.55, belt: 1.665, hFloor: [0.45, 0.6], wheelR: [0.18, 0.2], pedals: [], hands: ['propel_grip'] }
  };
  for (const [file, C] of Object.entries(CABS)) {
    it(`${file}: the cab interior has its controls and anchors where the real ones are`, () => {
      const { json } = readGlb(path.join(DIR, file));
      const sc = sceneOf(json);
      const at = n => { assert.ok(sc.byName[n], `node ${n}`); const m = sc.byName[n].m; return [m[12], m[13], m[14]]; };
      const H = at('mark_hpoint'), E = at('mark_eye'), cz = C.cabZ || 0, hf = C.hFloor || [0.5, 0.66], px = C.pedalX || [0.75, 1.0];
      // the H-point: about 0.1 m over the cushion, 0.5-0.65 m over the floor (SAE J1100 class 8: about 0.5-0.6;
      // an excavator's seat sits lower behind its consoles)
      assert.ok(Math.abs(H[1] - C.cushion - 0.1) < 0.03, `H-point ${(H[1] - C.cushion).toFixed(2)} m over the cushion`);
      assert.ok(H[1] - C.floor > hf[0] && H[1] - C.floor < hf[1], `H-point ${(H[1] - C.floor).toFixed(2)} m over the floor`);
      // the eyes: about 0.72 m over the H-point (adult Kelo seated), inside the cab, under the roof, over the dash
      assert.ok(Math.abs(E[1] - H[1] - 0.72) < 0.03, 'eyes 0.72 m over the H-point');
      assert.ok(E[0] > C.cabX[0] && E[0] < C.cabX[1] && Math.abs(E[2] - cz) < C.halfW - 0.2, 'eyes inside the cab');
      assert.ok(E[1] < C.roof - 0.12 && E[1] > C.belt + 0.3, `eyes ${E[1].toFixed(2)} m: under the roof, over the beltline`);
      if (C.wheelR) {
        const W = at(C.wheelNode || 'ctl_steering');
        // the wheel: 0.35-0.55 m ahead of and 0.3-0.5 m over the H-point, in line with the seat, rim 18-20 in across
        assert.ok(W[0] - H[0] > 0.35 && W[0] - H[0] < 0.55, `wheel ${(W[0] - H[0]).toFixed(2)} m ahead of the H-point`);
        assert.ok(W[1] - H[1] > 0.3 && W[1] - H[1] < 0.5, `wheel ${(W[1] - H[1]).toFixed(2)} m over the H-point`);
        assert.ok(Math.abs(W[2] - H[2]) < 0.02, 'wheel in line with the seat');
        const gl = at('mark_grip_L'), gr = at('mark_grip_R');
        [gl, gr].forEach(g => { const r = Math.hypot(g[0] - W[0], g[1] - W[1], g[2] - W[2]); assert.ok(r >= C.wheelR[0] && r <= C.wheelR[1], `grip on the rim (r ${r.toFixed(3)})`); });
        assert.ok(gl[2] < W[2] && gr[2] > W[2] && gl[1] > W[1] && gr[1] > W[1], 'grips at ten and two');
        // reach: hands within an adult's seated reach (about 0.75 m from the shoulder, 0.55 m over the H-point)
        [gl, gr].forEach(g => assert.ok(Math.hypot(g[0] - H[0], g[1] - H[1] - 0.55, g[2] - H[2]) < 0.75, 'grip within reach'));
        // the rim's lowest point clears the knees (about 0.5 m ahead of the H-point, 0.12 m over it)
        // (the rim's plane: a ctl_steering turns about its x, the steeringWheel node about its z)
        const m = sc.byName[C.wheelNode || 'ctl_steering'].m, drop = C.wheelNode ? Math.hypot(m[1], m[5]) : Math.abs(m[5]);
        const lowY = W[1] - drop * C.wheelR[1];
        assert.ok(lowY > H[1] + 0.12 + 0.08, `rim bottom ${lowY.toFixed(2)} m clears the knees`);
      }
      // the pedals: 0.75-1.0 m ahead of the H-point (an excavator's travel pedals closer), near the floor, in front
      C.pedals.forEach(n => {
        const P = at('mark_pedal_' + n);
        assert.ok(P[0] - H[0] > px[0] && P[0] - H[0] < px[1], `${n} pedal ${(P[0] - H[0]).toFixed(2)} m ahead`);
        assert.ok(P[1] - C.floor > 0.02 && P[1] - C.floor < 0.25, `${n} pedal ${(P[1] - C.floor).toFixed(2)} m over the floor`);
        assert.ok(Math.abs(P[2] - H[2]) < 0.25, `${n} pedal in front of the seat`);
      });
      // other hand controls (levers, joysticks): within reach, ahead of the backrest, over the cushion
      (C.hands || []).forEach(n => {
        const G = at('mark_' + n);
        assert.ok(Math.hypot(G[0] - H[0], G[1] - H[1] - 0.55, G[2] - H[2]) < 0.75, `${n} within reach`);
        assert.ok(G[0] > H[0] - 0.05 && G[1] > C.cushion, `${n} ahead of the backrest, over the cushion`);
      });
    });
  }

  // Jeremiah, 2026-12-15: with no grip marks his hands had nothing to hold in the dozer (a hand dropped 15.6 cm in one
  // frame as he sat down: kelo-cab test, fix/std-blender-kelo 0f4db31). js/kelo-cab.js holds mark_grip_L/R.
  it('dozer.glb: his hands hold the joysticks (mark_grip_L on the steering joystick, mark_grip_R on the blade joystick)', () => {
    const { json } = readGlb(path.join(DIR, 'dozer.glb'));
    const sc = sceneOf(json), N = json.nodes;
    const at = n => { assert.ok(sc.byName[n], `node ${n}`); const m = sc.byName[n].m; return [m[12], m[13], m[14]]; };
    const parent = n => { const i = N.findIndex(x => x.name === n); const p = N.find(x => (x.children || []).includes(i)); return p && p.name; };
    assert.equal(parent('mark_grip_L'), 'ctl_steer', 'grip_L rides on the steering joystick');
    assert.equal(parent('mark_grip_R'), 'ctl_blade', 'grip_R rides on the blade joystick');
    const H = at('mark_hpoint');
    [['L', 'steer', -1], ['R', 'blade', 1]].forEach(([n, j, s]) => {
      const g = at('mark_grip_' + n), knob = at(`mark_${j}_grip`);
      assert.ok(Math.hypot(g[0] - knob[0], g[1] - knob[1], g[2] - knob[2]) < 0.005, `grip_${n} on the ${j} joystick's knob`);
      assert.ok(s * (g[2] - H[2]) > 0.2, `grip_${n} on his ${n === 'L' ? 'left' : 'right'} (z ${g[2].toFixed(2)})`);
      // within his arm's real reach (shoulders as in the boats' test: 0.485 m over the H-point, 0.01-0.18 m ahead, 0.21 m out)
      [0.01, 0.18].forEach(ax => { const r = Math.hypot(g[0] - H[0] - ax, g[1] - H[1] - 0.485, g[2] - H[2] - s * 0.21); assert.ok(r < 0.684, `grip_${n} ${r.toFixed(3)} m from his shoulder`); });
    });
  });

  it('bike.glb is a Trek FX 2 Disc M, with its handlebar, brake levers, cranks and pedals where the rider reaches them', () => {
    const { json } = readGlb(path.join(DIR, 'bike.glb'));
    const sc = sceneOf(json);
    const at = n => { assert.ok(sc.byName[n], `node ${n}`); const m = sc.byName[n].m; return [m[12], m[13], m[14]]; };
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    // the frame (Trek's chart): bottom bracket 281 mm up, chainstay 450 mm, stack 557 mm and reach 397 mm to the head
    // tube's top (the handlebar's pivot), 170 mm cranks
    const BB = at('ctl_cranks'), HT = at('ctl_handlebar'), RW = at('wheel_R'), FW = at('wheel_F');
    assert.ok(Math.abs(BB[1] - 0.281) < 0.005, `bottom bracket ${BB[1].toFixed(3)} m up`);
    assert.ok(Math.abs(d(BB, RW) - 0.45) < 0.005, `chainstay ${d(BB, RW).toFixed(3)} m`);
    assert.ok(Math.abs(HT[1] - BB[1] - 0.557) < 0.005 && Math.abs(HT[0] - BB[0] - 0.397) < 0.005, 'stack 557 mm, reach 397 mm');
    assert.ok(Math.abs(FW[0] - RW[0] - 1.06) < 0.01, 'wheelbase 1.06 m');
    const PR = at('mark_pedal_R'), PL = at('mark_pedal_L');
    assert.ok(Math.abs(Math.hypot(PR[0] - BB[0], PR[1] - 0.011 - BB[1]) - 0.17) < 0.003, '170 mm cranks');
    assert.ok(Math.abs(PR[2] + PL[2]) < 0.01 && PR[2] > 0.1, 'a pedal each side');
    // the rider is Kelo: from his hip joints (the H-point, a thigh's half thickness over the saddle) his legs, 0.556 m to the ankle,
    // reach the pedal that is down, the ball of his foot on it (at a size M's saddle his feet hung 24 cm over it); the grips
    // within his arms' reach (0.46 m to the palm; his shoulders 0.3875 m over his hips, leaning 0.4 rad over the bars, 0.206 m either side)
    const H = at('mark_hpoint'), ankle = [PR[0] - 0.03, PR[1] + 0.113];
    assert.ok(Math.abs(H[1] - 0.0625 - 0.745) < 0.003, `saddle ${(H[1] - 0.0625).toFixed(3)} m up`);
    const leg = Math.hypot(H[0] - ankle[0], H[1] - ankle[1], PR[2] - 0.075);
    assert.ok(leg < 0.565, `${leg.toFixed(3)} m from his hip joint to his ankle on the low pedal`);
    ['mark_grip_L', 'mark_grip_R'].forEach(n => {
      const G = at(n), lean = 0.4;
      const r = Math.hypot(G[0] - H[0] - 0.3875 * Math.sin(lean), G[1] - H[1] - 0.3875 * Math.cos(lean), G[2] - H[2] - Math.sign(G[2]) * 0.206);
      assert.ok(r < 0.465 && r > 0.3, `${n} ${r.toFixed(3)} m from the shoulder`);
    });
    assert.ok(at('mark_grip_L')[2] < 0 && at('mark_grip_R')[2] > 0, 'left grip on the left');
    // the drawn bike (js/gearmodels.js BIKE_GEO) has the same frame
    const src = fs.readFileSync(path.join(ROOT, 'js/gearmodels.js'), 'utf8');
    assert.match(src, /const BIKE_R = 0\.346 \* 1\.6;/);
    assert.match(src, /0\.45 \* 0\.45 - 0\.065 \* 0\.065/);
  });

  // Climbing in (Kelo machine, 2026-12-15: on the dump truck his arm missed the grab handle by 18 cm from the steps):
  // every grab handle is within adult Kelo's reach (fix/std-blender-kelo js/kelo-body.js: shoulders 1.43 m over his
  // soles and 0.21 m either side, arm (0.56 + 0.52 + 0.055) x 0.965 / 1.6 = 0.685 m) from a step he stands on, 0.0625 m
  // out from the step's mark (js/kelo-cab.js keloCabStepRoot). A static check; the climb itself is that branch's
  // tests/kelo-cab.test.js ("grab past reach", 0.0 cm on all 12 cabs with these files, 2026-12-15).
  for (const file of fs.readdirSync(DIR).filter(f => f.endsWith('.glb'))) {
    const sc = sceneOf(readGlb(path.join(DIR, file)).json);
    const at = n => sc.byName[n] ? sc.byName[n].m.slice(12, 15) : null;
    const grab = at('mark_grab_L') || at('mark_grab_R') || at('mark_grab_1');
    if (!grab) continue;
    const steps = []; for (let i = 1; at('mark_step_' + i); i++) steps.push(at('mark_step_' + i));
    if (!steps.length) continue;
    it(`${file}: the grab handle is in adult Kelo's reach from a step`, () => {
      const hp = at('mark_hpoint') || at('mark_stand');
      const side = steps[0][2] > hp[2] ? 1 : -1;
      const best = Math.min(...steps.map(st => Math.min(...[-1, 1].map(k =>
        Math.hypot(grab[0] - st[0] - k * 0.2125, grab[1] - st[1] - 1.43, grab[2] - st[2] - side * 0.0625)))));
      assert.ok(best < 0.685, `the handle ${((best - 0.685) * 100).toFixed(0)} cm past his reach`);
    });
  }
  it('dumptruck.glb: the grab handle runs up to 2.5 m and he holds it at 2.3 m from the top step (drawn the same)', () => {
    const sc = sceneOf(readGlb(path.join(DIR, 'dumptruck.glb')).json);
    assert.ok(Math.abs(sc.byName.mark_grab_L.m[13] - 2.3) < 0.01);
    const src = fs.readFileSync(path.join(ROOT, 'js/heavymodels.js'), 'utf8');
    assert.match(src, /\[x0 \+ 0\.05, 1\.45, s \* \(zw \+ 0\.06\)\], \[x0 \+ 0\.05, 2\.5, s \* \(zw \+ 0\.06\)\]/);
  });

  it('the drawn paver (js/roadworks.js PAVER_DIM) is a Cat AP555 and seats adult Kelo under its canopy', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/roadworks.js'), 'utf8');
    const D = Function('return ' + src.match(/const PAVER_DIM = (\{[\s\S]*?\});/)[1])();
    assert.ok(Math.abs(D.front - D.rear - 5.9) < 0.01, 'paving length 5.9 m (it was 3.6 m)');
    assert.ok(Math.abs(D.roof - 3.2) < 0.01, '3.2 m high');
    assert.ok(Math.abs(2 * D.halfW - 2.55) < 0.01, '2.55 m basic screed (2.59 m transport width)');
    assert.ok(Math.abs(D.hopperY - 0.567) < 0.01, 'truck entry 0.567 m');
    assert.ok(D.cushion + 1.03 < D.roof - 0.1 - 0.05, 'adult Kelo seated fits under the canopy');
    assert.match(src, /miniature\(b, \{ seat: \{ x: D\.seatX \* M, y: D\.cushion \* M - KELO_SIT_OFFSET, z: D\.seatZ \* M \}/);
  });

  it('the drawn helicopter (js/gearmodels.js HELI_DIM) is a Robinson R22 and seats adult Kelo', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/gearmodels.js'), 'utf8');
    const D = Function('return ' + src.match(/const HELI_DIM = (\{[^}]*\})/)[1])();
    assert.ok(Math.abs(D.rotorR * 2 - 7.67) < 0.01, 'main rotor 7.67 m across (EASA TCDS)');
    assert.ok(Math.abs(D.tailR * 2 - 1.07) < 0.01, 'tail rotor 1.07 m across');
    assert.ok(Math.abs(D.rotorR - D.tailX + D.tailR - 8.76) < 0.02, '8.76 m long with the rotors (AOPA)');
    assert.ok(-D.tailX > D.rotorR + D.tailR, 'the tail rotor clears the main rotor disc');
    assert.ok(D.cushion + 1.03 < 2.15 - 0.05, 'adult Kelo fits under the 2.15 m bubble');
  });

  // His head went 18 to 20 cm through the cabin's side: its door was only drawn on (BUG-573)
  it('helicopter.glb: his door is a leaf of its own with an open doorway behind it, and turns clear of the machine', () => {
    const { json } = readGlb(path.join(DIR, 'helicopter.glb')), sc = sceneOf(json), D = sc.byName.door, box = subtreeBox(json, D.index, D.m);
    assert.ok(Math.abs(box.size[0] - 0.89) < 0.03 && box.lo[1] < 0.72 && box.hi[1] > 2.0, `the leaf ${box.size.map(v => v.toFixed(2)).join(' x ')} m, from ${box.lo[1].toFixed(2)} to ${box.hi[1].toFixed(2)} m up`);
    assert.ok(box.lo[2] > 0.2, 'on his side, the right');
  });

  it('balloon.glb: the basket is an Aristocrat 77/84; the blast valve, the vent line and the way in are within reach', () => {
    const { json } = readGlb(path.join(DIR, 'balloon.glb'));
    const sc = sceneOf(json);
    const at = n => { assert.ok(sc.byName[n], `node ${n}`); const m = sc.byName[n].m; return [m[12], m[13], m[14]]; };
    // the basket's box: 1.37 x 0.97 m, 1.195 m high
    const b = sc.byName.body_wicker;   // (the woven walls: the only wicker-coloured mesh)
    assert.ok(b, 'basket node');
    const bb = subtreeBox(json, b.index, b.m);
    assert.ok(Math.abs(bb.size[0] - 1.37) < 0.02 && Math.abs(bb.size[2] - 0.97) < 0.02 && Math.abs(bb.size[1] - 1.195) < 0.02,
      `basket ${bb.size.map(v => v.toFixed(2)).join(' x ')} m`);
    // standing adult Kelo (1.62 m eyes, shoulders 1.45 m, arm 0.75 m): the blast valve grip overhead within reach, the
    // vent line's grip at chest height, both inside the basket's outline
    const S = at('mark_stand'), E = at('mark_eye');
    assert.ok(Math.abs(E[1] - S[1] - 1.62) < 0.01, 'eyes 1.62 m over the floor');
    const sh = [S[0], S[1] + 1.45, S[2]];
    const reach = (g, side) => Math.hypot(g[0] - sh[0], g[1] - sh[1], g[2] - sh[2] - side * 0.19);
    const B = at('mark_blast_grip'), V = at('mark_vent_grip');
    assert.ok(reach(B, Math.sign(B[2])) < 0.75, `blast valve grip ${reach(B, Math.sign(B[2])).toFixed(2)} m from the shoulder`);
    assert.ok(B[1] - S[1] > 0.95 && B[1] - S[1] < 1.3, `the blast valve's long pull ends where his hand is (his shoulders are 1.0 m over the floor): ${B[1] - S[1]}`);
    assert.ok(reach(V, Math.sign(V[2])) < 0.75 && V[1] - S[1] > 1.0 && V[1] - S[1] < 1.6, 'vent line grip at chest height, in reach');
    [B, V].forEach(g => assert.ok(Math.abs(g[0]) < 0.685 && Math.abs(g[2]) < 0.485, 'inside the basket'));
    // climbing in: from the toe hole, the rope handle on the rim within the arm's reach (shoulder 1.45 m over the step,
    // standing 0.25 m out from the wall)
    const T = at('mark_step_1'), G = at('mark_grab_1');
    const climb = Math.hypot(G[0] - T[0], G[1] - (T[1] + 1.45), G[2] - (T[2] + 0.25 * Math.sign(T[2])));
    assert.ok(climb < 0.75, `rope handle ${climb.toFixed(2)} m from the climber's shoulder`);
  });

  it('the drawn balloon (js/gearmodels.js BALLOON_DIM) is a Cameron O-77', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/gearmodels.js'), 'utf8');
    const D = Function('return ' + src.match(/const BALLOON_DIM = (\{[\s\S]*?\] \});/)[1])();
    const P = D.profile;
    assert.ok(Math.abs(D.mouthY + P[P.length - 1][1] - 24.4) < 0.05, 'crown 24.4 m up (80 ft)');
    assert.ok(Math.abs(2 * Math.max(...P.map(p => p[0])) - 16.8) < 0.05, '16.8 m across (55 ft)');
    // the envelope's volume (a lathe of the profile) is that of a 77,000 cu ft envelope, about 2,195 m³ (within 25 %)
    let vol = 0;
    for (let i = 1; i < P.length; i++) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; vol += Math.PI * (y1 - y0) * (r0 * r0 + r0 * r1 + r1 * r1) / 3; }
    assert.ok(vol > 2195 * 0.75 && vol < 2195 * 1.25, `envelope ${Math.round(vol)} m³`);
    assert.ok(D.wall >= 1.0, 'basket walls about chest high');
    // Cameron's Aristocrat 77/84 basket: 1.37 x 0.97 m, 1.195 m high (it was 1.4 m square, 1.1 m high)
    assert.deepEqual([D.basket, D.basketW, D.wall], [1.37, 0.97, 1.195]);
  });

  // column-major 4x4 product (three.js matrix elements)
  const mul4 = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  it('the ultralight has one node per drawn build piece, in build order, at the real size', () => {
    const full = path.join(DIR, 'ultralight.glb');
    const { json, size } = readGlb(full);
    assert.ok(size < 560 * 1024, `${Math.round(size / 1024)} KB`);
    const sc = sceneOf(json);
    const dump = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/blender/vehicles/ultralight_parts.json'), 'utf8'));
    for (const [sub, list] of Object.entries(dump.parts)) {
      for (let i = 0; i < list.length; i++) assert.ok(sc.byName[`${sub}_${i}`], `node ${sub}_${i}`);
      assert.ok(!sc.byName[`${sub}_${list.length}`], `no extra ${sub} node`);
    }
    // a real Kitfox Series 7 (kitfoxaircraft.com): 9.75 m span (9.87 with the tip lights), 5.99 m long, 1.73 m high
    // (on its tailwheel; parked with the propeller level); it was 6.63 m long and 2.03 m high
    const [len, height, width] = sc.size;
    assert.ok(width > 9.7 && width < 9.95, `span ${width.toFixed(2)} m`);
    assert.ok(Math.abs(height - 1.73) < 0.02, `height ${height.toFixed(2)} m (Kitfox 1.73 m)`);
    assert.ok(Math.abs(len - 5.99) < 0.03, `length ${len.toFixed(2)} m (Kitfox 5.99 m)`);
    // the same pieces in the same build order as before the resize, so a half-built plane in an old save shows the
    // same progress (applyBuildProgress shows ceil(fraction x count) pieces of each sub-assembly)
    assert.deepEqual(Object.fromEntries(Object.entries(dump.parts).map(([k, v]) => [k, v.length])),
      { fuselage: 69, gear: 10, tail: 29, wings: 62, controls: 10, covering: 14, engine: 11, fuel: 5, instruments: 6, electrical: 5 });
    // adult Kelo seated (1.03 m over the cushion) clears everything over the seat: the cabin's top tubes and the wing
    const m4 = (e, v) => [0, 1, 2].map(k => e[k] * v[0] + e[4 + k] * v[1] + e[8 + k] * v[2] + e[12 + k]);
    let over = Infinity;
    const scan = (p, parent) => {
      const e = parent ? mul4(parent, p.matrix) : p.matrix;
      if (p.kind === 'mesh') {
        const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < p.pos.length; i += 3) { const w = m4(e, [p.pos[i], p.pos[i + 1], p.pos[i + 2]]); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], w[k]); hi[k] = Math.max(hi[k], w[k]); } }
        if (lo[1] > dump.seat.y + 0.3 && lo[0] < dump.seat.x + 0.25 && hi[0] > dump.seat.x - 0.25 && lo[2] < 0.15 && hi[2] > -0.15 && hi[1] - lo[1] < 1) over = Math.min(over, lo[1]);
      }
      p.children.forEach(c => scan(c, e));
    };
    Object.values(dump.parts).forEach(list => list.forEach(p => scan(p, null)));
    assert.ok(Number.isFinite(over) && dump.seat.y + 1.03 < over - 0.02, `head room: ${(over - dump.seat.y).toFixed(3)} m over the cushion`);
    // the propeller (68 in.) clears the ground when a blade points down
    const prop = dump.parts.engine[dump.propIndex];
    assert.ok(prop.matrix[13] - 0.88 > 0.1, `propeller tip ${(prop.matrix[13] - 0.88).toFixed(2)} m over the ground`);
    // pieces the build repaints keep the drawn material (the 'drawn' placeholder)
    assert.ok(json.materials.some(m => m.name === 'drawn'), 'a drawn material for repainted pieces');
    const src = fs.readFileSync(path.join(ROOT, 'js/vehicleglb.js'), 'utf8');
    assert.match(src, /vglbRequestStaged\(ulBuild\.apply\(this, arguments\), 'ultralight\.glb'\)/);
  });

  it('the rowboat is a real 12 ft rowboat (js/gearmodels.js ROWBOAT_SCALE)', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/gearmodels.js'), 'utf8');
    const k = Function('return ' + src.match(/const ROWBOAT_SCALE = ([^;]*);/)[1])();
    const m = src.match(/function rowboatModel\(\) \{\s*const len = ([\d.]+), beam = ([\d.]+), depth = ([\d.]+)/);
    const [len, beam, depth] = m.slice(1).map(Number).map(v => v * k / U);
    assert.ok(Math.abs(len - 3.68) < 0.02, `length ${len.toFixed(2)} m (Lowe V1260: 3.68 m)`);
    assert.ok(Math.abs(beam - 1.52) <= 1.52 * 0.05, `beam ${beam.toFixed(2)} m (Lowe V1260: 60 in., 1.52 m)`);
    assert.ok(depth > 0.5 && depth < 0.7, `depth ${depth.toFixed(2)} m`);
    // he rows facing the stern (Jeremiah, 2026-12-15: "Face the back like a real rower"): the oarlocks 13 in (0.33 m)
    // aft of the rowing thwart's aft edge (Small Craft Advisor, 'Fixed Seat Rowing Geometry'; builders 12-14 in), and
    // the grips (gripOffset from the oarlock) in front of his chest, between him and the oarlocks, 0.2 m from the middle
    const lockX = Number(src.match(/const ROWBOAT_LOCK_X = (-?[\d.]+);/)[1]);
    const seatX = Number(src.match(/\{ seat: \{ x: (-?[\d.]+) \* k/)[1]);
    assert.ok(src.includes('at(group(), lockX,'), 'the oars hang on the oarlocks');
    const aft = (seatX - 0.16 - lockX) * k / U;
    assert.ok(aft > 0.30 && aft < 0.36, `oarlocks ${aft.toFixed(3)} m aft of the rowing thwart's aft edge`);
    const O = Function('return ' + src.match(/const ROWBOAT_OAR = ([^;]*);/)[1])();
    const lockZ = Number(src.match(/const ROWBOAT_LOCK_Z = ([\d.]+);/)[1]);
    const gz = (lockZ + O.grip[2]) * k / U, ahead = (seatX - lockX - O.grip[0]) * k / U;
    assert.ok(Math.abs(gz - 0.2) < 0.005, `grips ${gz.toFixed(3)} m from the middle`);
    assert.ok(ahead > 0.35 && ahead < 0.45, `grips ${ahead.toFixed(3)} m in front of (sternward of) his seat`);
    // the oar: 7.5 ft (2.29 m) from the handle's end to the blade's tip
    const oarLen = (O.inEnd + O.outEnd + 0.625 - 0.05) * k / U;
    assert.ok(Math.abs(oarLen - 2.29) < 0.01, `oar ${oarLen.toFixed(3)} m`);
  });

  it('rowboat.glb: the hull is the drawn one, the grips are the drawn oars\' grips, Kelo sits on the rowing thwart', async () => {
    const THREE = await import('three');
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const buf = fs.readFileSync(path.join(DIR, 'rowboat.glb'));
    const root = await new Promise((ok, no) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', g => ok(g.scene), no));
    root.updateMatrixWorld(true);
    const P = n => root.getObjectByName(n).getWorldPosition(new THREE.Vector3());
    // the hull (the body, without the oars): 3.68 m x 1.52 m (+ the gunwales' round), 0.6 m deep amidships
    const hull = new THREE.Box3().setFromObject(root.getObjectByName('body'));
    const hs = hull.getSize(new THREE.Vector3());
    assert.ok(hs.x > 3.68 && hs.x < 3.76, `hull ${hs.x.toFixed(3)} m long`);
    assert.ok(hs.z > 1.52 && hs.z < 1.63, `hull ${hs.z.toFixed(3)} m across (beam 1.52 m + gunwales)`);
    assert.ok(Math.abs(hull.min.y + 0.32) < 0.01, `keel ${hull.min.y.toFixed(3)} m`);
    // the grips: the drawn oar's userData.gripOffset (ROWBOAT_OAR.grip, z mirrored per side, drawn units) in the oar's frame
    const src = fs.readFileSync(path.join(ROOT, 'js/gearmodels.js'), 'utf8');
    assert.match(src, /oar\.userData\.gripOffset = G\.clone\(\)/);
    const OG = Function('return ' + src.match(/const ROWBOAT_OAR = ([^;]*);/)[1])().grip;
    [['L', 1], ['R', -1]].forEach(([n, s]) => {
      const g = root.getObjectByName('mark_grip_' + n);
      assert.equal(g.parent.name, 'oar' + n, `mark_grip_${n} rides on oar${n}`);
      const d = g.position.distanceTo(new THREE.Vector3(OG[0] * 0.8, OG[1] * 0.8, s * OG[2] * 0.8));
      assert.ok(d < 0.002, `mark_grip_${n} ${d.toFixed(4)} m from the drawn grip`);
      assert.ok(Math.abs(g.getWorldPosition(new THREE.Vector3()).z - s * 0.25 * 0.8) < 0.002, `mark_grip_${n} 0.2 m out at rest`);
      // the blade continues the shaft (its centre on the shaft's line, past the oarlock)
      const blade = new THREE.Box3().setFromObject(root.getObjectByName('oar' + n).children.find(c => /oar_wood/.test(c.name)));
      assert.ok((s > 0 ? blade.max.z : -blade.min.z) > 2.1, 'blade out past the hull');
    });
    // seated on the rowing thwart: the H-point over it, the eyes 0.72 m higher, the feet on the floorboards
    const thwart = new THREE.Box3();
    root.getObjectByName('body').traverse(o => { if (o.isMesh && /thwart/.test(o.name)) thwart.expandByObject(o); });
    const H = P('mark_hpoint'), E = P('mark_eye'), seat = P('seat');
    assert.ok(Math.abs(H.x - seat.x) < 0.01 && Math.abs(H.z) < 0.01, 'H-point over the seat');
    assert.ok(H.y > thwart.max.y + 0.05 && H.y < thwart.max.y + 0.15, `H-point ${(H.y - thwart.max.y).toFixed(2)} m over the thwart`);
    assert.ok(Math.abs(E.y - H.y - 0.72) < 0.01, 'eyes 0.72 m over the H-point');
    // a real rowing thwart (Jeremiah, 2026-12-15; the Kelo machine measured its top 1 cm over the floorboards, so he
    // sat on the floor with his legs out): fixed-seat rowing puts the seat 5.5-8 in (0.14-0.20 m) over the bilge
    // (Angus Rowboats) and the oarlocks 8-11 in (0.20-0.28 m) over the seat (John Welsford)
    const floorTop = 0.13 * 0.8, lock = P('mark_oarlock_L');
    assert.ok(thwart.max.y - floorTop > 0.14 && thwart.max.y - floorTop < 0.20, `thwart ${(thwart.max.y - floorTop).toFixed(3)} m over the floorboards`);
    assert.ok(lock.y - thwart.max.y > 0.20 && lock.y - thwart.max.y < 0.28, `oarlocks ${(lock.y - thwart.max.y).toFixed(3)} m over the thwart`);
    assert.ok(Math.abs(seat.y + 0.3 / U - thwart.max.y) < 0.005, 'the seat node on the thwart\'s top');
    // each thwart spans the hull (its ends within 5 cm of the inside of the hull, never through it)
    root.getObjectByName('body').traverse(o => { if (o.isMesh && /thwart/.test(o.name)) {
      const t = new THREE.Box3().setFromObject(o), c = t.getCenter(new THREE.Vector3());
      const side = new THREE.Raycaster(new THREE.Vector3(c.x, t.min.y + 0.002, 0), new THREE.Vector3(0, 0, 1)).intersectObject(root.getObjectByName('body'), true).filter(h => /hull/.test(h.object.name))[0];
      assert.ok(side && side.point.z - t.max.z > 0 && side.point.z - t.max.z < 0.05, `thwart end ${side ? (side.point.z - t.max.z).toFixed(3) : '?'} m from the hull side`);
    } });
    { const f = P('mark_step_1'); assert.ok(Math.abs(f.y - 0.13 * 0.8) < 0.01 && f.x > H.x && f.x < 0.4 - 0.13, 'mark_step_1 on the floor between the thwarts'); }
    // the dock: boats park 3.2 units apart across their beam (js/vehicles.js DOCK_SLOTS, BOAT_ROT_Y): the hulls clear
    const veh = fs.readFileSync(path.join(ROOT, 'js/vehicles.js'), 'utf8');
    const xs = JSON.parse(veh.match(/const DOCK_SLOTS = (\[[^;]*\]);/)[1]).map(s => s[0]).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] > hs.z * U + 0.3, `dock slots ${(xs[i] - xs[i - 1]).toFixed(1)} u apart, hull ${(hs.z * U).toFixed(2)} u`);
  });

  // Jeremiah, 2026-12-15: "Face the back like a real rower". He sits on the rowing thwart facing the stern, his back to
  // the bow, and the boat goes bow first: the oarlocks aft of him (13 in from the thwart's aft edge, Small Craft Advisor),
  // the grips in front of his chest, his feet against a foot brace toward the stern, every L mark on his left (+z as he
  // faces the stern). On the drive (js/vehicles.js: the sweep turns the left oar from +0.42 to -0.42 about up, blade in
  // the water) the handles come toward his chest and the blades go sternward. (The old layout had him facing the bow:
  // oarlocks 0.65 m in front of him, feet toward the bow, the H-point unturned; every check below failed on it.)
  it('rowboat.glb: Kelo-1 rows facing the stern, as a real rower', async () => {
    const THREE = await import('three');
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const buf = fs.readFileSync(path.join(DIR, 'rowboat.glb'));
    const root = await new Promise((ok, no) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', g => ok(g.scene), no));
    root.updateMatrixWorld(true);
    const P = n => root.getObjectByName(n).getWorldPosition(new THREE.Vector3());
    const yaw = n => new THREE.Euler().setFromQuaternion(root.getObjectByName(n).getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y;
    const H = P('mark_hpoint');
    for (const n of ['mark_hpoint', 'mark_eye']) assert.ok(Math.abs(Math.abs(yaw(n)) - Math.PI) < 1e-3, `${n} faces the stern (yaw ${yaw(n).toFixed(3)})`);
    assert.ok(P('mark_eye').x < H.x, 'his eyes over his hips, a little toward the stern');
    // the rowing thwart (the one aft of the middle)
    const th = new THREE.Box3();
    root.getObjectByName('body').traverse(o => { if (o.isMesh && /thwart/.test(o.name)) { o.geometry.computeBoundingBox(); const p = o.geometry.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.x < 0) th.expandByPoint(v); } } });
    for (const [n, s] of [['L', 1], ['R', -1]]) {
      const lock = P('mark_oarlock_' + n), grip = P('mark_grip_' + n), foot = P('mark_foot_' + n);
      const aft = th.min.x - lock.x;
      assert.ok(aft > 0.30 && aft < 0.36, `oarlock ${n} ${aft.toFixed(3)} m aft of the rowing thwart (13 in = 0.33 m)`);
      assert.ok(grip.x < H.x - 0.35 && grip.x > lock.x, `grip ${n} in front of his chest (${(H.x - grip.x).toFixed(3)} m sternward of his hips), short of the oarlock`);
      assert.ok(s * grip.z > 0.15 && s * grip.z < 0.25, `grip ${n} on his ${n === 'L' ? 'left' : 'right'} (z ${grip.z.toFixed(3)})`);
      assert.ok(foot.x < H.x - 0.5 && s * foot.z > 0.1 && Math.abs(foot.y - 0.13 * 0.8) < 0.01, `foot ${n} on the floor toward the stern, on his ${n === 'L' ? 'left' : 'right'}`);
    }
    // the foot brace just aft of his feet, across the floor
    const brace = new THREE.Box3();
    root.getObjectByName('body').traverse(o => { if (o.isMesh) { const p = o.geometry.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (Math.abs(v.x - (P('mark_foot_L').x - 0.07)) < 0.025 && v.y > 0.105 && v.y < 0.2 && Math.abs(v.z) < 0.26) brace.expandByPoint(v); } } });
    assert.ok(!brace.isEmpty() && brace.max.y - 0.13 * 0.8 > 0.06 && brace.max.z - brace.min.z > 0.45, 'a foot brace across the floor aft of his feet');
    // the stroke: catch (sweep +0.42) to finish (-0.42), as js/vehicles.js turns the left oar
    const oar = root.getObjectByName('oarL'), g = root.getObjectByName('mark_grip_L');
    const tip = new THREE.Box3().setFromObject(oar), tipLocal = oar.worldToLocal(new THREE.Vector3(tip.min.x, 0, tip.max.z));
    const at = th2 => { oar.rotation.set(0, th2, 0); root.updateMatrixWorld(true); return { grip: g.getWorldPosition(new THREE.Vector3()), tip: oar.localToWorld(tipLocal.clone()) }; };
    const catchP = at(0.42), finish = at(-0.42);
    oar.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
    assert.ok(finish.grip.x - catchP.grip.x > 0.3, `on the drive the handle comes ${(finish.grip.x - catchP.grip.x).toFixed(3)} m toward his chest (the bow)`);
    assert.ok(catchP.tip.x - finish.tip.x > 0.8, `and the blade goes ${(catchP.tip.x - finish.tip.x).toFixed(3)} m toward the stern`);
    assert.ok(H.x - finish.grip.x > 0.15, `at the finish the grip is still in front of him (${(H.x - finish.grip.x).toFixed(3)} m)`);
  });

  // Jeremiah, 2026-12-15: the canoe and the kayak are their own real boats (every boat kind drew the rowboat before)
  const BOATS = {
    'canoe.glb': { dim: 'CANOE_DIM', len: 4.775, beam: 0.90, top: 0.34, ref: 'Old Town Discovery 158' },
    'kayak.glb': { dim: 'KAYAK_DIM', len: 3.71, beam: 0.74, top: 0.33, ref: 'Wilderness Systems Pungo 120' }
  };
  for (const [file, B] of Object.entries(BOATS)) {
    it(`${file} is a real-size ${B.ref}: hull, seat, paddle in his hands, anchors where he sits`, async () => {
      const src = fs.readFileSync(path.join(ROOT, 'js/gearmodels.js'), 'utf8');
      const D = Function('return ' + src.match(new RegExp(`const ${B.dim} = (\\{[^}]*\\})`))[1])();
      assert.equal(D.len, B.len, `${B.ref} length`);
      assert.equal(D.beam, B.beam, `${B.ref} beam`);
      const THREE = await import('three');
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const buf = fs.readFileSync(path.join(DIR, file));
      const root = await new Promise((ok, no) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', g => ok(g.scene), no));
      root.updateMatrixWorld(true);
      const P = n => { const o = root.getObjectByName(n); assert.ok(o, n); return o.getWorldPosition(new THREE.Vector3()); };
      // the hull (the body: no paddle): the reference length and beam (+ the gunwales' or coaming's round), keel at D.keel
      const hull = new THREE.Box3().setFromObject(root.getObjectByName('body')), hs = hull.getSize(new THREE.Vector3());
      assert.ok(hs.x >= B.len - 0.005 && hs.x < B.len + 0.045, `hull ${hs.x.toFixed(3)} m long (${B.ref}: ${B.len})`);
      assert.ok(hs.z >= B.beam - 0.005 && hs.z < B.beam + 0.045, `hull ${hs.z.toFixed(3)} m across (${B.ref}: ${B.beam})`);
      assert.ok(Math.abs(hull.min.y - D.keel) < 0.005, `keel ${hull.min.y.toFixed(3)} m`);
      // centre depth (canoe: the gunwale amidships) / deck height (kayak: the deck's crown just forward of the cockpit)
      const mid = new THREE.Box3();
      root.getObjectByName('body').traverse(o => { if (o.isMesh && (file === 'canoe.glb' ? /gunwale/ : /deck_orange/).test(o.name)) mid.expandByObject(o); });
      if (file === 'canoe.glb') {
        // the gunwale tube's lowest point amidships is the sheer (0.34 m), its top at the bow 0.55 m (+ the tube)
        assert.ok(Math.abs(mid.max.y - D.keel - D.bowH - 0.018) < 0.01, `bow height ${(mid.max.y - D.keel).toFixed(3)} m`);
        const raycaster = new THREE.Raycaster(new THREE.Vector3(0, 2, mid.max.z - 0.018), new THREE.Vector3(0, -1, 0));
        const hits = raycaster.intersectObject(root.getObjectByName('body'), true).filter(h => /gunwale/.test(h.object.name));
        assert.ok(hits.length && Math.abs(hits[0].point.y - D.keel - D.depth - 0.018) < 0.01, `centre depth ${hits.length ? (hits[0].point.y - D.keel).toFixed(3) : '?'} m (34 cm)`);
      } else {
        assert.ok(Math.abs(mid.max.y - D.keel - B.top) < 0.01, `deck height ${(mid.max.y - D.keel).toFixed(3)} m (13 in)`);
        // the cockpit: 1.47 x 0.56 m open (no deck over the middle of it)
        const down = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, 2, z), new THREE.Vector3(0, -1, 0)).intersectObject(root.getObjectByName('body'), true).filter(h => /deck/.test(h.object.name)).length;
        assert.equal(down(D.cockX, 0), 0, 'open over the seat');
        assert.equal(down(D.cockX + D.cockLen / 2 - 0.08, 0), 0, 'open at the cockpit front');
        assert.ok(down(D.cockX + D.cockLen / 2 + 0.08, 0) > 0, 'decked ahead of the cockpit');
      }
      // the floor is over the water line and its bob (0.05 units over the origin, +-0.04 units), so the lake does not show inside
      assert.ok(D.floorY > (0.05 + 0.04) / U + 0.005, `floor ${D.floorY} m over the origin`);
      // seated: the H-point 0.1 m over the seat, eyes 0.72 m higher, feet on the floor, the seat node is the drawn seat
      // the cushion: the seat's top under his H-point (the seat material also holds the yoke, handles and backrest)
      const cushion = new THREE.Raycaster(new THREE.Vector3(D.seatX, D.keel + D.seatY + 0.05, 0), new THREE.Vector3(0, -1, 0)).intersectObject(root.getObjectByName('body'), true).filter(h => /seat_(web|pad)/.test(h.object.name))[0];
      assert.ok(cushion && Math.abs(cushion.point.y - D.keel - D.seatY) < 0.005, `cushion ${cushion ? (cushion.point.y - D.keel).toFixed(3) : '?'} m over the keel`);
      const H = P('mark_hpoint'), E = P('mark_eye'), seat = P('seat');
      assert.ok(Math.abs(H.x - D.seatX) < 0.005 && Math.abs(seat.x - D.seatX) < 0.005 && Math.abs(H.z) < 0.005, 'H-point over the seat');
      assert.ok(Math.abs(H.y - (D.keel + D.seatY) - 0.1) < 0.005, `H-point ${(H.y - D.keel - D.seatY).toFixed(2)} m over the cushion`);
      assert.ok(Math.abs(E.y - H.y - 0.72) < 0.005, 'eyes 0.72 m over the H-point');
      ['mark_foot_L', 'mark_foot_R', 'mark_step_1'].forEach(n => {
        const f = P(n), floor = new THREE.Raycaster(new THREE.Vector3(f.x, 2, f.z), new THREE.Vector3(0, -1, 0)).intersectObject(root.getObjectByName('body'), true).filter(h => /floor/.test(h.object.name))[0];
        assert.ok(floor && Math.abs(f.y - floor.point.y) < 0.012, `${n} on the floor (${floor ? (f.y - floor.point.y).toFixed(3) : '?'} m)`);
        assert.ok(f.x > H.x, `${n} in front of him`);
      });
      // the paddle: its grips ride on it, within his reach (0.75 m from the shoulder, 0.55 m over the H-point)
      const paddle = root.getObjectByName('paddle');
      ['L', 'R'].forEach(n => {
        assert.equal(root.getObjectByName('mark_grip_' + n).parent.name, 'paddle', `mark_grip_${n} rides on the paddle`);
        const g = P('mark_grip_' + n);
        assert.ok(Math.hypot(g.x - H.x, g.y - H.y - 0.55, g.z - H.z) < 0.75, `grip ${n} within reach`);
      });
      // sides as every cab (js/kelo-cab.js: anchors named for the driver, who faces +x): his left hand and foot on -z
      // (mirrored, his legs crossed and his hands swapped: measured live with the kelo-cab test, fix/std-blender-kelo 0f4db31)
      assert.ok(P('mark_grip_L').z < P('mark_grip_R').z, `grip_L ${P('mark_grip_L').z.toFixed(2)} left of grip_R ${P('mark_grip_R').z.toFixed(2)}`);
      assert.ok(P('mark_foot_L').z < 0 && P('mark_foot_R').z > 0, `foot_L ${P('mark_foot_L').z.toFixed(2)} on his left, foot_R on his right`);
      // each grip within its own arm's real reach: Kelo seated (adult; measured with the kelo-cab test's pose code on
      // fix/std-blender-kelo 81c482c): shoulders 0.47-0.50 m over the H-point, 0.01-0.18 m ahead of it, 0.20-0.22 m
      // either side; arm (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) x 0.965 = 0.6845 m
      [['L', -1], ['R', 1]].forEach(([n, s]) => [0.01, 0.18].forEach(ax => {
        const g = P('mark_grip_' + n), r = Math.hypot(g.x - H.x - ax, g.y - H.y - 0.485, g.z - s * 0.21);
        assert.ok(r < 0.684, `grip ${n} ${r.toFixed(3)} m from his ${n === 'L' ? 'left' : 'right'} shoulder (arm 0.6845 m)`);
      }));
      const pb = new THREE.Box3().setFromObject(paddle), water = 0.05 / U;
      if (file === 'canoe.glb') {
        // the blade's tip in the water, the shaft outside the gunwale where it crosses it
        assert.ok(pb.min.y < water - 0.3, `blade tip ${(pb.min.y - water).toFixed(2)} m under the water`);
        assert.ok(Math.abs(P('mark_grip_R').distanceTo(new THREE.Vector3(pb.min.x, pb.min.y, pb.min.z)) - D.paddle) < 0.25, 'paddle about 1.45 m (from the T-grip, his right hand)');
        assert.ok(pb.min.z < -hs.z / 2, 'the blade is out past the hull side');
      } else {
        assert.ok(Math.abs(pb.max.z - pb.min.z - D.paddle) < 0.01, `paddle ${(pb.max.z - pb.min.z).toFixed(3)} m (230 cm)`);
        assert.ok(pb.min.y > hull.max.y - 0.2, 'held above the coaming');
      }
    });
  }

  it('assets/LICENSES.md records the vehicle models as original CC0 work', () => {
    const lic = fs.readFileSync(path.join(ROOT, 'assets/LICENSES.md'), 'utf8');
    assert.match(lic, /models\/vehicles\//);
    Object.keys(MODELS).forEach(f => assert.ok(lic.includes(f), `${f} in LICENSES.md`));
  });
});

// The low-loader (tools/blender/vehicles/lowloader.py): the tractor with its cab, and the trailer whose telescopic
// well opens from 9.0 m to 19.0 m on two 5.0 m stages (deck_ext1, deck_ext2) with no gap in the deck, the ramps
// riding on the rear stage. Measured on the file's own nodes, closed and opened out.
describe('lowloader.glb: the tractor, the trailer and its telescopic well', () => {
  const { read, THREE } = require('./machine-attach.js');
  // the flat faces that look up, of one moving part (not of the parts on it), in metres: [{ y, x0, x1, z0, z1 }]
  const tops = (root, name) => {
    const out = [], v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3(); let node = null; root.updateMatrixWorld(true); root.traverse(o => { if (o.name === name) node = o; }); assert.ok(node, name);
    node.children.forEach(o => (o.prims || []).forEach(({ P, I }) => { for (let i = 0; i < I.length; i += 3) { v.forEach((q, k) => q.fromArray(P, I[i + k] * 3).applyMatrix4(o.matrixWorld)); n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0])).normalize(); if (n.y > 0.99) out.push({ y: v[0].y, x0: Math.min(...v.map(q => q.x)), x1: Math.max(...v.map(q => q.x)), z0: Math.min(...v.map(q => q.z)), z1: Math.max(...v.map(q => q.z)) }); } }));
    return out;
  };
  const well = (s1, s2) => {
    const root = read(path.join(DIR, 'lowloader.glb')); root.traverse(o => { if (o.name === 'deck_ext1') o.position.x -= s1; if (o.name === 'deck_ext2') o.position.x -= s2; });
    const spans = ['trailer', 'deck_ext1', 'deck_ext2'].flatMap(p => tops(root, p)).filter(t => t.y > 0.75 && t.y < 0.852 && t.x1 - t.x0 > 0.5 && t.z0 < -0.9 && t.z1 > 0.9).sort((a, b) => b.x1 - a.x1);
    let end = spans[0].x1, gap = 0; spans.forEach(t => { if (t.x1 < end - 1e-3) gap = Math.max(gap, end - t.x1); end = Math.min(end, t.x0); });
    return { len: spans[0].x1 - end, gap, top: Math.max(...spans.map(t => t.y)) };
  };
  it('has the tractor, the trailer, both stages and the ramps on the drawn pivots, the ramps on the rear stage', () => {
    const { json, size } = readGlb(path.join(DIR, 'lowloader.glb')); assert.ok(size < 560 * 1024 && triangles(json) < 20000);
    const sc = sceneOf(json), want = { body: [0, 0, 0], door: [1.95, 0, -1.22], wheel_FL: [3, 0.55, -1.04], wheel_FR: [3, 0.55, 1.04], wheel_R1: [-0.2, 0.55, 0], wheel_R2: [-1.5, 0.55, 0], trailer: [-0.6, 0, 0], deck_ext1: [-7.6, 0, 0], deck_ext2: [-7.6, 0, 0], ramps: [-11.6, 0.85, 0], wheel_T1: [-8.6, 0.4, 0], wheel_T2: [-9.65, 0.4, 0], wheel_T3: [-10.7, 0.4, 0] };
    for (const [n, p] of Object.entries(want)) { const m = sc.byName[n].m, d = Math.hypot(m[12] - p[0], m[13] - p[1], m[14] - p[2]); assert.ok(d < 0.01, `${n} at ${[m[12], m[13], m[14]].map(v => v.toFixed(3))}`); }
    const inside = (a, b) => assert.ok(sc.byName[a].node.children.includes(sc.byName[b].index), `${b} on ${a}`); inside('deck_ext2', 'ramps'); inside('deck_ext1', 'deck_ext2'); inside('trailer', 'deck_ext1'); inside('deck_ext2', 'wheel_T1');
    const r = sc.byName.ramps.node.rotation; assert.ok(Math.abs(2 * Math.atan2(r[2], r[3]) + 1.35) < 1e-3, 'ramps folded up 1.35 rad at rest');
    const m = n => sc.byName[n].m, hp = m('mark_hpoint'), sw = m('ctl_steering'); assert.ok(Math.abs(hp[13] - 2.13) < 0.01 && Math.abs(hp[14] + 0.5) < 0.01, 'he sits 0.10 m over the cushion'); assert.ok(sw[12] - hp[12] > 0.45 && sw[12] - hp[12] < 0.58, 'the wheel within his reach');
  });
  it('the well: 9.0 m closed, 19.0 m opened right out, 14.0 m half way, never a gap in the deck; 0.85 m up', () => {
    const c = well(0, 0), h = well(5, 0), o = well(5, 5);
    assert.ok(Math.abs(c.len - 9.0) < 0.05, 'closed ' + c.len); assert.ok(Math.abs(h.len - 14.0) < 0.05 && h.gap === 0, 'first stage out ' + h.len + ' gap ' + h.gap); assert.ok(Math.abs(o.len - 19.0) < 0.05 && o.gap === 0, 'opened out ' + o.len + ' gap ' + o.gap);
    assert.ok(o.len >= 18.7, 'the Chieftain 2100X (18.7 m) fits'); assert.ok(Math.abs(c.top - 0.85) < 0.01, 'deck top ' + c.top);
  });
  it('folded as far as it goes (60 degrees), the trailer clears the cab and its stacks', () => {
    const root = read(path.join(DIR, 'lowloader.glb')), v = new THREE.Vector3(); for (const s of [-1, 1]) {
      root.traverse(o => { if (o.name === 'trailer') o.rotation.y = s * 1.05; }); root.updateMatrixWorld(true); let x = -9;
      root.traverse(o => { let p = o, on = false; while (p) { if (p.name === 'trailer') on = true; p = p.parent; } if (on) (o.prims || []).forEach(({ P }) => { for (let i = 0; i < P.length; i += 3) { v.fromArray(P, i).applyMatrix4(o.matrixWorld); if (v.y > 1.2 && Math.abs(v.z) < 1.3) x = Math.max(x, v.x); } }); });
      assert.ok(x < 0.28, 'its nearest corner at x ' + x.toFixed(2) + ', the stacks begin at 0.28');
    }
  });
});
