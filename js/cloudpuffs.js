// Kelo-bot-1 — js/cloudpuffs.js
// Loaded after twins.js. The clouds (js/realism.js buildRealisticClouds) are some 290 soft puffs, sprites of two materials,
// each a draw of its own: 143 in one view over the north yard. Here the ones in view are drawn in one go, far to near as
// three.js sorts them, each at its own place, size, colour and strength, so the sky is the same. The sprites stay as they
// are for all other code; every picture asks them again. Where the moon stands among the puffs (one behind it, in the same view) they draw
// themselves, so that it is covered as before.
// window.KELO_PUFFS_OFF = true turns it off (for comparisons).

const cloudPuffs = { mesh: null, material: null, group: null, puffs: [], on: false, n: 0, order: [], frustum: new THREE.Frustum(), m: new THREE.Matrix4(), sphere: new THREE.Sphere() };
class KeloPuffLayers extends THREE.Layers {   // a sprite: its puff is in the one drawing
  test(layers) { return (this.mask & layers.mask) !== 0 && !(cloudPuffs.on && layers === camera.layers); }
}
class KeloPuffsLayers extends THREE.Layers {
  test(layers) { return cloudPuffs.on && layers === camera.layers && !chunkShadowPhase; }
}
function cloudPuffsMaterial(like) {
      const m = like.clone();
      m.color.setRGB(1, 1, 1, THREE.ColorManagement.workingColorSpace);
      m.opacity = 1;
      // (from the lens, so that nothing trembles far from the middle of the map)
      m.onBeforeCompile = shader => {
        shader.vertexShader = 'attribute vec3 puffAt;\nattribute vec2 puffSize;\nattribute vec4 puffColour;\nvarying vec4 vPuff;\n' + shader.vertexShader
          .replace('vec4 mvPosition = modelViewMatrix[ 3 ];', 'vec4 mvPosition = vec4( mat3( viewMatrix ) * puffAt, 1.0 );\n\tvPuff = puffColour;')
          .replace('vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );', 'vec2 scale = puffSize;');
        shader.fragmentShader = 'varying vec4 vPuff;\n' + shader.fragmentShader.replace(/vec4 diffuseColor = vec4\( .*?, opacity \);/, 'vec4 diffuseColor = vec4( keloToLinear( vPuff.rgb ), vPuff.a );');
      };
      m.customProgramCacheKey = () => 'keloPuffs';
      return m;
    }
function cloudPuffsMake() {
      const P = cloudPuffs;
      P.group = cloudGroup; P.puffs = [];
      if (P.mesh) { scene.remove(P.mesh); P.mesh.geometry.dispose(); P.material.dispose(); P.mesh = null; }
      cloudGroup.traverse(o => { if (o.isSprite && (o.material === cloudTopMat || o.material === cloudBaseMat)) P.puffs.push(o); });
      if (P.puffs.length < 8) return;
      const n = P.puffs.length, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
      g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
      for (const [k, size] of [['puffAt', 3], ['puffSize', 2], ['puffColour', 4]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);   // (only for the order it is drawn in)
      g.instanceCount = 0;
      P.material = cloudPuffsMaterial(cloudTopMat);
      const mesh = P.mesh = new THREE.Mesh(g, P.material);
      Object.assign(mesh, { name: 'cloudPuffs', frustumCulled: false, matrixAutoUpdate: false, center: new THREE.Vector2(0.5, 0.5), raycast: () => {} });
      mesh.userData.castLocked = mesh.userData.noShadow = true;
      mesh.layers = new KeloPuffsLayers(); mesh.layers.enable(5);   // (over Los Angeles too, js/latrip.js)
      if (typeof chunkSeen !== 'undefined') chunkSeen.add(mesh);
      scene.add(mesh);
      P.puffs.forEach(o => { const L = new KeloPuffLayers(); L.mask = o.layers.mask; o.layers = L; });
      P.order = P.puffs.map((o, i) => ({ o, i, depth: 0 }));
    }
function cloudPuffsParted(moon, seen, eye) {
      const top = o => { const e = o.matrixWorld.elements; return [e[13], 0.7071067811865476 * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]))]; }, [y, r] = top(moon); if (y + r >= eye) return false;
      return seen.every(({ o }) => { const [v, w] = top(o); return v - w > eye; });
    }
// A picture begins (scene.onBeforeRender: everything's place is known)
function cloudPuffsLook(cam) {
      const P = cloudPuffs;
      P.on = false;
      if (!P.mesh || cam !== camera || window.KELO_PUFFS_OFF || P.group !== cloudGroup || !cloudGroup.visible || cloudGroup.parent !== scene || !(P.puffs[0].layers.mask & cam.layers.mask) || !pictureBatchReady(P.material)) return;
      if (cloudTopMat.map !== P.material.map || cloudBaseMat.map !== P.material.map || cloudTopMat.fog !== P.material.fog || cloudBaseMat.fog !== P.material.fog || cloudTopMat.blending !== P.material.blending || cloudBaseMat.blending !== P.material.blending) return;
      P.frustum.setFromProjectionMatrix(P.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const v = cam.matrixWorldInverse.elements, c = cam.matrixWorld.elements, seen = [];
      const depthOf = e => -(v[2] * e[12] + v[6] * e[13] + v[10] * e[14] + v[14]);
      for (const it of P.order) {
        const o = it.o;
        if (!o.visible || !o.parent || !o.parent.visible || !o.material.visible) continue;
        if (o.material !== cloudTopMat && o.material !== cloudBaseMat) return;
        P.sphere.center.set(0, 0, 0); P.sphere.radius = 0.7071067811865476; P.sphere.applyMatrix4(o.matrixWorld);
        if (!P.frustum.intersectsSphere(P.sphere)) continue;
        it.depth = depthOf(o.matrixWorld.elements);
        seen.push(it);
      }
      if (seen.length < 4) return;
      seen.sort((a, b) => b.depth - a.depth || a.o.id - b.o.id);
      const moon = typeof moonSprite !== 'undefined' && moonSprite && moonSprite.visible && moonSprite.material.opacity > 0 ? moonSprite : null;
      // (a moon under the lens' own height and every puff in view over it: the one never covers the other. By day it hangs under the ground, and all the clouds were drawn one by one for it)
      if (moon && seen[0].depth > depthOf(moon.matrixWorld.elements) && P.frustum.intersectsSprite(moon) && !cloudPuffsParted(moon, seen, c[13])) return;
      const A = P.mesh.geometry.attributes, at = A.puffAt.array, size = A.puffSize.array, col = A.puffColour.array;
      seen.forEach(({ o }, i) => {
        const e = o.matrixWorld.elements, m = o.material;
        at[i * 3] = e[12] - c[12]; at[i * 3 + 1] = e[13] - c[13]; at[i * 3 + 2] = e[14] - c[14];
        size[i * 2] = Math.hypot(e[0], e[1], e[2]); size[i * 2 + 1] = Math.hypot(e[4], e[5], e[6]);
        col[i * 4] = m.color.r; col[i * 4 + 1] = m.color.g; col[i * 4 + 2] = m.color.b; col[i * 4 + 3] = m.opacity;
      });
      for (const k of ['puffAt', 'puffSize', 'puffColour']) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, seen.length * A[k].itemSize); A[k].needsUpdate = true; }
      P.mesh.geometry.instanceCount = P.n = seen.length;
      // (sorted among the other see-through things as its farthest puff)
      const f = seen[0].o.matrixWorld.elements;
      P.mesh.matrixWorld.makeTranslation(f[12], f[13], f[14]);
      P.on = true;
    }
function cloudPuffsFrame() {
      if (typeof cloudGroup === 'undefined' || !cloudGroup || !cloudTopMat || typeof scene === 'undefined' || !scene || !chunkReady) return;
      if (cloudPuffs.group !== cloudGroup) cloudPuffsMake();
      if (scene.userData.keloPuffs) return;
      scene.userData.keloPuffs = true;
      const before = scene.onBeforeRender;
      scene.onBeforeRender = function (r, sc, cam, target) { cloudPuffsLook(cam); return before.call(this, r, sc, cam, target); };
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(cloudPuffsFrame);
