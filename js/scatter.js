// Kelo-bot-1 — js/scatter.js
// Loaded after look.js. Vegetation and ground cover, batched:
//   - every tree (valley broadleafs, mountain firs) is joined into one mesh per material (bark, leaves)
//     instead of 7-13 separate meshes, the broadleaf crowns sway on the GPU like the firs (no more
//     per-tree JavaScript in wind.js), and each tree gets its own size and a slight lean
//   - the meadow grass near the camera is denser close in and thins out with distance, with flowers
//     mixed in (one instanced mesh each), swaying with the wind
//   - the valley's decorative flower patches are one instanced mesh (they were 140 meshes)
//   - soft contact shadows under buildings, trees and rocks (one instanced mesh, baked: no extra pass)
// Trees keep their groups, ids, obstacles and spots, so chopping, seasons and old saves are unchanged.

// --- 1. Joining a group's meshes per material ----------------------------------------------------
// Bakes each child's transform into its geometry. Attributes: position, normal, uv (if every part has
// one) and keloSway (0 where a part has none). Returns the new meshes (already added to the group).
const scatM4 = new THREE.Matrix4(), scatN3 = new THREE.Matrix3(), scatV3 = new THREE.Vector3();
function scatJoinByMaterial(group, swayFor) {
      const byMat = new Map();
      group.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
      group.children.slice().forEach(c => {
        if (!c.isMesh || c.userData && Object.keys(c.userData).length || c.children.length) return;
        if (!byMat.has(c.material)) byMat.set(c.material, []);
        byMat.get(c.material).push(c);
      });
      const out = [];
      byMat.forEach((parts, mat) => {
        if (parts.length < 2 && !swayFor) return;
        let n = 0;
        const geos = parts.map(p => { const g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry; n += g.attributes.position.count; return g; });
        const hasUv = geos.every(g => g.attributes.uv);
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), sway = new Float32Array(n), uv = hasUv ? new Float32Array(n * 2) : null;
        let o = 0, anySway = false;
        parts.forEach((p, k) => {
          const g = geos[k];
          scatM4.multiplyMatrices(inv, p.matrixWorld);
          scatN3.getNormalMatrix(scatM4);
          const P = g.attributes.position, N = g.attributes.normal, S = g.attributes.keloSway, U = g.attributes.uv;
          for (let i = 0; i < P.count; i++, o++) {
            scatV3.fromBufferAttribute(P, i).applyMatrix4(scatM4);
            pos[o * 3] = scatV3.x; pos[o * 3 + 1] = scatV3.y; pos[o * 3 + 2] = scatV3.z;
            if (N) { scatV3.fromBufferAttribute(N, i).applyMatrix3(scatN3).normalize(); nor[o * 3] = scatV3.x; nor[o * 3 + 1] = scatV3.y; nor[o * 3 + 2] = scatV3.z; }
            let s = S ? S.getX(i) : 0;
            if (!S && swayFor) s = swayFor(mat, pos[o * 3 + 1]);
            if (s) anySway = true;
            sway[o] = s;
            if (uv) { uv[o * 2] = U.getX(i); uv[o * 2 + 1] = U.getY(i); }
          }
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        if (anySway) geo.setAttribute('keloSway', new THREE.BufferAttribute(sway, 1));
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = parts.some(p => p.castShadow);
        mesh.receiveShadow = parts.some(p => p.receiveShadow);
        parts.forEach(p => { group.remove(p); if (p.geometry !== geos[parts.indexOf(p)]) geos[parts.indexOf(p)].dispose(); p.geometry.dispose(); });
        group.add(mesh);
        out.push(mesh);
      });
      return out;
    }

// A steady hash for each tree built (the trees' own random sequences are left alone)
let scatTreeCount = 0;
function scatHash(n, k) { const s = Math.sin(n * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); }

// --- 2. Trees: joined, GPU wind, variety ---------------------------------------------------------
(function scatHookTrees() {
      if (typeof buildNaturalLeafyTree === 'function') {
        const origLeafy = buildNaturalLeafyTree;
        buildNaturalLeafyTree = function () {
          const tree = origLeafy.apply(this, arguments);
          const M = naturalTreeMaterials();
          scatLeafCards(tree, M);
          M.leaves.forEach(m => { if (!m.userData.scatSway) { m.userData.scatSway = true; m.onBeforeCompile = foliageSwayShader; m.needsUpdate = true; } });
          const leafSet = new Set(M.leaves.concat(scatCardMats || []));
          (scatCardMats || []).forEach(m => { if (!m.userData.scatSway) { m.userData.scatSway = true; m.onBeforeCompile = scatCardShader; m.needsUpdate = true; } });
          // crowns sway from about the fork up; the trunk and branches stay put
          scatJoinByMaterial(tree, (mat, y) => (leafSet.has(mat) ? Math.pow(Math.max(0, Math.min(1, (y - 1.1) / 2.2)), 1.5) * 0.85 : 0));
          scatVaryTree(tree, 0.82, 1.22, 0.06);
          return tree;
        };
      }
      if (typeof buildNaturalFir === 'function') {
        const origFir = buildNaturalFir;
        buildNaturalFir = function () {
          const tree = origFir.apply(this, arguments);
          scatFirCards(tree, naturalTreeMaterials());
          (scatFirMats || []).forEach(m => { if (!m.userData.scatSway) { m.userData.scatSway = true; m.onBeforeCompile = scatCardShader; m.needsUpdate = true; } });
          scatJoinByMaterial(tree, null);
          scatVaryTree(tree, 0.9, 1.12, 0.035);
          return tree;
        };
      }
    })();

// --- 2b. Leaf cards: crowns made of leaves, not balls ----------------------------------------------
// Each leaf clump (a lumpy ball from realism.js) becomes a cloud of small alpha-cut cards with a
// painted cluster of leaves on them. The cards' normals point out from the clump's centre, so the
// crown still shades as a soft volume, but its edge is ragged and the sky shows through. Fewer
// triangles than the balls. Materials are clones of the leaf ones (same seasonal colours, autumn
// shades and winter drop: js/seasons.js finds them by userData.seasonal).
let scatCardMats = null, scatCardTex = null;
function scatLeafCardTexture() {
      if (scatCardTex) return scatCardTex;
      const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
      const g = cv.getContext('2d');
      let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      // leaves around the card's middle, larger and denser at the centre; light and dark shades of one
      // pale green (the material colour gives the tree its hue)
      for (let i = 0; i < 46; i++) {
        const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * S * 0.36;
        const x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d;
        const len = S * (0.11 + r() * 0.06) * (1 - d / S * 0.8), w = len * (0.42 + r() * 0.12);
        const rot = a + (r() - 0.5) * 1.4;
        const l = 170 + Math.floor(r() * 85);
        g.save(); g.translate(x, y); g.rotate(rot);
        g.fillStyle = `rgb(${Math.round(l * 0.93)},${l},${Math.round(l * 0.8)})`;
        g.beginPath(); g.moveTo(-len / 2, 0);
        g.quadraticCurveTo(0, -w, len / 2, 0); g.quadraticCurveTo(0, w, -len / 2, 0); g.fill();
        // a darker midrib and one lit edge
        g.strokeStyle = `rgba(60,70,40,0.35)`; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke();
        g.restore();
      }
      scatCardTex = new THREE.CanvasTexture(cv);
      scatCardTex.anisotropy = 4;
      return scatCardTex;
    }
// How a leaf card is cut out of its picture. Medium and High draw the world with four samples a dot: there its edge covers one to four of them
// (alpha to coverage, LOOK-1), so it is smooth and far leaves flicker less; Low keeps the hard cut. three.js lets that soft edge begin at the
// cut, which made far crowns thinner; here its middle lies on the cut, so as much leaf is drawn as before
const SCAT_EDGE_WAS = 'smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a )';
(function scatEdgeMiddle() {
      const C = typeof THREE !== 'undefined' && THREE.ShaderChunk;
      if (C && C.alphatest_fragment) C.alphatest_fragment = C.alphatest_fragment.replace(SCAT_EDGE_WAS, 'clamp( ( diffuseColor.a - alphaTest ) / max( fwidth( diffuseColor.a ), 0.0001 ) + 0.5, 0.0, 1.0 )');
    })();
function scatCardEdge(m, cut) {
      const soft = typeof graphicsLevel !== 'undefined' && graphicsLevel !== 'fast';
      m.alphaTest = cut;
      if (m.alphaToCoverage !== soft) { m.alphaToCoverage = soft; m.needsUpdate = true; }
    }
function scatCardEdges() { [scatCardMats, scatFirMats, farmTreeMats].forEach(l => (l || []).forEach(m => scatCardEdge(m, m.alphaTest))); }
function scatLeafCards(tree, M) {
      if (!scatCardMats) {
        const tex = scatLeafCardTexture();
        scatCardMats = M.leaves.map(m => {
          const c = m.clone();
          c.map = tex; c.bumpMap = null; scatCardEdge(c, 0.45); c.side = THREE.DoubleSide;
          c.roughness = 0.7;
          c.userData.scatCard = true; delete c.userData.scatSway; delete c.userData.baseColor;
          return c;
        });
      }
      const byLeaf = new Map(M.leaves.map((m, i) => [m, scatCardMats[i]]));
      let seed = (++scatTreeCount) * 7919 + 13; scatTreeCount--; // scatVaryTree counts the tree
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      tree.children.slice().forEach(c => {
        if (!c.isMesh || !byLeaf.has(c.material) || !c.geometry.parameters) return;
        const R = c.geometry.parameters.radius || 0.7;
        const n = Math.round(18 + 34 * R);
        const pos = [], nor = [], uv = [], idx = [];
        const v = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
        for (let k = 0; k < n; k++) {
          // a point in the clump, mostly toward its surface
          v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
          if (v.lengthSq() < 1e-3) v.set(0, 1, 0);
          v.normalize();
          const centre = v.clone().multiplyScalar(R * (0.45 + 0.5 * Math.cbrt(rnd())));
          // the card faces out (with a random twist), so from any side you see leaves
          const out = v.clone();
          t1.crossVectors(Math.abs(out.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up, out).normalize();
          t2.crossVectors(out, t1).normalize();
          const tw = rnd() * Math.PI * 2, ct = Math.cos(tw), st = Math.sin(tw);
          const a = t1.clone().multiplyScalar(ct).addScaledVector(t2, st), b = t1.clone().multiplyScalar(-st).addScaledVector(t2, ct);
          // tilt the card a little off the surface
          a.addScaledVector(out, (rnd() - 0.5) * 0.8).normalize(); b.addScaledVector(out, (rnd() - 0.5) * 0.8).normalize();
          const h = R * (0.62 + rnd() * 0.3);
          const base = pos.length / 3;
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
            const p = centre.clone().addScaledVector(a, i * h).addScaledVector(b, j * h);
            pos.push(p.x, p.y, p.z);
            // normals from the clump's centre, bent a bit toward the corner: a soft round crown
            const nn = p.clone().normalize().multiplyScalar(0.8).addScaledVector(out, 0.2).normalize();
            nor.push(nn.x, nn.y, nn.z);
            uv.push((i + 1) / 2, (j + 1) / 2);
          });
          idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        c.geometry.dispose();
        c.geometry = geo;
        c.material = byLeaf.get(c.material);
      });
    }
// Firs: each tier's cone shrinks to a dark core and gets a skirt of drooping needle-branch cards
// (alpha-cut, painted twig with needles), so the outline is feathery instead of a stack of cones.
let scatFirMats = null, scatFirTex = null, farmTreeMats = null;   // (farmTreeMats: js/farmtrees.js)
function scatFirBranchTexture() {
      if (scatFirTex) return scatFirTex;
      const W = 128, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d');
      let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      g.lineCap = 'round';
      // the twig runs from the bottom (trunk end) to the top (tip); needles splay to both sides
      const twig = (x0, y0, x1, y1, len, n) => {
        for (let i = 0; i < n; i++) {
          const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, l = len * (1 - t * 0.6);
          [-1, 1].forEach(side => {
            const a = -Math.PI / 2 + side * (0.9 + r() * 0.35), sh = 150 + Math.floor(r() * 100);
            g.strokeStyle = `rgb(${Math.round(sh * 0.86)},${sh},${Math.round(sh * 0.82)})`; g.lineWidth = 1.6;
            g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.6); g.stroke();
          });
        }
        g.strokeStyle = 'rgb(120,105,80)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      };
      twig(W / 2, H - 4, W / 2, 8, W * 0.42, 46);
      for (let k = 0; k < 5; k++) { const y = H - 40 - k * 40; twig(W / 2, y, W / 2 + (k % 2 ? 1 : -1) * W * 0.28, y - 50, W * 0.2, 12); }
      scatFirTex = new THREE.CanvasTexture(cv);
      scatFirTex.anisotropy = 4;
      return scatFirTex;
    }
function scatFirCards(tree, M) {
      if (!scatFirMats) {
        const tex = scatFirBranchTexture();
        scatFirMats = M.needles.map(m => {
          const c = m.clone();
          c.map = tex; c.bumpMap = null; scatCardEdge(c, 0.4); c.side = THREE.DoubleSide; c.roughness = 0.8;
          c.color.multiplyScalar(1.25);
          c.userData.scatCard = true; delete c.userData.scatSway; delete c.userData.baseColor;
          return c;
        });
      }
      const byMat = new Map(M.needles.map((m, i) => [m, scatFirMats[i]]));
      const cones = tree.children.filter(c => c.isMesh && byMat.has(c.material) && c.geometry.parameters);
      if (!cones.length) return;
      let top = 0; cones.forEach(c => { top = Math.max(top, c.position.y + c.geometry.parameters.height / 2); });
      let seed = (scatTreeCount + 1) * 4241 + 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      cones.forEach(c => {
        const R = c.geometry.parameters.radius, Hc = c.geometry.parameters.height, mat = byMat.get(c.material);
        const n = Math.round(9 + 16 * R);
        const pos = [], nor = [], uv = [], sway = [], idx = [];
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2 + rnd() * 0.5, ca = Math.cos(a), sa = Math.sin(a);
          // from near the trunk, high on the tier, out and down to past the cone's rim
          const y0 = Hc * (0.25 + rnd() * 0.2), y1 = -Hc * (0.45 + rnd() * 0.15), r0 = R * 0.12, r1 = R * (1.0 + rnd() * 0.18);
          const w = R * (0.42 + rnd() * 0.12);
          const tx = -sa * w, tz = ca * w; // across the branch, horizontal
          const base = pos.length / 3;
          const pts = [[r0, y0, -1], [r0, y0, 1], [r1, y1, 1], [r1, y1, -1]];
          pts.forEach(([rr, yy, side], j) => {
            const x = ca * rr + tx * side * (j < 2 ? 0.35 : 1), z = sa * rr + tz * side * (j < 2 ? 0.35 : 1);
            pos.push(x, yy, z);
            const nn = new THREE.Vector3(ca, 0.9, sa).normalize();
            nor.push(nn.x, nn.y, nn.z);
            uv.push(side < 0 ? 0 : 1, j < 2 ? 0 : 1);
            const u = Math.max(0, Math.min(1, (c.position.y + yy) / top)); sway.push(u * u * 0.6);
          });
          idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setAttribute('keloSway', new THREE.Float32BufferAttribute(sway, 1));
        geo.setIndex(idx);
        const skirt = new THREE.Mesh(geo, mat);
        skirt.position.copy(c.position); skirt.rotation.copy(c.rotation);
        skirt.castShadow = true;
        tree.add(skirt);
        // the cone stays as a slimmer, darker core
        c.geometry.scale(0.72, 0.92, 0.72);
      });
    }
// The cards sway like the old crowns, and light coming through the leaves from behind glows a little
// Foliage normals face out from the plant on both sides of a card or blade (three flips them on back
// faces, which turned half the leaves and blades dark)
function scatNoFlip(shader) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'));
    }
function scatGrassShader(shader) { foliageSwayShader(shader); scatNoFlip(shader); }
function scatCardShader(shader) {
      foliageSwayShader(shader);
      scatNoFlip(shader);
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
	#if NUM_DIR_LIGHTS > 0
	{
		// sun through the leaves: from behind the crown, toward the eye
		vec3 kL = directionalLights[ 0 ].direction;
		float kBack = pow( clamp( dot( - normalize( vViewPosition ), kL ), 0.0, 1.0 ), 3.0 );
		reflectedLight.indirectDiffuse += directionalLights[ 0 ].color * diffuseColor.rgb * kBack * 0.35;
		// light scattered through the canopy: the shaded side of a crown is never as dark as solid wood
		reflectedLight.indirectDiffuse *= 1.7;
		reflectedLight.directDiffuse += directionalLights[ 0 ].color * diffuseColor.rgb * 0.06;
	}
	#endif`);
    }

function scatVaryTree(tree, sMin, sMax, lean) {
      const n = ++scatTreeCount;
      const s = sMin + (sMax - sMin) * scatHash(n, 1);
      tree.scale.set(s * (0.94 + 0.12 * scatHash(n, 2)), s, s * (0.94 + 0.12 * scatHash(n, 3)));
      // a slight lean, as trees on real ground have (in the tree's own frame, so it turns with it)
      const inner = new THREE.Group();
      tree.children.slice().forEach(c => inner.add(c));
      inner.rotation.set((scatHash(n, 4) - 0.5) * 2 * lean, 0, (scatHash(n, 5) - 0.5) * 2 * lean);
      tree.add(inner);
      tree.userData.scatTree = { r: 0.9 * s };
    }

// --- 3. Grass and flowers near the camera --------------------------------------------------------
// Replaces realism.js's updateGrassTufts: two rings of the same jittered grid, fine close in (innerCell)
// and coarse further out (outerCell, bigger tufts), thinning toward the edge. Flowers share the spots.
let scatFlowers = null;
const scatGrassCentre = new THREE.Vector3();
function scatFlowerGeometry() {
      const pos = [], col = [], sway = [], nor = [];
      // a thin stem (two crossed blades) and a five-petal head facing up
      const h = 0.62;
      [[0.02, 0], [0, 0.02]].forEach(([wx, wz]) => {
        pos.push(-wx, 0, -wz, wx, 0, wz, 0, h, 0);
        col.push(0.22, 0.42, 0.14, 0.22, 0.42, 0.14, 0.3, 0.5, 0.18);
        sway.push(0, 0, 0.9);
        nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      });
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2, b = a + 0.62, c = a - 0.62, r = 0.13;
        pos.push(0, h + 0.015, 0, Math.cos(b) * r, h + 0.04, Math.sin(b) * r, Math.cos(c) * r, h + 0.04, Math.sin(c) * r);
        col.push(1.15, 1.15, 0.7, 1, 1, 1, 1, 1, 1);
        sway.push(1, 1, 1);
        nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('keloSway', new THREE.Float32BufferAttribute(sway, 1));
      return g;
    }
// Grass tufts: curved two-part blades, dark at the root and light at the tip, normals leaning out from
// the tuft so it shades softly (replaces realism.js's six flat triangles)
grassTuftGeometry = function scatTuftGeometry() {
      const pos = [], col = [], sway = [], nor = [], idx = [];
      const blades = 7;
      for (let b = 0; b < blades; b++) {
        const a = (b / blades) * Math.PI * 2 + b * 0.9, r0 = 0.03 + (b % 3) * 0.025;
        const ca = Math.cos(a), sa = Math.sin(a), w = 0.034 - (b % 2) * 0.006;
        const h = 0.7 + ((b * 37) % 10) * 0.045, lean = 0.1 + (b % 3) * 0.07;
        const ox = ca * r0, oz = sa * r0, px = -sa * w, pz = ca * w;
        // root (2), middle (2), tip (1); the blade bends outward toward the tip
        const mx = ox + ca * lean * 0.35, mz = oz + sa * lean * 0.35, mh = h * 0.55;
        const base = pos.length / 3;
        pos.push(ox - px, 0, oz - pz, ox + px, 0, oz + pz,
          mx - px * 0.7, mh, mz - pz * 0.7, mx + px * 0.7, mh, mz + pz * 0.7,
          ox + ca * lean, h, oz + sa * lean);
        col.push(0.42, 0.45, 0.4, 0.42, 0.45, 0.4, 0.82, 0.85, 0.78, 0.82, 0.85, 0.78, 1.18, 1.16, 0.98);
        sway.push(0, 0, 0.3, 0.3, 0.9);
        const nx = ca * 0.45, nz = sa * 0.45;
        for (let k = 0; k < 5; k++) nor.push(nx, 0.89, nz);
        idx.push(base, base + 1, base + 3, base, base + 3, base + 2, base + 2, base + 3, base + 4);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('keloSway', new THREE.Float32BufferAttribute(sway, 1));
      g.setIndex(idx);
      return g;
    };
const SCAT_PETALS = [[1.0, 0.86, 0.3], [1.0, 1.0, 0.96], [0.86, 0.5, 0.95], [1.0, 0.52, 0.62], [0.55, 0.66, 1.0], [1.0, 0.62, 0.3]];
function scatEnsureGrassMeshes(cap) {
      if (grassTufts && grassTufts.userData.cap >= cap) return;
      [grassTufts, scatFlowers].forEach(m => { if (m) { scene.remove(m); m.geometry.dispose(); m.dispose && m.dispose(); } });
      const make = (geo, n, ds) => {
        const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, side: ds ? THREE.DoubleSide : THREE.FrontSide });
        mat.onBeforeCompile = scatGrassShader;
        const m = new THREE.InstancedMesh(geo, mat, n);
        m.userData = { cap: n, noShadow: true, solidPass: 'soft plants bend aside' };   // (js/solid.js: a flower stopped the bike)
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
        m.frustumCulled = false;
        m.castShadow = false;
        m.receiveShadow = true;
        m.count = 0;
        if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
        scene.add(m);
        return m;
      };
      grassTufts = make(grassTuftGeometry(), cap, true);
      scatFlowers = make(scatFlowerGeometry(), Math.ceil(cap * 0.15), true);
      Object.assign(scatGrassJob, { steps: null, x: 1e9, z: 1e9 });
      grassTufts.userData.fx = 'grass'; scatFlowers.userData.fx = 'flowers';
      grassState.x = 1e9;
    }

updateGrassTufts = function scatUpdateGrass() {
      const q = graphics(), R = q.grassRadius || 0;
      if (!R || !terrainGroundMesh || typeof controls === 'undefined' || !controls) { if (grassTufts) grassTufts.visible = false; if (scatFlowers) scatFlowers.visible = false; return; }
      const G = LOOK.grass, ci = G.innerCell, co = G.outerCell, Ri = Math.min(R, G.innerR);
      const cap = Math.ceil(Math.PI * Ri * Ri / (ci * ci) + Math.PI * Math.max(0, R * R - Ri * Ri) / (co * co) + 64);
      scatEnsureGrassMeshes(cap);
      // centred between what the camera looks at and the ground under it (the foreground gets grass too)
      const cam = camera.position, tgt = controls.target;
      const tg = scatGrassCentre.set(tgt.x + (cam.x - tgt.x) * 0.4, 0, tgt.z + (cam.z - tgt.z) * 0.4);
      const far = cam.y - getAnalyticalGroundHeight(cam.x, cam.z) > 45;
      grassTufts.visible = !far;
      scatFlowers.visible = !far && Boolean(q.flowers);
      const col = terrainGroundMesh.geometry.attributes.color;
      const key = `${R}|${q.flowers ? 1 : 0}|${col.version}|${typeof seasonApplied !== 'undefined' ? seasonApplied : ''}|${typeof obstacleVersion !== 'undefined' ? obstacleVersion : 0}|${(state.worldEdits || []).length}|${(state.concretePours || []).length}|${typeof bareSoilSignature === 'function' ? bareSoilSignature() : 0}|${typeof SEASON_SNOW !== 'undefined' && SEASON_SNOW.value > 0.5 ? 1 : 0}`;   // (the last: laid anew once the snow is over the meadow; green tufts stood on it, BUG-296)
      const moved = Math.hypot(tg.x - grassState.x, tg.z - grassState.z) >= R * 0.12;
      const now = performance.now(), J = scatGrassJob;
      if (far) { if (J.steps) { J.steps = null; grassState.x = 1e9; } return; }
      if (J.steps) {
        // (how far the view has gone from the middle of the grass that lies there: slowly on foot, quicker at speed, and for a cut to another place, where none of it is seen, at once)
        const off = Math.hypot(tg.x - J.x, tg.z - J.z), toNew = Math.hypot(tg.x - grassState.x, tg.z - grassState.z);
        if (toNew < R * 0.5) { scatGrassRun(off < R * 0.25 ? SCAT_GRASS_MS : off < R * 0.6 ? SCAT_GRASS_MS * 2.5 : scatGrassCut(now)); return; }
        J.steps = null;
      } else if (!moved && (key === grassState.key || now - grassState.at < 1500)) return;
      const was = J.x < 1e8 ? { x: J.x, z: J.z } : null;
      grassState.x = tg.x; grassState.z = tg.z; grassState.key = key; grassState.at = now;
      grassState.near = [];
      grassState.floors = grassFloorRects().filter(r => r.maxX > tg.x - R - 1 && r.minX < tg.x + R + 1 && r.maxZ > tg.z - R - 1 && r.minZ < tg.z + R + 1);
      (typeof worldObstacles !== 'undefined' ? worldObstacles : []).forEach(o => { if (Math.hypot(o.x - tg.x, o.z - tg.z) < R + (o.r || 1) + 1) grassState.near.push(o); });
      (state.worldEdits || []).forEach(e => { if (e.type === 'road' && Number.isFinite(e.toX)) grassState.near.push({ road: true, x: e.x, z: e.z, toX: e.toX, toZ: e.toZ, ...(e.pro ? { rw: (e.width || 5.6) / 2 + (e.ditches ? 1.5 : 0.3) } : {}) }); });   // (a road of his own as wide as it is, its ditches too: grass stood in it, BUG-572)
      (state.concretePours || []).forEach(p => { if (Number.isFinite(p.toX)) grassState.near.push({ road: true, x: p.x, z: p.z, toX: p.toX, toZ: p.toZ, rw: (p.w || 1.2) / 2 + 0.3 }); });
      J.steps = scatGrassLay(tg.x, tg.z, R, q);
      scatGrassRun(!was || Math.hypot(tg.x - was.x, tg.z - was.z) > R * 0.6 ? scatGrassCut(now) : SCAT_GRASS_MS);
    };
// The patch is laid a little a frame, out of sight, and shown when it is whole (all of it in one frame was 40 to 60 ms and up to 0.25 s by the
// farm, every few steps he took: the most frequent hitch there was). The one that lies there stays till then
const SCAT_GRASS_MS = 2;
const scatGrassJob = { steps: null, x: 1e9, z: 1e9, cutAt: -1e9, cutFrom: -1e9, mat: null, col: null, fmat: null, fcol: null };
// A cut to another place: all of it at once. Not where the lens flies there, 10 u and more a frame for a second (a patch in every one of those frames, up to 29 ms)
function scatGrassCut(now) { const J = scatGrassJob, fly = now - J.cutAt < 250; if (!fly || now - J.cutFrom > 1500) J.cutFrom = now; J.cutAt = now; return fly && now - J.cutFrom < 1500 ? SCAT_GRASS_MS * 2.5 : Infinity; }
function scatGrassRun(ms) {
      const J = scatGrassJob, t0 = performance.now(); let s;
      do s = J.steps.next(); while (!s.done && performance.now() - t0 < ms);
      if (s.done) J.steps = null;
    }
// Does a tuft grow at (x, z)? The ground's height there and its colour into c, or null
function scatCellLook(x, z, c) {
      if (!grassGroundColour(x, z, c)) return null;
      if (!(c.g > c.r * 0.97 && c.g > c.b * 1.25)) return null;
      const ym = typeof terrainMeshHeightAt === 'function' ? terrainMeshHeightAt(x, z) : null;
      const y = ym === null ? getAnalyticalGroundHeight(x, z) : ym;
      if (y < 0.02 || y > (islandContains(x, z) ? 3.2 : 30)) return null;   // (map 2026: the valley's foothills grow grass too)
      return grassBlockedAt(x, z) ? null : y;
    }
// What was found out about each spot of the grid, kept for the next patch: he goes on a few steps, and nine tenths of its spots are the same ones (their ground's colour and height
// and whether anything stands there were asked for again each time: half a millisecond of every frame of a walk over the farm). All of it anew when anything on the land changed
// (the patch's own key and what scatCellsSign adds), and each spot after SCAT_CELL_MS in any case. A spot's place in the row is its place in the grid, round and round
const SCAT_CELL_MS = 10000, scatCells = [], scatCellsNow = { sign: '', id: 0 };
function scatCellsOf(layer, n) {
      const N = 2 * n + 2, C = scatCells[layer]; if (C && C.N === N) return C;
      return scatCells[layer] = { N, gi: new Int32Array(N * N), gj: new Int32Array(N * N), id: new Int32Array(N * N), at: new Float64Array(N * N), ok: new Uint8Array(N * N), v: new Float64Array(N * N * 4) };
    }
function scatCellsSign() {
      const L = state.farm && state.farm.land, g = terrainGroundMesh.geometry;
      return [grassState.key, g.uuid, g.attributes.position.version, (state.landFills || []).length, (state.digSites || []).length, typeof farmTorn !== 'undefined' ? farmTorn.set.size : 0, L ? Object.values(L).join() : '', typeof earthVersion !== 'undefined' ? earthVersion : 0].join('|');
    }
// What he sets down on the grass (a crate, a bucket, a tool: js/kelo-handoff.js as it leaves his hands) presses the tufts under it flat: they stood up through
// the crate of beans. They come up again with the next patch laid after it has gone
const scatPressed = [], _scatBox = new THREE.Box3(), _scatInv = new THREE.Matrix4(), _scatV = new THREE.Vector3(), SCAT_PRESS = { rim: 0.16, weed: 0.3, most: 24, high: 0.15, wide: 3 };
// (more: how much further round it, for a plant that spreads wide: a weed rooted beside it leaned in over its rim)
function scatPressedAt(x, z, h, more = 0) {
      for (const P of scatPressed) if ((x - P.x) ** 2 + (z - P.z) ** 2 < (Math.sqrt(P.r2) + more * 1.5) ** 2) { const dx = x - P.x, dz = z - P.z, a = dx * P.c - dz * P.s, b = dx * P.s + dz * P.c; if (Math.abs(a) < P.hx + more && Math.abs(b) < P.hz + more) return Math.min(h, 0.012); }
      return h;
    }
function scatPressedStill(P) { if (!P.obj.parent) return false; P.obj.getWorldPosition(_scatV); return Math.hypot(_scatV.x - P.at.x, _scatV.y - P.at.y, _scatV.z - P.at.z) < 0.1; }
function scatPressGrass(obj) {
      if (!obj || !obj.parent || typeof grassTufts === 'undefined' || !grassTufts) return false;
      for (let i = scatPressed.length - 1; i >= 0; i--) if (scatPressed[i].obj === obj || !scatPressedStill(scatPressed[i])) scatPressed.splice(i, 1);
      // its own box, turned as it stands (only what is to be seen of it)
      obj.updateWorldMatrix(true, true); const at = obj.getWorldPosition(new THREE.Vector3()), q = _scatV.set(0, 0, 1).transformDirection(obj.matrixWorld), yaw = Math.atan2(q.x, q.z), c = Math.cos(yaw), s = Math.sin(yaw);
      _scatInv.makeRotationY(-yaw).multiply(new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z)); const B = new THREE.Box3();
      obj.traverseVisible(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); B.union(_scatBox.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(_scatInv, o.matrixWorld))); });
      if (B.isEmpty()) return false;
      const w = B.max.x - B.min.x, d = B.max.z - B.min.z, mx = (B.min.x + B.max.x) / 2, mz = (B.min.z + B.max.z) / 2, x = at.x + mx * c + mz * s, z = at.z - mx * s + mz * c, hm = typeof terrainMeshHeightAt === 'function' ? terrainMeshHeightAt(x, z) : null, y = hm === null ? getAnalyticalGroundHeight(x, z) : hm;   // (the drawn island's mesh ends before the farm)
      if (Math.max(w, d) > SCAT_PRESS.wide || at.y + B.min.y - y > SCAT_PRESS.high) return false;   // (on a bench, a floor over the ground)
      const P = { obj, at, x, z, c, s, hx: w / 2 + SCAT_PRESS.rim, hz: d / 2 + SCAT_PRESS.rim }; P.r2 = P.hx ** 2 + P.hz ** 2; scatPressed.push(P); if (scatPressed.length > SCAT_PRESS.most) scatPressed.shift();
      const weeds = typeof farmFieldMeshes !== 'undefined' ? Object.values(farmFieldMeshes).flatMap(M => (M ? [M.weeds, M.crop && M.crop.verge] : [])) : [];   // (js/farm.js, js/crops.js: a bed's weeds and what grows along its edge too)
      for (const m of [grassTufts, scatFlowers, ...weeds]) { if (!m || !m.count) continue; const a = m.instanceMatrix.array, ox = m.matrixWorld.elements[12], oz = m.matrixWorld.elements[14]; let n = 0; for (let i = 0; i < m.count; i++) { const o = i * 16, tx = a[o + 12] + ox, tz = a[o + 14] + oz, more = m === grassTufts || m === scatFlowers ? 0 : SCAT_PRESS.weed; if ((tx - x) ** 2 + (tz - z) ** 2 >= P.r2 + 2) continue; const h = scatPressedAt(tx, tz, a[o + 5], more); if (h < a[o + 5]) { a[o + 5] = h; n++; } } if (n) m.instanceMatrix.needsUpdate = true; }
      return true;
    }
function* scatGrassLay(tx, tz, R, q) {
      for (let i = scatPressed.length - 1; i >= 0; i--) if (!scatPressedStill(scatPressed[i])) scatPressed.splice(i, 1);
      const sign = scatCellsSign(); if (sign !== scatCellsNow.sign) { scatCellsNow.sign = sign; scatCellsNow.id++; }
      const cellsId = scatCellsNow.id, laidAt = performance.now();
      const G = LOOK.grass, ci = G.innerCell, co = G.outerCell, Ri = Math.min(R, G.innerR), J = scatGrassJob, cap = grassTufts.userData.cap, fcap = scatFlowers.userData.cap, mesh = grassTufts;
      if (!J.mat || J.mat.length !== cap * 16) { J.mat = new Float32Array(cap * 16); J.col = new Float32Array(cap * 3); J.fmat = new Float32Array(fcap * 16); J.fcol = new Float32Array(fcap * 3); }
      const { mat, col, fmat, fcol } = J; let work = 0;
      const m = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
      const winter = typeof seasonApplied !== 'undefined' && seasonApplied === 'Winter';
      const flowerChance = q.flowers && !winter ? G.flowerChance * (typeof seasonApplied !== 'undefined' && seasonApplied === 'Spring' ? 1.8 : seasonApplied === 'Autumn' ? 0.4 : 1) : 0;
      let k = 0, kf = 0;
      const ring = function* (cell, rMin, rMax, sizeK, layer) {
        const n = Math.ceil(rMax / cell), cx = Math.round(tx / cell), cz = Math.round(tz / cell), C = scatCellsOf(layer, n), N = C.N;
        for (let j = -n; j <= n; j++) {
          for (let i = -n; i <= n; i++) {
            const gi = cx + i, gj = cz + j;
            const h0 = grassHash(gi, gj, 1 + layer * 10);
            if (h0 > 0.92) continue;
            const x = gi * cell + (grassHash(gi, gj, 2 + layer * 10) - 0.5) * cell * 0.95, z = gj * cell + (grassHash(gi, gj, 3 + layer * 10) - 0.5) * cell * 0.95;
            const d = Math.hypot(x - tx, z - tz);
            if (d > rMax || d < rMin) continue;
            if (++work % 16 === 0) yield;
            // thins out with distance: fewer tufts toward the edge
            const thin = (d - Ri * 0.5) / (R - Ri * 0.5);
            if (thin > 0 && grassHash(gi, gj, 7 + layer * 10) < thin * 0.55) continue;
            const at = ((gj % N + N) % N) * N + (gi % N + N) % N;
            if (C.id[at] !== cellsId || C.gi[at] !== gi || C.gj[at] !== gj || !(laidAt - C.at[at] < SCAT_CELL_MS)) {
              const y = scatCellLook(x, z, c); C.id[at] = cellsId; C.gi[at] = gi; C.gj[at] = gj; C.at[at] = laidAt; C.ok[at] = y === null ? 0 : 1;
              if (y !== null) { C.v[at * 4] = c.r; C.v[at * 4 + 1] = c.g; C.v[at * 4 + 2] = c.b; C.v[at * 4 + 3] = y; }
            }
            if (!C.ok[at]) continue;
            c.r = C.v[at * 4]; c.g = C.v[at * 4 + 1]; c.b = C.v[at * 4 + 2]; const y = C.v[at * 4 + 3];
            const fade = Math.min(1, (R - d) / (R * 0.25));
            const hs = grassHash(gi, gj, 4 + layer * 10);
            qq.setFromAxisAngle(up, grassHash(gi, gj, 5 + layer * 10) * Math.PI * 2);
            if (flowerChance && kf < fcap && !(typeof choreTuftHeight === 'function' && choreTuftHeight(x, z, 1) < 0.6) && grassHash(gi, gj, 8 + layer * 10) < flowerChance * (0.6 + 0.8 * Math.sin(x * 0.21 + z * 0.17) ** 2)) {
              const fs = (0.5 + hs * 0.3) * (0.4 + 0.6 * fade) * sizeK;
              m.compose(p.set(x, y - 0.01, z), qq, sc.set(fs, scatPressedAt(x, z, fs * (0.8 + hs * 0.5)), fs));
              m.toArray(fmat, kf * 16);
              const pc = SCAT_PETALS[Math.floor(grassHash(Math.floor(x / 3), Math.floor(z / 3), 9) * SCAT_PETALS.length)];
              c.setRGB(pc[0], pc[1], pc[2]);
              c.toArray(fcol, kf * 3);
              kf++;
              continue;
            }
            if (k >= cap) continue;
            const s = (0.28 + hs * 0.28) * (0.35 + 0.65 * fade) * sizeK;
            let sh = s * (0.85 + 0.3 * grassHash(gi, gj, 6 + layer * 10));
            // (mown grass is shorter, js/chores.js)
            if (typeof choreTuftHeight === 'function' && !(sh = choreTuftHeight(x, z, sh))) continue;
            m.compose(p.set(x, y - 0.01, z), qq, sc.set(s * 1.4, scatPressed.length ? scatPressedAt(x, z, sh) : sh, s * 1.4));
            m.toArray(mat, k * 16);
            c.multiplyScalar(0.82 + grassHash(gi, gj, 6) * 0.4);
            // drier, yellower tips here and there
            if (grassHash(gi >> 2, gj >> 2, 11) > 0.7) c.setRGB(c.r * 1.15, c.g * 1.07, c.b * 0.88);
            c.toArray(col, k * 3);
            k++;
          }
        }
      };
      yield* ring(ci, 0, Ri, 1, 0);
      if (R > Ri) yield* ring(co, Ri, R, 1.35, 1);
      yield;
      if (mesh !== grassTufts) return;   // (another level of the graphics meanwhile: new meshes)
      grassTufts.instanceMatrix.array.set(k < cap ? mat.subarray(0, k * 16) : mat); grassTufts.instanceColor.array.set(k < cap ? col.subarray(0, k * 3) : col);
      scatFlowers.instanceMatrix.array.set(fmat.subarray(0, kf * 16)); scatFlowers.instanceColor.array.set(fcol.subarray(0, kf * 3));
      J.x = tx; J.z = tz;
      grassTufts.count = k;
      scatFlowers.count = kf;
      // culled as one patch around where they were laid
      [grassTufts, scatFlowers].forEach(mm => { mm.frustumCulled = true; mm.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(tx, getAnalyticalGroundHeight(tx, tz), tz), R + 2); mm.boundingSphere = mm.geometry.boundingSphere.clone(); }); // (three r187 culls an InstancedMesh by its own sphere)
      [grassTufts, scatFlowers].forEach(mm => { mm.instanceMatrix.needsUpdate = true; if (mm.instanceColor) mm.instanceColor.needsUpdate = true; });
    }

// --- 4. The valley's decorative flower patches, instanced ----------------------------------------
// scene.js hands its spots here instead of building 70 two-mesh flowers
function scatValleyFlowers(spots) {
      if (!spots.length) return;
      const geo = scatFlowerGeometry();
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
      mat.onBeforeCompile = foliageSwayShader;
      mat.userData.solidPass = 'wild flowers bend aside';   // (js/solid.js)
      const mesh = new THREE.InstancedMesh(geo, mat, spots.length * 5);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
      let k = 0;
      spots.forEach(({ x, z, color }, i) => {
        // a little clump of 3-5 around each old spot
        const n = 3 + (i % 3);
        for (let j = 0; j < n; j++) {
          const a = scatHash(i, j) * Math.PI * 2, r = j ? 0.12 + scatHash(i, j + 9) * 0.28 : 0;
          const fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r;
          const k2 = 0.42 + scatHash(i, j + 3) * 0.2;
          q.setFromAxisAngle(up, a * 3);
          m.compose(p.set(fx, getAnalyticalGroundHeight(fx, fz) - 0.01, fz), q, s.set(k2, k2, k2));
          mesh.setMatrixAt(k, m);
          mesh.setColorAt(k, c.setHex(color));
          k++;
        }
      });
      mesh.count = k;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.userData.noShadow = true;
      mesh.userData.fx = 'valley flowers'; mesh.userData.solidPass = 'soft plants bend aside';   // (js/solid.js: the same wild flowers as the others)
      scene.add(mesh);
      return mesh;
    }

// --- 5. Contact shadows ----------------------------------------------------------------------------
// A soft dark patch on the ground right under things, where the sky can't reach (what ambient
// occlusion would give, baked). One instanced mesh of flat quads, multiplied over the ground.
let scatContact = null;
const scatContactState = { sig: '', at: 0 };
function scatContactTexture() {
      const size = 64, cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const ctx = cv.getContext('2d');
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.6)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, size, size);
      // multiply blending: white leaves the ground alone, darker darkens it
      const img = ctx.createImageData(size, size);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        // a rounded square falloff, so building footprints get soft corners
        const u = Math.abs(x + 0.5 - size / 2) / (size / 2), v = Math.abs(y + 0.5 - size / 2) / (size / 2);
        const d = Math.pow(Math.pow(u, 3) + Math.pow(v, 3), 1 / 3);
        const a = Math.max(0, 1 - d);
        const val = Math.round(255 * (1 - a * a * (3 - 2 * a)));
        const i = (y * size + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = val; img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(cv);
      return t;
    }
function scatContactSpots() {
      const out = [], C = LOOK.contact;
      // buildings: their footprints, a little bigger
      if (typeof minimapBuildings === 'function') minimapBuildings().forEach(b => {
        if (!Number.isFinite(b.x) || !b.w || !b.d) return;
        out.push({ x: b.x, z: b.z, w: b.w + C.buildingPad * 2, d: b.d + C.buildingPad * 2, rot: 0, k: 0.85 });
      });
      // trees still standing, and the mountain's firs
      scene.children.forEach(o => {
        const t = o.userData && o.userData.scatTree;
        if (!t || !o.visible) return;
        const r = C.treeR * t.r * 2.2;
        out.push({ x: o.position.x, z: o.position.z, w: r, d: r, rot: 0, k: 1, tilt: true });
      });
      // rocks and other small round obstacles
      (typeof worldObstacles !== 'undefined' ? worldObstacles : []).forEach(o => {
        if (o.hw !== undefined || !o.r || o.r > 1.2 || o.r < 0.3) return;
        out.push({ x: o.x, z: o.z, w: o.r * 2.6, d: o.r * 2.6, rot: 0, k: 0.8, tilt: true });
      });
      return out;
    }
function scatBuildContact() {
      const q = graphics();
      if (!q.contactShadows) { if (scatContact) scatContact.visible = false; return; }
      const spots = scatContactSpots();
      const sig = spots.length + '|' + spots.reduce((a, s) => a + s.x * 0.37 + s.z * 0.11, 0).toFixed(2);
      if (scatContact && sig === scatContactState.sig) { scatContact.visible = true; return; }
      scatContactState.sig = sig;
      if (!scatContact || scatContact.userData.cap < spots.length) {
        if (scatContact) { scene.remove(scatContact); scatContact.dispose && scatContact.dispose(); }
        const geo = new THREE.PlaneGeometry(1, 1);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ map: scatContactTexture(), transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        // strength: lighten the texture toward white
        mat.onBeforeCompile = (sh) => {
          sh.uniforms.contactK = scatContactK;
          sh.fragmentShader = 'uniform float contactK;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb = mix( vec3( 1.0 ), diffuseColor.rgb, contactK * vKeloContact );')
            .replace('void main() {', 'varying float vKeloContact;\nvoid main() {');
          sh.vertexShader = 'attribute float contactStrength;\nvarying float vKeloContact;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvKeloContact = contactStrength;');
        };
        const cap = spots.length + 64;
        scatContact = new THREE.InstancedMesh(geo, mat, cap);
        geo.setAttribute('contactStrength', new THREE.InstancedBufferAttribute(new Float32Array(cap), 1));
        scatContact.userData = { cap, noShadow: true, fx: 'contact shadows' };
        scatContact.castShadow = scatContact.receiveShadow = false;
        scatContact.renderOrder = -1;
        scatContact.frustumCulled = false;
        if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(scatContact);
        scene.add(scatContact);
      }
      const m = new THREE.Matrix4(), qq = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), nrm = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      const strength = scatContact.geometry.attributes.contactStrength;
      spots.forEach((sp, i) => {
        const h = (x, z) => (typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(x, z) : getAnalyticalGroundHeight(x, z));
        const y = h(sp.x, sp.z);
        if (sp.tilt) {
          const e = 0.6;
          nrm.set(h(sp.x - e, sp.z) - h(sp.x + e, sp.z), 2 * e, h(sp.x, sp.z - e) - h(sp.x, sp.z + e)).normalize();
          qq.setFromUnitVectors(up, nrm);
        } else qq.identity();
        m.compose(p.set(sp.x, y + 0.03, sp.z), qq, s.set(sp.w, 1, sp.d));
        scatContact.setMatrixAt(i, m);
        strength.setX(i, sp.k);
      });
      scatContact.count = spots.length;
      if (spots.length) {
        const xs = spots.map(p => p.x), zs = spots.map(p => p.z), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
        scatContact.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 0, cz), Math.hypot(Math.max(...xs) - cx, Math.max(...zs) - cz) + 12);
        scatContact.boundingSphere = scatContact.geometry.boundingSphere.clone(); // (three r187 culls an InstancedMesh by its own sphere)
        scatContact.frustumCulled = true;
      }
      scatContact.instanceMatrix.needsUpdate = true;
      strength.needsUpdate = true;
      scatContact.visible = true;
    }
const scatContactK = { value: LOOK.contact.strength };

// --- 6. Level changes and upkeep ------------------------------------------------------------------
function scatApplyLevel() {
      scatContactState.sig = '';
      scatBuildContact();
      if (typeof grassState !== 'undefined') grassState.x = 1e9;
    }
window.addEventListener('DOMContentLoaded', () => {
  // trees get chopped and things move: re-lay the contact shadows now and then (cheap when unchanged)
  const scatTick = () => { if (typeof scene !== 'undefined' && scene && terrainGroundMesh) scatBuildContact(); };
  if (typeof perfEvery === 'function') perfEvery(3000, scatTick);
  else setInterval(scatTick, 3000);
});
