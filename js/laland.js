// Kelo-bot-1 — js/laland.js
// The land round LA (BUG-732): dry southern California instead of a bare rock photo that ended in a straight edge 60 units
// behind the station. Tan earth and dry grass in patches (js/lalook.js lays them), low hills that close the view to the east,
// south and north, gravel tracks where the streets end, and sage, buckwheat, wild oats, live oaks and granite in groups
// (assets/models/la-kit/scrub.glb, tools/blender/nature/la_scrub.py).

// Where the town ends and the land begins to roll (LA-local): nothing inside moves
const LA_LAND = { x: 440, z: 330, n: -560, reach: 1750, tan: 0x867454, sage: 0x7a7350, rock: 0x94835f };
const laLandHash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function laLandNoise(x, z) {
      const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
      const p = laLandHash(i, j), q = laLandHash(i + 1, j), r = laLandHash(i, j + 1), s = laLandHash(i + 1, j + 1);
      return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
    }
const laLandStep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// How much the land rises over the plain ground of js/lamap.js at LA-local x, z (0 in the town, on the beach and in the sea)
function laLandRise(x, z) {
      const dx = Math.max(0, x - LA_LAND.x), ds = Math.max(0, z - LA_LAND.z), dn = Math.max(0, LA_LAND.n - z), dz = Math.max(ds, dn);
      if (!dx && !dz) return 0;
      const d = Math.hypot(dx, dz);
      const roll = laLandNoise(x / 210 + 7, z / 210) * 30 + laLandNoise(x / 84, z / 84 + 3) * 13, small = (laLandNoise(x / 27, z / 27) - 0.4) * 2.6;
      const ridge = 1 - Math.abs(laLandNoise(x / 330 + 11, z / 330 + 5) * 2 - 1);
      let h = laLandStep(10, 330, d) * roll + laLandStep(6, 60, d) * small + laLandStep(280, 1150, d) * (28 + 74 * ridge);
      // (the beach runs on south; there and in the far south a headland comes down to the sea)
      if (z > 0) { const top = laSheet(LA_PLAN.sandEnd, 0).x, shore = laBeachEdge(Math.min(z, 1100)); h *= Math.max(laLandStep(top + 4, top + 130, x), laLandStep(660, 1000, z) * laLandStep(shore + 6, shore + 190, x)); }
      else h *= laLandStep(LA_BEACH_EDGE + 30, LA_BEACH_EDGE + 220, x);
      return Math.max(0, h);
    }
// The colour of the ground there: earth, greyer and greener on the slopes facing north, paler on the tops
function laLandColour(c, x, y, z) {
      const n = laLandNoise(x / 46, z / 46), s = laLandNoise(x / 120 + 40, z / 120);
      c.setHex(LA_LAND.tan); laLandTmp.setHex(LA_LAND.sage); c.lerp(laLandTmp, laLandStep(0.5, 0.8, s) * 0.7);
      // (lighter or darker by so much: under half lightness that is every part times the same, without the way through HSL and back)
      return c.multiplyScalar(1 + (n - 0.5) * 0.18 / (Math.max(c.r, c.g, c.b) + Math.min(c.r, c.g, c.b)));
    }
const laLandTmp = new THREE.Color();

// The far land as one mesh round the map's ground: cells of 14 units at the map's edge, up to 70 at the horizon
function* laLandGeometry(ext) {
      const X1 = ext.maxX + 60, Z0 = ext.minZ - LA_SOUTH_REACH, Z1 = ext.maxZ + LA_SOUTH_REACH, R = LA_LAND.reach;
      const grow = (from, dir, first) => { const out = []; for (let s = 0, w = first; s < R; s += w, w = Math.min(70, w * 1.09)) out.push(from + dir * s); out.push(from + dir * R); return out; };
      const inner = (a, b, w) => { const n = Math.round((b - a) / w); return Array.from({ length: n - 1 }, (_, i) => a + (b - a) * (i + 1) / n); };
      // (a line 6 units inside the map's edge, sunk under it: where the two grids meet nothing gapes)
      const xs = [...inner(ext.minX - 560, X1 - 6, 42), X1 - 6, ...grow(X1, 1, 14)], zs = [...grow(Z0, -1, 14).reverse(), Z0 + 6, ...inner(Z0 + 6, Z1 - 6, 20), Z1 - 6, ...grow(Z1, 1, 14)];
      const nx = xs.length, nz = zs.length, P = new Float32Array(nx * nz * 3), C = new Float32Array(nx * nz * 3), I = [], c = new THREE.Color();
      const under = (x, z) => x <= X1 - 5.9 && z >= Z0 + 5.9 && z <= Z1 - 5.9;
      for (let j = 0, k = 0; j < nz; j++) {
        if (j % 6 === 5) yield;
        for (let i = 0; i < nx; i++, k++) {
          const x = xs[i], z = zs[j], y = laGroundLocal(x, z) - (under(x, z) || (x < X1 && z > Z0 && z < Z1) ? 0.6 : 0);
          P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z;
          if (x < laSheet(LA_PLAN.sandEnd, 0).x && y < 1.5) c.setHex(0xe3ccb0); else laLandColour(c, x, y, z);
          C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b;
        }
      }
      yield;
      for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) {
        const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
        if (under(xs[i + 1], zs[j]) && under(xs[i], zs[j + 1])) continue;                                          // (the map's own ground lies there)
        if (Math.max(P[a * 3 + 1], P[b * 3 + 1], P[d * 3 + 1], P[e * 3 + 1]) < LA_SEA_Y - 2.9) continue;              // (deep under the sea)
        I.push(a, d, b, b, d, e);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I);
      g.computeVertexNormals();
      yield;
      return g;
    }

// --- Models ------------------------------------------------------------------------------------------------
// (the game's shaders take a colour as it is on the screen, js/lighting.js; a glTF's are linear)
function laVertexColoursAsHere(g) { const a = g.attributes.color; if (!a) return; const c = new THREE.Color(); for (let i = 0; i < a.count; i++) { c.setRGB(a.getX(i), a.getY(i), a.getZ(i)).convertLinearToSRGB(); a.setXYZ(i, c.r, c.g, c.b); } }
// (a bush takes the light as one round thing, not leaf by leaf: half its leaves were black)
function laLeafNormals(g) { g.computeBoundingBox(); const h = g.boundingBox.max.y, p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), Math.max(0.1 * h, p.getY(i) - h * 0.25) + h * 0.55, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
const LA_SCRUB_KIT = { file: 'assets/models/la-kit/scrub.glb', leaves: 'assets/textures/blender/la_scrub_leaves.webp', geo: null, map: null, loading: null };
// The boulevard's planters: agave, lavender, dusty miller and pittosporum, as LA plants its streets to live on little water
// (assets/models/la-kit/garden.glb, tools/blender/nature/la_garden.py; the sprigs la_garden_leaves.py)
const LA_GARDEN_KIT = { file: 'assets/models/la-kit/garden.glb', leaves: 'assets/textures/blender/la_garden_leaves.webp', geo: null, map: null, loading: null, own: /^agave/ };
function laScrubLoad(K = LA_SCRUB_KIT) {
      if (K.loading) return K.loading;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return (K.loading = Promise.resolve(null));
      // (the sprigs' picture: kept between visits, js/latrip.js throws away only what is LA's own)
      const pic = new Promise(done => { const t = K.map = new THREE.TextureLoader().load(K.leaves, () => done(), undefined, () => done()); t.anisotropy = 4; if (typeof keloPictureTexture === 'function') keloPictureTexture(t); });   // (in the material from the start: late, the brush is not there until it comes; taken only once it was there, a slow line left white cards for good)
      return (K.loading = new Promise(ok => { const done = r => pic.then(() => ok(r));
        try { new THREE.GLTFLoader().load(K.file, g => { const geo = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) { o.geometry.applyMatrix4(o.matrixWorld); laVertexColoursAsHere(o.geometry); const uv = o.geometry.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); /* (a picture runs up here, a glTF's down) */ const name = o.name.replace(/[._]\d+$/, ''); if (!(K.own || /^rock$/).test(name)) laLeafNormals(o.geometry); geo[name] = o.geometry; } }); K.geo = geo; done(geo); }, undefined, () => { K.loading = null; done(null); }); } catch (e) { K.loading = null; done(null); }
      }));
    }
if (typeof laOnReady === 'function') laOnReady(() => { laScrubLoad(); laScrubLoad(LA_GARDEN_KIT); });
// The kits in, or 12 s gone by (a slow line: the town is then built without them)
function laKitsReady() { return Promise.race([Promise.all([laRoofKitLoad(), laPatioKitLoad(), laScrubLoad(), laScrubLoad(LA_GARDEN_KIT), typeof laSetFrontsLoad === 'function' ? laSetFrontsLoad() : null]), new Promise(r => setTimeout(r, 12000))]); }

// (after the rain's own part, js/matterstate.js: what soaks the water up is dark, never a mirror)
const LA_SOAKS = '#include <emissivemap_fragment>\n\troughnessFactor = max( roughnessFactor, 0.8 );';
// Instanced plants in squares, so what is behind the viewer costs nothing: each square and kind is a draw, so the few and the far ones lie in large squares.
const LA_SCRUB_SQUARE = { grass: 260, lump: 520 };
// Many plants of one kind, drawn by how far each one is: near ones whole, far ones in the same plant's plain shape
// (tools/blender/nature, *_far), those out of sight not at all; and in the sun's shadow picture only those whose shadow can fall in
// it (its box is 46 units each way, js/realism.js). `im` holds them all: with keep it stays in the scene for whoever walks into
// them or looks for them (js/solid.js), drawn with nobody in it; its geometry and userData.farGeo are what is drawn.
class LaUndrawn extends THREE.Layers { test(l) { return l !== camera.layers && super.test(l); } }   // (there for rays and for js/solid.js, passed over by the picture: a drawing of nobody still cost its share)
const LA_SPREAD = { STEP: 5, SPARE: 14, TURN: Math.cos(0.17), BESIDE: 0.45, ROUND: 40 };   // (TURN: the lens has turned so far that it is looked at anew; BESIDE: that much wider than the picture; ROUND: this near every one is kept)
// (was.v: one palm taken out of the row while it fades before the lens, js/followcam.js fcamRowKeep, goes from what is drawn as well)
function laSpread(W, g, im, { near, seen = Infinity, keep = false }) {
      const n = im.count, at = im.instanceMatrix.array, tone = im.instanceColor && im.instanceColor.array, cast = im.castShadow;
      const show = [0, 1].map(k => {
        const m = new THREE.InstancedMesh(im.geometry, im.material, n); m.name = (im.name || 'la-spread') + (k ? '-far' : '-near'); if (tone) m.setColorAt(0, new THREE.Color());
        m.castShadow = cast; m.receiveShadow = im.receiveShadow; m.userData.solidPass = 'the same plants as drawn (js/laland.js laSpread)'; m.userData.laKeep = true; m.raycast = () => {};
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); let all = 0, lane = 0;
        m.onBeforeShadow = () => { all = m.count; m.count = m.userData.lane; }; m.onAfterShadow = () => { m.count = all; }; m.userData.lane = lane;
        m.count = 0; g.add(m); return m;
      });
      if (keep && typeof camera !== 'undefined') { const L = new LaUndrawn(); L.mask = im.layers.mask; im.layers = L; }
      if (keep) { let c = 0; im.userData.rowCasts = cast; im.castShadow = false; im.onBeforeRender = () => { c = im.count; im.count = 0; }; im.onAfterRender = () => { im.count = c; }; }
      const kind = new Uint8Array(n), was = { x: 1e9, z: 1e9, sx: 1e9, sz: 1e9, r: 0, v: -1, l: new THREE.Vector3(), d: new THREE.Vector3(), wide: 0 }, D = new THREE.Vector3(), L = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
      const sort = () => {
        const cx = camera.position.x - W.group.position.x, cz = camera.position.z - W.group.position.z, sun = typeof sunLight !== 'undefined' && sunLight && sunLight.shadow ? sunLight : null, T = sun && sun.target.position, r = sun ? sun.shadow.camera.right : 0;
        if (sun) L.subVectors(sun.position, T).normalize();
        const moved = Math.hypot(cx - was.x, cz - was.z) > LA_SPREAD.STEP, sunMoved = sun && (Math.hypot(T.x - was.sx, T.z - was.sz) > LA_SPREAD.STEP || r !== was.r || L.dot(was.l) < 0.9996);
        // (behind the lens and well beside the picture none is drawn, but for those whose shadow falls into it)
        camera.getWorldDirection(D); const wide = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect || 1)), turned = D.dot(was.d) < LA_SPREAD.TURN || Math.abs(wide - was.wide) > 0.05, cone = Math.cos(Math.min(Math.PI, wide + LA_SPREAD.BESIDE)), cy = camera.position.y - W.group.position.y;
        if (!moved && !sunMoved && !turned && was.v === im.instanceMatrix.version && show[0].geometry === im.geometry && show[1].geometry === (im.userData.farGeo || im.geometry)) return;
        was.d.copy(D); was.wide = wide; was.x = cx; was.z = cz; was.v = im.instanceMatrix.version; if (sun) { was.sx = T.x; was.sz = T.z; was.r = r; was.l.copy(L); }
        show[0].geometry = im.geometry; show[1].geometry = im.userData.farGeo || im.geometry;
        if (!im.boundingSphere) im.computeBoundingSphere(); show.forEach(m => { m.boundingSphere = im.boundingSphere; });
        if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere();
        X.set(0, 1, 0).cross(L); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); else X.normalize(); Y.crossVectors(L, X);
        const ball = im.geometry.boundingSphere, ox = sun ? W.group.position.x - T.x : 0, oz = sun ? W.group.position.z - T.z : 0, oy = sun ? W.group.position.y - T.y : 0;
        for (let i = 0; i < n; i++) {
          const k = i * 16, x = at[k + 12], z = at[k + 14], d = Math.hypot(x - cx, z - cz); let v = d < near ? 1 : d < seen ? 2 : 0;
          if (v && cast && sun) {
            const tall = Math.hypot(at[k + 4], at[k + 5], at[k + 6]), big = ball.radius * Math.max(tall, Math.hypot(at[k], at[k + 1], at[k + 2])) + r + LA_SPREAD.SPARE, px = x + ox, py = at[k + 13] + ball.center.y * tall + oy, pz = z + oz;
            if (Math.abs(px * X.x + py * X.y + pz * X.z) < big && Math.abs(px * Y.x + py * Y.y + pz * Y.z) < big) v += 2;
          }
          if ((v === 1 || v === 2) && d > LA_SPREAD.ROUND) { const y = at[k + 13] - cy; if ((x - cx) * D.x + y * D.y + (z - cz) * D.z < cone * Math.hypot(d, y)) v = 0; }
          kind[i] = v;
        }
        for (let q = 0; q < 2; q++) {
          const m = show[q], A = m.instanceMatrix.array, C = m.instanceColor && m.instanceColor.array; let c = 0;
          for (let pass = 0; pass < 2; pass++) {   // (first those that cast into the picture of the shadows)
            const want = q + (pass ? 1 : 3);
            for (let i = 0; i < n; i++) if (kind[i] === want) { for (let j = 0, k = i * 16, o = c * 16; j < 16; j++) A[o + j] = at[k + j]; if (C) for (let j = 0; j < 3; j++) C[c * 3 + j] = tone[i * 3 + j]; c++; }
            if (!pass) m.userData.lane = c;
          }
          m.count = c; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, c * 16); m.instanceMatrix.needsUpdate = true;
          if (C) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, c * 3); m.instanceColor.needsUpdate = true; }
        }
      };
      sort(); W.ticks.push(sort);
      return show;
    }
// How far off the whole plant is still drawn, in units
const LA_SPREAD_NEAR = { sage: 100, buck: 90, oak: 140, palm: 130 };
// Leaves on cards, their light and their rain
function laLeafMaterial(map) {
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map, alphaTest: map ? 0.36 : 0, roughness: 0.96, side: THREE.DoubleSide });
      mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n\tnormal = normalize( vNormal ); nonPerturbedNormal = normal; // (both sides of a leaf alike)')
        .replace('#include <emissivemap_fragment>', LA_SOAKS)
        // (thin leaves let light through and pass it on among themselves: the side away from the sun is dimmer, never black)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.indirectDiffuse *= 1.35;'); };
      mat.customProgramCacheKey = () => 'la-scrub3';
      mat.userData.finish = 'leaf'; mat.userData.lookWeather = 'none (plants)';
      return mat;
    }
// The planters' plants, all of a street in one drawing. list: { kind, x, y, z, s, a }; false where the kit did not come
function laGardenPlants(g, list) {
      const K = LA_GARDEN_KIT.geo; if (!K || !list.length || list.some(p => !K[p.kind])) return false;
      const shapes = list.map(p => laPlainShape(K[p.kind])), count = q => (q.index ? q.index.count : q.attributes.position.count), total = shapes.reduce((t, q) => t + count(q), 0), size = { position: 3, normal: 3, uv: 2 };
      const into = Object.fromEntries(Object.entries(size).map(([k, n]) => [k, new Float32Array(total * n)])), col = new Float32Array(total * 3), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), geo = new THREE.BufferGeometry(); let from = 0;
      list.forEach((p, i) => {
        const S = shapes[i], n = count(S), s = p.s * LA_U, C = S.attributes.color, ix = S.index, l = 0.9 + (p.a * 7 % 1) * 0.2; m4.compose(v.set(p.x, p.y, p.z), q.setFromAxisAngle(up, p.a), new THREE.Vector3(s, s, s)); laWriteShape(into, from, S, n, m4);
        for (let k = 0; k < n; k++) { const c = ix ? ix.getX(k) : k; col[(from + k) * 3] = C.getX(c) * l; col[(from + k) * 3 + 1] = C.getY(c) * l; col[(from + k) * 3 + 2] = C.getZ(c) * l; }
        from += n;
      });
      for (const k in into) geo.setAttribute(k, new THREE.BufferAttribute(into[k], size[k])); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, laLeafMaterial(LA_GARDEN_KIT.map)); mesh.name = 'la-garden'; mesh.castShadow = true; mesh.receiveShadow = false; mesh.layers.enable(LA_LAYER); mesh.raycast = () => {};
      Object.assign(mesh.userData, { laKeep: true, solidPass: 'leaves over a planter\'s edge: they give way' }); g.add(mesh); return true;
    }
// list: { kind, x, z, s, a, y }
function laScrubPlant(W, g, list) {
      const K = LA_SCRUB_KIT.geo; if (!K) return;
      if (W.plantLater) { list.forEach(p => W.plantLater.brush.push(p)); return; }
      const mat = laLeafMaterial(LA_SCRUB_KIT.map), sets = new Map(), near = [];
      list.forEach(p => { if (!K[p.kind]) return; const w = LA_SCRUB_SQUARE[p.kind] || 1040, k = LA_SPREAD_NEAR[p.kind] ? p.kind : p.kind + Math.floor(p.x / w + 0.5) + ',' + Math.floor(p.z / w + 0.5);   /* (the town lies in the middle of one, not on the corner of four) */ if (!sets.has(k)) sets.set(k, []); sets.get(k).push(p); });
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
      for (const ps of sets.values()) {
        const kind = ps[0].kind, im = new THREE.InstancedMesh(K[kind].clone(), mat, ps.length);
        ps.forEach((p, i) => { const s = p.s * LA_U; m4.compose(v.set(p.x, p.y - 0.04 * s, p.z), q.setFromAxisAngle(up, p.a), sc.set(s, s * (0.85 + (p.a % 1) * 0.3), s)); im.setMatrixAt(i, m4); const l = 0.82 + (p.a * 7 % 1) * 0.32; im.setColorAt(i, tint.setRGB(l * (0.96 + (p.a * 3 % 1) * 0.12), l, l * 0.96)); });
        im.name = 'la-scrub-' + kind; im.castShadow = kind === 'oak' || kind === 'sage'; im.receiveShadow = false;   // (a crown in its own shadow was a black lump)
        if (kind !== 'oak' && kind !== 'rock') im.userData.solidPass = 'dry brush out on the land: it gives way';
        if (kind !== 'oak') im.raycast = () => {};   // (no ray asks for brush: one through thousands of leaves took as long as through the town)
        im.computeBoundingSphere();
        if (LA_SPREAD_NEAR[kind]) { im.userData.farGeo = K[kind + '_far']; if (kind === 'oak') g.add(im); laSpread(W, g, im, { near: LA_SPREAD_NEAR[kind], seen: LA_SCRUB_SEEN[kind], keep: kind === 'oak' }); continue; }
        g.add(im); if (LA_SCRUB_SEEN[kind]) near.push({ im, c: im.boundingSphere.center, r: LA_SCRUB_SEEN[kind] + im.boundingSphere.radius });
      }
      // (looked at four times a second: out of sight it is not drawn at all)
      let next = 0;
      const look = t => { if (t < next && next - t < 1) return; next = t + 0.25; const c = camera.position, o = W.group.position; for (const q of near) q.im.visible = Math.hypot(c.x - o.x - q.c.x, c.z - o.z - q.c.z) < q.r; };
      if (near.length) W.ticks.push(look);
    }
// Hills, land and medians, three plantings of palms: all of a kind is one drawing, made when the last of them has said where
function laPlantAll(W) {
      const L = W.plantLater; W.plantLater = null; if (!L) return;
      if (L.palms.length) laPalms(W, L.palms);
      if (L.brush.length) laScrubPlant(W, W.group, L.brush);
    }
// How far off a plant is still seen, in units: a tuft of 0.5 m there is under two pixels high, a bush under four
const LA_SCRUB_SEEN = { grass: 260, sage: 460, buck: 460 };
// Groups, not dots: a bush stands where the land's own noise says a thicket is, with one to four of its kind close by and dry
// grass round their feet; grass alone, in twos and threes, where it is open.
// box: LA-local x0, x1, z0, z1; tries: how many places are asked; free(x, z): may one stand there; scale by distance
function laScrubSpread(box, tries, seed, free, out, far = 0) {
      let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const put = (kind, x, z, size) => {
        if (!free(x, z)) return;
        const y = laGroundLocal(x, z); if (y < -0.1) return;
        // (where nobody comes near: a plain lump of the same colour and size)
        out.push({ kind: (kind === 'sage' || kind === 'buck') && (x > 520 || z > 420 || z < -270) ? 'lump' : kind, x, z, y, a: r() * 6.283, s: size });
      };
      const round = (kind, n, x, z, from, to, size) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = from + r() * (to - from); put(kind, x + Math.cos(a) * d, z + Math.sin(a) * d, size * (0.75 + r() * 0.5)); } };
      for (let i = 0; i < tries; i++) {
        const x = box[0] + r() * (box[1] - box[0]), z = box[2] + r() * (box[3] - box[2]), k = r(), t = r();
        const thick = laLandNoise(x / 34 + 3, z / 34) * 0.65 + laLandNoise(x / 11, z / 11 + 9) * 0.35, near = !far && x < 520 && z < 420 && z > -270;
        const kind = thick > 0.55 ? (t < 0.03 ? 'oak' : t < 0.62 ? 'sage' : 'buck') : thick > 0.43 ? (t < 0.3 ? 'buck' : t < 0.34 ? 'rock' : t < 0.5 ? 'sage' : 'grass') : t < 0.5 ? 'grass' : null;
        if (!kind || (far && kind === 'grass')) continue;
        const size = kind === 'oak' ? 0.7 + k * 0.6 : kind === 'grass' ? 0.8 + k * 0.6 : (0.85 + k * 0.95) * (1 + far * 0.6);
        put(kind, x, z, size);
        if (!near) continue;
        if (kind === 'sage' || kind === 'buck') { round(kind, 1 + Math.floor(t * 97 % 3), x, z, size * 0.9, size * 2.3, size * 0.8); round('grass', 2 + Math.floor(k * 3), x, z, size * 1.0, size * 3.4, 0.95); }
        else if (kind === 'grass') round('grass', 1 + Math.floor(k * 3), x, z, 0.6, 2.6, size);
      }
    }

// The tracks: where the three streets and the boulevard end at the map's edge a gravel road goes on into the hills
const LA_TRACKS = [
  [[-156, 308], [-150, 360], [-120, 440], [-60, 520], [-20, 603]], [[96, 308], [104, 370], [140, 440], [150, 520], [205, 603]],
  [[258, 308], [252, 360], [236, 420], [262, 500], [240, 603]], [[414, -146], [432, -140], [448, -110], [462, -60], [470, -20]]
];
let laTrackPicture = null;   // (painted once, kept between visits)
function laTrackTexture() {
      const c = laTrackPicture || (laTrackPicture = laTrackPaint());
      const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (typeof keloPictureTexture === 'function') keloPictureTexture(t);
      return t;
    }
function laTrackPaint() {
      const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d'), I = x.createImageData(128, 512);
      for (let j = 0; j < 512; j++) for (let i = 0; i < 128; i++) {
        const u = i / 127 * 2 - 1, wob = (laLandNoise(i / 9, (j % 512) / 14) - 0.5) * 0.3, rut = Math.exp(-(((Math.abs(u) - 0.42) / 0.15) ** 2)), gr = laLandHash(i, j), k = (j * 128 + i) * 4;
        const l = 150 + rut * 26 + (gr - 0.5) * 46 + (laLandNoise(i / 5, j / 5) - 0.5) * 26;
        I.data[k] = l * 1.1; I.data[k + 1] = l * 0.97; I.data[k + 2] = l * 0.78; I.data[k + 3] = 255 * laLandStep(1, 0.72, Math.abs(u) + wob) * (0.62 + 0.38 * rut) * Math.min(1, 1);
      }
      x.putImageData(I, 0, 0);
      return c;
    }
function laTrackMeshes(g) {
      const mat = new THREE.MeshStandardMaterial({ map: laTrackTexture(), color: 0xffffff, roughness: 0.97, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', LA_SOAKS); }; mat.customProgramCacheKey = () => 'la-track';
      mat.userData.finish = 'track'; mat.userData.lookWeather = 'none (ground)';
      LA_TRACKS.forEach(pts => {
        const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))), n = Math.ceil(curve.getLength() / 2.4), P = [], T = [], I = [], half = laM(2.1);
        for (let i = 0; i <= n; i++) {
          const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n);
          for (let k = 0; k <= 4; k++) { const o = (k / 2 - 1) * half, x = p.x - t.z * o, z = p.z + t.x * o; P.push(x, laGroundLocal(x, z) + 0.07, z); T.push(k / 4, i * 2.4 / 22); }
          if (i < n) for (let k = 0; k < 4; k++) { const a = i * 5 + k; I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
        }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(I); geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, mat); m.name = 'la-track'; m.receiveShadow = true; m.userData.laKeep = true; g.add(m);
      });
    }
const laTrackNear = (x, z, r) => LA_TRACKS.some(T => T.some((p, i) => { if (!i) return false; const q = T[i - 1], ax = p[0] - q[0], az = p[1] - q[1], k = Math.max(0, Math.min(1, ((x - q[0]) * ax + (z - q[1]) * az) / (ax * ax + az * az))); return Math.hypot(x - q[0] - ax * k, z - q[1] - az * k) < r; }));

// The far land, its tracks and its plants (the ground's own material: js/lamap.js laBuildGround made it)
function* laBuildLand(W) {
      const g = new THREE.Group(); g.name = 'la-land';
      const ground = W.group.children.find(o => o.name === 'la-ground'); if (!ground) return;
      const ext = { minX: laSheet(0, 0).x, maxX: laSheet(2000, 0).x, minZ: laSheet(0, 0).z, maxZ: laSheet(0, 1493).z };
      const far = new THREE.Mesh(yield* laLandGeometry(ext), ground.material);
      far.name = 'la-ground-land'; far.receiveShadow = true; far.renderOrder = 1e5; far.userData.laKeep = true;
      g.add(far);
      yield;
      laTrackMeshes(g);
      const out = [], low = typeof graphicsLevel === 'string' && graphicsLevel === 'fast', k = low ? 0.55 : 1, top = laSheet(LA_PLAN.sandEnd, 0).x + 20;
      // (where the line stands on girders, fix/la-station, the hill over its tunnel has its own ground and plants)
      const hill = LA_RAIL_Y > 0, off = (x, z) => !laTrackNear(x, z, 6) && !(hill && x > 285 && x < 449 && z > 280 && z < 523);
      laScrubSpread([398, 700, -240, 330], 3400 * k, 77, off, out); yield;                                         // behind the station
      laScrubSpread([top, 700, 318, 640], 4600 * k, 1234, (x, z) => off(x, z) && !(!hill && x > 330 && x < 404 && z < 392), out); yield;   // south of the town (not on the tunnel's roof)
      laScrubSpread([700, 1200, -500, 900], 1500 * k, 4321, () => true, out, 1); yield;
      laScrubSpread([top, 700, 640, 1000], 1000 * k, 999, () => true, out, 1); yield;
      laScrubPlant(W, g, out);
      W.group.add(g);
    }
LA_BUILDERS.push(laBuildLand);
