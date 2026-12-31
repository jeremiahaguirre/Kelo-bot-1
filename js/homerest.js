// Kelo-bot-1 — js/homerest.js
// What nobody sees at home is not looked through for movement in every picture. Out on the farm some 4,300 things were asked every frame whether they had moved, 1,800 of them parts
// of the two Workshops, 200 u behind him, and that was a third of a frame's script. A whole thing (a machine, a building, somebody's vehicle) that is neither in the picture nor where
// the sun's shadows for it are worked out, nor near him, is asked every tenth time only (js/matrixfast.js, keloStandsStill), until it comes near the picture: then it is brought up to date in
// that same frame, before it is drawn. What is drawn does not change. The like for LA: laRest, js/homeaway.js.
// Whoever reads matrixWorld of such a thing itself may read one ten frames old; getWorldPosition is right. window.KELO_HOME_REST_OFF = true turns it off (for comparisons).
const HOME_REST = { least: 6, small: 16, wide: 90, arm: 1.5, him: 30, every: 8, skin: 2.5 };
const homeRest = { tops: new WeakMap(), of: new WeakMap(), n: 0, next: 0, on: false, m: null, eye: null, sun: null, ball: null, him: null };
// One thing of the scene and what in it can rest by itself: { o, reach: how far it goes round where it stands, kids }. A lamp in something small may light what is seen, so that
// never rests by itself (a building with its lamps does)
function homeRestLook(o) {
      const S = homeRest.ball, cars = new Set(typeof vehicleMeshes !== 'undefined' ? Object.values(vehicleMeshes) : []);
      const go = q => {
        const R = { n: 1, no: false, lamp: q.isLight === true, x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity, kids: [] }, w = q.matrixWorld.elements;
        if (homeRest.of.has(q)) { homeRest.of.delete(q); keloStandsStill(q, false); }   // (at rest as part of something it hung in before)
        const put = (x, y, z, r) => { R.x0 = Math.min(R.x0, x - r); R.y0 = Math.min(R.y0, y - r); R.z0 = Math.min(R.z0, z - r); R.x1 = Math.max(R.x1, x + r); R.y1 = Math.max(R.y1, y + r); R.z1 = Math.max(R.z1, z + r); };
        put(w[12], w[13], w[14], 0);
        if (q.isMesh || q.isSprite || q.isPoints || q.isLine) {
          if (!q.frustumCulled || q.isInstancedMesh || q.isBatchedMesh) R.no = true;
          else if (q.isSkinnedMesh || !q.geometry) put(w[12], w[13], w[14], HOME_REST.skin);
          else { if (!q.geometry.boundingSphere) q.geometry.computeBoundingSphere(); S.copy(q.geometry.boundingSphere).applyMatrix4(q.matrixWorld); if (S.radius >= 0) put(S.center.x, S.center.y, S.center.z, S.radius); }
        }
        for (const c of q.children) { const k = go(c); R.n += k.n; R.no = R.no || k.no; R.lamp = R.lamp || k.lamp; if (k.x0 < Infinity) { put(k.x0, k.y0, k.z0, 0); put(k.x1, k.y1, k.z1, 0); } if (k.own) R.kids.push(k.own); else R.kids.push(...k.kids); }
        const dx = (R.x0 + R.x1) / 2 - w[12], dy = (R.y0 + R.y1) / 2 - w[13], dz = (R.z0 + R.z1) / 2 - w[14], reach = Math.hypot(dx, dy, dz) + Math.hypot(R.x1 - R.x0, R.y1 - R.y0, R.z1 - R.z0) / 2 + HOME_REST.arm;
        // (a vehicle rests as one or not at all: js/vehicleparked.js looks after its parts with the same switch)
        const car = cars.has(q), small = reach < HOME_REST.small; if (car || small) R.kids.length = R.kids.length && !car && (R.no || R.lamp) ? R.kids.length : 0;
        if (R.n >= HOME_REST.least && !R.no && reach < HOME_REST.wide && (car || !(R.lamp && small))) R.own = { o: q, reach, kids: R.kids };
        return R;
      };
      const R = go(o), T = { at: homeRest.n, list: R.own ? [R.own] : R.kids }, tell = K => { homeRest.of.set(K.o, T); K.kids.forEach(tell); };
      T.list.forEach(tell); return T;
    }
function homeRestWake(K) { if (K.out) { K.out = false; keloStandsStill(K.o, false); } }
const homeRestWakeOf = T => { const go = K => { homeRestWake(K); K.kids.forEach(go); }; T.list.forEach(go); };
function homeRestWakeAll() { for (const o of scene.children) { const T = homeRest.tops.get(o); if (T) homeRestWakeOf(T); } homeRest.on = false; }
// Before the places are worked out for a picture (js/matrixfast.js calls it, when everything that moves has moved)
function homeRestFrame() {
      const R = homeRest, off = window.KELO_HOME_REST_OFF || typeof keloStandsStill !== 'function' || typeof camera === 'undefined' || !camera || typeof sunLight === 'undefined' || !sunLight || typeof keloGroup === 'undefined' || !keloGroup;
      if (off) { if (R.on) homeRestWakeAll(); return; }
      if (typeof homeAwayNow === 'function' && homeAwayNow(scene, camera)) return;   // (in LA nothing of home is gone through)
      if (!R.m) { R.m = new THREE.Matrix4(); R.eye = new THREE.Frustum(); R.sun = new THREE.Frustum(); R.ball = new THREE.Sphere(); R.him = new THREE.Vector3(); }
      R.n++; R.on = true;
      if (camera.parent === null) camera.updateMatrixWorld();
      R.eye.setFromProjectionMatrix(R.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
      const shade = renderer.shadowMap.enabled && sunLight.castShadow;
      if (shade) { sunLight.updateWorldMatrix(true, false); sunLight.target.updateWorldMatrix(true, false); sunLight.shadow.updateMatrices(sunLight); const c = sunLight.shadow.camera; R.sun.setFromProjectionMatrix(R.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth); }
      const p = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos || keloGroup.position, b = R.ball; R.him.set(p.x, p.y, p.z);
      const one = (K, T) => {
        const o = K.o; if (o.parent === null || R.of.get(o) !== T) { homeRestWake(K); return; }   // (taken out, or hung elsewhere)
        if (o.matrixAutoUpdate) b.center.copy(o.position); else b.center.setFromMatrixPosition(o.matrix); b.center.applyMatrix4(o.parent.matrixWorld); b.radius = K.reach;
        if (!R.eye.intersectsSphere(b) && !(shade && R.sun.intersectsSphere(b)) && b.distanceToPoint(R.him) > HOME_REST.him) { if (!K.out) { K.out = true; keloStandsStill(o, true); } return; }
        homeRestWake(K); for (const k of K.kids) one(k, T);
      };
      const all = scene.children, turn = R.n % HOME_REST.every === 0 ? all[R.next = (R.next + 1) % all.length] : null; let looked = false;
      for (let i = 0; i < all.length; i++) {
        const o = all[i]; if (o === keloGroup || o.isLight || o.isCamera || o.isMesh || o.userData.still === true || o.children.length === 0 || typeof laWorld !== 'undefined' && laWorld && laWorld.group === o) continue;
        let T = R.tops.get(o);
        // (all of them one a frame when the game begins, what is new or was changed at once)
        if (!T || T.at < 0 || o === turn) { if (!T && looked && R.n < 600) continue; looked = true; if (T) homeRestWakeOf(T); o.updateMatrixWorld(); R.tops.set(o, T = homeRestLook(o)); }
        for (const K of T.list) one(K, T);
      }
    }
// Something is hung into it: how far it goes now is looked at anew before the next picture. What is hung there may have been at rest where it was
function homeRestHung(o, new1) {
      for (const c of new1) { const T = c && homeRest.of.get(c); if (T) { homeRestWakeOf(T); T.at = -1; } }
      for (let n = 0; o && n < 12; o = o.parent, n++) { const T = homeRest.of.get(o) || homeRest.tops.get(o); if (T) { T.at = -1; return; } }
    }
if (typeof THREE !== 'undefined' && THREE.Object3D) { const P = THREE.Object3D.prototype, add = P.add, attach = P.attach; P.add = function () { homeRestHung(this, arguments); return add.apply(this, arguments); }; P.attach = function () { homeRestHung(this, arguments); return attach.apply(this, arguments); }; }
