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
const LA_LOOK_GROUND_U = { keloHMap: { value: null }, keloHBox: { value: new THREE.Vector4(0, 0, 1, 1) } };
function laLookBakeHeights(W) {
      if (LA_LOOK_GROUND_U.keloHMap.value || typeof laGroundWorld !== 'function' || !W.bounds) return;
      const b = W.bounds, B = LA_LOOK_GROUND_U.keloHBox.value, N = LA_LOOK_HMAP_N, data = new Uint16Array(N * N);
      B.set(b.minX - 60, b.minZ - 60, b.maxX - b.minX + 120, b.maxZ - b.minZ + 120);
      // (time-sliced: a few milliseconds a frame, then the texture)
      let j = 0;
      const step = () => {
        const until = performance.now() + 6;
        for (; j < N && performance.now() < until; j++) {
          const z = B.y + (j + 0.5) / N * B.w;
          for (let i = 0; i < N; i++) data[j * N + i] = THREE.DataUtils.toHalfFloat(laGroundWorld(B.x + (i + 0.5) / N * B.z, z));
        }
        if (j < N) { setTimeout(step, 30); return; }
        const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
        t.magFilter = t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
        LA_LOOK_GROUND_U.keloHMap.value = t;
      };
      step();
    }

// The home terrain material with LA's numbers: wet sand at LA's waterline, scree and rock on the upper
// hills (LA's hills rise to 30; the home rule starts rock at 2-4.5 for the valley floor), and no lake-shore
// sand band (LA's beach is laid by the ground's own colour). null where the terrain shader is missing.
function laLookTerrainMaterial() {
      if (typeof makeRealisticTerrainMaterial !== 'function') return null;
      const mat = makeRealisticTerrainMaterial();
      const prev = mat.onBeforeCompile;
      mat.onBeforeCompile = shader => {
        prev(shader);
        shader.uniforms.keloHMap = LA_LOOK_GROUND_U.keloHMap;
        shader.uniforms.keloHBox = LA_LOOK_GROUND_U.keloHBox;
        shader.fragmentShader = shader.fragmentShader
          .replace('smoothstep( -0.2, 0.06, vKeloW.y )', 'smoothstep( -0.72, -0.46, vKeloW.y )')
          .replace(/smoothstep\( [\d.]+, [\d.]+, vKeloW\.y \+ \( kN - 0\.5 \) \* 1\.6 \)/, 'smoothstep( 14.0, 26.0, vKeloW.y + ( kN - 0.5 ) * 1.6 )')
          .replace('float kShore = ( 1.0 - smoothstep(', 'float kShore = 0.0 * ( 1.0 - smoothstep(');
      };
      // (its own compiled program: the home ground's shader text is different)
      mat.customProgramCacheKey = () => 'la-terrain|' + (mat.defines.KELO_BLEND || 0) + '|' + (mat.defines.KELO_DETAIL || 0);
      mat.userData.laLook = 'terrain';
      return mat;
    }

// LA's look state on its world: made by whichever LA builder asks first; its textures go with the world
function laLookInit(W) {
      if (W.laLook) return W.laLook;
      W.laLook = { lawns: [], blocks: [], textures: [], waters: [] };
      const prev = W.dispose;
      W.dispose = () => {
        if (typeof prev === 'function') try { prev(); } catch (e) {}
        W.laLook.textures.forEach(t => t.dispose());
        W.laLook.textures.length = 0;
      };
      return W.laLook;
    }

// One terrain material for the LA ground and every lawn (made when the world is built)
function laLookTerrain(W) {
      laLookInit(W);
      if (W.laLook.terrain === undefined) W.laLook.terrain = laLookTerrainMaterial();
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
        m.userData = { cap: n, noShadow: true };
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
const LA_LOOK_LAWN = new THREE.Color(0x6f9a46), LA_LOOK_HILL = new THREE.Color(0x6e8644);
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
      const key = R + '|' + (q.flowers ? 1 : 0) + '|' + (typeof seasonApplied !== 'undefined' ? seasonApplied : '');
      const now = performance.now();
      if (far || (Math.hypot(tx - L.gx, tz - L.gz) < R * 0.12 && (key === L.gkey || now - (L.gat || 0) < 1500))) return;
      L.gx = tx; L.gz = tz; L.gkey = key; L.gat = now;
      const near = r => r.maxX > tx - R - 1 && r.minX < tx + R + 1 && r.maxZ > tz - R - 1 && r.minZ < tz + R + 1;
      const lawns = L.lawns.filter(near), blocks = L.blocks.filter(near);
      const ox = W.group.position.x, oz = W.group.position.z;
      const flowerChance = q.flowers ? G.flowerChance * 0.7 : 0;
      let k = 0, kf = 0;
      const ring = (cell, rMin, rMax, sizeK, layer) => {
        const n = Math.ceil(rMax / cell), cx = Math.round(tx / cell), cz = Math.round(tz / cell);
        for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
          const gi = cx + i, gj = cz + j;
          if (grassHash(gi, gj, 1 + layer * 10) > 0.92) continue;
          const x = gi * cell + (grassHash(gi, gj, 2 + layer * 10) - 0.5) * cell * 0.95, z = gj * cell + (grassHash(gi, gj, 3 + layer * 10) - 0.5) * cell * 0.95;
          const d = Math.hypot(x - tx, z - tz);
          if (d > rMax || d < rMin) continue;
          const thin = (d - Ri * 0.5) / (R - Ri * 0.5);
          if (thin > 0 && grassHash(gi, gj, 7 + layer * 10) < thin * 0.55) continue;
          const y = laLookGrassY(W, x, z, lawns, blocks);
          if (y === null) continue;
          const fade = Math.min(1, (R - d) / (R * 0.25)), hs = grassHash(gi, gj, 4 + layer * 10);
          laLookQ.setFromAxisAngle(laLookUp, grassHash(gi, gj, 5 + layer * 10) * Math.PI * 2);
          if (flowerChance && kf < L.flowers.userData.cap && grassHash(gi, gj, 8 + layer * 10) < flowerChance * (0.6 + 0.8 * Math.sin(x * 0.21 + z * 0.17) ** 2)) {
            const fs = (0.5 + hs * 0.3) * (0.4 + 0.6 * fade) * sizeK;
            laLookM4.compose(laLookP.set(x - ox, y - 0.01, z - oz), laLookQ, laLookS.set(fs, fs * (0.8 + hs * 0.5), fs));
            L.flowers.setMatrixAt(kf, laLookM4);
            const pc = SCAT_PETALS[Math.floor(grassHash(Math.floor(x / 3), Math.floor(z / 3), 9) * SCAT_PETALS.length)];
            L.flowers.setColorAt(kf, laLookC.setRGB(pc[0], pc[1], pc[2]));
            kf++;
            continue;
          }
          if (k >= L.grass.userData.cap) continue;
          const s = (0.28 + hs * 0.28) * (0.35 + 0.65 * fade) * sizeK;
          laLookM4.compose(laLookP.set(x - ox, y - 0.01, z - oz), laLookQ, laLookS.set(s * 1.4, s * (0.85 + 0.3 * grassHash(gi, gj, 6 + layer * 10)), s * 1.4));
          L.grass.setMatrixAt(k, laLookM4);
          laLookC.copy(laLookOnLawn ? LA_LOOK_LAWN : LA_LOOK_HILL).multiplyScalar((0.82 + grassHash(gi, gj, 6) * 0.4) * 1.35);   // (blades are lit edge-on: a little brighter than the lawn reads)
          if (grassHash(gi >> 2, gj >> 2, 11) > 0.7) laLookC.setRGB(laLookC.r * 1.15, laLookC.g * 1.07, laLookC.b * 0.88);
          L.grass.setColorAt(k, laLookC);
          k++;
        }
      };
      ring(ci, 0, Ri, 1, 0);
      if (R > Ri) ring(co, Ri, R, 1.35, 1);
      L.grass.count = k;
      L.flowers.count = kf;
      [L.grass, L.flowers].forEach(mm => {
        const sph = new THREE.Sphere(new THREE.Vector3(tx - ox, laGroundWorld(tx, tz), tz - oz), R + 2);
        mm.geometry.boundingSphere = sph; mm.boundingSphere = sph.clone();
        mm.instanceMatrix.needsUpdate = true;
        if (mm.instanceColor) mm.instanceColor.needsUpdate = true;
      });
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
      mat.userData.laLook = 'water';
      W.laLook.waters.push(mat);
      return mat;
    }
// The Pacific: the shelf from 12 units up the beach to 90 out, LA's full width
function laLookSeaMaterial(W) {
      const shore = LA_ORIGIN.x + LA_BEACH_EDGE, b = W.bounds;
      const box = new THREE.Vector4(shore - 90, b.minZ - 300, 102, b.maxZ - b.minZ + 600);
      const tex = laLookDepthTexture(W, box, 256, 160, (x, z) => LA_SEA_Y - laGroundWorld(x, Math.max(b.minZ, Math.min(b.maxZ, z))));
      return laLookWater(W, box, tex);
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
      for (let i = 0; i < L.waters.length; i++) {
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
function laLookFlags(W) {
      if (!graphics().flags || typeof FOLIAGE_WIND === 'undefined') return;
      const spots = [];
      ['towerA', 'towerB', 'towerC', 'towerD'].forEach(k => { const L = laLot(k); if (L) spots.push({ x: L.x0 + (L.x1 - L.x0) * 0.25, z: L.z0 + (L.z1 - L.z0) * 0.25, roof: true }); });
      const st = W.station && W.station.street;
      if (st) spots.push({ x: st.x - LA_ORIGIN.x, z: st.z - LA_ORIGIN.z - 6, roof: true });
      // along the promenade by the beach, on tall poles
      for (let i = 0; i < 4; i++) spots.push({ x: LA_BEACH_EDGE + 30, z: -120 + i * 80, pole: laM(9) });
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
      spots.forEach(s => {
        const y0 = s.roof ? laLookRoofY(W, s.x, s.z) : laGroundLocal(s.x, s.z) + LA_CURB;
        if (y0 === null) return;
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
      });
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
const LA_LOOK_WET = { asphalt: [0.2, 1.4], sidewalk: [0.3, 1.2], promenade: [0.3, 1.2], concrete: [0.35, 1.1], concreteDark: [0.35, 1.1], curb: [0.35, 1.1] };
function laLookPuddles(W) {
      const S = W.streets;
      if (!S) return;
      const spots = [];
      let n = 0;
      const H = LA_ROAD_HALF;
      // in the gutter of each block's street, here and there (a fixed hash, so they are always in the same places)
      (S.hs || []).forEach(st => { for (let x = st.a + 10; x < st.b - 10; x += 23) if (scatHash(++n, 3) < 0.45) spots.push([x, st.z + (scatHash(n, 4) < 0.5 ? -1 : 1) * (H - 1.4 - scatHash(n, 5) * 1.6), 1.4 + scatHash(n, 6) * 1.6]); });
      (S.vs || []).forEach(st => { for (let z = st.a + 10; z < st.b - 10; z += 23) if (scatHash(++n, 3) < 0.45) spots.push([st.x + (scatHash(n, 4) < 0.5 ? -1 : 1) * (H - 1.4 - scatHash(n, 5) * 1.6), z, 1.4 + scatHash(n, 6) * 1.6]); });
      if (!spots.length) return;
      const mat = new THREE.MeshStandardMaterial({ color: 0x2c333d, roughness: 0.02, metalness: 0.45, envMapIntensity: 2.0, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      if (typeof materialReflections === 'function') mat.envMap = materialReflections();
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
function laLookWetFrame(W) {
      const wet = typeof wetShown !== 'undefined' ? wetShown : 0, M = laMaterials(), L = W.laLook;
      if (!L.dry) { L.dry = {}; Object.keys(LA_LOOK_WET).forEach(k => { if (M[k]) L.dry[k] = [M[k].roughness, M[k].envMapIntensity]; }); }
      if (Math.abs(wet - (L.wetAt === undefined ? -1 : L.wetAt)) < 0.004) return;
      L.wetAt = wet;
      Object.entries(LA_LOOK_WET).forEach(([k, [r, e]]) => {
        const m = M[k], d = L.dry[k];
        if (!m || !d) return;
        m.roughness = d[0] + (r - d[0]) * wet;
        m.envMapIntensity = d[1] + (Math.max(e, d[1]) - d[1]) * wet;
      });
      if (L.puddles) { L.puddles.material.opacity = Math.max(0, wet - 0.25) / 0.75 * 0.8; L.puddles.visible = L.puddles.material.opacity > 0.01; }
    }

// --- The graphics level changes while he is in LA: LA follows (the photo sets on or off, the terrain's blend,
// contact shadows, flags); grass and air read the level every frame ---------------------------------
function laLookRefinish(W) {
      const q = graphics(), L = W.laLook;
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
LA_BUILDERS.push(function laLookBuild(W) {
      laLookInit(W);
      laLookBakeHeights(W);
      laLookJoinTrees(W);
      W.laLook.extraPalms = laLookExtraPalms(W);
      laLookContact(W);
      laLookFlags(W);
      laLookPuddles(W);
      const prevDispose = W.dispose;
      W.dispose = () => { laLookSkyOff(); if (typeof prevDispose === 'function') prevDispose(); };
      W.ticks.push((t) => { laLookGrassFrame(W); laLookWaterFrame(W, t); laLookFlagFrame(W, t); laLookAirFrame(); laLookWetFrame(W); });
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
function laLookJoinTrees(W) {
      const trees = [];
      W.group.traverse(o => { if (o.userData && o.userData.laLookTree) trees.push(o); });
      if (!trees.length || typeof scatJoinByMaterial !== 'function') return 0;
      const all = new THREE.Group();
      all.name = 'la-trees';
      W.group.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(W.group.matrixWorld).invert(), m4 = new THREE.Matrix4();
      W.laLook.treeSpots = trees.map(t => t.userData.laLookTree);
      trees.forEach(t => {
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
      });
      W.group.add(all);
      const joined = scatJoinByMaterial(all, null);
      all.userData.fx = 'LA trees (leaf cards)';
      all.userData.laKeep = true;
      W.laLook.treeCount = trees.length;
      return joined.length;
    }
