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
// Something is hung into this part of the scene (made ready for LA long before, perhaps): it is looked at again
function homeAwayHung(o) {
      if (!homeAway.on) return;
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
        if (!homeAwayNow(sc, cam)) { if (sc === scene) homeAway.on = false; homeAway.drawing = true; try { return render.apply(this, arguments); } finally { homeAway.drawing = false; } }
        if (!homeAway.on) { homeAway.on = true; homeAway.dirty = true; }
        const all = sc.children, some = homeAwayList(all), was = some.slice();
        sc.children = some; homeAway.drawing = true;
        try { return render.apply(this, arguments); } finally {
          sc.children = all; homeAway.drawing = false;
          // (what was put into the scene, or taken out, while it was drawn)
          if (some.length !== was.length || some[some.length - 1] !== was[was.length - 1]) {
            some.forEach(o => { if (!all.includes(o)) all.push(o); });
            was.forEach(o => { if (!some.includes(o) && all.includes(o)) all.splice(all.indexOf(o), 1); });
          }
        }
      };
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(homeAwayHook);
