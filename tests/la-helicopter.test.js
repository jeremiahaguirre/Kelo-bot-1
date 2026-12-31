'use strict';
// The penthouse's helicopter (Jeremiah's drawing A-402): the Blender models measured against the sheet and against Kelo, nothing on them
// floating, and its tours over LA flown against the heights of everything that is drawn there.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), js = f => fs.readFileSync(path.join(root, 'js', f), 'utf8');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a.toFixed(3)}, not ${b}`);
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function load(name) {
  const d = fs.readFileSync(path.join(root, 'assets/models/la-helicopter', name + '.glb')), n = d.readUInt32LE(12), J = JSON.parse(d.subarray(20, 20 + n)), B = d.subarray(28 + n), parts = [], at = {};
  const get = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0), k = a.type === 'VEC3' ? 3 : 1, T = { 5126: [4, 'readFloatLE'], 5125: [4, 'readUInt32LE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'] }[a.componentType], out = new Float64Array(a.count * k); for (let j = 0; j < out.length; j++) out[j] = B[T[1]](o + j * T[0]); return out; };
  const walk = (i, M, up) => {
    const q = J.nodes[i], t = q.translation || [0, 0, 0], [x, y, z, w] = q.rotation || [0, 0, 0, 1], s = q.scale || [1, 1, 1];
    const L = [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1], W = mul(M, L), name = q.mesh === undefined ? q.name : up;
    if (q.mesh === undefined) at[q.name] = W.slice(12, 15);
    else J.meshes[q.mesh].primitives.forEach(p => { const P = get(p.attributes.POSITION), Q = new Float64Array(P.length); for (let j = 0; j < P.length; j += 3) for (let k = 0; k < 3; k++) Q[j + k] = W[k] * P[j] + W[4 + k] * P[j + 1] + W[8 + k] * P[j + 2] + W[12 + k]; parts.push({ part: name, mat: J.materials[p.material].name.replace('k:', ''), P: Q, I: get(p.indices), near: J.meshes[q.mesh].extras?.near, drawn: J.meshes[q.mesh].extras?.drawn, hid: J.meshes[q.mesh].extras?.hid }); if (!parts[parts.length - 1].near && J.asset.extras.lod[0] < J.asset.extras.lod[1]) throw new Error(name + ': its two sets of triangles are missing (tools/blender/la-helicopter/lod.mjs)'); });
    (q.children || []).forEach(c => walk(c, W, name));
  };
  J.scenes[0].nodes.forEach(i => walk(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], ''));
  return { parts, at, tris: parts.reduce((s, p) => s + (p.near || p.I.length) / 3, 0), off: parts.reduce((s, p) => s + ((p.drawn || p.I.length) - (p.near || 0)) / 3, 0) };
}
const M = { outside: load('outside'), cabin: load('cabin'), far: load('far') };
const box = (m, ok) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; m.parts.filter(ok).forEach(p => { for (let i = 0; i < p.P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p.P[i]); hi[i % 3] = Math.max(hi[i % 3], p.P[i]); } }); return { lo, hi }; };
const S = new Function(/const LA_HELI = \{[\s\S]*?\n\};/.exec(js('laheli.js'))[0] + ' return LA_HELI;')();

describe('the penthouse\'s helicopter: the sizes on sheet A-402', () => {
  it('15.9 m long, the rotor 15.3 m across with five blades', () => {
    const b = box(M.outside, p => !/blade|rotor|tie|rings/.test(p.part)); near(b.hi[0] - b.lo[0], 15.9, 0.02, 'length'); near(b.hi[0], S.nose, 0.02, 'nose'); near(-b.lo[0], S.tail, 0.02, 'tail');
    let r = 0; M.outside.parts.filter(p => /^blade/.test(p.part)).forEach(p => { for (let i = 0; i < p.P.length; i += 3) r = Math.max(r, Math.hypot(p.P[i], p.P[i + 2])); }); near(r, 7.65, 0.03, 'the rotor\'s radius');
    assert.equal(new Set(M.outside.parts.filter(p => /^blade_/.test(p.part)).map(p => p.part)).size, 5);
  });
  it('its five blades stand evenly round the mast in the game, none upside down (near and far)', () => {
    const THREE = require('three'), src = js('laheli.js'), set = [/if \(\/\^blade_\/\.test\(o\.name\) && !o\.isMesh\) \{ (.*?) \}/.exec(src)[1], /const b = N\['blade_' \+ i\]; (.*?;) H\.blades/.exec(src)[1].replace(/\bb\./g, 'o.')];
    for (const how of set) { const yaw = [], up = []; for (let i = 0; i < 5; i++) { const o = new THREE.Object3D(); o.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2 * Math.PI / 5); new Function('o', how)(o); const x = new THREE.Vector3(1, 0, 0).applyQuaternion(o.quaternion); yaw.push((Math.atan2(-x.z, x.x) * 180 / Math.PI + 360) % 360); up.push(new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion).y); }
      yaw.sort((a, b) => a - b).forEach((v, i) => near(v, i * 72, 0.1, 'blade ' + i)); up.forEach(v => assert.ok(v > 0.99, how)); }
  });
  it('stands on its wheels: the nose\'s two and the four main ones at 0, everything else clear of the deck', () => {
    for (const w of ['wheel_nose', 'wheel_left', 'wheel_right']) near(box(M.outside, p => p.part === w).lo[1], 0, 0.003, w);
    assert.ok(box(M.outside, p => !/wheel|gear|tie|rings/.test(p.part)).lo[1] > 0.3, 'its tie-down rings hang lowest');
  });
  it('the rotor turns clear of everything on the machine and high over his head', () => {
    const disc = box(M.outside, p => /^blade/.test(p.part)).lo[1], near_ = M.outside.parts.concat(M.cabin.parts).filter(p => !/blade|rotor/.test(p.part)); assert.ok(disc > 4.2, `${disc}`);
    let top = 0; near_.forEach(p => { for (let i = 0; i < p.P.length; i += 3) { const r = Math.hypot(p.P[i], p.P[i + 2]); if (r > 1 && r < 7.75) top = Math.max(top, p.P[i + 1]); } }); assert.ok(top < disc - 0.2, `highest under it ${top}`);
  });
  it('the gear folds away: the nose leg back into its bay, the main bogies straight up into the stubs; lids over both', () => {
    const c = M.outside.at.gear_nose, b = M.outside.at.wheel_nose, x = b[0] - c[0], y = b[1] - c[1], a = -S.gear.nose, n = [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)], r = 0.2;
    assert.ok(n[1] - r > 0.62 && n[1] + r < 1.06, `nose wheel ${n[1] - r} to ${n[1] + r} high`); assert.ok(n[0] - r > 6 - 2.37 && n[0] + r < 6 - 1.4, `and inside its bay lengthwise: ${n[0]}`); const w = box(M.outside, p => p.part === 'wheel_nose'); assert.ok(w.hi[2] < 0.19 && w.lo[2] > -0.19, 'and between its walls');
    for (const s of ['left', 'right']) { const W = box(M.outside, p => p.part === 'wheel_' + s && p.mat === 'tyre'); const up = S.gear.main + S.gear.leg; assert.ok(W.lo[1] + up > 0.65 && W.hi[1] + up < 1.02, `${s} bogie ${W.lo[1] + up} to ${W.hi[1] + up}`); const o = Math.max(Math.abs(W.lo[2]), Math.abs(W.hi[2])), i = Math.min(Math.abs(W.lo[2]), Math.abs(W.hi[2])); assert.ok(o < 1.55 && i > 1.06, `${s}: ${i} to ${o}`); assert.ok(W.lo[0] > 6 - 8.36 && W.hi[0] < 6 - 7.36); }
    for (const l of ['lid_nose_left', 'lid_nose_right', 'lid_left_in', 'lid_left_out', 'lid_right_in', 'lid_right_out']) assert.ok(M.outside.at[l], l);
  });
  it('the models stay light: 56,000 triangles outside, 40,000 in the cabin close by; from a few steps off 34,000 and 16,000; 11,000 from afar', () => { assert.ok(M.outside.tris < 56000 && M.cabin.tris < 40000 && M.outside.off < 34000 && M.cabin.off < 16000 && M.far.off < 11000, `${M.outside.tris} ${M.cabin.tris} ${M.outside.off} ${M.cabin.off} ${M.far.off}`); });
  // (the coarser set: each corner of the finer within 8 mm and a little of a coarser triangle, asked of what stands out most: every 40th corner of the skin)
  it('the coarser triangles lie on the finer ones', () => {
    let worst = 0; for (const p of M.outside.parts.filter(p => p.part === 'body' && /lacquer|gold|sapphire/.test(p.mat))) {
      const T = []; for (let i = p.near; i < p.I.length; i += 3) if (!(i >= p.drawn && i < p.drawn + p.hid)) T.push([0, 1, 2].map(k => [0, 1, 2].map(a => p.P[p.I[i + k] * 3 + a])));
      const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const off = q => { let best = 1; for (const [a, b, c] of T) { // (the nearest point of a triangle, Ericson)
        const ab = sub(b, a), ac = sub(c, a), ap = sub(q, a), d1 = dot(ab, ap), d2 = dot(ac, ap), bp = sub(q, b), d3 = dot(ab, bp), d4 = dot(ac, bp), cp = sub(q, c), d5 = dot(ab, cp), d6 = dot(ac, cp), vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4; let v, w;
        if (d1 <= 0 && d2 <= 0) v = w = 0; else if (d3 >= 0 && d4 <= d3) { v = 1; w = 0; } else if (vc <= 0 && d1 >= 0 && d3 <= 0) { v = d1 / (d1 - d3); w = 0; } else if (d6 >= 0 && d5 <= d6) { v = 0; w = 1; } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { v = 0; w = d2 / (d2 - d6); } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6); v = 1 - w; } else { const k = 1 / (va + vb + vc); v = vb * k; w = vc * k; }
        best = Math.min(best, Math.hypot(...ap.map((x, i) => x - ab[i] * v - ac[i] * w))); } return best; };
      for (let i = 0; i < p.near; i += 40) worst = Math.max(worst, off([0, 1, 2].map(a => p.P[p.I[i] * 3 + a])));
    }
    assert.ok(worst < 0.008, `${(worst * 1000).toFixed(1)} mm`);
  });
});

describe('Kelo fits (1.62 m tall, 0.64 m across his arms)', () => {
  it('the door: 1.0 m wide at the sill, high enough to walk in at the edge of the roof', () => { const d = box(M.outside, p => p.part === 'door' && p.mat === 'lacquer'); assert.ok(d.hi[0] - d.lo[0] >= 1.4); assert.ok(d.hi[1] - S.floor > 1.8, `${d.hi[1]}`); near(d.lo[1], S.floor + 0.03, 0.03, 'sill'); });
  it('he stands upright in the aisle, and nothing is in his way from the pad to his chair', () => {
    const all = M.cabin.parts.filter(p => !/belt|door_in/.test(p.part)), way = S.way.slice(-3); let worst = 1e9;
    for (let s = 0; s < way.length - 1; s++) for (let k = 0; k <= 10; k++) { const c = way[s].map((v, i) => v + (way[s + 1][i] - v) * k / 10); all.forEach(p => { for (let i = 0; i < p.P.length; i += 3) { const y = p.P[i + 1] - S.floor; if (y > 0.05 && y < 1.62) worst = Math.min(worst, Math.hypot(p.P[i] - c[0], p.P[i + 2] - c[2])); } }); }
    assert.ok(worst > 0.2, `${worst.toFixed(2)} m from his middle`);
  });
  it('the open door: its outer edge hangs below its crest, high over his head; its two gas struts reach from the frame to it, shut and open', () => {
    const T = S.strut, tip = M.outside.parts.filter(p => p.part === 'door'), at = a => { let top = -9, low = 9, out = 0; tip.forEach(p => { for (let i = 0; i < p.P.length; i += 3) { const y = p.P[i + 1] - T.at[0], z = p.P[i + 2] - T.at[1], Y = T.at[0] + y * Math.cos(a) - z * Math.sin(a), Z = T.at[1] + y * Math.sin(a) + z * Math.cos(a); top = Math.max(top, Y); if (Z < out) out = Z; if (Z < -2.4) low = Math.min(low, Y); } }); return { top, low, out }; }, q = at(S.hinge);
    assert.ok(q.top - q.low > 0.5 && q.low > 2.4 && q.top < 3.4, JSON.stringify(q)); const len = a => Math.hypot(T.at[0] + T.door[0] * Math.cos(a) - T.door[1] * Math.sin(a) - T.on[0], T.at[1] + T.door[0] * Math.sin(a) + T.door[1] * Math.cos(a) - T.on[1]);
    near(-(M.outside.at.rod_1[1] - M.outside.at.strut_1[1]), len(0), 0.002, 'shut'); let most = 0; for (let a = 0; a <= S.hinge; a += 0.05) most = Math.max(most, len(a)); assert.ok(most - 0.60 < 0.62, `the rod stays in its barrel: ${most}`); for (const n of ['strut_1', 'strut_2']) { near(M.outside.at[n][1], T.on[0], 0.001, n); near(M.outside.at[n][2], T.on[1], 0.001, n); assert.ok(Math.abs(M.outside.at[n][0] - S.way[4][0]) > 0.35, n + ' beside his way'); }
  });
  it('the pad\'s floodlights stand where the light is reckoned from, low, under the rotor\'s disc and off his way', () => { const L = new Function(/const LA_HELI_FLOODS = .*;/.exec(js('laheli.js'))[0] + ' return LA_HELI_FLOODS;')(), b = box(M.outside, p => p.mat === 'flood' && p.part === 'rings'); near(b.hi[0], 5.33, 0.06, 'x'); near(b.hi[2], 4.78, 0.02, 'z'); assert.ok(b.hi[1] < 0.2); for (const q of L) for (const w of S.way) assert.ok(Math.hypot(q[0] - w[0], q[2] - w[2]) > 2); });
  it('the treads: four steps of at most 0.26 m', () => { const y = S.way.map(q => q[1]); for (let i = 1; i < y.length; i++) assert.ok(y[i] - y[i - 1] <= 0.26, `${y}`); near(y[y.length - 1], S.floor, 1e-6, 'floor'); });
  it('the front chairs stand clear of the wall behind them, headrests too', () => { const b = box(M.cabin, p => p.part === 'cabin' && p.mat === 'quilt' ), w = 6 - 3.55; let x = -9; M.cabin.parts.filter(p => p.part === 'cabin' && p.mat === 'hide').forEach(p => { for (let i = 0; i < p.P.length; i += 3) if (p.P[i] < 2.6) x = Math.max(x, p.P[i]); }); assert.ok(b && x < w, `${x} against ${w}`); });
  it('his chair is where he sits down: the cushion under him, 0.70 m wide', () => { const c = box(M.cabin, p => p.mat === 'quilt' && p.part === 'cabin'); assert.ok(c.lo[1] < S.floor + S.seat.y + 0.01); const b = M.cabin.at.chair_back; near(b[0], S.seat.x - 0.28, 0.01, 'its back'); near(b[2], S.seat.z, 0.001, 'side'); });
});

describe('the view Inside (js/insidecam.js)', () => {
  const src = js('insidecam.js'), row = src.slice(src.indexOf("    id: 'laheli'") - 1, src.indexOf('\n  }\n];')), make = (laTrip, laHeliRide) => new Function('laTrip', 'laHeliRide', 'indoorTrip', 'return {' + row + '};')(laTrip, laHeliRide, { pos: {} });
  const C = make({ heli: null }, { on: false }), room = new Function(/const LA_HELI_ROOM = .*?;/.exec(js('laheli.js'))[0] + ' return LA_HELI_ROOM;')(), line = () => { const P = C.spot(), out = []; for (const [a, b] of [[P.near, P.at], [P.at, P.far]]) for (let k = 0; k <= 10; k++) out.push(a.map((v, i) => (v + (b[i] - v) * k / 10) / 1.6)); return out; };
  it('the lens stands clear of everything in there, near to far, inside what the culling was worked out for', () => {
    const dist = (q, t) => { let b = 9; for (let u = 0; u <= 6; u++) for (let v = 0; v <= 6 - u; v++) { let s = 0; for (let k = 0; k < 3; k++) s += ((t[0][k] * u + t[1][k] * v + t[2][k] * (6 - u - v)) / 6 - q[k]) ** 2; b = Math.min(b, s); } return Math.sqrt(b); };
    for (const q of line()) {
      for (let i = 0; i < 3; i++) { assert.ok(q[i] > room[0][i] + 0.1 && q[i] < room[1][i] - 0.1, `culling ${q}`); assert.ok(q[i] * 1.6 > C.box[i * 2] && q[i] * 1.6 < C.box[i * 2 + 1], `box ${q}`); }
      let least = 9; for (const m of [M.cabin, M.outside]) for (const p of m.parts) { if (/blade|rotor|tie|rings|gear|wheel/.test(p.part)) continue; for (let i = 0; i < p.near; i += 3) { const t = [0, 1, 2].map(k => [0, 1, 2].map(j => p.P[p.I[i + k] * 3 + j])); if (Math.min(t[0][0], t[1][0], t[2][0]) > q[0] + 0.3 || Math.max(t[0][0], t[1][0], t[2][0]) < q[0] - 0.3) continue; least = Math.min(least, dist(q, t)); } }
      assert.ok(least > 0.2, `${least.toFixed(3)} m at ${q}`);
    }
  });
  it('it is there while he sits in it and only then, and goes out by the door behind him', () => {
    const body = {}, heli = { aboard: true, body }; assert.equal(C.aboard(), null); assert.equal(make({ heli }, { on: false }).aboard(), null); assert.equal(make({ heli: { aboard: false, body } }, { on: true }).aboard(), null); assert.equal(make({ heli }, { on: true }).aboard().frame, body);
    const way = C.out().map(p => p.map(v => v / 1.6)), door = S.way; for (const p of way) assert.ok(p[0] > 0.3 && p[0] < 1.0, `beside the door ${p}`); assert.ok(way[way.length - 1][2] < -2.5); assert.ok(door.length > 3);
  });
});

describe('the cabin in its own light', () => {
  const glb = n => { const d = fs.readFileSync(path.join(root, 'assets/models/la-helicopter', n)), k = d.readUInt32LE(12), J = JSON.parse(d.subarray(20, 20 + k)); return { J, B: d.subarray(28 + k) }; }, { J, B } = glb('cabin.glb'), looks = JSON.parse(/\/\*looks\*\/([\s\S]*?)\/\*end\*\//.exec(js('laheli.js'))[1]);
  it('its cabin finds every place it changes in the shared room shader, once: the round picture turned to its door, no glare', () => {
    const baked = fs.readFileSync(path.join(root, 'js/labaked.js'), 'utf8'), maps = baked.slice(baked.indexOf('const LA_BAKED_MAPS'), baked.indexOf('#endif`', baked.indexOf('const LA_BAKED_MAPS'))), heli = fs.readFileSync(path.join(root, 'js/laheli.js'), 'utf8');
    for (const t of ['#ifdef LB_MATT', 'smoothstep( 0.0, 0.22, lit / max( envMapIntensity, 0.02 ) );', 'r = transformDirectionByInverseViewMatrix( r, viewMatrix );', 'envMapRotation * normalize( r )']) { assert.equal(maps.split(t).length, 2, t); assert.ok(heli.includes(`replace('${t}'`), t); }
    // three looks a direction up at u = atan(z, x) / 2 pi + 0.5; the picture (cabinbake.py) has the door, -z, in its middle and the nose, +x, a quarter to its right
    const turn = heli.match(/normalize\( r \)\.zyx \* vec3\( - 1\.0, 1\.0, 1\.0 \)/); assert.ok(turn);
    const u = ([x, , z]) => { const d = [-z, 0, x]; return Math.atan2(d[2], d[0]) / (2 * Math.PI) + 0.5; }; assert.ok(Math.abs(u([0, 0, -1]) - 0.5) < 1e-9); assert.ok(Math.abs(u([1, 0, 0]) - 0.75) < 1e-9);
  });

  it('its note, its pictures and its scans are there, and every surface is known to the game', () => {
    const note = JSON.parse(J.scenes[0].extras.kelo); for (const k of ['day', 'night', 'round', 'box', 'eye']) assert.ok(note[k], k);
    for (const n of ['day', 'night', 'round-day', 'round-night']) assert.ok(fs.statSync(path.join(root, `assets/models/la-helicopter/cabin-${n}.webp`)).size > 4000, n);
    for (const m of J.materials) { const k = m.name.replace('k:', ''); assert.ok(looks[k] || /^(glow|clear|wine|display|starlight)$/.test(k), k); if (looks[k] && looks[k].scan) for (const e of 'cn') assert.ok(fs.existsSync(path.join(root, `assets/textures/scans/${looks[k].scan}_${e}.webp`)), k); }
  });
  it('no piece runs across the light picture (that wrote black over all the others)', () => {
    let worst = 0; for (const m of J.meshes) { const p = m.primitives[0], k = J.materials[p.material].name; if (/clear|wine|display|starlight|glow/.test(k)) continue; const at = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView]; return { a, o: v.byteOffset + (a.byteOffset || 0) }; }, U = at(p.attributes.TEXCOORD_1), I = at(p.indices), w = I.a.componentType === 5125 ? 4 : 2;
      for (let i = 0; i < m.extras.near; i += 3) { const q = [0, 1, 2].map(j => { const n = w === 4 ? B.readUInt32LE(I.o + (i + j) * 4) : B.readUInt16LE(I.o + (i + j) * 2); return [0, 2].map(e => B.readUInt16LE(U.o + n * 4 + e) / 65535); }); worst = Math.max(worst, ...[0, 1].map(e => Math.min(Math.max(...q.map(c => c[e])) - Math.min(...q.map(c => c[e])), 1))); } }
    assert.ok(worst < 0.36, `${worst.toFixed(2)} of its width`);
  });
});

describe('what is never seen is not drawn (tools/blender/la-helicopter/unseen.mjs)', () => {
  for (const f of ['outside', 'cabin']) it(f + ': its triangles are sorted, and what shows through the glass is a part of what is drawn', () => {
    const b = fs.readFileSync(path.join(__dirname, `../assets/models/la-helicopter/${f}.glb`)), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); assert.ok(J.asset.extras.unseen, 'run unseen.mjs after outside.py or cabin.py');
    let near_ = 0, few = 0; for (const m of J.meshes) { const e = m.extras, all = J.accessors[m.primitives[0].indices].count; assert.ok(e.near <= e.drawn && e.drawn <= all && e.seen <= e.near, m.name); assert.ok(f !== 'cabin' || e.near + e.peek <= e.drawn, m.name); near_ += e.near / 3; few += (f === 'cabin' ? e.peek : e.seen) / 3; }
    assert.ok(few > 0 && few < near_ / 2, `${few} of ${near_}`);
  });
  it('it chooses its own shadows: updateShadowCasters leaves every part of it alone', () => { assert.match(js('laheli.js'), /for \(const r of \[outside, cabin, far\]\).*castLocked = true/); assert.match(js('realism.js'), /if \(o\.userData\.castLocked\) return;/); });
});

describe('nothing on it floats', () => {
  for (const name of ['outside', 'cabin', 'far']) it(name + ': every piece touches the next (within 3 cm)', () => {
    // the cabin hangs in the body, the rings and straps lie on the pad: looked at with what carries them
    const m = name === 'cabin' ? M.cabin.parts.concat(M.outside.parts.filter(p => p.part === 'body')) : M[name].parts.filter(p => !/^(rings|tie_)/.test(p.part)), up = [], find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { up[find(a)] = find(b); }, vox = new Map(), c = 0.02, size = [], where = [];
    for (const p of m) {
      const id = new Map(), v = new Int32Array(p.P.length / 3), base = up.length;
      for (let i = 0; i < v.length; i++) { const k = [0, 1, 2].map(j => Math.round(p.P[i * 3 + j] * 5000)).join(); if (!id.has(k)) { id.set(k, up.length); where.push([p.part, p.mat, p.P[i * 3].toFixed(2), p.P[i * 3 + 1].toFixed(2), p.P[i * 3 + 2].toFixed(2)].join(' ')); up.push(up.length); } v[i] = id.get(k); }
      for (let t = 0; t < p.I.length; t += 3) {
        const q = [p.I[t], p.I[t + 1], p.I[t + 2]]; join(v[q[0]], v[q[1]]); join(v[q[0]], v[q[2]]);
        const [A, B, C] = q.map(i => [p.P[i * 3], p.P[i * 3 + 1], p.P[i * 3 + 2]]), n = Math.min(120, Math.ceil(Math.max(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2]), Math.hypot(C[0] - B[0], C[1] - B[1], C[2] - B[2])) / c));
        for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const k = Math.floor((A[0] + (B[0] - A[0]) * a / n + (C[0] - A[0]) * b / n) / c + 1000) * 4e6 + Math.floor((A[1] + (B[1] - A[1]) * a / n + (C[1] - A[1]) * b / n) / c + 1000) * 2000 + Math.floor((A[2] + (B[2] - A[2]) * a / n + (C[2] - A[2]) * b / n) / c + 1000); const w = vox.get(k); if (w === undefined) vox.set(k, v[q[0]]); else join(w, v[q[0]]); }
      }
      void base;
    }
    for (const [k, w] of vox) for (const s of [1, 1999, 2000, 2001, ...[-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => 4e6 + a * 2000 + b))]) { const o = vox.get(k + s); if (o !== undefined) join(w, o); }
    up.forEach((_, i) => { const r = find(i); size[r] = (size[r] || 0) + 1; }); const most = size.reduce((a, s, i) => (s > (size[a] || 0) ? i : a), 0), loose = [...new Set(up.map((_, i) => find(i)))].filter(r => r !== most);
    assert.equal(loose.length, 0, 'loose: ' + loose.slice(0, 12).map(r => where[r] + ' (' + size[r] + ' corners)').join('; '));
  });
});

describe('its tours over LA', () => {
  const T = new Function(js('lahelitour.js') + '; return { LA_HELI_TOURS, laHeliPlan, laHeliAt, laHeliNext };')(), D = JSON.parse(fs.readFileSync(path.join(__dirname, 'la-heights.json'), 'utf8')), pad = { x: 225.68, y: 69.724, z: -103.94 };
  const high = (x, z) => { const i = Math.floor((x - D.x0) / D.c), j = Math.floor((z - D.z0) / D.c); return i < 0 || j < 0 || i >= D.nx || j >= D.nz ? null : D.H[j * D.nx + i]; };
  for (const name of Object.keys(T.LA_HELI_TOURS)) it(`${name}: from the pad and back, 15 u over everything, inside the map, no jerks`, () => {
    const Q = T.laHeliPlan(name, pad), o = {}, a = T.laHeliAt(Q, 0, {}), b = T.laHeliAt(Q, Q.T, {}); let was = null;
    for (const [q, w] of [[a, 'start'], [b, 'end']]) { near(q.x, pad.x, 0.01, w); near(q.y, pad.y, 0.01, w); near(q.z, pad.z, 0.01, w); near(Math.cos(q.yaw - Math.PI), 1, 1e-4, w + ', its nose to the west'); assert.equal(q.gear, 1); near(q.roll, 0, 1e-3, w); near(q.pitch, 0, 1e-3, w); }
    assert.ok(Q.T > 60 && Q.T < 125, `${Q.T} s`);
    for (let t = 0; t <= Q.T; t += 0.05) {
      T.laHeliAt(Q, t, o); const off = Math.hypot(o.x - pad.x, o.z - pad.z); let top = -99;
      if (off > 26) for (let x = -14; x <= 16; x += 6) for (let z = -14; z <= 14; z += 7) { const h = high(o.x + x, o.z + z); if (h === null) assert.fail(`off the map at ${o.x}, ${o.z}`); top = Math.max(top, h); }
      assert.ok(o.y - top > 15, `at ${o.x.toFixed(0)}, ${o.z.toFixed(0)}: ${o.y.toFixed(0)} over ${top}`);
      if (off < 26 && off > 0.5) assert.ok(o.y - pad.y > 12, 'high before it sets off');
      if (was) { const v = Math.hypot(o.x - was.x, o.y - was.y, o.z - was.z) / 0.05; assert.ok(v < 27, `${v} u/s`); assert.ok(Math.abs(o.yaw - was.yaw) < 0.4 * 0.05, `turns ${(o.yaw - was.yaw) / 0.05} at ${t}`); assert.ok(Math.abs(o.roll - was.roll) < 0.3 * 0.05 && Math.abs(o.pitch - was.pitch) < 0.3 * 0.05, `tips at ${t}`); }
      was = { ...o };
    }
  });
  it('not the same tour each time, and the one he is asked for', () => { const L = { heliSeen: ['beach', 'hills', 'studio'] }; assert.equal(T.laHeliNext(L), 'downtown'); assert.equal(T.laHeliNext(L, 'beach'), 'beach'); assert.ok(T.laHeliNext({}, null, () => 0)); });
});

describe('whose it is, and when he flies', () => {
  const make = o => new Function('o', `const THREE = { Vector3: class {}, Quaternion: class {}, Euler: class {} }, LA_BUILDERS = [], state = o.state, laTrip = {}, laWorld = o.world; let rainShown = o.rain || 0, asked = null; const laLifeNow = {};
    const laPenthouseOwned = () => o.owned, worldNow = () => ({ hour: o.hour }), laState = () => ({}), laErrandWhere = () => o.where, laErrand = (id, kuber, foot, word, act) => { laLifeNow.meant = act; return (asked = id); }, laDoingNow = () => "I'm at the pier.", laM = v => v * 1.6;
    ${js('lahelitour.js')}\n${js('lahelitrip.js')}\nreturn { w: () => laHeliWeight(laWorld), ask: laHeliAsk, ride: laHeliRide, asked: () => asked, meant: () => laLifeNow.meant };`)({ state: { health: 90 }, hour: 14, where: 'now', owned: true, world: { heli: {}, penthouse: { padWay: () => [] } }, ...o });
  it('only with the penthouse his, with a way up, dry, and not in the small hours', () => {
    assert.ok(make({}).w() > 0); for (const o of [{ owned: false }, { hour: 3 }, { rain: 0.5 }, { world: { heli: {}, penthouse: {} } }, { world: { penthouse: { padWay() {} } } }, { state: { health: 20 } }]) assert.equal(make(o).w(), 0, JSON.stringify(o));
  });
  it('the chat: not his yet, at home not this one, and the tour he is asked for', () => {
    assert.match(make({ owned: false }).ask('fly your helicopter').reply, /isn't mine yet/); assert.equal(make({ where: 'away' }).ask('fly your helicopter'), null); assert.match(make({ rain: 1 }).ask('fly your helicopter').reply, /rain/);
    const m = make({}), a = m.ask('take your helicopter over the hills'); assert.match(a.reply, /the hills/); a.run(); assert.equal(m.ride.asked, 'hills'); assert.equal(m.asked(), 'penthouse'); assert.equal(m.meant(), 'downtown:helicopter'); assert.equal(m.w(), 20);
  });
  it('through the chat itself: every way of asking reaches him in LA, a remark does not, at home the word means the other one', () => {
    const vm = require('node:vm'), make = ph => { const c = { console, state: { mailbox: [], unlockedFeatures: {} }, laTripPhase: () => ph, laHeliAsk: t => ({ reply: 'up', run: () => t }) }; vm.createContext(c); vm.runInContext(js('conversation.js'), c); return c; }, la = make('la'), home = make('home');
    for (const t of ['fly your helicopter over the studio', 'Take your helicopter up over downtown', 'can you fly your helicopter?', 'please ride in your helicopter over the beach', 'Kelo, fly the chopper']) { const a = la.parseChatActionRequest(t); assert.equal(a && a.reply, 'up', t); assert.ok(la.chatLaHeli(t)); assert.equal(home.chatLaHeli(t), false); }
    for (const t of ["don't fly your helicopter", 'I love your helicopter', 'did you fly your helicopter yesterday?']) { const a = la.parseChatActionRequest(t); assert.ok(!a || a.reply !== 'up', t); }
    assert.match(js('conversation.js'), /const useAsk = typeof parseUseRequest === 'function' && !chatLaHeli\(/);   // (js/skills.js knows only the one at home and answered first: "I don't have a helicopter yet")
  });
});
