// Kelo-bot-1 — js/lapatio.js
// What stands before LA's cafes and beach shops (BUG-732): market parasols, slatted bistro chairs and fabric awnings with a scalloped
// valance, from one Blender kit (assets/models/la-kit/patio.glb, tools/blender/buildings/la_patio_kit.py), in metres. They were cones,
// black boxes and flat boards with a wall's plaster on them. All of one place is two drawings, its cloth and its metal, each piece in
// its own colour; to the follow camera each piece is one thing (js/fadelots.js).

const LA_PATIO_KIT = { file: 'assets/models/la-kit/patio.glb', parts: null, loading: null };
function laPatioKitLoad() {
      const K = LA_PATIO_KIT;
      if (K.loading) return K.loading;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return (K.loading = Promise.resolve(null));
      return (K.loading = new Promise(done => {
        try {
          new THREE.GLTFLoader().load(K.file, gltf => {
            const parts = {};
            gltf.scene.updateMatrixWorld(true);
            gltf.scene.traverse(o => {
              if (!o.isMesh || !o.parent) return;
              o.geometry.applyMatrix4(o.matrixWorld);
              (parts[o.parent.name] = parts[o.parent.name] || []).push({ geo: o.geometry, mat: (/^patio[:_]?(\w+)/.exec(o.material.name) || [])[1] || 'metal' });
            });
            K.parts = parts; done(parts);
          }, undefined, () => { K.loading = null; done(null); });
        } catch (e) { K.loading = null; done(null); }
      }));
    }
if (typeof laOnReady === 'function') laOnReady(() => { laPatioKitLoad(); });
// Without the file (a line down): the same pieces, plain
function laPatioPlain() {
      const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), leaf = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; };
      return {
        parasol: [{ geo: new THREE.ConeGeometry(1.3, 0.4, 8, 1, true).translate(0, 2.4, 0), mat: 'cloth' }, { geo: new THREE.CylinderGeometry(0.02, 0.02, 2.6, 6).translate(0, 1.3, 0), mat: 'metal' }],
        chair: [{ geo: box(0.4, 0.03, 0.4, 0, 0.415, 0), mat: 'slat' }, { geo: box(0.4, 0.28, 0.02, 0, 0.68, -0.24), mat: 'slat' }, { geo: box(0.36, 0.4, 0.36, 0, 0.2, 0), mat: 'metal' }],
        awning: [{ geo: leaf([-0.15, 0, 0], [-0.15, -1, 1], [0.15, -1, 1], [0.15, 0, 0]), mat: 'cloth' }], valance: [{ geo: leaf([-0.15, 0, 0], [-0.15, -0.2, 0], [0.15, -0.2, 0], [0.15, 0, 0]), mat: 'cloth' }], rafter: []
      };
    }
// Sunbrella, as it is sold: a woven acrylic, and the sun shines through it (seen from below it glows in its own colour)
const LA_CLOTH_THROUGH = 0.3;   // (how much of the sun a dyed awning cloth lets through, est.)
let laPatioMats = null;
function laPatioMaterials() {
      if (laPatioMats) return laPatioMats;
      const cloth = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, vertexColors: true }), metal = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.5, metalness: 0.15 });
      if (typeof surfaceDress === 'function') surfaceDress(cloth, 'canvas');
      cloth.userData.finish = 'canvas'; metal.userData.finish = 'paint';
      const was = cloth.onBeforeCompile, key = cloth.customProgramCacheKey;
      cloth.onBeforeCompile = function (sh, r) {
        if (was) was.call(this, sh, r);
        // (the sun is the last light the chunk goes through, and there is but one like it: directLight is still the sun's, its shadow on it)
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
	#if NUM_DIR_LIGHTS > 0
	reflectedLight.directDiffuse += ${LA_CLOTH_THROUGH.toFixed(2)} * directLight.color * max( 0.0, - dot( geometryNormal, directLight.direction ) ) * BRDF_Lambert( material.diffuseColor );
	#endif`);
      };
      cloth.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|la-cloth'; };
      for (const m of [cloth, metal]) { m.userData.keepLook = true; m.userData.lookWeather = 'none (not a wall)'; m.userData.surfaceKey = m.userData.surfaceKey || 'paint'; if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m); }
      return (laPatioMats = { cloth, metal });
    }

// Pieces for the group g, in its own measure (units): put them, then done()
function laPatioSet(g, name) {
      const kit = LA_PATIO_KIT.parts || laPatioPlain(), list = { cloth: [], metal: [] }, at = { cloth: [], metal: [] }, m4 = new THREE.Matrix4(), U = LA_U;
      const put = (part, M, colours) => (kit[part] || []).forEach(({ geo, mat }) => list[mat === 'cloth' ? 'cloth' : 'metal'].push({ geo, m: M.clone(), rgb: new THREE.Color(colours[mat] !== undefined ? colours[mat] : 0x4a5057).toArray() }));
      const thing = f => { const a = list.cloth.length, b = list.metal.length; f(); if (list.cloth.length > a) at.cloth.push(a); if (list.metal.length > b) at.metal.push(b); };
      const stand = (x, y, z, ry, s) => m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));
      const S = {
        // its foot in the table's (x, z), y the ground there
        parasol(x, y, z, colour, ry = 0) { thing(() => put('parasol', stand(x, y, z, ry, U), { cloth: colour, metal: 0xd9d6cc })); return S; },
        chair(x, y, z, ry, slat = 0xe4e2da, metal = 0x3c4248) { thing(() => put('chair', stand(x, y, z, ry, U), { slat, metal })); return S; },
        // w wide, its top on the wall at (x, y, z), going out along +z turned by ry and down; stripes: one or two colours, 0.3 m each
        awning(x, y, z, ry, w, out, drop, stripes) {
          const n = Math.max(1, Math.round(w / laM(0.3))), one = w / n, base = stand(x, y, z, ry, 1), k = one / 0.3, put1 = (part, px, py, pz, sx, sy, sz, c) => put(part, new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(px, py, pz)), { cloth: c, metal: 0xc9c9c4 });
          thing(() => {
            for (let i = 0; i < n; i++) { const c = stripes[i % stripes.length], X = -w / 2 + (i + 0.5) * one; put1('awning', X, 0, 0, k, drop, out, c); put1('valance', X, -drop, out, k, U, U, c); }
            [-1, 1].forEach(s => put1('rafter', s * (w / 2 - 0.02), 0, 0, s * U, drop, out, stripes[0]));
          });
          return S;
        },
        done() {
          const mats = laPatioMaterials(), made = [];
          for (const kind of ['cloth', 'metal']) {
            const L = list[kind]; if (!L.length) continue;
            const shapes = L.map(q => laPlainShape(q.geo)), count = q => (q.index ? q.index.count : q.attributes.position.count), total = shapes.reduce((t, q) => t + count(q), 0), starts = [];
            const into = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3) }, col = new Float32Array(total * 3), geo = new THREE.BufferGeometry(); let from = 0;
            L.forEach((q, i) => { starts.push(from); const n = count(shapes[i]); laWriteShape(into, from, shapes[i], n, q.m); for (let k = from; k < from + n; k++) col.set(q.rgb, k * 3); from += n; });
            for (const k in into) geo.setAttribute(k, new THREE.BufferAttribute(into[k], 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
            laTileUVs(geo, geo.attributes.position, geo.attributes.normal, (typeof SURFACES !== 'undefined' ? SURFACES.canvas.tile : 0.27) * U); geo.computeBoundingSphere();
            const mesh = new THREE.Mesh(geo, mats[kind]); mesh.name = `la-patio-${kind}-${name}`; mesh.userData.laKeep = true; mesh.layers.enable(LA_LAYER);
            mesh.castShadow = kind === 'cloth' || !(typeof laLowShadows === 'function' && laLowShadows()); mesh.receiveShadow = true;
            laNoteLots(mesh, at[kind].map(i => starts[i]), from); g.add(mesh); made.push(mesh);
          }
          if (typeof fcamLotsNote === 'function') fcamLotsNote(g);
          return made;
        }
      };
      return S;
    }
