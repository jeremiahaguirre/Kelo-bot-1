// Kelo-bot-1 — js/homeaway.js
// While Los Angeles is on the screen the home world is still in the scene, on a layer the camera does not draw. three.js still
// visits every one of its 4,000 objects three times a frame (their places, the picture, the shadows). Here the parts
// of the scene that have nothing at all on LA's layer sit out those drawings. The world itself is not touched: the list is put
// back as it was after every drawing. A few parts are looked at again each frame (and their places brought up to date, for
// whoever asks), all of them as soon as anything is put on LA's layer, and one as soon as something is hung into it.
// window.KELO_HOME_AWAY_OFF = true turns it off (for comparisons).

const HOME_AWAY_FRAMES = 40;   // every part is looked at again within this many frames
const homeAway = { known: new WeakMap(), next: 0, on: false, dirty: true, out: 0, drawing: false };

// Does this part of the scene have anything to do with a picture of LA? (something on its layer, or a joined shape, which
// answers for itself: js/shadowbatch.js, js/picturebatch.js)
function homeAwayNeeded(o) {
      if (o.layers.mask & (1 << LA_LAYER)) return true;
      // (what the sun is aimed at: it moves with the picture, a light shines from itself to it. Left at home, 12 km off, the sun of LA lay flat on
      // the horizon all day: walls bright, every roof, street and field without sun)
      if (typeof sunLight !== 'undefined' && sunLight && o === sunLight.target) return true;
      // (what is made after the chunks' own layer goes by its mask too: the weld's shadows, js/weldlook.js, kept a building and the welder in)
      // (so do a vehicle's shadow shape and the one shape a parked vehicle is drawn as: with them every vehicle at home, 1,900 objects, was gone through for each picture of LA)
      if (o.layers.constructor !== THREE.Layers && !homeAwayByMask(o.layers)) return true;
      const kids = o.children;
      for (let i = 0; i < kids.length; i++) if (homeAwayNeeded(kids[i])) return true;
      return false;
    }
const homeAwayByMask = l => (typeof KeloChunkLayers !== 'undefined' && l instanceof KeloChunkLayers) || (typeof KeloVehicleShadowLayers !== 'undefined' && l instanceof KeloVehicleShadowLayers)
      || (typeof KeloParkedLayers !== 'undefined' && l instanceof KeloParkedLayers) || (typeof KeloParkedOneLayers !== 'undefined' && l instanceof KeloParkedOneLayers);
function homeAwayList(all) {
      const A = homeAway, n = all.length, share = Math.ceil(n / HOME_AWAY_FRAMES), out = [];
      if (A.next >= n) A.next = 0;
      for (let i = 0; i < n; i++) {
        const o = all[i], turn = i >= A.next && i < A.next + share;
        let need = A.dirty || turn ? undefined : A.known.get(o);
        if (need === undefined) { A.known.set(o, need = homeAwayNeeded(o)); if (turn && !need) o.updateMatrixWorld(); }
        if (need) out.push(o);
      }
      A.next += share; A.dirty = false; A.out = n - out.length;
      return out;
    }
function homeAwayNow(sc, cam) {
      if (sc !== scene || window.KELO_HOME_AWAY_OFF || typeof LA_LAYER === 'undefined' || cam.layers.mask !== 1 << LA_LAYER) return false;
      return !(typeof laTrip === 'undefined' || laTrip.building || laTrip.warming);   // (the tunnel's own drawings put things on the layer bit by bit)
    }

if (typeof THREE !== 'undefined' && THREE.Layers) {
  // (5: LA_LAYER, js/latrip.js, which is loaded later)
  const enable = THREE.Layers.prototype.enable, set = THREE.Layers.prototype.set;
  // (three.js counts up a shader's properties on a layer of its own, again and again while it draws: the same one twice within a drawing is that)
  const counter = new WeakSet(), once = new WeakSet();
  THREE.Layers.prototype.enable = function (c) {
    if (c === 5 && !(this.mask & 32) && !counter.has(this)) { homeAway.dirty = true; if (homeAway.drawing) (once.has(this) ? counter : once).add(this); }
    return enable.call(this, c);
  };
  THREE.Layers.prototype.set = function (c) { if (c === 5 && this.mask !== 32) homeAway.dirty = true; return set.call(this, c); };
  const all = THREE.Layers.prototype.enableAll, P = THREE.Object3D.prototype, add = P.add, attach = P.attach;
  THREE.Layers.prototype.enableAll = function () { if (!(this.mask & 32)) homeAway.dirty = true; return all.call(this); };
  P.add = function () { homeAwayHung(this); return add.apply(this, arguments); };
  P.attach = function () { homeAwayHung(this); return attach.apply(this, arguments); };
}
// LA itself, part by part. A shop, a tower or somebody walking that is neither in the picture nor where the sun's shadows for it are worked out was still gone
// through thing by thing three times a frame (of 3,100 things in LA 1,800, seen from the beach). Such a part sits out the drawing, and nobody looks
// whether anything in it has moved (every tenth time only, as in what is hidden, js/matrixfast.js) until it comes near the picture again: then it is brought up to date in
// that same frame. Never a part near him, nor one with a lamp or with something drawn wherever one looks. The picture is the same dot for dot.
// window.KELO_LA_REST_OFF = true turns it off (for comparisons)
const LA_REST = { parts: /^la-(shop-|motors|downtown|massings|park|station|studio-|street-|cafe|sky-lounge|penthouse$)/, room: 3, body: 7, arm: 1.2, him: 12, every: 4, moved: 600 };
const laRest = { of: new WeakMap(), out: new Set(), next: 0, n: 0, m: null, eye: null, sun: null, ball: null, him: null, left: 0 };
// How far a part reaches: { box } in the world or, for a car or somebody walking, { reach } round where it stands; no: never left out
const _laRestAt = new THREE.Vector3(), _laRestTo = new THREE.Vector3(), _laRestBall = new THREE.Sphere();
function laRestMeasure(o, K) {
      K.at = laRest.n; K.no = true; K.reach = 0;
      const named = LA_REST.parts.test(o.name); let no = !named && !(o.isGroup && !o.name), far = 0;
      if (no) return K;
      const c = o.getWorldPosition(_laRestAt), v = _laRestTo, B = _laRestBall;
      o.traverse(q => {
        if (q.isLight || q.isSkinnedMesh && named || (q.isMesh || q.isSprite || q.isPoints || q.isLine) && !q.frustumCulled) no = true;
        if (no || named) return;
        // (somebody's skin has no box of its own to go by, it is where his bones are)
        if (!q.isMesh || q.isSkinnedMesh) far = Math.max(far, q.getWorldPosition(v).distanceTo(c) + 0.6);
        else { if (q.isInstancedMesh) { q.computeBoundingSphere(); B.copy(q.boundingSphere); } else { if (!q.geometry.boundingSphere) q.geometry.computeBoundingSphere(); B.copy(q.geometry.boundingSphere); } q.updateWorldMatrix(true, false); B.applyMatrix4(q.matrixWorld); far = Math.max(far, B.center.distanceTo(c) + B.radius); }
      });
      if (no) return K;
      if (!named) { if (far < LA_REST.body) { K.reach = far + LA_REST.arm; K.no = false; } return K; }
      const b = new THREE.Box3().setFromObject(o);
      if (b.isEmpty()) return K;
      b.expandByScalar(LA_REST.room);
      // (something in it goes about: it stays in the picture's list for ten seconds)
      if (K.box && (b.min.distanceTo(K.box.min) > 0.5 || b.max.distanceTo(K.box.max) > 0.5)) K.till = laRest.n + LA_REST.moved;
      K.box = b; K.no = false; return K;
    }
function laRestWake(o) { if (laRest.out.delete(o)) keloStandsStill(o, false); }
function laRestWakeAll() { for (const o of laRest.out) keloStandsStill(o, false); laRest.out.clear(); }
// The parts of LA this camera's picture needs (null: all of them)
function laRestList(cam) {
      const R = laRest, W = typeof laWorld !== 'undefined' && laWorld, all = W && W.group && W.group.children;
      if (!all || window.KELO_LA_REST_OFF || typeof keloStandsStill !== 'function' || typeof sunLight === 'undefined' || !sunLight) { if (R.out.size) laRestWakeAll(); return null; }
      if (!R.m) { R.m = new THREE.Matrix4(); R.eye = new THREE.Frustum(); R.sun = new THREE.Frustum(); R.ball = new THREE.Sphere(); R.him = new THREE.Vector3(); }
      R.n++; W.group.updateWorldMatrix(false, false);   // (its whole list is the one its places are kept by, before a shorter one is hung in)
      for (const o of R.out) if (o.parent !== W.group) laRestWake(o);   // (gone, or hung elsewhere)
      if (cam.parent === null) cam.updateMatrixWorld();
      R.eye.setFromProjectionMatrix(R.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth);
      const shade = renderer.shadowMap.enabled && sunLight.castShadow;
      if (shade) {
        sunLight.updateWorldMatrix(true, false); sunLight.target.updateWorldMatrix(true, false); sunLight.shadow.updateMatrices(sunLight);
        const c = sunLight.shadow.camera; R.sun.setFromProjectionMatrix(R.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth);
      }
      const at = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos || keloGroup && keloGroup.position, him = at ? R.him.set(at.x, at.y, at.z) : null, G = W.group, out = [];
      // (one part measured anew every few frames, and at once what something was hung into)
      const turn = R.n % LA_REST.every === 0 ? all[R.next = (R.next + 1) % all.length] : null;
      for (let i = 0, n = all.length; i < n; i++) {
        const o = all[i]; let K = R.of.get(o);
        if (!K) { R.of.set(o, K = { at: -1, no: false, reach: 0, box: null, till: 0 }); laRestMeasure(o, K); } else if (K.at < 0 || o === turn) laRestMeasure(o, K);
        let off = !K.no && K.till <= R.n;
        if (off && K.reach) {
          const b = R.ball; b.center.copy(o.position).applyMatrix4(G.matrixWorld); b.radius = K.reach;
          off = !R.eye.intersectsSphere(b) && !(shade && R.sun.intersectsSphere(b)) && !(him && b.distanceToPoint(him) < LA_REST.him);
        } else if (off) off = !R.eye.intersectsBox(K.box) && !(shade && R.sun.intersectsBox(K.box)) && !(him && K.box.distanceToPoint(him) < LA_REST.him);
        if (off) { if (!R.out.has(o)) { R.out.add(o); keloStandsStill(o, true); } } else { if (R.out.size) laRestWake(o); out.push(o); }
      }
      R.left = all.length - out.length;
      return R.left ? out : null;
    }
// (something was hung into LA: how far that part reaches now, before the next picture)
function laRestHung(o) {
      const G = typeof laWorld !== 'undefined' && laWorld && laWorld.group;
      while (G && o && o !== G) { const K = laRest.of.get(o); if (K) K.at = -1; o = o.parent; }
    }
// Something is hung into this part of the scene (made ready for LA long before, perhaps): it is looked at again
function homeAwayHung(o) {
      if (!homeAway.on) return;
      laRestHung(o);
      while (o.parent && o.parent !== scene) o = o.parent;
      homeAway.known.delete(o);
    }
function homeAwayHook() {
      if (typeof renderer === 'undefined' || !renderer || renderer.keloHomeAway) return;
      renderer.keloHomeAway = true;
      const render = renderer.render;
      renderer.render = function (sc, cam) {
        // (the effects draw little scenes of their own between two pictures of LA: that is not having been home. It was taken for that, and
        // the whole home world, 5,000 things, was looked through for every picture: 3 ms)
        if (!homeAwayNow(sc, cam)) { if (sc === scene) { homeAway.on = false; if (laRest.out.size) laRestWakeAll(); } homeAway.drawing = true; try { return render.apply(this, arguments); } finally { homeAway.drawing = false; } }
        if (!homeAway.on) { homeAway.on = true; homeAway.dirty = true; }
        const all = sc.children, some = homeAwayList(all), was = some.slice();
        const part = laRestList(cam), town = part && laWorld.group, whole = town && town.children, had = town && part.slice();
        sc.children = some; homeAway.drawing = true; if (town) town.children = part;
        try { return render.apply(this, arguments); } finally {
          sc.children = all; homeAway.drawing = false;
          if (town) { const kids = town.children; town.children = whole; if (kids.length !== had.length || kids[kids.length - 1] !== had[had.length - 1]) { for (const o of kids) if (!whole.includes(o)) whole.push(o); for (const o of had) if (!kids.includes(o) && whole.includes(o)) whole.splice(whole.indexOf(o), 1); } }
          // (what was put into the scene, or taken out, while it was drawn)
          if (some.length !== was.length || some[some.length - 1] !== was[was.length - 1]) {
            some.forEach(o => { if (!all.includes(o)) all.push(o); });
            was.forEach(o => { if (!some.includes(o) && all.includes(o)) all.splice(all.indexOf(o), 1); });
          }
        }
      };
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(homeAwayHook);
