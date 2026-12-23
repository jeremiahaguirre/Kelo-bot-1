// Kelo-bot-1 — js/boatwater.js
// The lake stays out of an open boat. It is one flat sheet (js/realism.js), and the rowboat's floorboards lie 10 cm over the water: as the
// boat pitched, the lake came up through them at the stern, up to 12 cm over them (BUG-463). Where it stands that high
// it is not drawn inside the hull of the boat he rides, or rode last: its half width is measured once off its own model, at two heights and 24 places along it.
const BOAT_DRY = { N: 24, low: 0.1, high: 0.42 };
const boatDry = { mat: null, id: null, uniforms: { boatDryInv: { value: null }, boatDryX: { value: null }, boatDryLow: { value: null }, boatDryHigh: { value: null } } };

// { x0, x1, low, high }: the hull in the boat's own frame; null before its model is there
function boatDryOutline(m) {
      m.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), box = new THREE.Box3(), skins = [];
      m.traverse(o => {
        if (!o.isMesh || !o.visible || /^(oar|paddle)/i.test(o.name) || (o.geometry.drawRange && o.geometry.drawRange.count === 0)) return;
        for (let p = o.parent; p && p !== m; p = p.parent) if (p.visible === false || p === m.userData.oarL || p === m.userData.oarR || p === m.userData.paddle) return;
        const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) { skins.push(o); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); }
      });
      if (!skins.length) return null;
      const sides = skins.map(o => o.material.side), ray = new THREE.Raycaster(), out = { x0: box.min.x + 0.05, x1: box.max.x - 0.05, low: [], high: [] };   // (just inside its ends: the transom is as wide as the hull there)
      skins.forEach(o => { o.material.side = THREE.DoubleSide; });
      try {
        const reach = (x, y, s) => {
          ray.set(m.localToWorld(new THREE.Vector3(x, y, 0)), new THREE.Vector3(0, 0, s).transformDirection(m.matrixWorld)); ray.far = 3;
          const h = ray.intersectObjects(skins, false).pop(); return h ? h.distance : 0;   // (the outermost: the hull, not a thwart's end)
        };
        for (const [k, y] of [['low', BOAT_DRY.low], ['high', BOAT_DRY.high]]) for (let i = 0; i < BOAT_DRY.N; i++) {
          const x = out.x0 + (out.x1 - out.x0) * i / (BOAT_DRY.N - 1); out[k].push(Math.min(reach(x, y, 1), reach(x, y, -1)));
        }
        // (a rounded hull, the canoe's, has nothing that low; under its flare nothing of the lake is seen from above)
        out.low = out.low.map((q, i) => q || out.high[i] * 0.6);
      } finally { skins.forEach((o, i) => { o.material.side = sides[i]; }); }
      return out;
    }
// The lake's own shader, with the pixels inside the hull left out
function boatDryMaterial(mat) {
      if (boatDry.mat === mat) return;
      boatDry.mat = mat;
      const U = boatDry.uniforms, base = mat.onBeforeCompile;
      U.boatDryInv.value = new THREE.Matrix4(); U.boatDryX.value = new THREE.Vector3(0, 1, 0);   // (x0, x1, on)
      U.boatDryLow.value = new Float32Array(BOAT_DRY.N); U.boatDryHigh.value = new Float32Array(BOAT_DRY.N);
      mat.onBeforeCompile = function (shader, r) {
        base.call(this, shader, r);
        Object.assign(shader.uniforms, U);
        shader.fragmentShader = `uniform mat4 boatDryInv; uniform vec3 boatDryX; uniform float boatDryLow[${BOAT_DRY.N}]; uniform float boatDryHigh[${BOAT_DRY.N}];\n` + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
	if ( boatDryX.z > 0.5 ) {
		vec3 bd = ( boatDryInv * vec4( vKeloW, 1.0 ) ).xyz;
		float bu = ( bd.x - boatDryX.x ) / ( boatDryX.y - boatDryX.x ) * ${(BOAT_DRY.N - 1).toFixed(1)};
		if ( bd.y > ${BOAT_DRY.low.toFixed(3)} && bu > 0.0 && bu < ${(BOAT_DRY.N - 1).toFixed(1)} ) {
			int bi = int( bu ); float bf = fract( bu ), bh = clamp( ( bd.y - ${BOAT_DRY.low.toFixed(3)} ) / ${(BOAT_DRY.high - BOAT_DRY.low).toFixed(3)}, 0.0, 1.0 );
			if ( abs( bd.z ) < mix( mix( boatDryLow[ bi ], boatDryLow[ bi + 1 ], bf ), mix( boatDryHigh[ bi ], boatDryHigh[ bi + 1 ], bf ), bh ) + 0.05 ) discard;   // (the hull bulges a little between the two heights; its gunwale hides 8 cm more)
		}
	}`);
      };
      const key = mat.customProgramCacheKey; mat.customProgramCacheKey = function () { return key.call(this) + '|boatdry'; };
      mat.needsUpdate = true;
    }
function boatDryFrame() {
      if (typeof seaMaterial === 'undefined' || !seaMaterial || !seaMaterial.onBeforeCompile || typeof vehicleMeshes === 'undefined') return;
      boatDryMaterial(seaMaterial);
      if (state.riding && state.riding !== boatDry.id) { const v = (state.vehicles || []).find(q => q.id === state.riding), t = v && vehicleTypeFor(v.name); if (t && t.mode === 'water') boatDry.id = v.id; }
      const m = boatDry.id && vehicleMeshes[boatDry.id], X = boatDry.uniforms.boatDryX.value;
      if (!m || !m.parent) { X.z = 0; return; }
      m.updateWorldMatrix(true, false);
      // (measured again when its real model has taken the drawn one's place)
      const tag = m.uuid + (m.userData.realModelPending ? 'p' : '') + (m.children[0] ? m.children[0].children.length : 0);
      if (boatDry.tag !== tag) {
        boatDry.tag = tag; const o = boatDryOutline(m); boatDry.on = Boolean(o);
        if (o) { X.x = o.x0; X.y = o.x1; boatDry.uniforms.boatDryLow.value.set(o.low); boatDry.uniforms.boatDryHigh.value.set(o.high); boatDry.outline = o; }
      }
      X.z = boatDry.on ? 1 : 0;
      if (boatDry.on) boatDry.uniforms.boatDryInv.value.copy(m.matrixWorld).invert();
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(boatDryFrame);
