// Kelo-bot-1 — js/lalook.js
// LA drawn with the home world's look (GEMINI.md section 3, "Look"): the same visual systems, LA's own copies
// where LA needs its own numbers. Only home helpers are called here; nothing at home changes.
//
//   ground   the home terrain shader (realism.js makeRealisticTerrainMaterial + look.js's blend, relief, wet
//            sand, strata, moss, cloud shadows and long terrain shadows) on the LA ground and lawns, with
//            LA's own height map and LA's sea level (-0.7; the lake at home is at -0.18)
//   grass    the near-camera grass and flower ring (scatter.js's tufts, flowers and sway shader) on LA's
//            lawns and green hills, on LA_LAYER only
//
// laLookNoteGround(W, root, lawnMats) records, before a builder merges its group, which meshes are lawn
// (grass grows there) and what stands on the ground (no grass through benches, paths or fountains).

// --- Ground ---------------------------------------------------------------------------------------------
// LA's own height map for the long terrain shadows (look.js bakes the home valley into LOOK_GROUND_U)
const LA_LOOK_HMAP_N = 192;
const LA_LOOK_GROUND_U = { keloHTop: { value: 1e4 }, keloHMap: { value: null }, keloHBox: { value: new THREE.Vector4(0, 0, 1, 1) } };
function laLookBakeHeights(W) {
      if (LA_LOOK_GROUND_U.keloHMap.value || typeof laGroundWorld !== 'function' || !W.bounds) return;
      const b = W.bounds, B = LA_LOOK_GROUND_U.keloHBox.value, N = LA_LOOK_HMAP_N, data = new Uint16Array(N * N);
      B.set(b.minX - 60, b.minZ - 60, b.maxX - b.minX + 120, b.maxZ - b.minZ + 120);
      // (time-sliced: a few milliseconds a frame, then the texture)
      let j = 0, top = -1e4;
      const step = () => {
        const until = performance.now() + 6;
        for (; j < N && performance.now() < until; j++) {
          const z = B.y + (j + 0.5) / N * B.w;
          for (let i = 0; i < N; i++) { const y = laGroundWorld(B.x + (i + 0.5) / N * B.z, z); if (y > top) top = y; data[j * N + i] = THREE.DataUtils.toHalfFloat(y); }
        }
        if (j < N) { setTimeout(step, 30); return; }
        const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
        t.magFilter = t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
        LA_LOOK_GROUND_U.keloHMap.value = t; LA_LOOK_GROUND_U.keloHTop.value = top + 0.1;   // (0.1: half floats round)
      };
      step();
    }

// The home terrain material with LA's numbers: wet sand at LA's waterline, scree and rock on the upper
// hills (LA's hills rise to 30; the home rule starts rock at 2-4.5 for the valley floor), and no lake-shore
// sand band (LA's beach is laid by the ground's own colour). null where the terrain shader is missing.
function laLookTerrainMaterial(W) {
      if (typeof makeRealisticTerrainMaterial !== 'function') return null;
      // makeRealisticTerrainMaterial loads its own five pictures and records them in the home's TERRAIN_TEXTURES (the
      // graphics level sets their anisotropy there). LA keeps the five it got as its own, disposed with the LA world,
      // and the home's entries are put back as they were: home ground is untouched.
      const homeTex = typeof TERRAIN_TEXTURES !== 'undefined' ? Object.assign({}, TERRAIN_TEXTURES) : null;
      const mat = makeRealisticTerrainMaterial();
      if (homeTex) {
        const aniso = typeof renderer !== 'undefined' && renderer ? Math.min(graphics().anisotropy || 1, renderer.capabilities.getMaxAnisotropy()) : 1;
        Object.keys(homeTex).forEach(k => {
          const t = TERRAIN_TEXTURES[k];
          if (t && t !== homeTex[k]) { t.anisotropy = aniso; if (W) laLookInit(W).textures.push(t); }
          TERRAIN_TEXTURES[k] = homeTex[k];
        });
      }
      const prev = mat.onBeforeCompile;
      mat.onBeforeCompile = shader => {
        prev(shader);
        shader.uniforms.keloHMap = LA_LOOK_GROUND_U.keloHMap;
        shader.uniforms.keloHBox = LA_LOOK_GROUND_U.keloHBox; shader.uniforms.keloHTop = LA_LOOK_GROUND_U.keloHTop;
        shader.fragmentShader = shader.fragmentShader
          .replace('smoothstep( -0.2, 0.06, vKeloW.y )', 'smoothstep( -0.72, -0.46, vKeloW.y )')
          .replace(/smoothstep\( [\d.]+, [\d.]+, vKeloW\.y \+ \( kN - 0\.5 \) \* 1\.6 \)/, 'smoothstep( 14.0, 26.0, vKeloW.y + ( kN - 0.5 ) * 1.6 )')
          .replace(/float kLake = [^;]+;/, `float kLake = 1.0 - smoothstep( 0.0, 6.0, vKeloW.x - ${(LA_ORIGIN.x + laSheet(LA_PLAN.sandEnd, 0).x).toFixed(1)} );`)   // (the beach only: the rail cutting, just as low, shone like wet sand at noon)
          // (Low lays one picture once: its rows showed all the way to the hills. There the grain is gone sooner, the wide patches stay)
          .replace('smoothstep( 22.0, 120.0, length( vViewPosition ) ) * 0.75', '( KELO_DETAIL > 0 ? smoothstep( 22.0, 120.0, length( vViewPosition ) ) * 0.75 : smoothstep( 5.0, 34.0, length( vViewPosition ) ) * 0.96 )')
          .replace('float kShore = ( 1.0 - smoothstep(', 'float kShore = 0.0 * ( 1.0 - smoothstep(')
          // (what is never seen here is not worked out, BUG-790; the picture is the same to the last bit: no forest of home's lies here; without grass the
          // noise that breaks it up decides nothing; the relief has faded to nothing 60 and 110 off; no moss lies on flat stone or under a ledge)
          .replace('if ( kSnowy || wDirt > 0.0 ) for ( int i', 'if ( kSnowy ) for ( int i')
          .replace(/\n\treflectedLight\.indirectDiffuse \*= 1\.0 \+ [^\n]*kWood[^\n]*;/, '')
          .replace('{\n\t\tfloat kN = keloFbm(', 'if ( wGrass > 0.0 ) {\n\t\tfloat kN = keloFbm(')
          .replace('if ( kGd > 0.01 ) {', 'if ( kGd > 0.01 && length( vViewPosition ) < 60.0 ) {')
          .replace('if ( kSd > 0.01 ) {', 'if ( kSd > 0.01 && length( vViewPosition ) < 110.0 ) {')
          .replace('smoothstep( 0.35, 0.7, keloFbm( vKeloW.xz * 0.2 ) )', '( kFlat < 1.0 && normalize( vKeloN ).y > 0.5 ? smoothstep( 0.35, 0.7, keloFbm( vKeloW.xz * 0.2 ) ) : 0.0 )')
          // (the hills' long shadow, 14 looks at the map of heights for every dot: none where it counts for nothing, near the lens and off the map, and none
          // further once the way to the sun is over the highest hill or the dot lies wholly in the shade)
          .replace('if ( keloHShadow > 0.001 && keloSunW.y > 0.0 ) {', 'vec2 kHin = ( vKeloW.xz - keloHBox.xy ) / keloHBox.zw;\n\tif ( keloHShadow > 0.001 && keloSunW.y > 0.0 && length( vViewPosition ) > 18.0 && min( min( kHin.x, kHin.y ), 1.0 - max( kHin.x, kHin.y ) ) > 0.0 ) {')
          .replace('vec3 kQ = vKeloW + keloSunW * kT;', 'vec3 kQ = vKeloW + keloSunW * kT;\n\t\t\tif ( kSh <= 0.0 || ( keloSunW.y > 0.04 && kQ.y - keloHTop > 1.2 + kT * 0.04 ) ) break;')
          .replace('uniform vec4 keloHBox;', 'uniform vec4 keloHBox; uniform float keloHTop;')
          // the dry land (js/laland.js): bare earth breaks into patches of straw-coloured grass, wide and ragged, with greyer stretches
          // (dry, earth and dry grass never shine; the rain, js/matterstate.js, darkens them, and they soak it up: no mirror toward the sun)
          .replace('roughnessFactor = kRough;', 'roughnessFactor = kRough; float kEarth = 1.0 - wSand / max( kSum, 0.001 ); roughnessFactor = max( kRough, 0.94 * kEarth );')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\troughnessFactor = max( roughnessFactor, 0.78 * kEarth );')
          .replace('float kSum = wSnow + wGrass + wSand + wDirt + wRock;', `
	if ( wDirt > 0.0 ) {
		diffuseColor.rgb *= 1.0 + 0.4 * wDirt;
		float kDry = keloFbm( vKeloW.xz * 0.034 ) * 0.72 + keloNoise( vKeloW.xz * 0.41 ) * 0.28;
		kDry = smoothstep( 0.4, 0.58, kDry ) * wDirt;
		if ( kDry > 0.0 ) {
		vec3 kStraw = mix( vec3( 0.49, 0.38, 0.18 ), vec3( 0.33, 0.29, 0.155 ), smoothstep( 0.42, 0.7, keloNoise( vKeloW.xz * 0.011 + 5.0 ) ) );
		diffuseColor.rgb = mix( diffuseColor.rgb, kStraw, kDry * 0.8 );
		}
		wGrass += kDry * 0.9; wDirt -= kDry * 0.9;
	}
	float kSum = wSnow + wGrass + wSand + wDirt + wRock;`);
        if (typeof laDarkLightsOut === 'function') {   // (dry earth is matt: its faint shine is the sky's even light, not looked up once more; wet it is looked up)
          laDarkLightsOut(shader); shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', () => THREE.ShaderChunk.lights_fragment_maps.replace('getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )', '( material.roughness > 0.9 ? iblIrradiance * RECIPROCAL_PI : getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) )'));
        }
      };
      // (its own compiled program: the home ground's shader text is different)
      mat.customProgramCacheKey = () => 'la-terrain6|' + (mat.defines.KELO_BLEND || 0) + '|' + (mat.defines.KELO_DETAIL || 0);
      mat.userData.laLook = 'terrain';
      return mat;
    }

// LA's look state on its world: made by whichever LA builder asks first; its textures go with the world
function laLookInit(W) {
      if (W.laLook) return W.laLook;
      W.laLook = { lawns: [], blocks: [], textures: [], waters: [] };
      const prev = W.dispose;
      W.dispose = () => {
        // (the street materials are shared and outlive this world: their dry look goes back first)
        try { laLookWetRestore(W); } catch (e) {}
        if (typeof prev === 'function') try { prev(); } catch (e) {}
        W.laLook.textures.forEach(t => t.dispose());
        W.laLook.textures.length = 0;
        // (the grass ring's reused context lets go of this world)
        const C = laLookRingCtx;
        if (C.W === W) { C.W = C.L = null; C.lawns.length = 0; C.blocks.length = 0; }
      };
      return W.laLook;
    }

// One terrain material for the LA ground and every lawn (made when the world is built)
function laLookTerrain(W) {
      laLookInit(W);
      if (W.laLook.terrain === undefined) W.laLook.terrain = laLookTerrainMaterial(W);
      return W.laLook.terrain;
    }

// A lawn as a slab of terrain-shaded ground (grass colour: the shader lays grass, dirt patches, cloud
// shadows). Returns null if the terrain shader is missing (the caller keeps its own lawn).
function laLookLawn(W, g, w, h, d, x, y, z, color) {
      const mat = laLookTerrain(W);
      if (!mat) return null;
      const geo = new THREE.BoxGeometry(w, h, d);
      const c = new THREE.Color(color), n = geo.attributes.position.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      m.castShadow = false;
      m.userData.laKeep = true;     // not merged (laMergeStatic drops vertex colours)
      m.userData.laLawn = true;
      m.userData.fx = 'LA ground blend';
      g.add(m);
      return m;
    }

// What a builder put on the ground, read before it merges its group: lawns (grass grows on their top) and
// footprints of anything standing low (no grass through it). root's own position is LA-local; W.group sits at
// LA_ORIGIN.
const laLookBox = new THREE.Box3();
function laLookNoteGround(W, root) {
      laLookInit(W);
      const ox = W.group.position.x, oz = W.group.position.z;
      root.updateMatrixWorld(true);
      root.traverse(o => {
        if (!o.isMesh || !o.geometry) return;
        laLookBox.setFromObject(o);
        if (laLookBox.isEmpty()) return;
        const r = { minX: laLookBox.min.x + ox, maxX: laLookBox.max.x + ox, minZ: laLookBox.min.z + oz, maxZ: laLookBox.max.z + oz, y: laLookBox.max.y };
        if (o.userData.laLawn) W.laLook.lawns.push(r);
        else if (laLookBox.min.y < 1.2 && (r.maxX - r.minX) < 80 && (r.maxZ - r.minZ) < 80) {
          r.minX -= 0.25; r.maxX += 0.25; r.minZ -= 0.25; r.maxZ += 0.25;
          W.laLook.blocks.push(r);
        }
      });
    }

// --- Grass and flowers near the camera (scatter.js's ring, LA's ground) --------------------------------
function laLookGrassMeshes(W, cap) {
      const L = W.laLook;
      if (L.grass && L.grass.userData.cap >= cap) return;
      [L.grass, L.flowers].forEach(m => { if (m) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } });
      const make = (geo, n) => {
        const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
        mat.onBeforeCompile = scatGrassShader;
        const m = new THREE.InstancedMesh(geo, mat, n);
        m.userData = { cap: n, noShadow: true, solidPass: 'soft plants bend aside' };   // (js/solid.js: a flower stopped the bike)
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
        m.castShadow = false;
        m.receiveShadow = true;
        m.count = 0;
        m.layers.set(LA_LAYER);
        W.group.add(m);
        return m;
      };
      L.grass = make(grassTuftGeometry(), cap);
      L.flowers = make(scatFlowerGeometry(), Math.ceil(cap * 0.15));
      L.grass.userData.fx = 'grass'; L.flowers.userData.fx = 'flowers';
      L.gx = 1e9;
    }

// Where grass grows in LA: on a lawn's top, or on the green lower hills (the ground's own green there);
// the height there, or null (laLookOnLawn says which)
let laLookOnLawn = false;
function laLookGrassY(W, x, z, lawns, blocks) {
      for (let i = 0; i < blocks.length; i++) { const b = blocks[i]; if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return null; }
      for (let i = 0; i < lawns.length; i++) { const b = lawns[i]; if (x > b.minX + 0.3 && x < b.maxX - 0.3 && z > b.minZ + 0.3 && z < b.maxZ - 0.3) { laLookOnLawn = true; return b.y; } }
      laLookOnLawn = false;
      const lx = x - LA_ORIGIN.x, lz = z - LA_ORIGIN.z, py = lz / LA_K + 746;
      if (py >= LA_PLAN.hillsFoot) return null;
      const y = laGroundLocal(lx, lz);
      return y > 0.4 && y < 8 ? y : null;
    }

const laLookM4 = new THREE.Matrix4(), laLookQ = new THREE.Quaternion(), laLookS = new THREE.Vector3(), laLookP = new THREE.Vector3(), laLookUp = new THREE.Vector3(0, 1, 0), laLookC = new THREE.Color();
const LA_LOOK_LAWN = new THREE.Color(0x6b7e47), LA_LOOK_HILL = new THREE.Color(0x6e8644);
// (no allocation in the frame: one reused context, reused near-lists and spheres, a numeric key)
const laLookRingCtx = { W: null, L: null, tx: 0, tz: 0, R: 0, Ri: 0, ox: 0, oz: 0, flowerChance: 0, k: 0, kf: 0, lawns: [], blocks: [] };
function laLookNear(list, out, tx, tz, R) {
      out.length = 0;
      for (let i = 0; i < list.length; i++) { const r = list[i]; if (r.maxX > tx - R - 1 && r.minX < tx + R + 1 && r.maxZ > tz - R - 1 && r.minZ < tz + R + 1) out.push(r); }
      return out;
    }
function laLookRing(C, cell, rMin, rMax, sizeK, layer) {
      const L = C.L, tx = C.tx, tz = C.tz, R = C.R, Ri = C.Ri;
      const n = Math.ceil(rMax / cell), cx = Math.round(tx / cell), cz = Math.round(tz / cell);
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        const gi = cx + i, gj = cz + j;
        if (grassHash(gi, gj, 1 + layer * 10) > 0.92) continue;
        const x = gi * cell + (grassHash(gi, gj, 2 + layer * 10) - 0.5) * cell * 0.95, z = gj * cell + (grassHash(gi, gj, 3 + layer * 10) - 0.5) * cell * 0.95;
        const d = Math.hypot(x - tx, z - tz);
        if (d > rMax || d < rMin) continue;
        const thin = (d - Ri * 0.5) / (R - Ri * 0.5);
        if (thin > 0 && grassHash(gi, gj, 7 + layer * 10) < thin * 0.55) continue;
        const y = laLookGrassY(C.W, x, z, C.lawns, C.blocks);
        if (y === null) continue;
        const fade = Math.min(1, (R - d) / (R * 0.25)), hs = grassHash(gi, gj, 4 + layer * 10);
        laLookQ.setFromAxisAngle(laLookUp, grassHash(gi, gj, 5 + layer * 10) * Math.PI * 2);
        if (C.flowerChance && C.kf < L.flowers.userData.cap && grassHash(gi, gj, 8 + layer * 10) < C.flowerChance * (0.6 + 0.8 * Math.sin(x * 0.21 + z * 0.17) ** 2)) {
          const fs = (0.5 + hs * 0.3) * (0.4 + 0.6 * fade) * sizeK;
          laLookM4.compose(laLookP.set(x - C.ox, y - 0.01, z - C.oz), laLookQ, laLookS.set(fs, fs * (0.8 + hs * 0.5), fs));
          L.flowers.setMatrixAt(C.kf, laLookM4);
          const pc = SCAT_PETALS[Math.floor(grassHash(Math.floor(x / 3), Math.floor(z / 3), 9) * SCAT_PETALS.length)];
          L.flowers.setColorAt(C.kf, laLookC.setRGB(pc[0], pc[1], pc[2]));
          C.kf++;
          continue;
        }
        if (C.k >= L.grass.userData.cap) continue;
        const sz = (0.28 + hs * 0.28) * (0.35 + 0.65 * fade) * sizeK;
        laLookM4.compose(laLookP.set(x - C.ox, y - 0.01, z - C.oz), laLookQ, laLookS.set(sz * 1.4, sz * (0.85 + 0.3 * grassHash(gi, gj, 6 + layer * 10)), sz * 1.4));
        L.grass.setMatrixAt(C.k, laLookM4);
        laLookC.copy(laLookOnLawn ? LA_LOOK_LAWN : LA_LOOK_HILL).multiplyScalar((0.82 + grassHash(gi, gj, 6) * 0.4) * 1.35);   // (blades are lit edge-on: a little brighter than the lawn reads)
        if (grassHash(gi >> 2, gj >> 2, 11) > 0.7) laLookC.setRGB(laLookC.r * 1.15, laLookC.g * 1.07, laLookC.b * 0.88);
        L.grass.setColorAt(C.k, laLookC);
        C.k++;
      }
    }
function laLookGrassFrame(W) {
      const L = W.laLook, q = graphics(), R = q.grassRadius || 0;
      if (!L || !R || typeof controls === 'undefined' || !controls || typeof grassTuftGeometry !== 'function') {
        if (L && L.grass) { L.grass.visible = false; L.flowers.visible = false; }
        return;
      }
      const G = LOOK.grass, ci = G.innerCell, co = G.outerCell, Ri = Math.min(R, G.innerR);
      const cap = Math.ceil(Math.PI * Ri * Ri / (ci * ci) + Math.PI * Math.max(0, R * R - Ri * Ri) / (co * co) + 64);
      laLookGrassMeshes(W, cap);
      const cam = camera.position, tgt = controls.target;
      const tx = tgt.x + (cam.x - tgt.x) * 0.4, tz = tgt.z + (cam.z - tgt.z) * 0.4;
      const far = cam.y - laGroundWorld(cam.x, cam.z) > 45;
      L.grass.visible = !far;
      L.flowers.visible = !far && Boolean(q.flowers);
      // (LA has no seasons: the key is the radius and the flowers)
      const key = R * 2 + (q.flowers ? 1 : 0);
      const now = performance.now();
      if (far || (Math.hypot(tx - L.gx, tz - L.gz) < R * 0.12 && (key === L.gkey || now - (L.gat || 0) < 1500))) return;
      L.gx = tx; L.gz = tz; L.gkey = key; L.gat = now;
      const C = laLookRingCtx;
      C.W = W; C.L = L; C.tx = tx; C.tz = tz; C.R = R; C.Ri = Ri; C.ox = W.group.position.x; C.oz = W.group.position.z;
      C.flowerChance = q.flowers ? G.flowerChance * 0.7 : 0; C.k = 0; C.kf = 0;
      laLookNear(L.lawns, C.lawns, tx, tz, R);
      laLookNear(L.blocks, C.blocks, tx, tz, R);
      laLookRing(C, ci, 0, Ri, 1, 0);
      if (R > Ri) laLookRing(C, co, Ri, R, 1.35, 1);
      L.grass.count = C.k;
      L.flowers.count = C.kf;
      const gy = laGroundWorld(tx, tz);
      for (let i = 0; i < 2; i++) {
        const mm = i ? L.flowers : L.grass;
        if (!mm.geometry.boundingSphere) mm.geometry.boundingSphere = new THREE.Sphere();
        if (!mm.boundingSphere) mm.boundingSphere = new THREE.Sphere();
        mm.geometry.boundingSphere.center.set(tx - C.ox, gy, tz - C.oz); mm.geometry.boundingSphere.radius = R + 2;
        mm.boundingSphere.copy(mm.geometry.boundingSphere);
        mm.instanceMatrix.needsUpdate = true;
        if (mm.instanceColor) mm.instanceColor.needsUpdate = true;
      }
    }

// --- Water: the home water shader (realism.js + look.js: reflections of the town, sun glitter, shore foam,
// rain rings) on the Pacific and the fountains, each with LA's own depth map ---------------------------
// depth (0-8 units) of LA's sea over the shelf west of the beach; outside the box the shader reads deep water
function laLookDepthTexture(W, box, cols, rows, depthAt) {
      const data = new Uint8Array(cols * rows * 4);
      for (let j = 0; j < rows; j++) {
        const z = box.y + (j + 0.5) / rows * box.w;
        for (let i = 0; i < cols; i++) data[(j * cols + i) * 4] = Math.round(Math.max(0, Math.min(8, depthAt(box.x + (i + 0.5) / cols * box.z, z))) / 8 * 255);
      }
      const t = new THREE.DataTexture(data, cols, rows, THREE.RGBAFormat);
      t.magFilter = t.minFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      laLookInit(W).textures.push(t);
      return t;
    }
function laLookWater(W, box, tex) {
      if (typeof makeRealisticWaterMaterial !== 'function') return null;
      const mat = makeRealisticWaterMaterial({ depthTexture: tex, depthBox: box });
      const u = mat.userData.uniforms;
      if (u.waterNormals && u.waterNormals.value) laLookInit(W).textures.push(u.waterNormals.value);
      mat.userData.laLook = 'water'; mat.userData.finish = 'water';   // (its own finish: without it js/lamap.js took it for a floor and laid stone over the sea, rough and without a reflection)
      W.laLook.waters.push(mat);
      return mat;
    }
// The Pacific: the shelf from 12 units up the beach to 90 out, along the coast as far as the surf runs (60 past the
// map's north end, LA_SOUTH_REACH past its south end with the ground skirt, js/lamap.js); outside that box the
// shader reads deep water. The waterline runs on a slant
// (laBeachEdge), so the box spans from 90 out of its furthest west to 12 up from its furthest east, and the map has
// texels enough (256 by 832, about 1.6 by 1.2 units) that the shallows and foam step under half a unit a row along
// the slant. The depth is the ground's own shape (laGroundWorld) all the way, the waterline carried on past the map
// (the box in world units, { x, z, w, d }: from b, the LA world's bounds)
function laLookSeaBox(b) {
      const z0 = b.minZ - 60, z1 = b.maxZ + (typeof LA_SOUTH_REACH === 'number' ? LA_SOUTH_REACH : 60);
      const xs = typeof laBeachEdge === 'function' ? [z0, z1].map(z => laBeachEdge(z - LA_ORIGIN.z)).concat([LA_BEACH_EDGE]) : [LA_BEACH_EDGE];
      const west = LA_ORIGIN.x + Math.min(...xs), east = LA_ORIGIN.x + Math.max(...xs);
      return { x: west - 90, z: z0, w: east - west + 102, d: z1 - z0 };
    }
function laLookSeaMaterial(W) {
      const B = laLookSeaBox(W.bounds), box = new THREE.Vector4(B.x, B.z, B.w, B.d);
      const tex = laLookDepthTexture(W, box, 256, 832, (x, z) => LA_SEA_Y - laGroundWorld(x, z));
      const mat = laLookWater(W, box, tex);
      // the Pacific's own blue-green; and nothing shows through it from 2.7 down, so the floor stops there (js/lamap.js laGroundSunk)
      if (mat) { const u = mat.userData.uniforms; mat.color.setHex(0x1a4c5a); u.deepColor.value.setHex(0x133b46); mat.userData.laSea = true; mat.envMapIntensity = 0.7; mat.defines.KELO_NO_WAKES = ''; u.waterDeepA.value = 1; u.waterDeepAt.value.set(1.4, 2.7); }
      return mat;
    }
// A fountain basin: shallow clear water everywhere (one texel, about 0.5 deep)
function laLookFountainMaterial(W) {
      laLookInit(W);
      if (W.laLook.fountain !== undefined) return W.laLook.fountain;
      const tex = laLookDepthTexture(W, new THREE.Vector4(0, 0, 1, 1), 1, 1, () => 0.5);
      W.laLook.fountain = laLookWater(W, new THREE.Vector4(-1e6, -1e6, 2e6, 2e6), tex);
      return W.laLook.fountain;
    }
function laLookWaterFrame(W, t) {
      const L = W.laLook;
      if (!L || !L.waters.length) return;
      const rain = typeof rainShown !== 'undefined' ? rainShown : 0, rip = rain * (graphics().rainRipples || 0);
      // the sky alone for the reflections, as the lake has it (realism.js updateEnvironment: skyEnvTarget, made
      // again when the light changes); without it the sea took the scene's photo light and read near-black on Low
      const sky = typeof skyEnvTarget !== 'undefined' && skyEnvTarget ? skyEnvTarget.texture : null;
      // (the sun just down: the sky is still bright, and the water under it was nearly black close up)
      const S = typeof SKY_STATE !== 'undefined' ? SKY_STATE : null, dim = S ? (S.dusk || 0) * (1 - Math.min(1, (S.day || 0) * 1.6)) : 0;
      for (let i = 0; i < L.waters.length; i++) {
        if (L.waters[i].userData.laSea) L.waters[i].envMapIntensity = 0.7 + 3 * dim;
        if (sky && L.waters[i].envMap !== sky) { L.waters[i].envMap = sky; L.waters[i].needsUpdate = true; }
        const u = L.waters[i].userData.uniforms;
        u.waterTime.value = t; u.waterRain.value = rain; u.waterRipples.value = rip;
      }
    }

// --- Contact shadows: soft dark footprints under LA's buildings, trees and palms (scatter.js's texture and
// strength), one instanced mesh on LA_LAYER, laid when LA is built -------------------------------------
function laLookContactSpots(W) {
      const out = [], C = LOOK.contact, ox = LA_ORIGIN.x, oz = LA_ORIGIN.z;
      // buildings: each lot that has one (its own height or a detailed builder's), a little bigger than the lot
      LA_LOTS.forEach(lot => {
        if (lot.key === 'park' || !(lot.h || (W.done && W.done[lot.key]))) return;
        const L = laLotLocal(lot);
        out.push({ x: ox + L.cx, z: oz + L.cz, y: 0.12, w: L.w + C.buildingPad * 2, d: L.d + C.buildingPad * 2, k: 0.8 });
      });
      (W.laLook.treeSpots || []).forEach(t => out.push({ x: ox + t.x, z: oz + t.z, y: t.y + 0.03, w: t.r, d: t.r, k: 1 }));
      (W.palmSpots || []).forEach(p => out.push({ x: ox + p.x, z: oz + p.z, y: laGroundLocal(p.x, p.z) + LA_CURB + 0.02, w: 3.2, d: 3.2, k: 0.7 }));
      return out;
    }
function laLookContact(W) {
      const L = W.laLook;
      if (!graphics().contactShadows || typeof scatContactTexture !== 'function') { if (L.contact) L.contact.visible = false; return; }
      if (L.contact) { L.contact.visible = true; return; }
      const spots = laLookContactSpots(W);
      if (!spots.length) return;
      const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      const tex = scatContactTexture();
      L.textures.push(tex);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      mat.onBeforeCompile = sh => {
        sh.uniforms.contactK = scatContactK;
        sh.fragmentShader = 'uniform float contactK;\nvarying float vKeloContact;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb = mix( vec3( 1.0 ), diffuseColor.rgb, contactK * vKeloContact );');
        sh.vertexShader = 'attribute float contactStrength;\nvarying float vKeloContact;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvKeloContact = contactStrength;');
      };
      mat.customProgramCacheKey = () => 'la-contact';
      const m = new THREE.InstancedMesh(geo, mat, spots.length), str = new Float32Array(spots.length);
      const ox = W.group.position.x, oz = W.group.position.z;
      spots.forEach((sp, i) => {
        laLookM4.compose(laLookP.set(sp.x - ox, sp.y, sp.z - oz), laLookQ.identity(), laLookS.set(sp.w, 1, sp.d));
        m.setMatrixAt(i, laLookM4);
        str[i] = sp.k;
      });
      geo.setAttribute('contactStrength', new THREE.InstancedBufferAttribute(str, 1));
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
      m.castShadow = m.receiveShadow = false;
      m.renderOrder = -1;
      m.userData = { noShadow: true, fx: 'contact shadows', laKeep: true };
      m.layers.set(LA_LAYER);
      W.group.add(m);
      L.contact = m;
    }

// --- Sky and air: the home clouds over LA, the air motes in LA, flags on LA's roofs and pier ------------
// The clouds drift and wrap round the home valley (realism.js, wind.js siteWrapCloud): while he is in LA the
// whole group is shifted over LA, and put back when he leaves (laLookSkyOff)
function laLookSkyOn(W) {
      if (typeof cloudGroup === 'undefined' || !cloudGroup || typeof SITE === 'undefined' || !SITE.valley) return;
      const V = SITE.valley, b = W.bounds;
      cloudGroup.position.set((b.minX + b.maxX) / 2 - (V.minX + V.maxX) / 2, 0, (b.minZ + b.maxZ) / 2 - (V.minZ + V.maxZ) / 2);
    }
function laLookSkyOff() {
      if (typeof cloudGroup !== 'undefined' && cloudGroup) cloudGroup.position.set(0, 0, 0);
    }
// (the motes are rebuilt when the graphics level changes: put them on LA's layer each time)
function laLookAirFrame() {
      if (typeof ambAir !== 'undefined' && ambAir && !ambAir.layers.isEnabled(LA_LAYER)) ambAir.layers.enable(LA_LAYER);
      if (typeof cloudGroup !== 'undefined' && cloudGroup && cloudGroup.position.x === 0 && laWorld) laLookSkyOn(laWorld);
    }

// Flags: the home flags' cloth shader (ambience.js: it ripples and streams with the shown wind), LA's own
// pennants on the towers' roofs, the station hall and along the pier; the same draw-call budget (one cloth
// material, one pole material)
function laLookFlagTexture() {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
      const g = cv.getContext('2d');
      // three pennant designs side by side down the sheet is overkill: one flag, LA's colours (sea blue, gold, white)
      g.fillStyle = '#1d4e89'; g.fillRect(0, 0, 128, 64);
      g.fillStyle = '#f2c230'; g.fillRect(0, 22, 128, 20);
      g.fillStyle = '#f6f3ea'; g.fillRect(0, 28, 128, 8);
      g.fillStyle = '#f6f3ea'; g.beginPath(); g.arc(30, 32, 11, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1d4e89'; g.beginPath(); g.arc(30, 32, 6, 0, Math.PI * 2); g.fill();
      return new THREE.CanvasTexture(cv);
    }
const laLookRay = new THREE.Raycaster();
function laLookRoofY(W, lx, lz) {
      laLookRay.set(laLookP.set(lx, 200, lz), new THREE.Vector3(0, -1, 0)); laLookRay.far = 260;
      const hits = laLookRay.intersectObjects(W.group.children, true).filter(h => h.object.isMesh && h.object.visible && !h.object.isInstancedMesh && !(h.object.material && h.object.material.transparent));
      return hits.length ? hits[0].point.y : null;
    }
// The promenade's four flag poles: on the boardwalk 0.6 in from its seaward (west) edge, so neither on the sand nor
// in its bike path down the landward side (js/laboulevard.js), nor out in the street ends at its back
function laPromenadeFlagSpots(pr) {
      const out = [];
      for (let i = 0; i < 4; i++) out.push({ x: pr.x0 + 0.6, z: -120 + i * 80 });
      return out;
    }
function* laLookFlags(W) {
      if (!graphics().flags || typeof FOLIAGE_WIND === 'undefined') return;
      const spots = [];
      ['towerA', 'towerB', 'towerC', 'towerD'].forEach(k => { const L = laLot(k); if (L) spots.push({ x: L.x0 + (L.x1 - L.x0) * 0.25, z: L.z0 + (L.z1 - L.z0) * 0.25, roof: true }); });
      const st = W.station && W.station.street;
      if (st) spots.push({ x: st.x - LA_ORIGIN.x, z: st.z - LA_ORIGIN.z - 6, roof: true });
      // along the promenade by the beach, on tall poles (laPromenadeFlagSpots)
      if (W.promenade) laPromenadeFlagSpots(W.promenade).forEach(q => spots.push({ x: q.x, z: q.z, pole: laM(9) }));
      W.group.updateMatrixWorld(true);
      const group = new THREE.Group();
      group.name = 'la-flags';
      const clothGeo = new THREE.PlaneGeometry(1.5, 0.8, 12, 4).translate(0.75, 0, 0);
      const tex = laLookFlagTexture();
      W.laLook.textures.push(tex);
      const clothMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
      clothMat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, FOLIAGE_WIND);
        sh.vertexShader = 'uniform float keloWindTime; uniform float keloWindLean; uniform float keloWindSpeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
	{
		float u = position.x / 1.5;
		float k = 0.25 + keloWindLean * 3.0;
		transformed.z += sin( position.x * 3.2 - keloWindTime * ( 2.0 + keloWindSpeed ) ) * 0.14 * u * ( 0.5 + k );
		transformed.y -= u * u * 0.25 * ( 1.0 - min( 1.0, k ) );
	}`);
      };
      clothMat.customProgramCacheKey = () => 'la-flag';
      const poleMat = new THREE.MeshStandardMaterial({ color: 0xd9dde0, roughness: 0.35, metalness: 0.7 });
      const cloths = [];
      for (const s of spots) {
        yield;
        const y0 = s.roof ? laLookRoofY(W, s.x, s.z) : laGroundLocal(s.x, s.z) + LA_CURB;
        if (y0 === null) continue;
        // real size: a 3 x 1.6 m flag on a 6 m roof pole (or a 9 m street pole); the home cloth is 1.5 x 0.8 units
        const H = s.pole || laM(6), k = laM(3) / 1.5;
        const mast = new THREE.Group();
        mast.position.set(s.x, y0, s.z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(laM(0.04), laM(0.06), H, 6), poleMat);
        pole.position.y = H / 2;
        pole.castShadow = true;
        const cloth = new THREE.Mesh(clothGeo, clothMat);
        cloth.scale.setScalar(k);
        cloth.position.y = H - 0.8 * k / 2 - 0.1;
        cloth.castShadow = true;
        mast.add(pole, cloth);
        group.add(mast);
        cloths.push(cloth);
      }
      group.userData.fx = 'flags';
      group.userData.laKeep = true;
      group.traverse(o => o.layers.enable(LA_LAYER));
      W.group.add(group);
      W.laLook.flags = cloths;
    }
// The flags stream downwind (as ambience.js turns the home ones)
function laLookFlagFrame(W, t) {
      const F = W.laLook.flags;
      if (!F || typeof windShown === 'undefined') return;
      const a = -(windShown.angle || 0) + Math.sin(t * 0.7) * 0.15;
      for (let i = 0; i < F.length; i++) F[i].rotation.y = a;
    }

// --- Rain: wet streets and puddles, from the weather's own wetness (weather.js wetShown: it wets with the
// rain and dries slowly after); the home town's roads do the same (realism.js) ------------------------
// wet: [roughness, env intensity, colour kept], on Low only: on the others the shaders wet every thing by themselves (js/matterstate.js), and
// with this on top the streets were wetted twice and threw the sun back like glass
const LA_LOOK_WET = { asphalt: [0.72, 1.05, 0.6], sidewalk: [0.7, 1.0, 0.72], promenade: [0.7, 1.0, 0.72], concrete: [0.72, 1.0, 0.74], concreteDark: [0.72, 1.0, 0.74], curb: [0.72, 1.0, 0.74] };
const LA_LOOK_WET_KEYS = Object.keys(LA_LOOK_WET);
function laLookPuddles(W) {
      const S = W.streets;
      if (!S) return;
      const spots = [];
      let n = 0;
      const H = LA_ROAD_HALF;
      // in the gutter of each block's street, here and there (a fixed hash, so they are always in the same places)
      (S.hs || []).forEach(st => { for (let x = st.a + 10; x < st.b - 10; x += 23) if (scatHash(++n, 3) < 0.45) spots.push([x, st.z + (scatHash(n, 4) < 0.5 ? -1 : 1) * (H - 1.4 - scatHash(n, 5) * 1.6), 1.4 + scatHash(n, 6) * 1.6]); });
      (S.vs || []).forEach(st => { for (let z = st.a + 10; z < st.b - 10; z += 23) if (scatHash(++n, 3) < 0.45) spots.push([st.x + (scatHash(n, 4) < 0.5 ? -1 : 1) * (H - 1.4 - scatHash(n, 5) * 1.6), z, 1.4 + scatHash(n, 6) * 1.6]); });
      // and in the lanes, where the wheels have worn the asphalt (a few per block, either side of the centre)
      (S.hs || []).forEach(st => { for (let x = st.a + 18; x < st.b - 18; x += 37) if (scatHash(++n, 13) < 0.5) spots.push([x, st.z + (scatHash(n, 14) < 0.5 ? -1 : 1) * (2.2 + scatHash(n, 15) * 6), 1.8 + scatHash(n, 16) * 2.2]); });
      (S.vs || []).forEach(st => { for (let z = st.a + 18; z < st.b - 18; z += 37) if (scatHash(++n, 13) < 0.5) spots.push([st.x + (scatHash(n, 14) < 0.5 ? -1 : 1) * (2.2 + scatHash(n, 15) * 6), z, 1.8 + scatHash(n, 16) * 2.2]); });
      if (!spots.length) return;
      const mat = new THREE.MeshStandardMaterial({ color: 0x2c333d, roughness: 0.02, metalness: 0.45, envMapIntensity: 2.0, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      if (typeof materialReflections === 'function') mat.envMap = materialReflections();
      puddleOutline(mat);
      const geo = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
      const m = new THREE.InstancedMesh(geo, mat, spots.length);
      spots.forEach(([x, z, r], i) => {
        laLookQ.setFromAxisAngle(laLookUp, scatHash(i, 7) * Math.PI);
        laLookM4.compose(laLookP.set(x, 0.07, z), laLookQ, laLookS.set(r * 1.4, 1, r * 0.8));   // (on the asphalt: its top is 0.06)
        m.setMatrixAt(i, laLookM4);
      });
      m.computeBoundingSphere();
      m.castShadow = m.receiveShadow = false;
      m.visible = false;
      m.userData = { noShadow: true, fx: 'puddles', laKeep: true };
      m.layers.set(LA_LAYER);
      W.group.add(m);
      W.laLook.puddles = m;
    }
// The street materials (laMaterials) are shared by every LA visit: what the rain changed goes back to the dry
// look taken before the first wet frame, when he leaves and before a level change re-finishes them.
function laLookWetRestore(W) {
      const L = W.laLook;
      if (!L) return;
      if (L.dry) {
        const M = laMaterials();
        for (let i = 0; i < LA_LOOK_WET_KEYS.length; i++) {
          const k = LA_LOOK_WET_KEYS[i], m = M[k], d = L.dry[k];
          if (!m || !d) continue;
          m.roughness = d[0]; m.envMapIntensity = d[1]; m.color.copy(d[2]);
        }
      }
      L.dry = null;
      L.wetAt = undefined;
    }
function laLookWetFrame(W) {
      const wet = typeof wetShown !== 'undefined' ? wetShown : 0, M = laMaterials(), L = W.laLook;
      if (!L.dry) { L.dry = {}; LA_LOOK_WET_KEYS.forEach(k => { if (M[k]) L.dry[k] = [M[k].roughness, M[k].envMapIntensity, M[k].color.clone()]; }); }
      const own = typeof matterWets === 'function' && matterWets(), at = wet + (own ? 10 : 0);
      if (Math.abs(at - (L.wetAt === undefined ? -1 : L.wetAt)) < 0.004) return;
      L.wetAt = at;
      for (let i = 0; i < LA_LOOK_WET_KEYS.length; i++) {
        const k = LA_LOOK_WET_KEYS[i], m = M[k], d = L.dry[k], w = LA_LOOK_WET[k];
        if (!m || !d) continue;
        const q = own ? 0 : wet;
        m.roughness = d[0] + (Math.min(w[0], d[0]) - d[0]) * q;
        m.envMapIntensity = d[1] + (Math.max(w[1], d[1]) - d[1]) * q;
        m.color.copy(d[2]).multiplyScalar(1 - (1 - w[2]) * q);
      }
      if (L.puddles) { L.puddles.material.opacity = Math.min(1, Math.max(0, wet - 0.2) / 0.5) * 0.8; if (L.puddles.material.userData.fill) L.puddles.material.userData.fill.value = wet; L.puddles.visible = L.puddles.material.opacity > 0.01; }
    }

// --- The graphics level changes while he is in LA: LA follows (the photo sets on or off, the terrain's blend,
// contact shadows, flags); grass and air read the level every frame ---------------------------------
// The glow round lamps and signs (the bloom pass, js/look.js) spreads each bright spot over five widths, the widest as wide as
// the picture. Home has a few small lamps; LA has whole neon signs and strings of bulbs, and their widest glow lay over all of
// it as a blue, pink or yellow fog (BUG-161). In LA the glow keeps close to the lamp: the two wide ones go.
// (closer still, BUG-754: a row of lamps at 22:00 stood there like a row of suns)
const LA_GLOW = { factors: [0.7, 0.3, 0.07, 0, 0], radius: 0 };
const laGlow = { pass: null, factors: null, radius: 0 };
function laLookGlow(on) {
      const p = typeof bloomPass !== 'undefined' ? bloomPass : null, G = laGlow;
      if (G.pass && (!on || G.pass !== p)) { G.pass.compositeMaterial.uniforms.bloomFactors.value = G.factors; G.pass.radius = G.radius; G.pass = null; }
      if (!on || !p || G.pass || !p.compositeMaterial) return;
      const u = p.compositeMaterial.uniforms.bloomFactors;
      G.pass = p; G.factors = u.value; G.radius = p.radius;
      u.value = LA_GLOW.factors; p.radius = LA_GLOW.radius;
    }
// (a change of graphics level makes a new pass; looking at home from LA is home's glow)
function laLookGlowFrame() { if (laGlow.pass !== (typeof bloomPass !== 'undefined' ? bloomPass : null) && typeof laView !== 'undefined' && laView.world !== 'home') laLookGlow(true); }
function laLookRefinish(W) {
      const q = graphics(), L = W.laLook;
      laLookWetRestore(W);   // (dry first: the next wet frame takes its baseline from the new finish)
      if (typeof laPbrMaterials === 'function') laPbrMaterials(laMaterials());
      if (typeof laDressAllBuildings === 'function') laDressAllBuildings(W);
      if (L.terrain) {
        const d = L.terrain.defines;
        if (d.KELO_BLEND !== (q.groundBlend || 0) || d.KELO_DETAIL !== q.terrainDetail) { d.KELO_BLEND = q.groundBlend || 0; d.KELO_DETAIL = q.terrainDetail; L.terrain.needsUpdate = true; }
      }
      laLookContact(W);
      if (L.flags) L.flags.forEach(f => { f.parent.visible = Boolean(q.flags); });
      L.gx = 1e9;
    }
if (typeof lookApplyLevelExtras === 'function') {
  const laLookBaseLevelExtras = lookApplyLevelExtras;
  lookApplyLevelExtras = function () {
      laLookBaseLevelExtras.apply(this, arguments);
      // LA's own five ground pictures follow the level's anisotropy, as realism.js does for TERRAIN_TEXTURES
      if (typeof laWorld !== 'undefined' && laWorld && laWorld.laLook && typeof renderer !== 'undefined' && renderer) {
        const a = Math.min(graphics().anisotropy || 1, renderer.capabilities.getMaxAnisotropy());
        laWorld.laLook.textures.forEach(t => { if (t && t.anisotropy !== a) { t.anisotropy = a; if (t.image) t.needsUpdate = true; } });
      }
      if (typeof laTrip !== 'undefined' && laTrip.inLA && laWorld && laWorld.laLook) try { laLookRefinish(laWorld); } catch (e) { console.warn('LA refinish', e); }
    };
}

// --- The palms other builders asked for after the street palms were planted ---------------------------
// lacoast.js (the beach-shop plaza) and lamotors.js (the display lot) add to W.palmExtra, but laPalms (lacity.js)
// has already run by then and nothing read it: those palms were never built. Planted here, after every builder.
// (lacoast gives world points, lamotors LA-local ones: anything past half LA_ORIGIN is a world point.)
function laLookExtraPalms(W) {
      const list = W.palmExtra || [];
      if (!list.length || typeof laPalms !== 'function') return 0;
      const half = Math.abs(LA_ORIGIN.x) / 2;
      const spots = list.map(p => (Math.abs(p.x) > half ? { x: p.x - LA_ORIGIN.x, z: p.z - LA_ORIGIN.z } : { x: p.x, z: p.z }));
      laPalms(W, spots);
      W.palmSpots = (W.palmSpots || []).concat(spots);
      return spots.length;
    }

// --- Hooked into the LA build (after the detailed builders, before the massings and the dressing) -----------
LA_BUILDERS.push(function* laLookBuild(W) {
      laLookInit(W);
      laLookBakeHeights(W);
      yield;
      yield* laLookJoinTrees(W);
      yield;
      W.laLook.extraPalms = laLookExtraPalms(W);
      yield;
      laLookContact(W);
      yield;
      yield* laLookFlags(W);
      yield;
      laLookPuddles(W);
      const prevDispose = W.dispose;
      W.dispose = () => { laLookSkyOff(); if (typeof prevDispose === 'function') prevDispose(); };
      W.ticks.push((t) => { laLookGlowFrame(); laLookGrassFrame(W); laLookWaterFrame(W, t); laLookFlagFrame(W, t); laLookAirFrame(); laLookWetFrame(W); });
      W.ticks.push((t, dt) => laLookFountainFrame(W, t, dt || 0.016));
    });

// --- Trees: the home broadleaf (leaf cards, GPU sway) at LA's size -------------------------------------
// buildNaturalLeafyTree (realism.js, with scatter.js's leaf cards, sway and variety) is about 3.2 units
// tall; LA's park and plaza trees are 7-9 m (about 11-15 units). They get LA's own copies of the home leaf
// and bark materials: the home seasons don't turn them (LA's seasons wait for Jeremiah's decision).
const laLookTreeMats = new Map();
function laLookTreeMat(m) {
      if (!laLookTreeMats.has(m)) {
        const c = m.clone();
        // (always summer's: a copy made in autumn or winter starts from the leaf's own colour, and shown)
        if (m.userData.baseColor !== undefined) c.color.setHex(m.userData.baseColor);
        c.visible = true;
        delete c.userData.seasonal; delete c.userData.autumn; delete c.userData.baseColor;
        c.onBeforeCompile = m.onBeforeCompile;
        if (m.customProgramCacheKey) c.customProgramCacheKey = m.customProgramCacheKey;
        c.userData.laShared = true;
        laLookTreeMats.set(m, c);
      }
      return laLookTreeMats.get(m);
    }
// A tree into `g` (LA-local x, z); false where the home tree builder is missing
function laLookTree(g, x, yBase, z, scale = 1, seed = 0) {
      if (typeof buildNaturalLeafyTree !== 'function') return false;
      let s = (seed + 1) * 9301 + 49297;
      const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const tree = buildNaturalLeafyTree(rng, seed % 6);
      tree.traverse(o => { if (o.isMesh) { o.material = laLookTreeMat(o.material); o.castShadow = true; o.receiveShadow = true; } });
      const k = 3.9 * scale;
      tree.scale.multiplyScalar(k);
      tree.position.set(x, yBase, z);
      tree.userData.laKeep = true;          // laMergeStatic would drop the sway attribute
      tree.userData.laLookTree = { x, y: yBase, z, r: 1.15 * k };   // (r: the shadow's width under the crown)
      g.add(tree);
      return true;
    }
// After the builders: every LA tree joined by material into a few meshes (the sway stays in the geometry)
function* laLookJoinTrees(W) {
      const trees = [];
      W.group.traverse(o => { if (o.userData && o.userData.laLookTree) trees.push(o); });
      if (!trees.length || typeof scatJoinByMaterial !== 'function') return 0;
      const all = new THREE.Group();
      all.name = 'la-trees';
      W.group.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(W.group.matrixWorld).invert(), m4 = new THREE.Matrix4();
      W.laLook.treeSpots = trees.map(t => t.userData.laLookTree);
      for (const [k, t] of trees.entries()) {
        if (k % 12 === 11) yield;   // (all of them in one go, then the joining: a step of 25 to 35 ms)
        t.updateMatrixWorld(true);
        // (the home builder can nest its parts a level down: every mesh, at any depth)
        const parts = [];
        t.traverse(c => { if (c.isMesh) parts.push(c); });
        parts.forEach(c => {
          m4.multiplyMatrices(inv, c.matrixWorld);
          c.matrix.copy(m4); c.matrix.decompose(c.position, c.quaternion, c.scale);
          c.userData = {};
          all.add(c);
        });
        if (t.parent) t.parent.remove(t);
      }
      yield;
      W.group.add(all);
      const joined = scatJoinByMaterial(all, null);
      all.userData.fx = 'LA trees (leaf cards)';
      all.userData.laKeep = true;
      W.laLook.treeCount = trees.length;
      return joined.length;
    }

// --- Fountains (Jeremiah: "improve LA expansion fountain realism") --------------------------------------
// A real tiered plaza fountain (the reference: a stone two-tier city fountain, basin wall 0.45 m, water 0.35 m
// deep, a centre plume of about 3 m and arching jets of about 1.4 m), at LA_U (1.6 units a metre):
//   jets     GPU particles on true parabolas: nozzle speed v = sqrt(2 g h) for the jet's height h, g = 9.81 m/s²;
//            a stream near the nozzle that breaks into drops near the top, drifts a little with the shown wind,
//            and splashes where it lands; mist near the plume's top that catches the sun (Medium, High)
//   water    the home water shader (clear shallow water over a tiled floor), its own ripple and foam rings
//            where the jets land (waterWakes), and rain rings like the lake
//   overflow the upper bowl brim-full, a falling sheet from its lip into the pool, a foam ring where it lands
//   basin    stone wall and coping, the wet darker band inside, a tiled floor, a drain, nozzle fittings
//   night    underwater lights glow on the floor and light the spray; the pump runs 06:30-23:00 (as city
//            fountains are timed: off overnight, the water still and the lights out)
//   sound    the flowing water near either fountain while the pump runs (worldsfx.js asks laLookFountainSound)
const LA_LOOK_G = 9.81 * LA_U;
const laLookBuf = new THREE.Vector2();                     // gravity in units/s²
const LA_LOOK_PUMP = [6.5, 23];                    // the pump's hours
function laLookPumpOn() {
      const h = typeof SKY_STATE !== 'undefined' && Number.isFinite(SKY_STATE.hour) ? SKY_STATE.hour : (typeof worldNow === 'function' ? worldNow().hour : 12);
      return h >= LA_LOOK_PUMP[0] && h < LA_LOOK_PUMP[1];
    }
// A soft round dot for the drops and mist
let laLookDotTex = null;
function laLookDotTexture() {
      if (laLookDotTex) return laLookDotTex;
      const cv = document.createElement('canvas'); cv.width = cv.height = 32;
      const g = cv.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
      laLookDotTex = new THREE.CanvasTexture(cv);
      return laLookDotTex;
    }
// The pool floor: small blue-grey glazed tiles with pale grout
function laLookTileTexture() {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d');
      g.fillStyle = '#9aa3a6'; g.fillRect(0, 0, 128, 128);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const k = Math.sin(i * 12.9 + j * 78.2) * 43758.5, f = k - Math.floor(k);
        g.fillStyle = `rgb(${Math.round(28 + f * 22)},${Math.round(84 + f * 26)},${Math.round(110 + f * 26)})`;
        g.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
      }
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (typeof keloPictureTexture === 'function') keloPictureTexture(t);
      return t;
    }
// The falling sheet: thin vertical streaks of water, scrolled down
function laLookSheetTexture() {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
      const g = cv.getContext('2d');
      // a thin, even film (faint) with many fine brighter threads running down it
      g.fillStyle = 'rgb(46,46,46)'; g.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 260; i++) {
        const k = Math.sin(i * 91.7) * 43758.5, f = k - Math.floor(k), f2 = Math.abs((k * 7.13) % 1);
        g.fillStyle = `rgba(255,255,255,${0.12 + f * 0.35})`;
        g.fillRect(Math.floor(f2 * 256), Math.floor(f * 128), 1, 10 + f * 40);
      }
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(10, 1.2);
      return t;
    }

// The particle jets: one Points object per fountain. Each drop has its jet's nozzle, its start velocity, the
// time it lands on the water and a seed; the vertex shader places it from the time alone.
function laLookJetMaterial(W) {
      const tex = laLookDotTexture();
      return new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uG: { value: LA_LOOK_G }, uWind: { value: new THREE.Vector2(0, 0) }, uOn: { value: 1 }, uLight: { value: 0 }, uDay: { value: 1 },
          uPixel: { value: 800 }, map: { value: tex } },
        vertexShader: `attribute vec3 aVel; attribute vec4 aSeed; attribute vec2 aLand;
uniform float uTime; uniform float uG; uniform vec2 uWind; uniform float uOn; uniform float uPixel; uniform float uDay;
varying float vA; varying float vMist;
void main() {
	float tl = aLand.x, life = tl + 0.45;
	float age = mod( uTime + aSeed.x * life, life );
	vec3 p; float a = 1.0, size = 0.1;
	vMist = step( 0.965, aSeed.w );
	vec3 rnd = vec3( aSeed.y - 0.5, aSeed.z - 0.5, fract( aSeed.y * 7.3 + aSeed.z ) - 0.5 );
	if ( age < tl ) {
		float u = age / tl;
		p = position + aVel * uOn * age + vec3( 0.0, -0.5 * uG * age * age, 0.0 );
		a *= step( aLand.y - 0.02, p.y );
		// the stream breaks into drops past the top of its arc, and the wind takes them a little
		p += rnd * smoothstep( 0.42, 1.0, u ) * 0.55;
		p.xz += uWind * age * age;
		size = mix( 0.055, 0.09, u );
	} else {
		// a splash where it landed: drops jump and fall back
		float a2 = age - tl;
		vec3 land = position + aVel * uOn * tl + vec3( 0.0, -0.5 * uG * tl * tl, 0.0 );
		land.xz += uWind * tl * tl;
		p = land + vec3( rnd.x * 1.4, 1.1 + rnd.z * 0.8, rnd.y * 1.4 ) * a2 + vec3( 0.0, -0.5 * uG * a2 * a2, 0.0 );
		p.y = max( p.y, aLand.y );
		a = 1.0 - a2 / 0.45;
		size = 0.06;
	}
	// mist: big soft puffs near the top of the stream, seen best against the sun
	if ( vMist > 0.5 ) { size *= 6.0; a *= 0.07 * ( 0.4 + 0.6 * uDay ); }
	vA = a * uOn;
	vec4 mv = modelViewMatrix * vec4( p, 1.0 );
	gl_Position = projectionMatrix * mv;
	gl_PointSize = size * uPixel / max( - mv.z, 0.5 );
}`,
        fragmentShader: `uniform sampler2D map; uniform float uLight; uniform float uDay;
varying float vA; varying float vMist;
void main() {
	// soft round falloff: a drop is a small soft point, the mist a gaussian haze (no hard rim)
	float d = length( gl_PointCoord - 0.5 ) * 2.0;
	float a = ( vMist > 0.5 ? exp( - d * d * 3.5 ) * ( 1.0 - d ) : smoothstep( 1.0, 0.15, d ) ) * vA;
	if ( a < 0.01 ) discard;
	// daylight white-blue, lit warm from below at night by the pool lights
	vec3 c = mix( vec3( 0.86, 0.93, 1.0 ) * ( 0.35 + 0.65 * uDay ), vec3( 1.0, 0.92, 0.75 ), uLight * 0.8 );
	gl_FragColor = vec4( c, a * ( vMist > 0.5 ? 1.0 : 0.85 ) );
}`,
        transparent: true, depthWrite: false
      });
    }
// Drops for one jet: a nozzle (LA-local units), a jet height (m) and where it should come down (horizontal
// offset from the nozzle, units, 0 for straight up) and the water level it lands on
function laLookJetDrops(list, nozzle, heightM, reach, waterY, n) {
      const h = heightM * LA_U, vy = Math.sqrt(2 * LA_LOOK_G * h);
      // time to fall from the top back to the water level
      const tUp = vy / LA_LOOK_G, tDown = Math.sqrt(Math.max(0, 2 * (nozzle.y + h - waterY) / LA_LOOK_G)), tl = tUp + tDown;
      const vh = reach.len / tl;
      for (let i = 0; i < n; i++) {
        const k = list.length;
        const s = Math.sin(k * 12.9898 + 4.1) * 43758.5453, f1 = s - Math.floor(s), f2 = (s * 7.31) % 1, f3 = (s * 3.17) % 1;
        // (a little spread in the nozzle's aim: a real jet is not one line)
        list.push({ p: nozzle, v: [reach.dx * vh + (f2 - 0.5) * 0.25, vy * (0.97 + f3 * 0.05), reach.dz * vh + (f3 - 0.5) * 0.25], seed: [i / n, Math.abs(f2), Math.abs(f3), f1], land: [tl, waterY] });
      }
    }

function laLookFountain(W, g, x, z, radius = 7.5, opts = {}) {
      const L = laLookInit(W), q = graphics(), U = LA_U;
      const low = !q.normalDetail, many = low ? 0.4 : q.shafts ? 1 : 0.8   // (High: the level with light shafts);
      // real heights
      // (the basin stands on the ground surface: the plaza paving's top is 0.12, the park lawn's 0.14; a floor below
      // that was hidden under the paving)
      const base = 0.15, wallH = base + 0.45 * U, floorY = base + 0.01, waterY = floorY + 0.35 * U, copeT = 0.1 * U, copeW = 0.32 * U;
      const stone = new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.7 }), marble = new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.45 });
      const wet = new THREE.MeshStandardMaterial({ color: 0x8f877a, roughness: 0.22, metalness: 0.02 });
      const brass = new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.35, metalness: 0.85 });
      if (typeof finishMaterial === 'function') { finishMaterial(stone, 'stone'); finishMaterial(marble, 'marble'); }
      wet.userData.finish = 'wet stone';
      // the basin: the wall, the coping on it, the wet band inside (splashed and lapped), the tiled floor, the drain
      // (an open ring: a solid cylinder's top would lid the whole pool at the rim, hiding the water and floor)
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.06, wallH, 40, 1, true), stone);
      wall.position.set(x, wallH / 2, z); wall.castShadow = wall.receiveShadow = true; g.add(wall);
      const cope = new THREE.Mesh(new THREE.RingGeometry(radius - copeW * 0.6, radius + copeW * 0.5, 48).rotateX(-Math.PI / 2), marble);
      cope.position.set(x, wallH + 0.005, z); g.add(cope);
      const copeEdge = new THREE.Mesh(new THREE.CylinderGeometry(radius + copeW * 0.5, radius + copeW * 0.5, copeT, 48, 1, true), marble);
      copeEdge.position.set(x, wallH - copeT / 2 + 0.004, z); g.add(copeEdge);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(radius - copeW * 0.6 + 0.01, radius - copeW * 0.6 + 0.01, wallH - floorY, 40, 1, true), wet);
      band.material.side = THREE.BackSide;
      band.position.set(x, (wallH + floorY) / 2, z); band.userData.laKeep = true; g.add(band);
      const tileTex = laLookTileTexture(); L.textures.push(tileTex);
      tileTex.repeat.set(radius / 1.2, radius / 1.2);
      const floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tileTex, roughness: 0.3, emissive: 0x9fd4ff, emissiveIntensity: 0 });
      floorMat.userData.finish = 'tiles';
      const floor = new THREE.Mesh(new THREE.CircleGeometry(radius - copeW * 0.6, 40).rotateX(-Math.PI / 2), floorMat);
      floor.position.set(x, floorY, z); floor.userData.laKeep = true; floor.receiveShadow = true; g.add(floor);
      const drain = new THREE.Mesh(new THREE.CircleGeometry(0.22 * U, 16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a2d30, roughness: 0.5, metalness: 0.6 }));
      drain.position.set(x + radius * 0.62, floorY + 0.01, z + radius * 0.3); drain.userData.laKeep = true; g.add(drain);
      // the water: the home water shader, clear and 0.35 m deep, its own ripple rings where the jets land
      const depth = laLookDepthTexture(W, new THREE.Vector4(0, 0, 1, 1), 1, 1, () => waterY - floorY);
      const waterMat = laLookWater(W, new THREE.Vector4(-1e6, -1e6, 2e6, 2e6), depth);
      if (waterMat) { waterMat.envMapIntensity = 0.2; const wu = waterMat.userData.uniforms; wu.shallowColor.value.setHex(0x2f8fa8); wu.deepColor.value.setHex(0x0f4a5e); }
      const water = new THREE.Mesh(new THREE.CircleGeometry(radius - copeW * 0.6, 48).rotateX(-Math.PI / 2), waterMat || new THREE.MeshStandardMaterial({ color: 0x5f9c94, transparent: true, opacity: 0.6 }));
      water.position.set(x, waterY, z); water.userData.laKeep = true; water.userData.fx = 'fountain water'; g.add(water);
      // the pedestal and (tiered) the upper bowl, brim-full, with its sheet falling from the lip
      const pedR = radius * 0.16, pedH = opts.tier ? 1.5 * U : 0.9 * U;
      laCyl(g, pedR * 0.8, pedR, pedH, marble, x, pedH / 2, z, 24);
      const drops = [], ox = W.group.position.x, oz = W.group.position.z, impacts = [];
      let topY = pedH, bowl = null;
      if (opts.tier) {
        const bowlR = radius * 0.42, bowlH = 0.35 * U, lipY = pedH + bowlH;
        // (open at the top: the bowl's water shows, brim-full; a rim ring on the lip)
        const bowlMat = marble.clone(); bowlMat.side = THREE.DoubleSide;
        const bowlMesh = new THREE.Mesh(new THREE.CylinderGeometry(bowlR, bowlR * 0.55, bowlH, 32, 1, true), bowlMat);
        bowlMesh.position.set(x, pedH + bowlH / 2, z); bowlMesh.castShadow = true; g.add(bowlMesh);
        const lip = new THREE.Mesh(new THREE.TorusGeometry(bowlR, 0.05 * U, 6, 40).rotateX(Math.PI / 2), marble);
        lip.position.set(x, lipY, z); g.add(lip);
        const top = new THREE.Mesh(new THREE.CircleGeometry(bowlR - 0.08, 32).rotateX(-Math.PI / 2), waterMat || marble);
        top.position.set(x, lipY - 0.02, z); top.userData.laKeep = true; g.add(top);
        const sheetTex = laLookSheetTexture(); L.textures.push(sheetTex);
        const sheetMat = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, alphaMap: sheetTex, transparent: true, opacity: 0.55, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
        sheetMat.userData.finish = 'water sheet';
        const sheet = new THREE.Mesh(new THREE.CylinderGeometry(bowlR + 0.02, bowlR * 1.12, lipY - waterY, 40, 1, true), sheetMat);
        sheet.position.set(x, (lipY + waterY) / 2, z); sheet.userData.laKeep = true; sheet.userData.fx = 'overflow sheet'; g.add(sheet);
        const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
        const foam = new THREE.Mesh(new THREE.RingGeometry(bowlR * 1.05, bowlR * 1.17, 40).rotateX(-Math.PI / 2), foamMat);
        foam.position.set(x, waterY + 0.015, z); foam.userData.laKeep = true; g.add(foam);
        bowl = { sheetTex, foamMat, sheet };
        topY = lipY;
        // the finial the plume rises from
        laCyl(g, 0.12 * U, 0.2 * U, 0.5 * U, marble, x, lipY + 0.25 * U, z, 16);
        topY = lipY + 0.5 * U;
      }
      // the nozzles: brass fittings; the centre plume (3 m tiered, 2.2 m plain) and a ring of arching jets
      // (1.4 m high) leaning in to land half way to the pedestal
      const plumeN = { x, y: topY, z }, ringR = radius * 0.62, nRing = 8;
      laCyl(g, 0.05 * U, 0.07 * U, 0.12 * U, brass, x, topY + 0.06 * U, z, 10);
      laLookJetDrops(drops, plumeN, opts.tier ? 3.0 : 2.2, { dx: 0, dz: 0, len: 0 }, opts.tier ? topY - 0.5 * U : waterY, Math.round(700 * many));
      impacts.push({ x, z, k: 0.9 });
      for (let i = 0; i < nRing; i++) {
        const a = i / nRing * Math.PI * 2, nx = x + Math.cos(a) * ringR, nz = z + Math.sin(a) * ringR, ny = waterY + 0.04;
        laCyl(g, 0.04 * U, 0.06 * U, 0.1 * U, brass, nx, ny, nz, 8);
        const reach = ringR - Math.max(pedR * 1.6, ringR * 0.45);
        laLookJetDrops(drops, { x: nx, y: ny + 0.05 * U, z: nz }, 1.4, { dx: -Math.cos(a), dz: -Math.sin(a), len: reach }, waterY, Math.round(400 * many));
        impacts.push({ x: nx - Math.cos(a) * reach, z: nz - Math.sin(a) * reach, k: 0.5 });
      }
      const n = drops.length, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), seed = new Float32Array(n * 4), land = new Float32Array(n * 2);
      drops.forEach((d, i) => {
        pos[i * 3] = d.p.x; pos[i * 3 + 1] = d.p.y; pos[i * 3 + 2] = d.p.z;
        vel[i * 3] = d.v[0]; vel[i * 3 + 1] = d.v[1]; vel[i * 3 + 2] = d.v[2];
        seed[i * 4] = d.seed[0]; seed[i * 4 + 1] = d.seed[1]; seed[i * 4 + 2] = d.seed[2]; seed[i * 4 + 3] = low ? 0 : d.seed[3];
        land[i * 2] = d.land[0]; land[i * 2 + 1] = d.land[1];
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
      geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
      geo.setAttribute('aLand', new THREE.BufferAttribute(land, 2));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, topY, z), radius + 6 * U);
      const jetMat = laLookJetMaterial(W);
      const jets = new THREE.Points(geo, jetMat);
      jets.userData = { laKeep: true, noShadow: true, fx: 'fountain jets' };
      jets.frustumCulled = true;
      g.add(jets);
      // the pool lights: small lamps set in the floor, glowing at night while the pump runs
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: 0 });
      for (let i = 0; i < 6; i++) {
        const a = (i + 0.5) / 6 * Math.PI * 2, lm = new THREE.Mesh(new THREE.CircleGeometry(0.12 * U, 12).rotateX(-Math.PI / 2), lampMat);
        lm.position.set(x + Math.cos(a) * ringR * 0.8, floorY + 0.012, z + Math.sin(a) * ringR * 0.8); lm.userData.laKeep = true; g.add(lm);
      }
      // (the pump's state at the hour he arrives: a night arrival finds it still, not winding down)
      const F = { x: x + ox, z: z + oz, radius, on: laLookPumpOn() ? 1 : 0, jets, jetMat, waterMat, floorMat, lampMat, bowl, impacts: impacts.slice(0, 4).map(p => ({ x: p.x + ox, z: p.z + oz, k: p.k })) };
      // (the wake slots: the plume and three of the ring jets' landing spots, spread round)
      if (impacts.length > 4) F.impacts = [impacts[0], impacts[1], impacts[4], impacts[7]].filter(Boolean).map(p => ({ x: p.x + ox, z: p.z + oz, k: p.k }));
      (L.fountains = L.fountains || []).push(F);
      return F;
    }
function laLookFountainFrame(W, t, dt) {
      const L = W.laLook;
      if (!L || !L.fountains) return;
      const S = typeof SKY_STATE !== 'undefined' ? SKY_STATE : {}, pump = laLookPumpOn() ? 1 : 0;
      const night = Math.min(1, Math.max(S.night || 0, (S.dusk || 0) * 0.6)), day = Math.max(0.15, 1 - night);
      const px = renderer.getDrawingBufferSize(laLookBuf).y * 0.6;   // (the drawing buffer: no layout read)
      const wl = typeof FOLIAGE_WIND !== 'undefined' ? FOLIAGE_WIND.keloWindLean.value : 0, wd = typeof FOLIAGE_WIND !== 'undefined' ? FOLIAGE_WIND.keloWindDir.value : null;
      for (let i = 0; i < L.fountains.length; i++) {
        const F = L.fountains[i];
        // the pump spins up and down over a few seconds of real time (not frames: at a low frame rate the per-frame
        // step barely moved); the jets drop as the pressure falls
        const dtw = F.lastT === undefined ? 0 : Math.min(2, Math.max(0, t - F.lastT));
        F.lastT = t;
        F.on += (pump - F.on) * Math.min(1, dtw * 0.6);
        if (Math.abs(F.on - pump) < 0.004) F.on = pump;
        const u = F.jetMat.uniforms;
        u.uTime.value = t; u.uOn.value = F.on; u.uLight.value = night * F.on; u.uDay.value = day; u.uPixel.value = px;
        if (wd) u.uWind.value.set(wd.x * wl * 1.2, wd.y * wl * 1.2);
        F.jets.visible = F.on > 0.01;
        F.floorMat.emissiveIntensity = night * F.on * 0.55;
        F.lampMat.opacity = night * F.on;
        if (F.waterMat) {
          const wk = F.waterMat.userData.uniforms.waterWakes.value;
          for (let k = 0; k < 4; k++) { const p = F.impacts[k]; if (p) wk[k].set(p.x, p.z, 0, p.k * F.on); else wk[k].set(0, 0, 0, 0); }
        }
        if (F.bowl) {
          F.bowl.sheetTex.offset.y = (F.bowl.sheetTex.offset.y + dt * 1.4) % 1;
          F.bowl.sheet.material.opacity = 0.55 * F.on;
          F.bowl.foamMat.opacity = (0.2 + 0.08 * Math.sin(t * 5.3)) * F.on;
        }
      }
    }
// How loud the fountains are where the camera is (worldsfx.js: dist(x, y, z, near, far) -> 0..1)
function laLookFountainSound(dist) {
      const L = laWorld && laWorld.laLook;
      if (!L || !L.fountains) return 0;
      let a = 0;
      for (let i = 0; i < L.fountains.length; i++) { const F = L.fountains[i]; a = Math.max(a, dist(F.x, 1.5, F.z, 6 + F.radius, 30 + F.radius * 3) * F.on); }
      return a;
    }
