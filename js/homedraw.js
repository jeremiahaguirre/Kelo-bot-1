// Kelo-bot-1 — js/homedraw.js
// Loaded after shaderkeys.js. The order in which home is drawn (BUG-795). What is drawn first hides what comes after it, and what is hidden is not worked
// out. By itself three.js draws one material after the other: ground, floors and long walls were painted whole, and then the houses and machines over them.
// Here the big things, which mostly lie behind, come after the small ones, then the roads, the ground they hide, near to far, and the
// sky (1e6, js/realism.js).
// It is asked anew for every picture, on the list three.js has made of the solid things in view, by how wide a thing is just then: nothing on the things
// themselves is changed. So what is loaded later, joined (js/chunks.js, js/picturebatch.js, js/twins.js), grows or fades needs nothing done to it: what
// fades is not among the solid things while it does. A renderOrder of its own (not 0) holds as ever. In LA js/lamap.js laDrawOrder does this.
// window.KELO_DRAW_ORDER_OFF = true turns it off (for comparisons).

const HOME_DRAW = { WIDE: 20, FROM: 1e4, ROAD: 9e4, GROUND: 1e5, BARE: 5e5, AGAIN: 90 };   // (WIDE: radius in units; AGAIN: pictures until a thing's width is asked anew)
const homeDraw = { renderer: null, on: true, pass: 0, roads: 'roadSurfaces' };

// A thing's place: 0 for the small ones, by their material as three.js has them
function homeDrawPlace(q) {
      const o = q.object, own = q.renderOrder; if (own !== 0 && own !== -1) return own;
      let c = o.keloDraw; if (c && c.geometry === q.geometry && c.until > homeDraw.pass && c.own === own) return c.place;
      if (!c) c = o.keloDraw = { geometry: null, until: 0, own: 0, place: 0 };
      // (not all in one picture again)
      c.geometry = q.geometry; c.until = homeDraw.pass + HOME_DRAW.AGAIN + o.id % HOME_DRAW.AGAIN; c.own = own;
      if (own) return c.place = o.name === homeDraw.roads ? HOME_DRAW.ROAD : own;
      // (copies of one thing: as wide as all of them together; without a sphere yet they are asked again next time)
      const many = o.isInstancedMesh || o.isBatchedMesh, s = many ? o.boundingSphere : q.geometry.boundingSphere;
      if (!s) { c.until = 0; return c.place = 0; }
      const m = q.material;
      if (m.userData.keloTerrain) return c.place = HOME_DRAW.GROUND;   // (all the ground is of one material: js/scene.js, js/farmland.js)
      if (!m.depthWrite) return c.place = HOME_DRAW.BARE;   // (it leaves no depth: what came after it would cover it)
      const r = s.radius * o.matrixWorld.getMaxScaleOnAxis();
      return c.place = r > HOME_DRAW.WIDE ? HOME_DRAW.FROM : 0;
    }
// (what comes after the places is three.js's own painterSortStable)
function homeDrawSort(a, b) {
      if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;
      const on = homeDraw.on, p = on ? homeDrawPlace(a) : a.renderOrder, q = on ? homeDrawPlace(b) : b.renderOrder;
      if (p !== q) return p - q;
      if (on && p === HOME_DRAW.GROUND && a.z !== b.z) return a.z - b.z;
      // (level with each other, the one three.js drew last was seen; now the first is (homeDrawOn): so the wide ones go the other way round)
      if (on && p === HOME_DRAW.FROM) { if (a.material.id !== b.material.id) return b.material.id - a.material.id; if (a.materialVariant !== b.materialVariant) return b.materialVariant - a.materialVariant; return a.z !== b.z ? a.z - b.z : a.id - b.id; }
      if (a.material.id !== b.material.id) return a.material.id - b.material.id;
      if (a.materialVariant !== b.materialVariant) return a.materialVariant - b.materialVariant;
      return a.z !== b.z ? a.z - b.z : a.id - b.id;
    }
// Drawn late, a thing loses where something lies exactly level with it (a mark on a floor), as when it was drawn first
function homeDrawIsLate(o, geometry) { const c = o.keloDraw; return Boolean(c) && c.place >= HOME_DRAW.FROM && c.geometry === geometry; }
function homeDrawOn(r) {
      if (!r || homeDraw.renderer === r || typeof r.setOpaqueSort !== 'function') return false;
      homeDraw.renderer = r; r.setOpaqueSort(homeDrawSort);
      const draw = r.renderBufferDirect;
      r.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
        // (no scene: a shadow's picture, which keeps its order)
        if (!homeDraw.on || !scene || material.transparent || material.depthFunc !== THREE.LessEqualDepth || !homeDrawIsLate(object, geometry)) { draw(camera, scene, geometry, material, object, group); return; }
        material.depthFunc = THREE.LessDepth;
        try { draw(camera, scene, geometry, material, object, group); } finally { material.depthFunc = THREE.LessEqualDepth; }
      };
      return true;
    }
function homeDrawFrame() {
      if (homeDraw.renderer !== renderer) homeDrawOn(renderer);
      homeDraw.pass++;
      homeDraw.on = !window.KELO_DRAW_ORDER_OFF && !(typeof LA_ORIGIN !== 'undefined' && camera && camera.position.x > LA_ORIGIN.x / 2);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(homeDrawFrame);
