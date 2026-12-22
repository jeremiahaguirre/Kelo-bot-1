// Kelo-bot-1 — js/homeaway.js
// While Los Angeles is on the screen the home world is still in the scene, on a layer the camera does not draw. three.js still
// visits every one of its 4,000 objects three times a frame (their places, the picture, the shadows). Here the parts
// of the scene that have nothing at all on LA's layer sit out those drawings. The world itself is not touched: the list is put
// back as it was after every drawing. A few parts are looked at again each frame (and their places brought up to date, for
// whoever asks), and all of them as soon as anything is put on LA's layer.
// window.KELO_HOME_AWAY_OFF = true turns it off (for comparisons).

const HOME_AWAY_FRAMES = 40;   // every part is looked at again within this many frames
const homeAway = { known: new WeakMap(), next: 0, on: false, dirty: true, out: 0 };

// Does this part of the scene have anything to do with a picture of LA? (something on its layer, or a joined shape, which
// answers for itself: js/shadowbatch.js, js/picturebatch.js)
function homeAwayNeeded(o) {
      if (o.layers.mask & (1 << LA_LAYER)) return true;
      if (o.layers.constructor !== THREE.Layers && !(typeof KeloChunkLayers !== 'undefined' && o.layers.constructor === KeloChunkLayers)) return true;
      const kids = o.children;
      for (let i = 0; i < kids.length; i++) if (homeAwayNeeded(kids[i])) return true;
      return false;
    }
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
  THREE.Layers.prototype.enable = function (c) { if (c === 5 && !(this.mask & 32)) homeAway.dirty = true; return enable.call(this, c); };
  THREE.Layers.prototype.set = function (c) { if (c === 5 && this.mask !== 32) homeAway.dirty = true; return set.call(this, c); };
}
function homeAwayHook() {
      if (typeof renderer === 'undefined' || !renderer || renderer.keloHomeAway) return;
      renderer.keloHomeAway = true;
      const render = renderer.render;
      renderer.render = function (sc, cam) {
        if (!homeAwayNow(sc, cam)) { homeAway.on = false; return render.apply(this, arguments); }
        if (!homeAway.on) { homeAway.on = true; homeAway.dirty = true; }
        const all = sc.children, some = homeAwayList(all), was = some.slice();
        sc.children = some;
        try { return render.apply(this, arguments); } finally {
          sc.children = all;
          // (what was put into the scene, or taken out, while it was drawn)
          if (some.length !== was.length || some[some.length - 1] !== was[was.length - 1]) {
            some.forEach(o => { if (!all.includes(o)) all.push(o); });
            was.forEach(o => { if (!some.includes(o) && all.includes(o)) all.splice(all.indexOf(o), 1); });
          }
        }
      };
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(homeAwayHook);
