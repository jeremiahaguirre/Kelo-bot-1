// Kelo-bot-1 — js/hangings.js
// Loaded after matterstate.js. Real cloth that hangs outdoors and stirs in the wind (clothSway, js/matterstate.js: all of
// it on the graphics card): a bath towel on a line under his porch, his raincoat on a hook beside the front door, and a
// canvas tarp hung up to dry on the house's east wall, by the lawn. Real sizes at 1.6 units a metre; nobody walks where they hang, so
// they have no colliders. Four draws while the camera is near, none when it is far off.
const HANG_U = 1.6;
const HANGINGS = {
  towel: { w: 0.5, drop: 0.52, y: 1.94, colour: 0x3f7f8c },              // a 0.5 x 1.04 m bath towel, folded over the line 1.94 m up
  coat: { len: 0.92, shoulders: 0.44, y: 1.74, colour: 0xd99a1c },       // a yellow raincoat, its collar 1.74 m up
  tarp: { w: 1.7, drop: 1.34, y: 1.96, eyelets: 5, at: -1.38, colour: 0x6f7a4c },   // a 1.7 x 1.34 m canvas tarp, five eyelets on hooks
  far: 90
};
let hangGroup = null;

// A cloth from rows of points: at(u, v) gives [x, y, z], u 0..1 across, v 0..1 down
function hangCloth(nu, nv, at) {
      const pos = [], idx = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...at(i / nu, j / nv));
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    }
function hangJoin(list) {
      const pos = [], nor = [], idx = []; let o = 0;
      list.forEach(g => { const P = g.attributes.position, N = g.attributes.normal, I = g.index;
        for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); }
        for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + o); o += P.count; g.dispose(); });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
      return g;
    }
// All in metres, the held edge at y 0. The towel lies over its line (along x): one half in front, the other behind
function hangTowelGeometry(T = HANGINGS.towel) {
      const R = 0.012, turn = Math.PI * R, L = 2 * T.drop + turn;
      return hangCloth(16, 40, (u, v) => {
        const s = v * L - T.drop, x = (u - 0.5) * T.w, k = Math.min(1, Math.max(0, (Math.abs(s - turn / 2) - turn / 2) / T.drop)), fold = 0.012 * k * Math.sin(u * 9 + 0.6);
        if (s < 0) return [x, s, R + fold + 0.02 * k];
        if (s > turn) return [x * (1 - 0.015 * k), -(s - turn) * 0.985, -R + fold - 0.012 * k];
        return [x, Math.sin(s / R) * R, Math.cos(s / R) * R];
      });
    }
// The raincoat: body and sleeves are flattened tubes that hang from the loop at the collar, long folds running down; the
// front flap with its snaps, two pocket flaps and a turned-down collar
function hangCoatGeometry(C = HANGINGS.coat) {
      const W = C.shoulders / 2, tau = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), cl = t => Math.max(0, Math.min(1, t));
      const half = v => v < 0.12 ? mix(0.07, W - 0.015, Math.sin(v / 0.12 * Math.PI / 2)) : mix(W - 0.015, W + 0.03, (v - 0.12) / 0.88);
      const deep = v => mix(0.035, 0.062, ease(cl(v * 2.2)));
      const wave = (x, v) => 0.009 * cl(v * 1.6 - 0.25) * Math.sin(x * 34 + 0.8) + 0.004 * cl(v * 2) * Math.sin(x * 71 + v * 3);
      const front = (x, v) => { const h = half(v), k = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x) / h, 2.6))); return deep(v) * k; };
      const body = hangCloth(56, 26, (u, v) => {
        const a = u * tau, c = Math.cos(a), h = half(v), x = Math.sign(c) * Math.pow(Math.abs(c), 0.8) * h, z = front(x, v) * (Math.sin(a) < 0 ? -1 : 1);
        return [x, -v * C.len - 0.02 * (1 - Math.abs(x) / h) * v, z + wave(x, v) * (Math.abs(z) / deep(v))];
      });
      const sleeves = [-1, 1].map(s => hangCloth(20, 20, (u, v) => {
        const a = u * tau, r = mix(0.02, 0.07, Math.sin(cl(v / 0.16) * Math.PI / 2)) * mix(1, 0.86, v), cx = s * (W - 0.05 + 0.088 * Math.sin(cl(v * 1.9) * Math.PI / 2) + 0.012 * v), f = 0.005 * cl(v * 3) * Math.sin(a * 4 + 1 + v * 2);
        return [cx + Math.cos(a) * (r * 0.72 + f), -0.05 - v * 0.62, 0.006 + Math.sin(a) * (r * 0.8 + f) + 0.025 * v * v];
      }));
      const patch = (x0, x1, y0, y1, off, n = 6) => hangCloth(n, 14, (u, v) => { const x = mix(x0, x1, u), y = mix(y0, y1, v), q = -y / C.len, e = Math.min(u, 1 - u, v, 1 - v) < 0.001 ? 0 : off; return [x, y, front(x, q) + wave(x, q) + 0.001 + e]; });
      const collar = hangCloth(28, 4, (u, v) => { const a = mix(-0.35, Math.PI + 0.35, 1 - u) , r = 0.074 + 0.022 * v; return [Math.cos(a) * r, 0.012 - v * 0.055 - 0.012 * Math.max(0, Math.sin(a)) * v, 0.004 + Math.sin(a) * r * 0.62]; });
      return hangJoin([body, ...sleeves, collar, patch(-0.032, 0.032, -0.05, -C.len + 0.004, 0.005), patch(-0.17, -0.06, -0.5, -0.56, 0.007), patch(0.06, 0.17, -0.5, -0.56, 0.007)]);
    }
// The tarp: it sags a little between its eyelets and falls in soft folds from each
function hangTarpGeometry(T = HANGINGS.tarp) {
      const n = T.eyelets - 1;
      return hangCloth(64, 20, (u, v) => { const p = u * n, c = (1 - Math.cos(p * Math.PI * 2)) / 2; return [(u - 0.5) * T.w, -v * T.drop - 0.035 * c * (1 - v * 0.7), (0.016 * (1 - v) + 0.024 * v * Math.sin(u * 5 + 1)) * (1 - 2 * c)]; });
    }

function hangMesh(name, geo, cloth, colour, sway) {
      const g = typeof surfaceUVs === 'function' ? surfaceUVs(geo, cloth, { x: 1, y: 1, z: 1 }) : geo;
      // (its own material, dressed itself: the shared one must not sway, and a copy of it would miss a photo still loading)
      const mat = surfaceDress(new THREE.MeshStandardMaterial({ color: colour, side: THREE.DoubleSide }), cloth); mat.userData.keepLook = true;
      const m = new THREE.Mesh(g, clothSway(mat, { edge: 'y', at: 0, along: 'z', ...sway }));
      m.name = 'hanging:' + name; m.scale.setScalar(HANG_U); m.receiveShadow = true; m.castShadow = false; hangGroup.add(m);
      return m;
    }
function buildHangings3D() {
      if (hangGroup || typeof scene === 'undefined' || !scene || typeof HOUSE === 'undefined' || typeof surfaceMaterial !== 'function') return;
      hangGroup = new THREE.Group(); hangGroup.name = 'hangings'; scene.add(hangGroup);
      const U = HANG_U, H = HANGINGS, metal = [], bar = (a, b, r) => { // a rod from a to b (world units)
        const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.CylinderGeometry(r, r, L, 8);
        g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()), new THREE.Vector3(1, 1, 1))); metal.push(g); };
      // the line, from an eye in the wall between door and window to the porch's corner post
      const wall = HOUSE.z + HOUSE.d / 2, y = HOUSE.floorY + H.towel.y * U, a = [HOUSE.x + 1.7, y, wall], b = [HOUSE.x + 1.97, y, wall + 1.54];
      bar(a, b, 0.006); bar([a[0], y, wall - 0.02], [a[0], y, wall + 0.06], 0.014);
      const towel = hangMesh('towel', hangTowelGeometry(), 'terry', H.towel.colour, { len: H.towel.drop, give: 0.05 });
      towel.position.set((a[0] + b[0]) / 2, y - 0.006, (a[2] + b[2]) / 2 + 0.05); towel.rotation.y = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
      // the raincoat on its hook, on the boards at the other side of the door
      const cy = HOUSE.floorY + H.coat.y * U, cx = HOUSE.x - 1.45;
      bar([cx, cy + 0.02, wall - 0.02], [cx, cy + 0.02, wall + 0.17], 0.013); bar([cx, cy + 0.02, wall + 0.17], [cx, cy + 0.07, wall + 0.17], 0.013);
      const coat = hangMesh('coat', hangCoatGeometry(), 'nylon', H.coat.colour, { len: H.coat.len, give: 0.018 });
      coat.position.set(cx, cy, wall + 0.17);
      // the tarp on hooks along the house's east wall, by the lawn
      const wx = HOUSE.x + HOUSE.w / 2, tz = HOUSE.z + H.tarp.at, ty = getAnalyticalGroundHeight(wx + 0.3, tz) + H.tarp.y * U, tx = wx + 0.13;
      const tarp = hangMesh('tarp', hangTarpGeometry(), 'canvas', H.tarp.colour, { len: H.tarp.drop, give: 0.03 });
      tarp.position.set(tx, ty, tz); tarp.rotation.y = Math.PI / 2;
      for (let i = 0; i < H.tarp.eyelets; i++) { const z = tz - (i / (H.tarp.eyelets - 1) - 0.5) * (H.tarp.w - 0.05) * U, ring = new THREE.TorusGeometry(0.028, 0.008, 6, 14); ring.rotateY(Math.PI / 2); ring.translate(tx + 0.035, ty - 0.045, z); metal.push(ring); bar([wx - 0.02, ty - 0.02, z], [tx + 0.06, ty - 0.02, z], 0.009); }
      const fit = new THREE.Mesh(hangJoin(metal), surfaceMaterial('galvanised', 0xb4bbbf)); fit.name = 'hanging:fittings'; hangGroup.add(fit);
      hangGroup.traverse(o => { o.updateMatrix(); });
      if (typeof perfEvery === 'function') perfEvery(500, hangNear);
    }
function hangNear() {
      if (!hangGroup || !camera) return;
      const d = Math.hypot(camera.position.x - HOUSE.x, camera.position.z - HOUSE.z); hangGroup.visible = d < HANGINGS.far;
    }
if (typeof window !== 'undefined') window.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { buildHangings3D(); } catch (e) { console.warn('hangings', e); } }, 1000)); // (after the house)
