'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

function makeStudioCtx(opts = {}) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
  runInCtx(ctx, `
    function perfEvery() {}
    function laOnReady() {}
    var LA_BUILDERS = [], LA_ACTIVITIES = [], LA_TIME_SCALE = 0;
    var LA_ORIGIN = { x: 12000, z: 0 }, LA_LAYER = 5;
    ${opts.withCity ? '' : 'var LA_CURB = 0.15, LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4;'}
    var KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1;
    var indoorTrip = { active: true, pos: { x: 12000, y: 0.15, z: 0 }, rotY: 0, pose: null };
    var laTrip = { phase: 'la', abort: false, shot: null, room: null };
    var laWorld = null;
    state.wallet = { v: 2, balance: 0, ledger: [], seen: { farm: 0, shop: 0, quarry: 0 }, migrated: 1 };
    state.murals = [];
    state.diaryEntries = [];
    state.la = { v: 1, trips: 1, bag: [], bought: [], roles: [], lastTripAt: 0, fares: 0, resume: null };
    state.unlockedFeatures = { laExpansion: { at: 1, via: 'test' } };
    function laState() { return state.la; }
    function laUnlocked() { return Boolean(state.unlockedFeatures && state.unlockedFeatures.laExpansion); }
    function laOwned() { return laUnlocked(); }
    function keloEquippedSkinId() { return 'classic'; }
    function savePersistentBrainState() {}
    function renderMuseum3D() {}
    function needsVitalsText() { return '100%'; }
    function keloAction(name) { return name; }
    function laSetStageCostume(w) { globalThis._lastCostume = w; }
    function laShowRoomOf(shop, inside) {
      if (!laWorld) throw new TypeError("Cannot read properties of null (reading 'roofs')");
      globalThis._roomShown.push({ id: shop && shop.id, inside });
    }
    globalThis._roomShown = [];
    function laShopToLocal(shop, x, z) {
      const g = shop.g || shop.frame || { position: { x: 0, z: 0 }, rotation: { y: 0 } };
      const c = Math.cos(g.rotation.y || 0), s = Math.sin(g.rotation.y || 0);
      return { x: g.position.x + x * c + z * s, z: g.position.z - x * s + z * c };
    }
    function laShopYaw(shop, faceY) { return ((shop.g || shop.frame || {}).rotation?.y || 0) + faceY; }
    function laOnLayers(root) {
      if (!root || !root.traverse) return;
      root.traverse(o => { if (!o.layers) o.layers = { mask: 1, enable(l) { this.mask |= (1 << l); }, set(l) { this.mask = (1 << l); } }; o.layers.enable(LA_LAYER); });
    }
    globalThis._walks = [];
    globalThis._gotos = [];
    async function laGoTo(id, W, opts) { globalThis._walks.push('goto:' + id); globalThis._gotos.push({ id, opts: opts || null }); return true; }
    function laHere() { return { x: indoorTrip.pos.x - LA_ORIGIN.x, z: indoorTrip.pos.z - LA_ORIGIN.z, y: indoorTrip.pos.y }; }
    async function laWalkLocal(pts) {
      if (laTrip.abort) throw new Error('aborted');
      globalThis._walks.push(pts);
      const last = pts[pts.length - 1];
      if (last) { indoorTrip.pos.x = last.x + LA_ORIGIN.x; indoorTrip.pos.z = last.z + LA_ORIGIN.z; if (last.y !== undefined) indoorTrip.pos.y = last.y; }
    }
    function laFace(y) { indoorTrip.rotY = y; }
    async function laWait() { if (laTrip.abort) throw new Error('aborted'); }
    globalThis._tweens = 0;
    function laLeaving() {}
    async function laTween(ms, fn) {
      if (laTrip.abort) throw new Error('aborted');
      globalThis._tweens++;
      fn(0); fn(0.5); fn(1);
    }
    // Real disposable stubs for geometry/material/texture/RT (harness.js uses a generic Proxy)
    globalThis._disposedGeos = 0;
    globalThis._disposedMats = 0;
    globalThis._disposedTexs = 0;
    globalThis._disposedRts = 0;
    globalThis.CustomEvent = class CustomEvent { constructor(type, init) { this.type = type; this.detail = init && init.detail; } };
    const origCreateEl = document.createElement.bind(document);
    document.createElement = function(tag) {
      const el = origCreateEl(tag);
      const origCtx = el.getContext;
      el.getContext = function() {
        const c = origCtx ? origCtx.apply(this, arguments) : {};
        c.closePath = c.closePath || (() => {});
        c.createImageData = c.createImageData || ((w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }));
        c.putImageData = c.putImageData || (() => {});
        return c;
      };
      return el;
    };
    THREE.Object3D.prototype.rotateY = function(a) { this.rotation.y = (this.rotation.y || 0) + a; return this; };
    THREE.Vector3.prototype.addScaledVector = function(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; };
    THREE.Vector3.prototype.setY = function(y) { this.y = y; return this; };
    class StubGeo {
      constructor() { this.attributes = { position: { count: 4 } }; }
      rotateX() { return this; }
      dispose() { this._disposed = true; globalThis._disposedGeos++; }
    }
    class StubMat {
      constructor(p = {}) {
        Object.assign(this, p);
        this.userData = {};
        this.isMeshStandardMaterial = true;
      }
      dispose() { this._disposed = true; globalThis._disposedMats++; }
    }
    class StubTex {
      constructor(img) { this.image = img; this.anisotropy = 1; }
      dispose() { this._disposed = true; globalThis._disposedTexs++; }
    }
    class StubRT {
      dispose() { this._disposed = true; globalThis._disposedRts++; }
    }
    THREE.BufferGeometry = StubGeo;
    THREE.BoxGeometry = StubGeo;
    THREE.CylinderGeometry = StubGeo;
    THREE.SphereGeometry = StubGeo;
    THREE.PlaneGeometry = StubGeo;
    THREE.ConeGeometry = StubGeo;
    THREE.MeshStandardMaterial = StubMat;
    THREE.MeshBasicMaterial = StubMat;
    THREE.CanvasTexture = StubTex;
    THREE.WebGLRenderTarget = StubRT;
    THREE.SpotLight = class SpotLight extends THREE.Object3D {
      constructor(c, i, d, a, p, dec) {
        super();
        this.intensity = i || 0; this.distance = d; this.angle = a; this.penumbra = p; this.decay = dec;
        this.target = new THREE.Object3D();
        this.layers = { mask: 1, enable(l) { this.mask |= (1 << l); }, set(l) { this.mask = (1 << l); } };
      }
    };
    THREE.PointLight = class PointLight extends THREE.Object3D {
      constructor(c, i) { super(); this.intensity = i || 0; this.layers = { mask: 1, enable(l) { this.mask |= (1 << l); } }; }
    };
    THREE.DirectionalLight = class DirectionalLight extends THREE.Object3D {
      constructor() { super(); this.target = new THREE.Object3D(); }
    };
    THREE.HemisphereLight = class HemisphereLight extends THREE.Object3D {};
    THREE.PerspectiveCamera = class PerspectiveCamera extends THREE.Object3D {
      constructor() { super(); this.layers = { mask: 1, set(l) { this.mask = (1 << l); }, enable(l) { this.mask |= (1 << l); } }; }
    };
    THREE.Scene = class Scene extends THREE.Object3D {};
    THREE.Raycaster = class Raycaster { constructor() { this.layers = { enableAll() {} }; } set() {} setFromCamera() {} intersectObject() { return []; } }; THREE.Object3D.prototype.updateWorldMatrix = function () {};

    // Shared LA material set (mirrors js/lamap.js — note NO M.gold!)
    var _sharedMats = null;
    function laMaterials() {
      if (_sharedMats) return _sharedMats;
      const mk = c => new THREE.MeshStandardMaterial({ color: c });
      _sharedMats = {
        asphalt: mk(0x36393f), sidewalk: mk(0xf2efe9), curb: mk(0xa9a49a), concrete: mk(0xbdb8ae),
        concreteDark: mk(0x88837b), roof: mk(0xb4b3ae), paint: mk(0xf3f4f6), yellow: mk(0xf2c230),
        dark: mk(0x0b0c0e), glass: mk(0x7fa6c2), steel: mk(0x68707a), boardwalk: mk(0x9c7a55),
        white: mk(0xf1f2f4), canopy: mk(0x2f3d4c), brick: mk(0xa65f45), stucco: mk(0xefe2cc),
        proxy: new THREE.MeshBasicMaterial({ visible: false })
      };
      return _sharedMats;
    }
    var laShopLamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0 });
    function laShopLampMat() { return laShopLamp; }
    var laMatCanon = new Map();
    function laSignTexture() { return new THREE.CanvasTexture({}); }
    function laSignPlane(text, w, h, opts = {}) {
      const tex = laSignTexture();
      const mat = opts.glow
        ? new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: opts.glow })
        : new THREE.MeshStandardMaterial({ map: tex });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.userData.laKeep = true;
      return m;
    }
    function laPolSignNight(W, text, w, h, opts) { return laSignPlane(text, w, h, opts); }
    function laPolSconce() {}
    function laPolNightMat() { return new THREE.MeshStandardMaterial(); }
    function laGlobeLamp() {}
    function laPolRooftopUnits() {}
    function laPlace(W, id, name, door) { W.places = W.places || {}; W.places[id] = { id, name, door }; return W.places[id]; }
    function laSheet(px, py) { return { x: (px - 1000) * 0.416, z: (py - 746) * 0.416 }; }
    function laMergeStatic(root) { return root; }
    var LA_U = 1.6;
    function laM(v) { return v * LA_U; }
    function laBox(g, w, h, d, mat, x, y, z, opts = {}) {
      if (!mat) throw new TypeError('laBox missing material');
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      if (opts.rx) m.rotation.x = opts.rx;
      if (opts.ry) m.rotation.y = opts.ry;
      if (opts.rz) m.rotation.z = opts.rz;
      m.userData._size = { w, h, d };
      g.add(m);
      return m;
    }
    function laCyl(g, r0, r1, h, mat, x, y, z, seg = 12, opts = {}) {
      if (!mat) throw new TypeError('laCyl missing material');
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
      m.position.set(x, y, z);
      if (opts.rx) m.rotation.x = opts.rx;
      if (opts.ry) m.rotation.y = opts.ry;
      if (opts.rz) m.rotation.z = opts.rz;
      m.userData._cyl = { r0, r1, h, rx: opts.rx || 0 };
      g.add(m);
      return m;
    }
    globalThis._frameHooks = [];
    function keloEveryFrame(fn) { globalThis._frameHooks.push(fn); }
  `);
  loadScript(ctx, 'js/lawallet.js');
  if (opts.withCity) loadScript(ctx, 'js/lacity.js');
  loadScript(ctx, 'js/lastudio.js');
  loadScript(ctx, 'js/lastudiolot.js');   // (its shells stand there, as in js/laloader.js)
  runInCtx(ctx, require('./la-seat.js'));
  if (opts.withClip) loadScript(ctx, 'js/laclip.js');
  return ctx;
}

describe('LA Acting Career: progression, old-save migration & honesty', () => {
  it('migrates old saves lazily from state.la.roles without double-crediting wallet money and recovers from corrupt NaN rank', () => {
    const ctx = makeStudioCtx();
    const res = runInCtx(ctx, `(() => {
      state.wallet.balance = 500;
      state.wallet.ledger = [];
      state.la.roles = [
        { id: 'diner', title: 'Diner at Dawn', fee: 380, at: 1700000001000 },
        { id: 'cereal', title: 'Sunny Crunch (commercial)', fee: 260, at: 1700000002000 },
        { id: 'saloon', title: 'Dust and Daylight', fee: 450, at: 1700000003000 },
        { id: 'diner', title: 'Diner at Dawn', fee: 380, at: 1700000004000 }
      ];
      delete state.la.career;
      const C = laCareerState();
      const first = {
        credits: C.credits,
        distinct: C.distinctIds.length,
        rank: C.rank,
        title: laCareerRank(C).title,
        craft: C.craft,
        earned: C.totalEarned,
        walkOfFameAt: C.walkOfFameAt,
        walletBalance: walletBalance(),
        ledgerCount: state.wallet.ledger.length
      };
      // Corrupt rank: NaN must recover cleanly to computed rank
      C.rank = NaN;
      const recovered = laCareerState().rank;
      return { ...first, recovered };
    })()`);
    assert.equal(res.credits, 4);
    assert.equal(res.distinct, 3);
    assert.equal(res.rank, 1);
    assert.equal(res.title, 'Day Player');
    assert.equal(res.craft, 40);
    assert.equal(res.earned, 1470);
    assert.equal(res.walkOfFameAt, 0);
    assert.equal(res.walletBalance, 500, 'migration must never re-credit wallet');
    assert.equal(res.ledgerCount, 0, 'migration must add zero ledger entries');
    assert.equal(res.recovered, 1, 'corrupt NaN rank recovers cleanly');
  });

  it('reaches stretch auditions naturally at every rank transition, scales pay, and registers keloStar only once Rank 4 is earned', () => {
    const ctx = makeStudioCtx();
    const res = runInCtx(ctx, `(() => {
      const W = { group: new THREE.Group(), places: {}, walkOfFame: { x0: -130, x1: 238, z0: -199.7, z1: -155.6 } };
      laPlace = function(world, id, name, door) { world.places[id] = { id, name, door }; return world.places[id]; };
      laBuildWalkOfFameStar(W);
      const hiddenBefore = W.studio.walkOfFameStar.visible;
      const placeRegisteredAtRank0 = Boolean(W.places.keloStar);
      const ids = LA_ROLES.map(r => r.id);
      const stretchTriggers = [];
      let wrap11 = null, beforeBal = 0, beforeLed = 0;
      // Walk organically from 0 credits to Rank 4 using laNextRole() at every step
      for (let step = 0; step < 11; step++) {
        const C = laCareerState();
        const role = laNextRole(C);
        if (role.isStretch) stretchTriggers.push({ step, rank: C.rank, id: role.id, minRank: role.minRank });
        if (step === 10) { beforeBal = walletBalance(); beforeLed = state.wallet.ledger.length; }
        const wrap = laRecordWrappedShoot(W, role, 3, step === 10 ? 'data:image/jpeg;base64,abc' : null, role.location === 'backlot' ? 'Backlot Street Sets' : 'Sound Stage 2');
        if (step === 10) wrap11 = wrap;
      }
      const rankAfter11 = laCareerState().rank;
      const visibleAfter11 = W.studio.walkOfFameStar.visible;
      const placeRegisteredAtRank4 = Boolean(W.places.keloStar);
      // Shoot Rank 4 Indie Feature again at +75% star fee
      const indie = LA_ROLES.find(r => r.id === 'indie_star');
      const wrapStar = laRecordWrappedShoot(W, indie, 3, null, 'Sound Stage 2');
      return {
        ids,
        hiddenBefore,
        placeRegisteredAtRank0,
        stretchTriggers,
        rankAfter11,
        promoted: wrap11.prog.promoted,
        earnedStar: wrap11.prog.earnedStar,
        visibleAfter11,
        placeRegisteredAtRank4,
        wrap11Fee: wrap11.fee,
        expected11Fee: Math.round(LA_ROLES.find(r => r.id === 'indie_star').fee * 1.5),
        starFee: wrapStar.fee,
        expectedStarFee: Math.round(indie.fee * 1.75),
        ledDelta: state.wallet.ledger.length - beforeLed,
        balDelta: walletBalance() - beforeBal,
        expectedBalDelta: wrap11.fee + wrapStar.fee,
        indieDone: laCareerState().indieDone
      };
    })()`);
    ['diner', 'starship', 'saloon', 'cereal', 'noir', 'vault', 'roxy', 'forest', 'cafe_extra', 'boulevard_heist', 'indie_star']
      .forEach(id => assert.ok(res.ids.includes(id), `role ${id} present`));
    assert.equal(res.hiddenBefore, false);
    assert.equal(res.placeRegisteredAtRank0, false, 'keloStar must NOT be registered in W.places at Rank 0');
    assert.deepEqual(Array.from(res.stretchTriggers, s => s.rank), [0, 1, 2, 3], 'stretch audition must trigger naturally at every rank transition 0->1, 1->2, 2->3, 3->4');
    assert.equal(res.stretchTriggers[3].id, 'indie_star', 'final stretch audition is the Indie Feature lead Okanagan Horizon');
    assert.equal(res.rankAfter11, 4);
    assert.equal(res.promoted, true);
    assert.equal(res.earnedStar, true);
    assert.equal(res.visibleAfter11, true);
    assert.equal(res.placeRegisteredAtRank4, true, 'keloStar lazily registers in W.places once Rank 4 is earned');
    assert.equal(res.wrap11Fee, res.expected11Fee);
    assert.equal(res.starFee, res.expectedStarFee);
    assert.equal(res.ledDelta, 2, 'exactly one ledger entry per wrapped shoot');
    assert.equal(res.balDelta, res.expectedBalDelta);
    assert.equal(res.indieDone, true);
  });

  it('handles stretch audition callbacks honestly: zero pay/credits on callback, +12 craft, prioritized and guaranteed next time', () => {
    const ctx = makeStudioCtx();
    const res = runInCtx(ctx, `(() => {
      const C = laCareerState();
      // Complete both Rank 0 roles naturally (2 credits, 2 distinct -> still Rank 0)
      ['cafe_extra', 'cereal'].forEach(id => laCareerRecordRole({ fee: 220, at: 1 }, LA_ROLES.find(r => r.id === id)));
      const stretch = laNextRole(C);
      const cereal = LA_ROLES.find(r => r.id === 'cereal');
      const entryPass = laAuditionPass(cereal, C, () => 0.99);
      const stretchFail = laAuditionPass(stretch, C, () => 0.99);
      laCareerRecordCallback(stretch);
      const next = laNextRole(C);
      const cbPass = laAuditionPass(stretch, C, () => 0.99);
      return {
        stretchId: stretch.id,
        stretchFlag: Boolean(stretch.isStretch),
        entryPass,
        stretchFail,
        creditsAfterFail: C.credits,
        auditionsAfterFail: C.auditions,
        craftAfterFail: C.craft,
        walletBal: walletBalance(),
        nextId: next.id,
        nextIsCallback: Boolean(next.isCallback),
        cbPass
      };
    })()`);
    assert.equal(res.stretchId, 'diner');
    assert.equal(res.stretchFlag, true);
    assert.equal(res.entryPass, true, 'roles at/below current rank always pass');
    assert.equal(res.stretchFail, false, 'stretch audition can fail on tough roll');
    assert.equal(res.creditsAfterFail, 2);
    assert.equal(res.auditionsAfterFail, 3);
    assert.equal(res.craftAfterFail, 32);
    assert.equal(res.walletBal, 0, 'callback awards no money');
    assert.equal(res.nextId, 'diner', 'callback role is prioritized next');
    assert.equal(res.nextIsCallback, true);
    assert.equal(res.cbPass, true, 'callback is guaranteed to land the part');
  });

  it('renders Acting Career UI card with escaped values and no inline handlers', () => {
    const ctx = makeStudioCtx();
    const html = runInCtx(ctx, `(() => {
      const C = laCareerState();
      C.credits = 3; C.distinctIds = ['cafe_extra', 'cereal', 'diner']; C.craft = 45; C.rank = 1; C.totalEarned = 900;
      C.callbacks = { noir: true };
      return laCareerCardHtml();
    })()`);
    assert.ok(html.includes('Day Player'));
    assert.ok(html.includes('45%'));
    assert.ok(html.includes('Rain on Pier 4'));
    assert.ok(!/on[a-z]+\s*=/i.test(html), 'CSP forbids inline event handlers');
  });
});

describe('LA Studio Lot: sets, disposal, lighting, still timing & real-world scale', () => {
  it('builds all 11 role sets and disposes temporary resources without harming shared materials, shared subtrees, or global texture caches', () => {
    const ctx = makeStudioCtx();
    const res = runInCtx(ctx, `(() => {
      const shared = Object.values(laMaterials());
      // Register global shared textures (as if graphics level switched mid-shoot) + a Kenney laShared subtree
      const matTex = { isTexture: true, _disposed: false, dispose() { this._disposed = true; } };
      const cc0Diff = { isTexture: true, _disposed: false, dispose() { this._disposed = true; } };
      const cc0Norm = { isTexture: true, _disposed: false, dispose() { this._disposed = true; } };
      const surfNorm = { isTexture: true, _disposed: false, dispose() { this._disposed = true; } };
      globalThis.MATERIAL_TEXTURES = { stucco: matTex };
      globalThis.lookCC0Tex = { brick: { map: cc0Diff, normal: cc0Norm } };
      globalThis.surfNormalByTexture = new Map([[matTex, surfNorm]]);

      const built = [];
      for (const role of LA_ROLES) {
        const stage = { F: 0.2, g: new THREE.Group() };
        const set = laStageSet(stage, role.set);
        let meshes = 0;
        set.traverse(o => { if (o.geometry) meshes++; });
        built.push({ id: role.id, set: role.set, meshes });
        stage.g.remove(set);
        laDisposeObject(set);
      }

      // Build a temporary group holding both a material decorated with global textures AND a laShared Kenney subtree
      const tempGroup = new THREE.Group();
      const decMat = new THREE.MeshStandardMaterial({ map: matTex, normalMap: surfNorm, roughnessMap: cc0Diff, bumpMap: cc0Norm });
      decMat.userData.laNoShare = true;
      tempGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), decMat));
      const sharedCrew = new THREE.Group();
      sharedCrew.userData.laShared = true;
      const crewGeo = new THREE.BoxGeometry(0.5, 1.8, 0.5);
      const crewMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
      const crewMesh = new THREE.Mesh(crewGeo, crewMat);
      crewMesh.isSkinnedMesh = true;
      crewMesh.skeleton = { _disposed: false, dispose() { this._disposed = true; } };
      sharedCrew.add(crewMesh);
      tempGroup.add(sharedCrew);
      laDisposeObject(tempGroup);

      const anySharedDisposed = shared.some(m => m._disposed) || Boolean(laShopLamp._disposed);
      return {
        builtCount: built.length,
        minMeshes: Math.min(...built.map(b => b.meshes)),
        disposedGeos: _disposedGeos,
        disposedMats: _disposedMats,
        disposedTexs: _disposedTexs,
        anySharedDisposed,
        canonSize: laMatCanon.size,
        globalTexIntact: !matTex._disposed && !cc0Diff._disposed && !cc0Norm._disposed && !surfNorm._disposed,
        sharedSubtreeIntact: !crewGeo._disposed && !crewMat._disposed,
        clonedSkeletonDisposed: Boolean(crewMesh.skeleton._disposed),
        decMatDisposed: Boolean(decMat._disposed)
      };
    })()`);
    assert.equal(res.builtCount, 11);
    assert.ok(res.minMeshes >= 3);
    assert.ok(res.disposedGeos > 50, 'all temporary set geometries disposed');
    assert.ok(res.disposedMats > 20, 'all temporary set materials disposed');
    assert.ok(res.disposedTexs >= 8, 'starfield, valley cyclorama, and sign textures disposed');
    assert.equal(res.anySharedDisposed, false, 'shared laMaterials and laShopLamp must stay intact');
    assert.equal(res.canonSize, 0, 'temporary set materials must not pollute laMatCanon');
    assert.equal(res.globalTexIntact, true, 'MATERIAL_TEXTURES, lookCC0Tex, and surfNormalByTexture must never be disposed');
    assert.equal(res.sharedSubtreeIntact, true, 'userData.laShared subtrees (Kenney GLB crew) must never be disposed');
    assert.equal(res.clonedSkeletonDisposed, true, 'per-clone SkinnedMesh skeleton boneTexture must be disposed');
    assert.equal(res.decMatDisposed, true, 'temporary material itself is still disposed');
  });

  it('captures unobstructed still ahead of Camera B during Take 3 while Fresnel lights are ON, and handles laWorld=null abort cleanly', async () => {
    const ctx = makeStudioCtx();
    const res = await runInCtx(ctx, `(async () => {
      const stGroup = new THREE.Group();
      const lightMat = new THREE.MeshStandardMaterial({});
      const beamMat = new THREE.MeshBasicMaterial({ opacity: 0 });
      const spot = new THREE.SpotLight(0xfff4d6, 0, 34, Math.PI / 3.8, 0.55, 1.1);
      const cam0 = new THREE.Group(); cam0.position.set(-2.5, 0.2, -5.6); cam0.userData = { baseZ: -5.6, body: new THREE.Group(), tally: { material: { emissiveIntensity: 0 } } };
      const cam1 = new THREE.Group(); cam1.position.set(5.5, 0.2, -7.0); cam1.userData = { baseZ: -7.0, body: new THREE.Group(), tally: { material: { emissiveIntensity: 0 } } };
      const st = {
        id: 'stage2', g: stGroup, F: 0.2, lightPower: 55,
        marks: [{ x: -3.5, z: -11.5 }, { x: 0.5, z: -14.5 }, { x: 4.0, z: -12.5 }],
        spotLights: [spot], lightMat, beamMat, videoMat: { emissiveIntensity: 0.7 },
        cams: [cam0, cam1], boom: { userData: { arm: new THREE.Group() } },
        slate: { visible: false, userData: { arm: new THREE.Group() } },
        crew: { director: { userData: { body: new THREE.Group() } } },
        redLamp: { emissiveIntensity: 0.2 }
      };
      const W = { group: new THREE.Group(), roomLight: new THREE.PointLight(0xfff1dc, 55), studio: { stage: st } };
      laWorld = W;
      const stillCaptureStates = [];
      laFilmStill = function(stageObj, overrideShot) {
        const s = overrideShot || laTrip.stillShot || laTrip.shot;
        const shotDist = Math.hypot(laTrip.shot.pos.x - laTrip.shot.look.x, laTrip.shot.pos.z - laTrip.shot.look.z);
        const stillDist = Math.hypot(s.pos.x - s.look.x, s.pos.z - s.look.z);
        stillCaptureStates.push({
          spotIntensity: spot.intensity,
          lightEmissive: lightMat.emissiveIntensity,
          roomLight: W.roomLight.intensity,
          hasShot: Boolean(laTrip.shot),
          hasStillShot: Boolean(overrideShot && laTrip.stillShot),
          stillAheadOfCamera: stillDist < shotDist - 2.0,
          keloPoseActive: typeof indoorTrip.pose === 'function'
        });
        return 'data:image/jpeg;base64,live-lit-frame';
      };
      const role = LA_ROLES.find(r => r.id === 'indie_star');
      const go = laGoTo;
      laGoTo = async id => id !== 'stage2';
      await laShoot(W, role);
      const blocked = [state.wallet.balance, state.la.roles.length, state.diaryEntries.length];
      laGoTo = go;
      const priorWait = laWait;
      let shootMs = 0;
      laWait = async ms => { shootMs += ms; };
      const out = await laShoot(W, role);
      laWait = priorWait;
      const afterNormalChildren = stGroup.children.length;
      const roomClosedNormal = _roomShown[_roomShown.length - 1];
      // Simulate laTripAbortHome(): sets laTrip.abort = true AND laWorld = null mid-shoot
      let captionCalls = 0;
      const origWait = laWait;
      laWait = async () => { captionCalls++; if (captionCalls === 3) { laTrip.abort = true; laWorld = null; throw new Error('aborted'); } };
      let abortErr = null;
      try { await laShoot(W, LA_ROLES.find(r => r.id === 'vault')); } catch (e) { abortErr = e.message; }
      laWait = origWait;
      laTrip.abort = false;
      laWorld = W;
      return {
        blocked, shootMs,
        stillCaptureStates,
        recordedStill: out.rec.still,
        afterNormalChildren,
        roomClosedNormal,
        abortErr,
        afterAbortChildren: stGroup.children.length,
        spotAfterAbort: spot.intensity,
        stillShotCleared: laTrip.stillShot === null
      };
    })()`);
    assert.ok(res.shootMs >= 60000 && res.shootMs <= 12 * 30000, 'each line run once, three takes, two lines at each reset, nothing to fill the time: ' + res.shootMs);
    assert.deepEqual(Array.from(res.blocked), [0, 0, 0], 'failed stage2 arrival earns no fee, credit or diary entry');
    assert.equal(res.stillCaptureStates.length, 1);
    assert.equal(res.stillCaptureStates[0].spotIntensity, 38, 'SpotLights must be ON at the take\'s intensity (LA_FILM_LIGHT) during still');
    assert.equal(res.stillCaptureStates[0].lightEmissive, 2.6, 'Fresnel lens emissive must be ON during still');
    assert.equal(res.stillCaptureStates[0].roomLight, 26, 'Room work light dims for theatrical contrast');
    assert.equal(res.stillCaptureStates[0].hasShot, true);
    assert.equal(res.stillCaptureStates[0].hasStillShot, true);
    assert.equal(res.stillCaptureStates[0].stillAheadOfCamera, true, 'still camera sits ahead of Camera B matte box');
    assert.equal(res.stillCaptureStates[0].keloPoseActive, true, 'Kelo must be actively posing during still');
    assert.equal(res.recordedStill, 'data:image/jpeg;base64,live-lit-frame');
    assert.equal(res.afterNormalChildren, 0, 'Stage set removed after normal wrap');
    assert.equal(res.roomClosedNormal.inside, false, 'Stage 2 roof restored after normal wrap');
    assert.equal(res.abortErr, 'aborted', 'laWorld=null abort must not throw TypeError from finally');
    assert.equal(res.afterAbortChildren, 0, 'Stage set still removed & disposed on abort');
    assert.equal(res.spotAfterAbort, 0);
    assert.equal(res.stillShotCleared, true);
  });

  it('runs Backlot exterior shoot with walkOnly, grounded director chair, THEATRE slate aim, gate exit & chair tweening', async () => {
    const ctx = makeStudioCtx();
    const res = await runInCtx(ctx, `(async () => {
      const W = {
        group: new THREE.Group(),
        roomLight: new THREE.PointLight(0xfff1dc, 0),
        places: { backlot: { id: 'backlot', door: { x: -41.08, z: -51.4, y: 0.1 } }, studioGate: { id: 'studioGate', door: { x: -14.56, z: 25.08, y: 0.15 } } },
        studio: { backlot: { bl: { x0: -95.68, x1: 49.92, z0: -83.62, z1: -19.14 }, fronts: { THEATRE: { x: -41.08, z: -19.14, dir: -1 } } } }
      };
      laWorld = W;
      let capturedRoomIntensity = 0, shootChecks = null;
      laFilmStill = (stObj, overrideShot) => {
        capturedRoomIntensity = W.roomLight.intensity;
        const sg = W.group.children.find(c => c.name === 'la-backlot-shoot');
        // Find slate (child with arm userData) and director chair (at x = fx - 6.8*dir)
        const slateObj = sg && sg.children.find(c => c.userData && c.userData.arm);
        const dcObj = sg && sg.children.find(c => Math.abs(c.position.x - (-41.08 - 6.8 * -1)) < 0.05);
        shootChecks = {
          hasOverrideShot: Boolean(overrideShot),
          slateYaw: slateObj ? slateObj.rotation.y : null,
          dcChildCount: dcObj ? dcObj.children.length : 0
        };
        return 'data:image/jpeg;base64,backlot-still';
      };
      _gotos.length = 0;
      const role = LA_ROLES.find(r => r.id === 'boulevard_heist');
      const go = laGoTo;
      laGoTo = async id => id !== 'backlot';
      await laShoot(W, role);
      const blocked = [state.wallet.balance, state.la.roles.length, state.diaryEntries.length];
      laGoTo = go;
      const priorWait = laWait;
      let shootMs = 0;
      laWait = async ms => { shootMs += ms; };
      const out = await laShoot(W, role);
      laWait = priorWait;
      // Into and out of a chair the sit clip has its time (it carries him there: js/kelo-clips.js keloClipRoot)
      _tweens = 0;
      await laTakeSeat({ x: 12005, y: 0.5, z: -4 });
      const sitPose = typeof indoorTrip.pose === 'function';
      await laLeaveSeat({ x: 12006, y: 0.2, z: -4 });
      return {
        blocked, shootMs,
        gotos: _gotos.slice(),
        capturedRoomIntensity,
        shootChecks,
        roomLightAfter: W.roomLight.intensity,
        groupChildrenAfter: W.group.children.length,
        still: out.rec.still,
        diaryLoc: state.diaryEntries[0].location,
        tweensUsed: _tweens,
        sitPose,
        poseClearedAfterStand: indoorTrip.pose === null
      };
    })()`);
    assert.ok(res.shootMs >= 60000 && res.shootMs <= 12 * 30000, 'each line run once, three takes, two lines at each reset, nothing to fill the time: ' + res.shootMs);
    assert.deepEqual(Array.from(res.blocked), [0, 0, 0], 'failed backlot arrival earns no fee, credit or diary entry');
    assert.equal(res.gotos[0].id, 'backlot');
    assert.equal(res.gotos[0].opts && res.gotos[0].opts.walkOnly, true, 'Backlot entry must use walkOnly');
    assert.equal(res.gotos[1].id, 'studioGate');
    assert.equal(res.gotos[1].opts && res.gotos[1].opts.walkOnly, true, 'Backlot wrap exits via studioGate with walkOnly');
    assert.equal(res.capturedRoomIntensity, 70);
    assert.equal(res.shootChecks.hasOverrideShot, true);
    assert.ok(Math.abs(res.shootChecks.slateYaw - Math.PI) < 0.01, 'THEATRE (dir=-1) slate faces Camera A at yaw=PI');
    assert.ok(res.shootChecks.dcChildCount >= 7, 'director chair has seat, back, 4 legs, and sign');
    assert.equal(res.roomLightAfter, 0);
    assert.equal(res.groupChildrenAfter, 0, 'all temporary backlot props/cameras/crew removed after wrap');
    assert.equal(res.still, 'data:image/jpeg;base64,backlot-still');
    assert.equal(res.diaryLoc, 'Backlot Street Sets, Los Angeles');
    assert.equal(res.tweensUsed, 2, 'chair sit and stand must use laTween');
    assert.equal(res.sitPose, true);
    assert.equal(res.poseClearedAfterStand, true);
  });

  it('builds grounded real-size Equipment Yard grip trucks (8.6m x 2.45m x 3.45m) and 0.9m Walk of Fame star', () => {
    const ctx = makeStudioCtx();
    const res = runInCtx(ctx, `(() => {
      const parent = new THREE.Group();
      const truck = laBuildGripTruck(parent, 0, 0.1, 0, 0, 'KELO GRIP & ELECTRIC', 0x1e3a5f);
      const tires = truck.children.filter(c => c.userData._cyl && Math.abs(c.userData._cyl.r0 - 0.784) < 0.01);
      const minTireBottom = Math.min(...tires.map(t => truck.position.y + t.position.y - t.userData._cyl.r0));
      const maxTop = Math.max(...truck.children.filter(c => c.userData._size).map(b => b.position.y + b.userData._size.h / 2));
      const W = { group: new THREE.Group(), walkOfFame: { x0: -130, x1: 238, z0: -199.7, z1: -155.6 } };
      const star = laBuildWalkOfFameStar(W);
      return {
        tireCount: tires.length,
        minTireBottom,
        truckHeightM: maxTop / LA_U,
        starY: star.position.y,
        starOnLaLayer: Boolean(star.layers && (star.layers.mask & (1 << LA_LAYER)))
      };
    })()`);
    assert.equal(res.tireCount, 6, '2 front singles + 4 rear dual tires');
    assert.ok(Math.abs(res.minTireBottom - 0.1) < 0.01, `tires touch asphalt at y=0.10 (got ${res.minTireBottom})`);
    assert.ok(res.truckHeightM >= 3.3 && res.truckHeightM <= 3.6, `truck height ~3.45 m (got ${res.truckHeightM.toFixed(2)} m)`);
    assert.ok(res.starY > 0.15 && res.starY < 0.17, 'Walk of Fame star flush on terrazzo curb');
    assert.equal(res.starOnLaLayer, true);
  });
});

describe('LA Museum Film Player (js/laclip.js): lazy load, single loop, skin update & disposal', () => {
  it('stays strictly lazy until Play, hooks keloEveryFrame, invokes bound F.update(dt), skips paused/ended renders, and disposes cleanly', () => {
    const ctx = makeStudioCtx({ withClip: true });
    const res = runInCtx(ctx, `(() => {
      const buildsBeforePlay = laClip.builds || 0;
      const hookedSingleLoop = laClip.loopHooked && _frameHooks.includes(laClipTick);
      const els = {};
      const playBtn = {
        textContent: 'Pause',
        focus() {},
        closest(sel) { return sel === 'button' ? this : null; },
        hasAttribute(a) { return a === 'data-clip-play'; }
      };
      let onDlgClick = null;
      const mkEl = id => {
        const el = {
          id, className: '', style: {}, textContent: '', innerHTML: '',
          classList: { _h: false, add(c) { if (c === 'hidden') this._h = true; }, remove(c) { if (c === 'hidden') this._h = false; } },
          setAttribute() {},
          addEventListener(ev, fn) { if (ev === 'click') onDlgClick = fn; },
          focus() {},
          getContext() { return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }; },
          querySelector(sel) { return sel === '[data-clip-play]' ? playBtn : mkEl('btn'); }
        };
        if (id) els[id] = el;
        return el;
      };
      globalThis.document = {
        getElementById: id => els[id] || null,
        createElement: tag => {
          const e = mkEl(tag === 'div' ? 'laClipDialog' : tag);
          if (tag === 'div') { els.laClipTitle = mkEl('laClipTitle'); els.laClipCanvas = mkEl('laClipCanvas'); els.laClipSub = mkEl('laClipSub'); }
          return e;
        },
        body: { appendChild() {} }
      };
      let renderCount = 0;
      globalThis.renderer = {
        getRenderTarget: () => null, setRenderTarget() {}, render() { renderCount++; },
        readRenderTargetPixels(rt, x, y, w, h, buf) { buf.fill(128); }
      };
      // Real buildKeloFigure() shape: NO .rig or .fx, bound update(dt) matching js/skinsui.js:21
      const updateDts = [];
      globalThis.buildKeloFigure = () => ({
        group: new THREE.Group(), head: new THREE.Group(),
        lArm: new THREE.Group(), rArm: new THREE.Group(),
        lElbow: new THREE.Group(), rElbow: new THREE.Group(),
        update(dt) { updateDts.push(dt); }
      });
      let figDisposed = false;
      globalThis.disposeKeloFigure = () => { figDisposed = true; };
      const ok = laClipOpen({ id: 'cafe_extra', at: 12345 });
      const bgHex = laClip.open.scene.background;
      const titleText = els.laClipTitle.textContent;
      laClipTick(100);
      laClipTick(200);
      const rendersWhilePlaying = renderCount;
      // Pause must stop GPU renders & readRenderTargetPixels
      laClip.open.paused = true;
      laClipTick(400);
      laClipTick(600);
      const rendersAfterPause = renderCount;
      // Natural end of playback: button flips to 'Play', paused becomes true, further ticks skip rendering
      laClip.open.paused = false;
      laClip.open.t = laClip.open.tl.len - 0.05;
      laClip.open.last = 700;
      laClipTick(800);
      const playLabelAtEnd = playBtn.textContent;
      const pausedAtEnd = laClip.open.paused;
      const rendersAtEnd = renderCount;
      laClipTick(1000);
      const rendersAfterEnd = renderCount;
      // Clicking Play at clip end must restart from t=0 with button back to 'Pause'
      onDlgClick({ target: playBtn });
      const tAfterRestartClick = laClip.open.t;
      const pausedAfterRestartClick = laClip.open.paused;
      const playLabelAfterRestart = playBtn.textContent;
      const buildsAfterPlay = laClip.builds;
      const geosBeforeClose = _disposedGeos, matsBeforeClose = _disposedMats, texsBeforeClose = _disposedTexs, rtsBeforeClose = _disposedRts;
      laClipClose();
      return {
        buildsBeforePlay,
        hookedSingleLoop,
        ok,
        isDaylightBacklot: bgHex && bgHex.b > 0.7,
        titleText,
        updateCalls: updateDts.length,
        secondDt: updateDts[1],
        rendersWhilePlaying,
        rendersAfterPause,
        playLabelAtEnd,
        pausedAtEnd,
        rendersAtEnd,
        rendersAfterEnd,
        tAfterRestartClick,
        pausedAfterRestartClick,
        playLabelAfterRestart,
        buildsAfterPlay,
        figDisposed,
        closedOpen: laClip.open === null,
        geosDisposed: _disposedGeos - geosBeforeClose,
        matsDisposed: _disposedMats - matsBeforeClose,
        texsDisposed: _disposedTexs - texsBeforeClose,
        rtsDisposed: _disposedRts - rtsBeforeClose
      };
    })()`);
    assert.equal(res.buildsBeforePlay, 0, 'nothing built before Play is pressed');
    assert.equal(res.hookedSingleLoop, true, 'must use single keloEveryFrame loop');
    assert.equal(res.ok, true);
    assert.equal(res.isDaylightBacklot, true, 'backlot role plays under LA daylight sky');
    assert.ok(res.titleText.includes('Coffee House Crowd') && res.titleText.includes('Backlot'));
    assert.equal(res.updateCalls, 3, 'bound F.update(dt) must be invoked on real buildKeloFigure shapes');
    assert.ok(Math.abs(res.secondDt - 0.1) < 0.001, 'F.update receives dt in seconds');
    assert.equal(res.rendersWhilePlaying, 2);
    assert.equal(res.rendersAfterPause, 2, 'paused clip must skip WebGL render & readback');
    assert.equal(res.playLabelAtEnd, 'Play', 'button switches to Play when clip finishes');
    assert.equal(res.pausedAtEnd, true, 'clip marks itself paused on completion');
    assert.equal(res.rendersAfterEnd, res.rendersAtEnd, 'finished clip must skip subsequent WebGL renders');
    assert.equal(res.tAfterRestartClick, 0, 'clicking Play at clip end restarts from t=0');
    assert.equal(res.pausedAfterRestartClick, false);
    assert.equal(res.playLabelAfterRestart, 'Pause');
    assert.equal(res.buildsAfterPlay, 1);
    assert.equal(res.figDisposed, true);
    assert.equal(res.closedOpen, true);
    assert.ok(res.geosDisposed > 10);
    assert.ok(res.matsDisposed > 3);
    assert.ok(res.texsDisposed >= 1);
    assert.equal(res.rtsDisposed, 1);
  });

  it('auditions end-to-end facing outward in lobby chair, exiting via studioGate on callback, with zero pay/credit', async () => {
    const ctx = makeStudioCtx();
    const res = await runInCtx(ctx, `(async () => {
      const of = { id: 'casting', Wd: 76.96, g: new THREE.Group() };
      const W = { group: new THREE.Group(), studio: { offices: of } };
      laWorld = W;
      // Complete both Rank 0 roles naturally (2 credits, 2 distinct -> still Rank 0) so laNextRole picks Rank 1 stretch ('diner')
      const C = laCareerState();
      ['cafe_extra', 'cereal'].forEach(id => laCareerRecordRole({ fee: 220, at: 1 }, LA_ROLES.find(r => r.id === id)));
      const origRand = Math.random;
      Math.random = () => 0.99; // fails stretch audition
      let chairFaceYaw = null;
      const origEase = laTakeSeat;
      laTakeSeat = async to => { chairFaceYaw = indoorTrip.rotY; return origEase(to); };
      _tweens = 0;
      _gotos.length = 0;
      const got = await laAudition(W);
      Math.random = origRand;
      return {
        got,
        tweens: _tweens,
        chairFaceYaw,
        gotos: _gotos.slice(),
        callbackSet: Boolean(C.callbacks.diner),
        craftAfter: C.craft,
        creditsAfter: C.credits,
        walletBal: walletBalance(),
        diaryText: state.diaryEntries[0] && state.diaryEntries[0].text,
        lastRoom: _roomShown[_roomShown.length - 1]
      };
    })()`);
    assert.equal(res.got, null, 'failed stretch audition returns null so makeup/shoot do not run');
    assert.equal(res.tweens, 2, 'lobby waiting chair sit and stand use laTween');
    assert.ok(Math.abs(res.chairFaceYaw - Math.PI / 2) < 0.01, 'Kelo faces +PI/2 outward matching intChairLA');
    assert.equal(res.gotos[1].id, 'casting');
    assert.equal(res.gotos[1].opts && res.gotos[1].opts.walkOnly, true);
    assert.equal(res.gotos[2].id, 'studioGate');
    assert.equal(res.gotos[2].opts && res.gotos[2].opts.walkOnly, true, 'callback exits through studioGate with walkOnly');
    assert.equal(res.callbackSet, true);
    assert.equal(res.craftAfter, 32);
    assert.equal(res.creditsAfter, 2, 'no credit awarded on callback');
    assert.equal(res.walletBal, 0, 'no fee paid on callback');
    assert.ok(res.diaryText.includes('callback') && res.diaryText.includes('No part today'));
    assert.equal(res.lastRoom.inside, false, 'casting office roof restored after audition');
  });

  it('cleans up Backlot shoot gear and roomLight on mid-shoot abort', async () => {
    const ctx = makeStudioCtx();
    const res = await runInCtx(ctx, `(async () => {
      const W = {
        group: new THREE.Group(),
        roomLight: new THREE.PointLight(0xfff1dc, 0),
        places: { backlot: { id: 'backlot', door: { x: -41.08, z: -51.4, y: 0.1 } } },
        studio: { backlot: { bl: { x0: -95.68, x1: 49.92, z0: -83.62, z1: -19.14 }, fronts: { SALOON: { x: -77.48, z: -83.62, dir: 1 } } } }
      };
      laWorld = W;
      let calls = 0;
      const origWait = laWait;
      laWait = async () => { calls++; if (calls === 4) { laTrip.abort = true; laWorld = null; throw new Error('aborted'); } };
      let abortErr = null;
      try { await laShoot(W, LA_ROLES.find(r => r.id === 'saloon')); } catch (e) { abortErr = e.message; }
      laWait = origWait;
      laTrip.abort = false;
      laWorld = W;
      return {
        abortErr,
        remainingChildren: W.group.children.length,
        roomLight: W.roomLight.intensity,
        costumeCleared: globalThis._lastCostume === null,
        credits: laCareerState().credits,
        walletBal: walletBalance()
      };
    })()`);
    assert.equal(res.abortErr, 'aborted');
    assert.equal(res.remainingChildren, 0, 'backlot shootGroup removed on abort');
    assert.equal(res.roomLight, 0, 'backlot fill light turned off on abort');
    assert.equal(res.costumeCleared, true);
    assert.equal(res.credits, 0, 'aborted shoot grants zero credit');
    assert.equal(res.walletBal, 0, 'aborted shoot pays zero money');
  });

  it('routes studioGate and costume to Backlot Street Sets through open gate and centered clear studio alley (z=-8.1)', () => {
    const ctx = makeStudioCtx({ withCity: true });
    runInCtx(ctx, `
      function laShopShell(W, opts) {
        const g = new THREE.Group();
        g.position.set(opts.x, 0, opts.z);
        g.rotation.y = opts.ry || 0;
        const roof = new THREE.Group();
        g.add(roof);
        return { g, roof, F: LA_CURB + 0.05, H: opts.H, Wd: opts.Wd, D: opts.D };
      }
      function laFrontWall() {}
      function laInteriorGroup(p) { const g = new THREE.Group(); p.add(g); return g; }
      function intChairLA() {}
      function laClothesRun() {}
      function laParkedCars() {}
    `);
    const res = runInCtx(ctx, `(() => {
      laPlace = function(W, id, name, door, via = []) {
        W.places = W.places || {};
        const node = laNavPlace(W, id, door, via);
        W.places[id] = { id, name, door, node };
        return W.places[id];
      };
      const hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }];
      const vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }];
      const crossings = []; hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z })));
      const W = { group: new THREE.Group(), done: {}, ticks: [], streets: { hs, vs, crossings } };
      laNavBuild(W);
      { const s = laBuildStudioNorth(W); while (!s.next().done); }
      const pGate = laNavPath(W, W.places.studioGate.node, W.places.backlot.node);
      const pCostume = laNavPath(W, W.places.costume.node, W.places.backlot.node);
      const pGateCasting = laNavPath(W, W.places.studioGate.node, W.places.casting.node);
      const pGateCostume = laNavPath(W, W.places.studioGate.node, W.places.costume.node);
      const pCastCostume = laNavPath(W, W.places.casting.node, W.places.costume.node);
      const L = laLot('studioNorth');
      const gx = laSheet(965, 0).x;
      const castingNorthWallZ = (L.z1 - 4.5) - 24; // -5.616
      const alleyNodes = pGate.filter(n => n.z < 0 && n.z > -15);
      const fenceCrossingsOk = path => {
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1], b = path[i];
          if ((a.z - L.z1) * (b.z - L.z1) <= 0 && Math.abs(b.z - a.z) > 1e-6) {
            const t = (L.z1 - a.z) / (b.z - a.z);
            const cx = a.x + (b.x - a.x) * t;
            if (Math.abs(cx - gx) > 4.4) return false;
          }
          if ((a.z - L.z0) * (b.z - L.z0) < 0) return false;
          if ((a.x - L.x0) * (b.x - L.x0) < 0) return false;
          if ((a.x - L.x1) * (b.x - L.x1) < 0) return false;
        }
        return true;
      };
      // Obstacles in the courtyard: guard booth canopy, barrier pedestal plinth, and left/right gate piers
      const obstacles = [
        { name: 'guardBooth', x0: gx + 6.3, x1: gx + 9.7, z0: L.z1 - 3.2, z1: L.z1 + 0.2 },
        { name: 'barrier', x0: gx + 3.94, x1: gx + 4.56, z0: L.z1 - 1.96, z1: L.z1 - 1.34 },
        { name: 'leftPier', x0: gx - 6.2, x1: gx - 4.2, z0: L.z1 - 0.9, z1: L.z1 + 1.1 },
        { name: 'rightPier', x0: gx + 4.2, x1: gx + 6.2, z0: L.z1 - 0.9, z1: L.z1 + 1.1 }
      ];
      const segBoxDist = (a, b, box) => {
        let minD = Infinity;
        for (let k = 0; k <= 40; k++) {
          const t = k / 40, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
          const dx = x < box.x0 ? box.x0 - x : (x > box.x1 ? x - box.x1 : 0);
          const dz = z < box.z0 ? box.z0 - z : (z > box.z1 ? z - box.z1 : 0);
          const d = Math.hypot(dx, dz);
          if (d < minD) minD = d;
        }
        return minD;
      };
      let minObstacleClearance = Infinity;
      [pGate, pCostume, pGateCasting, pGateCostume, pCastCostume].forEach(path => {
        for (let i = 1; i < path.length; i++) {
          obstacles.forEach(ob => {
            const d = segBoxDist(path[i - 1], path[i], ob);
            if (d < minObstacleClearance) minObstacleClearance = d;
          });
        }
      });
      // Every Kuber kerb pickup/drop-off point fronting Studio North must pick an exterior Beachfront Blvd node (z > L.z1)
      let kerbSnappedInside = 0;
      for (let x = L.x0; x <= L.x1; x += 1) {
        const nearest = laNavNearest(W, x, 28.284);
        if (!nearest || nearest.z <= L.z1) kerbSnappedInside++;
      }
      return {
        gatePathLen: pGate ? pGate.length : 0,
        costumePathLen: pCostume ? pCostume.length : 0,
        gateClear: pGate ? fenceCrossingsOk(pGate) : false,
        costumeClear: pCostume ? fenceCrossingsOk(pCostume) : false,
        costumeStaysInside: pCostume ? pCostume.every(n => n.z <= L.z1) : false,
        castCostumeStaysInside: pCastCostume ? pCastCostume.every(n => n.z <= L.z1) : false,
        alleyClearOfCastingWall: alleyNodes.length >= 2 && alleyNodes.every(n => castingNorthWallZ - n.z >= 2.0),
        minObstacleClearance,
        kerbSnappedInside
      };
    })()`);
    assert.ok(res.gatePathLen >= 5, 'gate to backlot path exists');
    assert.ok(res.costumePathLen >= 5, 'costume to backlot path exists');
    assert.equal(res.gateClear, true, 'gate->backlot enters strictly through open gate piers');
    assert.equal(res.costumeClear, true, 'costume->backlot never crosses any fence');
    assert.equal(res.costumeStaysInside, true, 'costume->backlot stays inside the studio lot');
    assert.equal(res.castCostumeStaysInside, true, 'casting->costume stays inside the studio lot');
    assert.equal(res.alleyClearOfCastingWall, true, 'Backlot alley maintains >=2.0u clearance from Casting Offices north wall');
    assert.ok(res.minObstacleClearance >= 1.2, `all Studio North paths must clear guard booth, barrier & piers by >=1.2u (got ${res.minObstacleClearance.toFixed(2)}u)`);
    assert.equal(res.kerbSnappedInside, 0, 'no Beachfront Blvd kerb point may snap across the fence to an interior studio node');
  });
});



for (const stop of ['studioGate', 'casting', 'costume', 'keloStar']) {
  it('does not start a studio activity after failing to reach ' + stop, async () => {
    const ctx = makeStudioCtx();
    const result = await runInCtx(ctx, `(async () => {
      const W = { studio: { offices: { Wd: 76.96, g: new THREE.Group() }, costume: { g: new THREE.Group() } },
        places: { keloStar: {} } };
      const stop = '${stop}';
      laWorld = W;
      laGoTo = async id => id !== stop;
      laUpdateWalkOfFameStar = () => {};
      laCareerState().walkOfFameAt = 1;
      const outcome = stop === 'costume' ? await laMakeup(W, LA_ROLES[0])
        : stop === 'keloStar' ? await laVisitWalkOfFame(W) : await laAudition(W);
      return [!!outcome, _roomShown.length, _walks.length];
    })()`);
    assert.deepEqual(Array.from(result), [false, 0, 0]);
  });
}
