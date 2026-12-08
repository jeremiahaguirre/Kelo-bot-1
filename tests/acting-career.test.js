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
    function laShowRoomOf(shop, inside) { globalThis._roomShown.push({ id: shop && shop.id, inside }); }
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
    async function laGoTo(id) { globalThis._walks.push('goto:' + id); return true; }
    async function laWalkLocal(pts) {
      if (laTrip.abort) throw new Error('aborted');
      globalThis._walks.push(pts);
      const last = pts[pts.length - 1];
      if (last) { indoorTrip.pos.x = last.x + LA_ORIGIN.x; indoorTrip.pos.z = last.z + LA_ORIGIN.z; if (last.y !== undefined) indoorTrip.pos.y = last.y; }
    }
    function laFace(y) { indoorTrip.rotY = y; }
    async function laWait() { if (laTrip.abort) throw new Error('aborted'); }
    globalThis._tweens = 0;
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
    THREE.Raycaster = class Raycaster { setFromCamera() {} intersectObject() { return []; } };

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
  if (opts.withClip) loadScript(ctx, 'js/laclip.js');
  return ctx;
}

describe('LA Acting Career: progression, old-save migration & honesty', () => {
  it('migrates old saves lazily from state.la.roles without double-crediting wallet money', () => {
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
      return {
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
    })()`);
    assert.equal(res.credits, 4);
    assert.equal(res.distinct, 3);
    assert.equal(res.rank, 2);
    assert.equal(res.title, 'Supporting Cast');
    assert.equal(res.craft, 40);
    assert.equal(res.earned, 1470);
    assert.equal(res.walkOfFameAt, 0);
    assert.equal(res.walletBalance, 500, 'migration must never re-credit wallet');
    assert.equal(res.ledgerCount, 0, 'migration must add zero ledger entries');
  });

  it('scales pay by rank, books exactly one ledger entry per shoot, and unlocks Walk of Fame Star at Rank 4', () => {
    const ctx = makeStudioCtx();
    const res = runInCtx(ctx, `(() => {
      const W = { group: new THREE.Group(), walkOfFame: { x0: -130, x1: 238, z0: -199.7, z1: -155.6 } };
      laBuildWalkOfFameStar(W);
      const hiddenBefore = W.studio.walkOfFameStar.visible;
      // Verify all 8 legacy IDs plus 3 new milestone roles exist
      const ids = LA_ROLES.map(r => r.id);
      // Record 9 credits across 6 distinct roles (Rank 3: Featured Lead)
      const seq = ['cafe_extra', 'cereal', 'diner', 'saloon', 'forest', 'noir', 'roxy', 'starship', 'vault'];
      seq.forEach(id => {
        const role = LA_ROLES.find(r => r.id === id);
        laRecordWrappedShoot(W, role, 3, null, role.location === 'backlot' ? 'Backlot Street Sets' : 'Sound Stage 2');
      });
      const rankAt9 = laCareerState().rank;
      const hiddenAt9 = W.studio.walkOfFameStar.visible;
      // 10th credit promotes to Rank 4 (Award-Nominated Star) and earns Walk of Fame Star
      const beforeBal = walletBalance();
      const beforeLed = state.wallet.ledger.length;
      const r10 = LA_ROLES.find(r => r.id === 'boulevard_heist');
      const wrap10 = laRecordWrappedShoot(W, r10, 3, 'data:image/jpeg;base64,abc', 'Backlot Street Sets');
      // Now shoot the Rank 4 Indie Feature lead with +75% star fee
      const indie = LA_ROLES.find(r => r.id === 'indie_star');
      const wrapIndie = laRecordWrappedShoot(W, indie, 3, null, 'Sound Stage 2');
      return {
        ids,
        hiddenBefore,
        rankAt9,
        hiddenAt9,
        wrap10Fee: wrap10.fee,
        expected10Fee: Math.round(r10.fee * 1.5),
        promoted: wrap10.prog.promoted,
        newRank: wrap10.prog.newRank,
        earnedStar: wrap10.prog.earnedStar,
        visibleAfter: W.studio.walkOfFameStar.visible,
        ledDelta: state.wallet.ledger.length - beforeLed,
        balDelta10: wrap10.fee + wrapIndie.fee,
        actualBalDelta: walletBalance() - beforeBal,
        indieFee: wrapIndie.fee,
        expectedIndieFee: Math.round(indie.fee * 1.75),
        indieDone: laCareerState().indieDone,
        lastDiaryLoc: state.diaryEntries[1].location
      };
    })()`);
    ['diner', 'starship', 'saloon', 'cereal', 'noir', 'vault', 'roxy', 'forest', 'cafe_extra', 'boulevard_heist', 'indie_star']
      .forEach(id => assert.ok(res.ids.includes(id), `role ${id} present`));
    assert.equal(res.hiddenBefore, false);
    assert.equal(res.rankAt9, 3);
    assert.equal(res.hiddenAt9, false);
    assert.equal(res.wrap10Fee, res.expected10Fee);
    assert.equal(res.promoted, true);
    assert.equal(res.newRank, 4);
    assert.equal(res.earnedStar, true);
    assert.equal(res.visibleAfter, true);
    assert.equal(res.ledDelta, 2, 'exactly one ledger entry per wrapped shoot');
    assert.equal(res.actualBalDelta, res.balDelta10);
    assert.equal(res.indieFee, res.expectedIndieFee);
    assert.equal(res.indieDone, true);
    assert.equal(res.lastDiaryLoc, 'Backlot Street Sets, Los Angeles');
  });

  it('handles stretch audition callbacks honestly: zero pay/credits on callback, +12 craft, prioritized and guaranteed next time', () => {
    const ctx = makeStudioCtx();
    const res = runInCtx(ctx, `(() => {
      const C = laCareerState();
      // Start at Rank 0; stretch audition for a Rank 1 role ('diner')
      const diner = LA_ROLES.find(r => r.id === 'diner');
      const cereal = LA_ROLES.find(r => r.id === 'cereal');
      const entryPass = laAuditionPass(cereal, C, () => 0.99);
      const stretchFail = laAuditionPass(diner, C, () => 0.99);
      laCareerRecordCallback(diner);
      const next = laNextRole(C);
      const cbPass = laAuditionPass(diner, C, () => 0.99);
      return {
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
    assert.equal(res.entryPass, true, 'roles at/below current rank always pass');
    assert.equal(res.stretchFail, false, 'stretch audition can fail on tough roll');
    assert.equal(res.creditsAfterFail, 0);
    assert.equal(res.auditionsAfterFail, 1);
    assert.equal(res.craftAfterFail, 12);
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
  it('builds all 11 role sets without throwing and disposes 100% of temporary resources without harming shared materials', () => {
    const ctx = makeStudioCtx();
    const res = runInCtx(ctx, `(() => {
      const shared = Object.values(laMaterials());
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
      const anySharedDisposed = shared.some(m => m._disposed) || Boolean(laShopLamp._disposed);
      return {
        builtCount: built.length,
        minMeshes: Math.min(...built.map(b => b.meshes)),
        disposedGeos: _disposedGeos,
        disposedMats: _disposedMats,
        disposedTexs: _disposedTexs,
        anySharedDisposed,
        canonSize: laMatCanon.size
      };
    })()`);
    assert.equal(res.builtCount, 11);
    assert.ok(res.minMeshes >= 3);
    assert.ok(res.disposedGeos > 50, 'all temporary set geometries disposed');
    assert.ok(res.disposedMats > 20, 'all temporary set materials disposed');
    assert.ok(res.disposedTexs >= 8, 'starfield, valley cyclorama, and sign textures disposed');
    assert.equal(res.anySharedDisposed, false, 'shared laMaterials and laShopLamp must stay intact');
    assert.equal(res.canonSize, 0, 'temporary set materials must not pollute laMatCanon');
  });

  it('captures poster still during Take 3 while Fresnel lights are ON, and cleans up fully on mid-shoot abort', async () => {
    const ctx = makeStudioCtx();
    const res = await runInCtx(ctx, `(async () => {
      const stGroup = new THREE.Group();
      const lightMat = new THREE.MeshStandardMaterial({});
      const beamMat = new THREE.MeshBasicMaterial({ opacity: 0 });
      const spot = new THREE.SpotLight(0xfff4d6, 0, 34, Math.PI / 3.8, 0.55, 1.1);
      const cam0 = new THREE.Group(); cam0.userData = { baseZ: -5.6, body: new THREE.Group(), tally: { material: { emissiveIntensity: 0 } } };
      const cam1 = new THREE.Group(); cam1.userData = { baseZ: -7.0, body: new THREE.Group(), tally: { material: { emissiveIntensity: 0 } } };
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
      const stillCaptureStates = [];
      laFilmStill = function() {
        stillCaptureStates.push({
          spotIntensity: spot.intensity,
          lightEmissive: lightMat.emissiveIntensity,
          roomLight: W.roomLight.intensity,
          hasShot: Boolean(laTrip.shot),
          keloPoseActive: typeof indoorTrip.pose === 'function'
        });
        return 'data:image/jpeg;base64,live-lit-frame';
      };
      const role = LA_ROLES.find(r => r.id === 'indie_star');
      const out = await laShoot(W, role);
      const afterNormalChildren = stGroup.children.length;
      // Now test mid-shoot abort: set must still be removed & disposed, room closed
      let captionCalls = 0;
      const origWait = laWait;
      laWait = async () => { captionCalls++; if (captionCalls === 3) { laTrip.abort = true; throw new Error('aborted'); } };
      let threw = false;
      try { await laShoot(W, LA_ROLES.find(r => r.id === 'vault')); } catch (e) { threw = true; }
      laWait = origWait;
      laTrip.abort = false;
      return {
        stillCaptureStates,
        recordedStill: out.rec.still,
        afterNormalChildren,
        abortedThrew: threw,
        afterAbortChildren: stGroup.children.length,
        spotAfterAbort: spot.intensity,
        roomClosedAfterAbort: _roomShown[_roomShown.length - 1]
      };
    })()`);
    assert.equal(res.stillCaptureStates.length, 1);
    assert.equal(res.stillCaptureStates[0].spotIntensity, 75, 'SpotLights must be ON at physical intensity 75 during still');
    assert.equal(res.stillCaptureStates[0].lightEmissive, 2.6, 'Fresnel lens emissive must be ON during still');
    assert.equal(res.stillCaptureStates[0].roomLight, 18, 'Room work light dims for theatrical contrast');
    assert.equal(res.stillCaptureStates[0].hasShot, true);
    assert.equal(res.stillCaptureStates[0].keloPoseActive, true, 'Kelo must be actively posing during still');
    assert.equal(res.recordedStill, 'data:image/jpeg;base64,live-lit-frame');
    assert.equal(res.afterNormalChildren, 0, 'Stage set removed after normal wrap');
    assert.equal(res.abortedThrew, true);
    assert.equal(res.afterAbortChildren, 0, 'Stage set still removed & disposed on abort');
    assert.equal(res.spotAfterAbort, 0);
    assert.equal(res.roomClosedAfterAbort.inside, false);
  });

  it('runs Backlot exterior shoot cleanly with portable gear disposal and chair tweening', async () => {
    const ctx = makeStudioCtx();
    const res = await runInCtx(ctx, `(async () => {
      const W = {
        group: new THREE.Group(),
        roomLight: new THREE.PointLight(0xfff1dc, 0),
        places: { backlot: { id: 'backlot', door: { x: -41.08, z: -51.4, y: 0.1 } } },
        studio: { backlot: { bl: { x0: -95.68, x1: 49.92, z0: -83.62, z1: -19.14 }, fronts: { DINER: { x: -41.08, z: -83.62, dir: 1 } } } }
      };
      let capturedRoomIntensity = 0;
      laFilmStill = () => { capturedRoomIntensity = W.roomLight.intensity; return 'data:image/jpeg;base64,backlot-still'; };
      const role = LA_ROLES.find(r => r.id === 'cafe_extra');
      const out = await laShoot(W, role);
      // Also verify laEaseChair uses laTween instead of snapping
      _tweens = 0;
      await laEaseChair({ x: 12005, y: 0.5, z: -4 }, 420, true);
      const sitPose = typeof indoorTrip.pose === 'function';
      await laEaseChair({ x: 12006, y: 0.2, z: -4 }, 380, false);
      return {
        wentToBacklot: _walks.includes('goto:backlot'),
        capturedRoomIntensity,
        roomLightAfter: W.roomLight.intensity,
        groupChildrenAfter: W.group.children.length,
        still: out.rec.still,
        diaryLoc: state.diaryEntries[0].location,
        tweensUsed: _tweens,
        sitPose,
        poseClearedAfterStand: indoorTrip.pose === null
      };
    })()`);
    assert.equal(res.wentToBacklot, true);
    assert.equal(res.capturedRoomIntensity, 70);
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
      // Inspect tires: cylinders with rx = PI/2 and radius R = 0.49 * 1.6 = 0.784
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

describe('LA Museum Film Player (js/laclip.js): lazy load, single loop, rig update & disposal', () => {
  it('stays strictly lazy until Play, hooks keloEveryFrame, passes rig to F.update, and disposes cleanly', () => {
    const ctx = makeStudioCtx({ withClip: true });
    const res = runInCtx(ctx, `(() => {
      const buildsBeforePlay = laClip.builds || 0;
      const hookedSingleLoop = laClip.loopHooked && _frameHooks.includes(laClipTick);
      // Minimal DOM + renderer + Kelo figure stub for playback test
      const els = {};
      const mkEl = id => {
        const el = {
          id, className: '', style: {}, textContent: '', innerHTML: '',
          classList: { _h: false, add(c) { if (c === 'hidden') this._h = true; }, remove(c) { if (c === 'hidden') this._h = false; } },
          setAttribute() {}, addEventListener() {}, focus() {},
          getContext() { return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }; },
          querySelector() { return mkEl('btn'); }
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
      globalThis.renderer = {
        getRenderTarget: () => null, setRenderTarget() {}, render() {},
        readRenderTargetPixels(rt, x, y, w, h, buf) { buf.fill(128); }
      };
      let updateArg = null;
      globalThis.buildKeloFigure = () => ({
        group: new THREE.Group(), head: new THREE.Group(),
        lArm: new THREE.Group(), rArm: new THREE.Group(),
        lElbow: new THREE.Group(), rElbow: new THREE.Group(),
        rig: { fx: { core: {} } },
        update(arg) { updateArg = arg; }
      });
      let figDisposed = false;
      globalThis.disposeKeloFigure = () => { figDisposed = true; };
      // Open a Backlot role ('cafe_extra') and step frame via keloEveryFrame
      const ok = laClipOpen({ id: 'cafe_extra', at: 12345 });
      const bgHex = laClip.open.scene.background;
      const titleText = els.laClipTitle.textContent;
      laClipTick(100);
      const buildsAfterPlay = laClip.builds;
      const geosBeforeClose = _disposedGeos, matsBeforeClose = _disposedMats, texsBeforeClose = _disposedTexs, rtsBeforeClose = _disposedRts;
      laClipClose();
      return {
        buildsBeforePlay,
        hookedSingleLoop,
        ok,
        isDaylightBacklot: bgHex && bgHex.b > 0.7,
        titleText,
        updateGotRigObject: Boolean(updateArg && updateArg.fx),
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
    assert.equal(res.updateGotRigObject, true, 'F.update must receive rig object, not timestamp number');
    assert.equal(res.buildsAfterPlay, 1);
    assert.equal(res.figDisposed, true);
    assert.equal(res.closedOpen, true);
    assert.ok(res.geosDisposed > 10);
    assert.ok(res.matsDisposed > 3);
    assert.ok(res.texsDisposed >= 1);
    assert.equal(res.rtsDisposed, 1);
  });

  it('auditions end-to-end with smooth lobby chair tweening and honest callback rejection (zero pay/credit)', async () => {
    const ctx = makeStudioCtx();
    const res = await runInCtx(ctx, `(async () => {
      const of = { id: 'casting', Wd: 76.96, g: new THREE.Group() };
      const W = { group: new THREE.Group(), studio: { offices: of } };
      // Advance craft to 30 with both Rank 0 roles completed so laNextRole picks Rank 1 stretch ('diner')
      const C = laCareerState();
      C.credits = 1; C.distinctIds = ['cafe_extra', 'cereal']; C.craft = 30; C.rank = 0;
      const origRand = Math.random;
      Math.random = () => 0.99; // fails stretch audition
      _tweens = 0;
      const got = await laAudition(W);
      Math.random = origRand;
      return {
        got,
        tweens: _tweens,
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
    assert.equal(res.callbackSet, true);
    assert.equal(res.craftAfter, 42);
    assert.equal(res.creditsAfter, 1, 'no credit awarded on callback');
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
      let calls = 0;
      const origWait = laWait;
      laWait = async () => { calls++; if (calls === 4) { laTrip.abort = true; throw new Error('aborted'); } };
      let threw = false;
      try { await laShoot(W, LA_ROLES.find(r => r.id === 'saloon')); } catch (e) { threw = true; }
      laWait = origWait;
      laTrip.abort = false;
      return {
        threw,
        remainingChildren: W.group.children.length,
        roomLight: W.roomLight.intensity,
        costumeCleared: globalThis._lastCostume === null,
        credits: laCareerState().credits,
        walletBal: walletBalance()
      };
    })()`);
    assert.equal(res.threw, true);
    assert.equal(res.remainingChildren, 0, 'backlot shootGroup removed on abort');
    assert.equal(res.roomLight, 0, 'backlot fill light turned off on abort');
    assert.equal(res.costumeCleared, true);
    assert.equal(res.credits, 0, 'aborted shoot grants zero credit');
    assert.equal(res.walletBal, 0, 'aborted shoot pays zero money');
  });

  it('routes studioGate and costume to Backlot Street Sets strictly through the gate and clear studio avenues', () => {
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
    // Override laPlace with real laNavPlace connection from js/lacity.js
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
      const W = { group: new THREE.Group(), done: {}, streets: { hs, vs, crossings } };
      laNavBuild(W);
      laBuildStudioNorth(W);
      const pGate = laNavPath(W, W.places.studioGate.node, W.places.backlot.node);
      const pCostume = laNavPath(W, W.places.costume.node, W.places.backlot.node);
      const L = laLot('studioNorth');
      const gx = laSheet(965, 0).x;
      // Check every segment crossing the south perimeter fence z = L.z1 passes inside the open gate [gx - 4.4, gx + 4.4]
      const fenceCrossingsOk = path => {
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1], b = path[i];
          if ((a.z - L.z1) * (b.z - L.z1) <= 0 && Math.abs(b.z - a.z) > 1e-6) {
            const t = (L.z1 - a.z) / (b.z - a.z);
            const cx = a.x + (b.x - a.x) * t;
            if (Math.abs(cx - gx) > 4.4) return false;
          }
          // Never cross north, west, or east perimeter fences
          if ((a.z - L.z0) * (b.z - L.z0) < 0) return false;
          if ((a.x - L.x0) * (b.x - L.x0) < 0) return false;
          if ((a.x - L.x1) * (b.x - L.x1) < 0) return false;
        }
        return true;
      };
      return {
        gatePathLen: pGate ? pGate.length : 0,
        costumePathLen: pCostume ? pCostume.length : 0,
        gateClear: pGate ? fenceCrossingsOk(pGate) : false,
        costumeClear: pCostume ? fenceCrossingsOk(pCostume) : false,
        costumeStaysInside: pCostume ? pCostume.every(n => n.z <= L.z1) : false
      };
    })()`);
    assert.ok(res.gatePathLen >= 5, 'gate to backlot path exists');
    assert.ok(res.costumePathLen >= 5, 'costume to backlot path exists');
    assert.equal(res.gateClear, true, 'gate->backlot enters strictly through open gate piers');
    assert.equal(res.costumeClear, true, 'costume->backlot never crosses any fence');
    assert.equal(res.costumeStaysInside, true, 'costume->backlot stays inside the studio lot');
  });
});

