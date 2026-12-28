// Kelo-bot-1 — js/softdust.js
// Loaded before quarry.js and blasting.js. Dust in the air, the way it is behind a shot or over a crusher: many soft, torn puffs that turn, spread and
// thin out, lit by the same sun and sky as the ground (grey at noon, dark at night), all of one cloud drawn in one go. Nothing of it is drawn, or
// worked on, while there is none.
const SOFT_DUST_PX = 128;
let softDustTex = null, softDustMat = null;
// One torn puff: thick in the middle, frayed at its edge (how thick: 0 to 1, in every channel)
function softDustTexture() {
      if (softDustTex) return softDustTex;
      const N = SOFT_DUST_PX, d = new Uint8Array(N * N * 4), hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
      const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1, f = noise(x / 26, y / 26) * 0.5 + noise(x / 13 + 9, y / 13) * 0.27 + noise(x / 6 + 3, y / 6) * 0.15 + noise(x / 3, y / 3 + 5) * 0.08;
        const r = Math.hypot(u, v) + (f - 0.5) * 1.15, k = Math.max(0, Math.min(1, (0.9 - r) / 0.7)), rim = Math.max(0, Math.min(1, (1 - Math.max(Math.abs(u), Math.abs(v))) * 8)), o = (y * N + x) * 4;
        d[o] = d[o + 1] = d[o + 2] = d[o + 3] = Math.round(255 * k * k * (3 - 2 * k) * (0.55 + 0.45 * f) * rim);
      }
      const t = softDustTex = new THREE.DataTexture(d, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
    }
function softDustMaterial() {
      if (softDustMat) return softDustMat;
      const m = softDustMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
      m.name = 'soft dust';
      let soft = null; if (typeof lookSoftPuff === 'function') { lookSoftPuff(m); soft = m.onBeforeCompile; }   // (no hard line where a puff meets the ground: js/look.js)
      m.onBeforeCompile = shader => {
        shader.uniforms.dustMap = { value: softDustTexture() };
        shader.vertexShader = 'attribute vec3 dustAt;\nattribute vec3 dustOut;\nattribute vec4 dustLook;\nattribute vec4 dustColour;\nvarying vec4 vDust;\nvarying vec3 vDustUv;\n' + shader.vertexShader
          .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize( mat3( viewMatrix ) * dustOut );')
          .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4( dustAt, 1.0 );
	float dC = cos( dustLook.y ), dS = sin( dustLook.y ); mvPosition.xy += mat2( dC, dS, - dS, dC ) * position.xy * dustLook.x;
	vDust = dustColour; vDust.a *= smoothstep( 0.6, 5.0, - mvPosition.z );   // (none of it right before the lens)
	vDustUv = vec3( uv, dustLook.z );
	gl_Position = projectionMatrix * mvPosition;`);
        shader.fragmentShader = 'uniform sampler2D dustMap;\nvarying vec4 vDust;\nvarying vec3 vDustUv;\n' + shader.fragmentShader
          .replace('#include <map_fragment>', 'float dT = texture2D( dustMap, vDustUv.xy ).a;\n\tdiffuseColor.rgb = keloToLinear( vDust.rgb * ( 0.84 + 0.22 * dT ) );\n\tdiffuseColor.a = vDust.a * smoothstep( vDustUv.z, vDustUv.z + 0.6, dT );\n\tif ( diffuseColor.a < 0.004 ) discard;');
        if (soft) soft(shader);
      };
      m.customProgramCacheKey = () => 'keloSoftDust';
      return m;
    }
// A cloud of up to n puffs, places in the frame of what its mesh hangs on. Each frame: begin(), puff(...) for every one there is, end()
function softDustCloud(n, label = 'Dust in the air') {
      const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), A = {};
      g.setIndex(q.index); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, q.attributes[k]);
      for (const [k, size] of [['dustAt', 3], ['dustOut', 3], ['dustLook', 4], ['dustColour', 4]]) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); }
      g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
      const mesh = new THREE.Mesh(g, softDustMaterial());
      Object.assign(mesh, { name: 'soft dust', castShadow: false, receiveShadow: false, visible: false, raycast: () => {} });
      Object.assign(mesh.userData, { fx: 'dust', noShadow: true, castLocked: true, solidPass: 'dust in the air', plantLabel: label });
      if (typeof chunkSeen !== 'undefined') chunkSeen.add(mesh);
      const list = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, size: 0, turn: 0, thin: 0, r: 0, g: 0, b: 0, a: 0, far: 0 })), order = []; let used = 0;
      const eye = new THREE.Vector3(), ball = new THREE.Sphere(), sees = new THREE.Frustum(), M = new THREE.Matrix4(), at = A.dustAt.array, look = A.dustLook.array, tint = A.dustColour.array, away = A.dustOut.array;
      return {
        mesh, n,
        // A thin haze that stands in one place needs none of the sorting: each of its puffs has its own number, and is put straight where it goes
        // (none of it when the lens does not see the ball it stays in: held() false)
        held(x, y, z, r) {
          g.boundingSphere.center.set(x, y, z); g.boundingSphere.radius = r; mesh.visible = true; g.instanceCount = n;
          if (typeof camera === 'undefined' || !camera) return true;
          ball.copy(g.boundingSphere).applyMatrix4(mesh.matrixWorld); return sees.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(ball);
        },
        put(i, x, y, z, size, turn, thin, tone, a) {
          const j = i * 3, k = i * 4; at[j] = x; at[j + 1] = y; at[j + 2] = z; away[j] = 0; away[j + 1] = 1; away[j + 2] = 0;
          look[k] = size; look[k + 1] = turn; look[k + 2] = thin; tint[k] = BLAST_GREY[0] * tone; tint[k + 1] = BLAST_GREY[1] * tone; tint[k + 2] = BLAST_GREY[2] * tone; tint[k + 3] = a;
        },
        sent() { A.dustAt.needsUpdate = A.dustOut.needsUpdate = A.dustLook.needsUpdate = A.dustColour.needsUpdate = true; },
        begin() { used = 0; },
        // size: how wide; turn: radians; thin: 0 whole to 0.4 torn to shreds; colour: [r, g, b] as the screen's; a: how much it hides
        puff(x, y, z, size, turn, thin, colour, a) { if (used >= n || a <= 0.004) return; Object.assign(list[used++], { x, y, z, size, turn, thin, r: colour[0], g: colour[1], b: colour[2], a }); },
        end() {
          mesh.visible = used > 0; g.instanceCount = used; if (!used) return;
          let cx = 0, cy = 0, cz = 0, far = 1; order.length = 0;
          if (typeof camera !== 'undefined' && camera) mesh.worldToLocal(eye.copy(camera.position)); else eye.set(0, 0, 0);
          for (let i = 0; i < used; i++) { const p = list[i]; cx += p.x / used; cy += p.y / used; cz += p.z / used; p.far = (p.x - eye.x) ** 2 + (p.y - eye.y) ** 2 + (p.z - eye.z) ** 2; order.push(p); }
          order.sort((a, b) => b.far - a.far); g.boundingSphere.center.set(cx, cy, cz);
          let r = 1; for (const p of order) { far = Math.max(far, Math.hypot(p.x - cx, p.z - cz) + p.size / 2); r = Math.max(r, Math.hypot(p.x - cx, p.y - cy, p.z - cz) + p.size * 0.71); } g.boundingSphere.radius = r;
          order.forEach((p, i) => {
            A.dustAt.setXYZ(i, p.x, p.y, p.z); A.dustLook.setXYZW(i, p.size, p.turn, p.thin, 0); A.dustColour.setXYZW(i, p.r, p.g, p.b, p.a);
            A.dustOut.setXYZ(i, 0.6 * (p.x - cx) / far, 0.9 + 0.3 * (p.y - cy) / far, 0.6 * (p.z - cz) / far);   // (lit as a part of the whole cloud, not each as a ball)
          });
          for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, used * A[k].itemSize); A[k].needsUpdate = true; }
        }
      };
    }
// The wind as it is shown, units a second along x and z
function softDustWind(most) { const w = typeof windShown !== 'undefined' && windShown ? windShown : null, s = w ? (w.s || 0) * most : 0; return w ? [Math.cos(w.angle || 0) * s, Math.sin(w.angle || 0) * s] : [0, 0]; }
