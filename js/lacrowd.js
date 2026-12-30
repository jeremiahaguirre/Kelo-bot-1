// Kelo-bot-1 — js/lacrowd.js
// LA's people, only in LA (the home map has none of them). They are our own Blender models
// (assets/models/people, made by tools/blender/people/make_people.py, CC0): twelve adults at real heights
// (1.58-1.90 m), each one skinned mesh with walk / idle / sit clips. If none of those files can load, the
// Kenney "Mini Characters" (CC0, assets/models/cc0/kenney/mini-characters, see CREDITS.md) stand in, as before.
// The files are fetched once, the first time LA is built, at most two at a time, and each person is a copy
// with its own skeleton and animation. People walk the same sidewalk network Kelo-1 does, from one spot to
// another, stop now and then, and wait when he is just ahead of them; some stand about at the shops, the
// pier, the plaza and the beach; the studio crew and the casting people are people too (the seated ones on
// real chairs). The low graphics level has fewer of them.

// Our people, in the order the crowd hands them out (index 4 is the worker, in hard hat and vest: not for the studio's crew).
// h = standing height in metres (each file's own height; make_people.py says where each comes from).
const LA_PEOPLE_MODELS = [
  { file: 'woman-a', h: 1.64, close: true }, { file: 'man-a', h: 1.78, close: true }, { file: 'woman-b', h: 1.70 }, { file: 'man-b', h: 1.86 },
  { file: 'worker', h: 1.75 }, { file: 'woman-c', h: 1.58 }, { file: 'man-c', h: 1.69 }, { file: 'woman-d', h: 1.67 },
  { file: 'man-d', h: 1.82 }, { file: 'woman-e', h: 1.61 }, { file: 'man-e', h: 1.73 }, { file: 'man-f', h: 1.90 }
];
const LA_PEOPLE_DIR = 'assets/models/people/';
// close: seen from near they are a second model on the very same bones (assets/models/people/close, a real body, face and hands, cloth with its folds:
// tools/blender/people/make_close.py), fetched after the others; from far the light one. near: up to there (u) by graphics level, and how many at once
const LA_PEOPLE_CLOSE = { near: { fast: 9, balanced: 16, high: 22 }, most: { fast: 3, balanced: 6, high: 9 }, now: 0 };
const LA_PEOPLE_FILES = ['character-female-a', 'character-male-b', 'character-female-c', 'character-male-e', 'character-worker'];
const LA_PERSON_H = 2.75;                 // the Kenney stand-ins' height in world units (about 1.72 m)
const LA_PERSON_HMIN = 1.55, LA_PERSON_HMAX = 1.90; // every person stays an adult's height, in metres
const LA_PEOPLE_LOADS_AT_ONCE = 2;
// gltfs: [{ g, own, h, walkMps }] (own: our model, in metres; otherwise a Kenney stand-in)
const laCrowdSrc = { loading: null, gltfs: [] };

// Load files through a queue, at most LA_PEOPLE_LOADS_AT_ONCE at a time (a promise of the glTFs, null where one failed)
function laLoadPeopleQueue(L, urls) {
      const out = new Array(urls.length).fill(null);
      let next = 0;
      const one = () => {
        if (next >= urls.length) return Promise.resolve();
        const i = next++;
        return new Promise(res => L.load(urls[i], g => { out[i] = g; res(); }, undefined, () => res())).then(one);
      };
      const runners = [];
      for (let k = 0; k < Math.min(LA_PEOPLE_LOADS_AT_ONCE, urls.length); k++) runners.push(one());
      return Promise.all(runners).then(() => out);
    }

// Fetch and parse each person once (a promise of laCrowdSrc.gltfs). Our models first; the Kenney ones
// only if none of ours could be loaded.
function laLoadPeople() { const p = laFetchPeople(); return typeof laAfterBuild === 'function' ? laAfterBuild(p) : p; }
function laFetchPeople() {
      if (laCrowdSrc.loading) return laCrowdSrc.loading;
      if (!THREE.GLTFLoader) return (laCrowdSrc.loading = Promise.resolve([]));
      const L = new THREE.GLTFLoader();
      const prep = g => g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (typeof matchRendererEncoding === 'function') matchRendererEncoding(o.material); } });
      laCrowdSrc.loading = laLoadPeopleQueue(L, LA_PEOPLE_MODELS.map(m => LA_PEOPLE_DIR + m.file + '.glb')).then(list => {
        const own = [];
        list.forEach((g, i) => {
          if (!g) return;
          prep(g);
          // the walk clip's ground speed and the height come with the file (the rig's extras); the table is the fallback
          let walkMps = 0, h = LA_PEOPLE_MODELS[i].h, topLin = null, bottomLin = null;
          g.scene.traverse(o => { const u = o.userData; if (u && u.walkMps) { walkMps = u.walkMps; if (u.heightM) h = u.heightM; topLin = u.topLin || null; bottomLin = u.bottomLin || null; } });
          own.push({ close: LA_PEOPLE_MODELS[i].close ? {} : null, g, own: true, h, walkMps: walkMps || 0.85 * h / 1.75, file: LA_PEOPLE_MODELS[i].file, topLin, bottomLin });
        });
        if (own.length) { laFetchClosePeople(L, own.filter(o => o.close)); return own; }
        return laLoadPeopleQueue(L, LA_PEOPLE_FILES.map(n => 'assets/models/cc0/kenney/mini-characters/' + n + '.glb'))
          .then(kl => kl.filter(Boolean).map(g => { prep(g); return { g, own: false }; }));
      }).then(list => (laCrowdSrc.gltfs = list));
      return laCrowdSrc.loading;
    }

// The close models: one skin (its picture, relief and shape) to each file, used by every copy of that person
function laFetchClosePeople(L, list) {
      laLoadPeopleQueue(L, list.map(o => LA_PEOPLE_DIR + 'close/' + o.file + '.glb')).then(gs => gs.forEach((g, i) => {
        if (!g) return;
        g.scene.traverse(o => { if (o.isSkinnedMesh && !list[i].close.mesh) { if (typeof matchRendererEncoding === 'function') matchRendererEncoding(o.material); list[i].close.names = o.skeleton.bones.map(b => b.name); list[i].close.mesh = o; } });
      }));
    }
// p seen from near or from far. The close model hangs on the bones he walks with, so nothing of how he moves changes with it
function laPersonClose(p, on) {
      const C = p.src && p.src.close, far = p.body; if (!C || !C.mesh || !far) return false;
      if (on && !p.closeMesh) {
        const by = new Map(far.skeleton.bones.map(b => [b.name, b])), bones = C.names.map(n => by.get(n)); if (bones.includes(undefined)) { p.src.close = null; return false; }
        const m = new THREE.SkinnedMesh(C.mesh.geometry, C.mesh.material); m.bind(new THREE.Skeleton(bones, C.mesh.skeleton.boneInverses), C.mesh.bindMatrix);
        m.position.copy(C.mesh.position); m.castShadow = far.castShadow; m.receiveShadow = true; m.layers.mask = far.layers.mask; m.userData.castLocked = true; m.boundingSphere = far.boundingSphere; m.frustumCulled = far.frustumCulled;
        if (p.dress) laDressMesh(m, p.src, p.dress);
        if (p.paint) p.paint(m);
        far.parent.add(m); p.closeMesh = m;
      }
      if (p.closeMesh) { p.closeMesh.visible = on; far.visible = !on; }
      return on;
    }
// Who is near enough: the nearest few, a little further out before one changes back
const laCloseList = [];
function laClosePeople(C, cx, cy, cz) {
      const l = typeof graphicsLevel === 'string' && LA_PEOPLE_CLOSE.near[graphicsLevel] ? graphicsLevel : 'balanced', near = LA_PEOPLE_CLOSE.near[l], most = LA_PEOPLE_CLOSE.most[l], L = laCloseList; L.length = 0;
      for (const p of C.people) {
        if (!p.src || !p.src.close || !p.src.close.mesh) continue;
        const r = p.root.position; p.closeD = Math.hypot(r.x - cx, r.y + 1.5 - cy, r.z - cz) - (p.isClose ? 1.5 : 0);   // (1.5 u in hand for one who is close already)
        if (p.root.visible && p.closeD < near) L.push(p); else if (p.isClose) p.isClose = laPersonClose(p, false);
      }
      if (L.length > most) L.sort((a, b) => a.closeD - b.closeD);
      L.forEach((p, i) => { const is = i < most; if (is !== Boolean(p.isClose)) p.isClose = laPersonClose(p, is); });
      LA_PEOPLE_CLOSE.now = Math.min(L.length, most);
    }

// A copy of a skinned model with its own bones (the way three's SkeletonUtils.clone does it)
function laCloneSkinned(src) {
      const clone = src.clone(true), srcOf = new Map(), cloneOf = new Map();
      const walk = (a, b) => { srcOf.set(b, a); cloneOf.set(a, b); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); };
      walk(src, clone);
      clone.traverse(node => {
        if (!node.isSkinnedMesh) return;
        const s = srcOf.get(node);
        node.skeleton = s.skeleton.clone();
        node.bindMatrix.copy(s.bindMatrix);
        node.skeleton.bones = s.skeleton.bones.map(b => cloneOf.get(b));
        node.bind(node.skeleton, node.bindMatrix);
      });
      return clone;
    }

// Each copy of a person wears its own colours: the shirt's and the trousers' (or skirt's, or shorts') colours
// as stored in the file's vertices (topLin / bottomLin, linear) are swapped in the vertex shader for colours from
// these palettes (sRGB hex, everyday clothes). One material copy each: the same draw calls, one shader program.
// The first copy of each person keeps the clothes it was made with.
const LA_PEOPLE_TOPS = [0xe76f51, 0x1d3557, 0xf4c542, 0xf3f3f0, 0x2a9d8f, 0x9b8ac4, 0x2e7d32, 0x6d3a8c, 0xe11d48, 0xf59e0b,
  0x1f2937, 0x0ea5e9, 0xa3a3a3, 0x7c2d12, 0xfde68a, 0x14532d];
const LA_PEOPLE_BOTTOMS = [0x2f4b7c, 0x3b5a85, 0x1e3a8a, 0xb59b6d, 0xd6c7a1, 0x1c1c1c, 0x3c4048, 0x55606e, 0x6b7280, 0x4b3621];
const laPeopleCopies = new Map();   // file -> copies made so far
function laLinHex(hex, out) {
      const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return out.set(c[0], c[1], c[2]);
    }
function laDressCopy(model, src, k) {
      if (!src.topLin || !src.bottomLin) return null;
      const n = laPeopleCopies.get(src.file) || 0;
      laPeopleCopies.set(src.file, n + 1);
      if (n === 0) return null;
      const dress = { top: laLinHex(LA_PEOPLE_TOPS[(n * 7 + k * 3) % LA_PEOPLE_TOPS.length], new THREE.Vector3()), bottom: laLinHex(LA_PEOPLE_BOTTOMS[(n * 3 + k) % LA_PEOPLE_BOTTOMS.length], new THREE.Vector3()) };
      model.traverse(o => { if (o.isSkinnedMesh) laDressMesh(o, src, dress); });
      return dress;
    }
function laDressMesh(o, src, dress) {
      const m = o.material.clone();
      // (three's Material.copy leaves defines behind: KELO_LINEAR_COLORS must come along, or every colour is darkened)
      m.defines = Object.assign({}, o.material.defines);
      const u = { uFromTop: { value: new THREE.Vector3().fromArray(src.topLin) }, uToTop: { value: dress.top },
        uFromBottom: { value: new THREE.Vector3().fromArray(src.bottomLin) }, uToBottom: { value: dress.bottom } };
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, u);
        sh.vertexShader = 'uniform vec3 uFromTop, uToTop, uFromBottom, uToBottom;\n' + sh.vertexShader.replace('#include <color_vertex>',
          '#include <color_vertex>\n#ifdef USE_COLOR\n\tif ( distance( vColor.rgb, uFromTop ) < 0.004 ) vColor.rgb = uToTop;\n\telse if ( distance( vColor.rgb, uFromBottom ) < 0.004 ) vColor.rgb = uToBottom;\n#endif');
      };
      m.customProgramCacheKey = () => 'la-people-dress';
      m.userData.laPeopleDress = u;
      o.material = m;
      // (its own material, so it goes when the person goes: js/lamap.js laWorldDispose keeps laShared meshes)
      o.userData.laOwnMaterial = true;
    }

// One person: { root, mixer, walk, idle, sit, w, rate, own }. scale: the caller's size variation (about 0.9-1.1)
function laMakePerson(k, scale = 1) {
      const src = laCrowdSrc.gltfs[k % laCrowdSrc.gltfs.length];
      if (!src) return null;
      const g = src.g;
      const model = laCloneSkinned(g.scene);
      let rate = 0, heightM = 1.72 * scale;
      if (src.own) {
        // a model in metres, shown at LA_U a metre; heights vary by a few per cent and stay adult
        const hm = Math.min(LA_PERSON_HMAX, Math.max(LA_PERSON_HMIN, src.h * (1 + (scale - 1) * 0.3)));
        const s = LA_U * hm / src.h;
        model.scale.setScalar(s);
        rate = src.walkMps * s;           // world units a second the walk clip covers at normal speed
        heightM = hm;
      } else model.scale.setScalar(LA_PERSON_H / 0.78 * scale);
      const root = new THREE.Group();
      // (its geometry and materials belong to the loaded file and are reused next visit: never disposed)
      root.userData.laShared = true;
      root.userData.fx = 'la-people';
      const dress = src.own ? laDressCopy(model, src, k) : null; let body = null; model.traverse(o => { if (o.isSkinnedMesh) body = o; });
      root.add(model);
      root.traverse(o => {
        o.layers.enable(LA_LAYER);
        if (!o.isMesh) return;
        // (people arrive after LA is built, so they take LA's shadow choice here: none on Low, as laSceneEnter does)
        if (typeof laLowShadows === 'function' && laLowShadows()) o.castShadow = false;
        o.userData.castLocked = true;
        if (src.own && o.isSkinnedMesh) {
          // culled by a fixed sphere round the whole person (any pose: walking, standing, seated)
          o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, src.h * 0.5, 0), src.h * 0.75);
          o.frustumCulled = true;
        } else o.frustumCulled = false;
      });
      const mixer = new THREE.AnimationMixer(model);
      const clip = n => g.animations.find(a => a.name === n);
      const walk = clip('walk') ? mixer.clipAction(clip('walk')) : null, idle = clip('idle') ? mixer.clipAction(clip('idle')) : null;
      const sit = src.own && clip('sit') ? mixer.clipAction(clip('sit')) : null;
      if (walk) walk.play();
      if (idle) { idle.play(); idle.weight = 0; }
      mixer.update(Math.random() * 2);
      return { root, mixer, walk, idle, sit, w: 1, rate, heightM, own: !!src.own, src, body, dress };
    }

// The crowd: built when LA is built (once the files are in), walking the sidewalks
function laBuildCrowd(W) {
      const level = typeof graphicsLevel === 'string' ? graphicsLevel : 'balanced';
      const walkers = level === 'fast' ? 14 : level === 'high' ? 36 : 26;
      W.crowd = { people: [], ready: false };
      laLoadPeople().then(() => laSolidKnown(W)).then(() => {
        if (laWorld !== W || !laCrowdSrc.gltfs.length) return;
        const nodes = W.nav.nodes;
        for (let i = 0; i < walkers; i++) {
          const p = laMakePerson(i, 0.9 + ((i * 37) % 20) / 100);
          if (!p) break;
          // (two points of the ways can lie on one spot: each begins where nobody stands yet)
          let k = i * 97; const held = q => W.crowd.people.some(o => Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < LA_PERSON_GAP * 2 && Math.abs(o.pos.y - q.y) < 2);
          while (k < i * 97 + nodes.length && held(nodes[k % nodes.length])) k++;
          const n = nodes[k % nodes.length];
          p.pos = { x: n.x, y: n.y, z: n.z };
          p.node = n; p.path = []; p.speed = 1.25 + ((i * 13) % 7) / 14; p.wait = (i % 5) * 1.5; p.yaw = 0;
          p.root.position.set(n.x, n.y, n.z);   // (there from the first moment: they all stood in one heap in the middle of the map until their first step)
          W.group.add(p.root);
          W.crowd.people.push(p);
        }
        // people standing about: at the shop fronts, the plaza, the pier, the beach
        const spots = [];
        Object.values(W.places || {}).forEach(pl => { if (pl.id !== 'station') spots.push({ x: pl.door.x + 1.6, z: pl.door.z + 1.2, y: pl.door.y || LA_CURB }); });
        spots.slice(0, level === 'fast' ? 6 : 14).forEach((s, i) => {
          const p = laMakePerson(i + 2, 0.92);
          if (!p) return;
          p.pos = laStandClear(s); p.idleOnly = true; p.root.position.set(p.pos.x, p.pos.y, p.pos.z); p.yaw = (i * 1.3) % (Math.PI * 2);
          if (p.walk) p.walk.weight = 0; if (p.idle) p.idle.weight = 1; p.w = 0;
          W.group.add(p.root);
          W.crowd.people.push(p);
        });
        laDressCrew(W);
        laSellers(W);
        // somebody at every hatch: the pier's stands, the food stalls, the park's trucks ({ x, y, z, yaw, k: who })
        (W.servers || []).forEach(s => {
          const p = laMakePerson(s.k, 0.95); if (!p) return;
          p.root.position.set(s.x, s.y, s.z); p.root.rotation.y = s.yaw; p.idleOnly = p.fixed = p.server = true; p.near = s.near || 55; if (s.shell) { p.shell = s.shell; const q = laShopToLocalInv(s.shell.of, s); p.inX = q.x; p.inZ = q.z; } p.paint = o => { if (!o.isMesh) return; o.castShadow = false; if (!s.lamp || !o.isSkinnedMesh) return;
            // (lit by the lamp over the hatch after dark, in a paint of their own: js/lacoast.js laHatchLight)
            if (!o.userData.laOwnMaterial) { const m = o.material.clone(); m.defines = Object.assign({}, o.material.defines); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; o.material = m; o.userData.laOwnMaterial = true; }
            laHatchLight(W, o.material, [s.lamp], s.lampOn, s.lampDay); }; p.root.traverse(p.paint);   // (under a roof, and small behind a hatch from far off)
          if (p.walk) p.walk.weight = 0; if (p.idle) p.idle.weight = 1; p.w = 0;
          W.group.add(p.root); W.crowd.people.push(p);
        });
        W.crowd.ready = true;
      });
      W.ticks.push((t, dt) => laCrowdTick(W, dt));
    }

// Somebody behind the counter of every shop he walks into (he paid at empty counters): straight across it from where he pays, where there is room to
// stand. In the scene only while the lens can see them: from inside, or from the street in a line that comes in by the shop's front (laSellerSeen), so
// they are there before he is, and cost nothing where a wall hides them
const LA_SELLERS = { sunsetThreads: 2, brightByte: 7, casaLuz: 9, starLane: 0, motors: 3, pacificSurf: 6, beachGear: 10, bikeRental: 5, iceCream: 1 };   // (who in LA_PEOPLE_MODELS)
function laSellers(W) {
      for (const id in LA_SELLERS) {
        const s = W.shops && W.shops[id], at = s && laSellerAt(s);
        if (at) (W.servers = W.servers || []).push({ ...at, k: LA_SELLERS[id], shop: id, shell: laSellerShell(W, s), ...(s.window ? { lamp: { g: s.g, a: [s.window.x - 2.5, 4.7, -2.2], b: [s.window.x + 2.5, 4.7, -2.2] }, lampOn: 1.8, lampDay: 1.4 } : {}) });   // (behind a window he is seen from the bright street: the lamps in the ceiling over him)
      }
    }
// (a shop of three walls and a glass front, js/lashops.js laShopShell; none for Pacific Motors, glass on more sides)
function laSellerShell(W, s) { const r = (W.roofs || []).find(q => q.shellH && q.group === s.g); return r ? { of: s, half: r.Wd / 2, D: r.D, roof: r.roof, gx: s.g.position.x, gz: s.g.position.z, c: Math.cos(s.g.rotation.y), s: Math.sin(s.g.rotation.y) } : null; }
function laSellerSeen(p, x, z) {
      const S = p.shell; if (S.roof && !S.roof.visible) return true;   // (his roof is off: seen from above)
      const dx = x - S.gx, dz = z - S.gz, lx = dx * S.c - dz * S.s, lz = dx * S.s + dz * S.c;   // (the lens in the shop's own frame, js/lashops.js laShopToLocalInv)
      if (lz <= 0.5) return lz > -S.D - 0.5 && Math.abs(lx) < S.half + 0.5;
      return Math.abs(lx + (p.inX - lx) * lz / (lz - p.inZ)) < S.half + 1;   // (where the line from the lens to them comes through the front; 1 u more, so that they are there first)
    }
// Is there a top over this spot, lower than a head? (A counter is a hollow box: the empty inside of it was taken for floor, and the seller stood in it up to the waist)
function laUnderTop(list, x, z, y) {
      let under = false;
      for (const r of list) solidTriangles(r, x - 0.05, y + 0.3, z - 0.05, x + 0.05, y + 2.4, z + 0.05, t => {
        const a = (t[3] - t[0]) * (z - t[2]) - (t[5] - t[2]) * (x - t[0]), b = (t[6] - t[3]) * (z - t[5]) - (t[8] - t[5]) * (x - t[3]), c = (t[0] - t[6]) * (z - t[8]) - (t[2] - t[8]) * (x - t[6]);
        if (Math.abs(a + b + c) > 1e-4 && (a >= 0 && b >= 0 && c >= 0 || a <= 0 && b <= 0 && c <= 0)) under = true;
      });
      return under;
    }
function laSellerAt(s) {
      const c = s.counter || s.window; if (!c || typeof solidStill !== 'function' || window.KELO_SOLID_OFF) return null;
      const u = Math.sin(c.faceY), v = Math.cos(c.faceY), y = LA_CURB, P = (d, a) => laShopToLocal(s, c.x + u * d + v * a, c.z + v * d - u * a);
      for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) for (let d = 0.4, over = false; d < 4; d += 0.1) {
        const p = P(d, a), X = LA_ORIGIN.x + p.x, Z = LA_ORIGIN.z + p.z, list = solidStill(X, Z, y, 0.6), under = laUnderTop(list, X, Z, y), room = under ? 0 : solidRoom(list, X, Z, y, 0.45).d;
        if (room < 0.05) over = true; else if (over && room > 0.4) return { x: p.x, y: y + 0.05, z: p.z, yaw: laShopYaw(s, c.faceY + Math.PI) };
      }
      return null;
    }

// The studio's crew and casting people become people too (the plain figures are hidden). The ones who sit
// (the casting people at their table, the director) sit on a real LA chair (intChairLA, seat 0.47 m) put
// where they were; back: how far behind their old spot the chair goes (u), so their knees clear the table.
function laDressCrew(W) {
      const swap = (fig, k, sit, back = 0) => {
        if (!fig || !fig.parent) return;
        const p = laMakePerson(k, 0.95);
        if (!p) return;
        p.root.position.copy(fig.position);
        p.root.rotation.y = fig.rotation.y;
        p.idleOnly = true; p.fixed = true;
        if (p.walk) p.walk.weight = 0; if (p.idle) p.idle.weight = 1; p.w = 0;
        if (sit && p.sit && fig.userData.ownSeat) { p.sit.play(); p.sit.weight = 1; if (p.idle) p.idle.weight = 0; p.seated = true; }   // (its chair is there: Stage 2's hall)
        else if (sit && p.sit && typeof intChairLA === 'function') {
          p.root.position.x -= Math.sin(fig.rotation.y) * back; p.root.position.z -= Math.cos(fig.rotation.y) * back;
          const tmp = new THREE.Group();
          intChairLA(tmp, 0, 0, 0);
          const chair = tmp.children[0];
          if (chair) {
            // (intChairLA lifts its feet 0.06 u off an LA floor at LA_CURB: here the floor is the figure's)
            chair.position.set(p.root.position.x, p.root.position.y + 0.06, p.root.position.z);
            chair.rotation.y = fig.rotation.y;
            chair.traverse(o => o.layers.enable(LA_LAYER));
            W.group.add(chair);
            p.chair = chair;
          }
          p.sit.play(); p.sit.weight = 1; if (p.idle) p.idle.weight = 0;
          p.seated = true;
        }
        fig.visible = false; fig.userData.person = p;
        W.group.add(p.root);
        W.crowd.people.push(p);
      };
      const st = W.studio || {};
      (st.casters || []).forEach((c, i) => swap(c, i, true, 0.6));
      if (st.stage && st.stage.crew) { swap(st.stage.crew.director, 1, true); swap(st.stage.crew.camera, 3); swap(st.stage.crew.boom, 10); swap(st.stage.crew.slate, 1); swap(st.stage.crew.lamp, 6); swap(st.stage.crew.script, 5, true); }
    }

// Each frame: walkers follow their path along the sidewalks; anyone near the camera animates every frame,
// far ones every few frames
let laCrowdFrame = 0;
// Somebody who stands (behind a counter, at a camera, on a bench) and is out of the picture, with room round him for his shadow, is moved six times
// as seldom, and at once when the lens comes to him (the four of a film crew cost 0.4 ms a frame behind the camera, BUG-752)
const laCrowdView = { cut: new THREE.Frustum(), m: new THREE.Matrix4(), ball: new THREE.Sphere(), wide: 4, frame: -1 };
function laCrowdOff(p) {
      const V = laCrowdView; if (!p.fixed && !p.idleOnly || p.w > 0 && p.fixed) return false;   // (one who goes with the slate walks)
      if (V.frame !== laCrowdFrame) { V.frame = laCrowdFrame; V.cut.setFromProjectionMatrix(V.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
      p.root.getWorldPosition(V.ball.center); V.ball.center.y += 1; V.ball.radius = V.wide;
      return !V.cut.intersectsSphere(V.ball);
    }
const laCrowdGrid = new Map();
function laCrowdTick(W, dt) {
      const C = W.crowd;
      if (!C || !C.ready) return;
      laCrowdFrame++;
      const kp = indoorTrip.pos, kx = kp ? kp.x - LA_ORIGIN.x : 1e9, kz = kp ? kp.z - LA_ORIGIN.z : 1e9;
      const cam = camera.position, cx = cam.x - LA_ORIGIN.x, cz = cam.z - LA_ORIGIN.z;
      // lightweight 2m spatial hash grid so neighbor queries are O(1) instead of O(N^2)
      for (const b of laCrowdGrid.values()) b.length = 0;
      for (let i = 0; i < C.people.length; i++) {
        const o = C.people[i];
        const gx = Math.floor(o.root.position.x * 0.5) + 2048;
        const gz = Math.floor(o.root.position.z * 0.5) + 2048;
        const key = (gx << 12) | gz;
        let bucket = laCrowdGrid.get(key);
        if (!bucket) { bucket = []; laCrowdGrid.set(key, bucket); }
        bucket.push(o);
      }
      for (let i = 0; i < C.people.length; i++) {
        const p = C.people[i];
        if (!p.fixed && !p.idleOnly) {
          if (p.wait > 0) p.wait -= dt;
          else if (!p.path.length) {
            // somewhere new: a node a little way off, the way there along the sidewalks
            const nodes = W.nav.nodes, to = nodes[Math.floor(Math.random() * nodes.length)];
            if (Math.hypot(to.x - p.pos.x, to.z - p.pos.z) > 25 && Math.hypot(to.x - p.pos.x, to.z - p.pos.z) < 160) {
              const from = p.node || laNavNearest(W, p.pos.x, p.pos.z), path = laNavPath(W, from, to);
              if (path) { p.path = path.slice(1); p.node = to; p.crossOk = false; }
            } else p.wait = 0.5;
          } else {
            const n = p.path[0], dx = n.x - p.pos.x, dz = n.z - p.pos.z, d = Math.hypot(dx, dz);
            // Kelo-1 just ahead: wait for him, and after a moment step aside and go round him (they stood round him for as long as he stood)
            const ax = kx - p.pos.x, az = kz - p.pos.z, ad = Math.hypot(ax, az);
            let aside = false, still = p.passT > 0 ? false : ad < 1.8 && d > 0.01 && (ax * dx + az * dz) / d > 0.2, blocked = still, held = false;
            // at the kerb of a signalled crossing: wait for the green going this way (js/latraffic.js)
            if (!blocked && !p.crossOk) { if (typeof laWalkSignalOk !== 'function' || laWalkSignalOk(W, p.pos.x, p.pos.z, n.x, n.z)) p.crossOk = true; else blocked = held = true; }
            // a car across their way (one that set off, or a Kuber at the kerb): not into its side
            p.car = null;
            if (p.letT > 0) { p.letT -= dt; blocked = held = true; p.car = p.letCar; }
            if (!blocked && d > 0.01 && p.root.visible && typeof laCarAtStep === 'function') {
              const px = p.root.position.x, pz = p.root.position.z, car = laCarAtStep(W, px + dx / d * 0.9, pz + dz / d * 0.9);
              if (car && (!laCarAtStep(W, px, pz) || (car.v > 0.05 && Math.hypot(px + dx / d * 0.9 - car.pos.x, pz + dz / d * 0.9 - car.pos.z) < Math.hypot(px - car.pos.x, pz - car.pos.z)))) {
                blocked = held = true;
                p.car = car;
              }
            }
            // (it stands there for them, and they for it, for good: on round its bumper, or a step back and it goes first)
            if (p.car && (p.letT > 0 || (p.car.v < 0.05 && (p.car.why === 'person' || p.car.why === 'crossing')))) aside = laStepRoundCar(p.car, p, dt);
            // someone just ahead on the same side of the sidewalk: slow to their pace (wait), an arm's length behind one who stands; someone
            // standing there: after a moment, step out and pass them on the other side. Also one who waits for somebody else himself: two who
            // met at a corner each waited for the other to go, for good, and all who came after stood there too, ten by the evening.
            // Only behind one who waits at the kerb for the light, or for a car, they queue
            if (p.passT > 0) p.passT -= dt;
            if (!blocked && d > 0.01) {
              const near = laCrowdNear(p.root.position.x, p.root.position.z);
              for (let j = 0; j < near.length; j++) {
                const o = near[j];
                if (o === p || !o.root.visible) continue;
                const standing = !o.walking;
                if (standing && p.passT > 0) continue;
                const ox = o.root.position.x - p.root.position.x, oz = o.root.position.z - p.root.position.z, along = (ox * dx + oz * dz) / d, across = Math.abs(ox * dz - oz * dx) / d;
                if (along > 0.1 && along < LA_PERSON_GAP + (standing ? 1 : 0.6) && across < LA_PERSON_GAP + 0.05) { blocked = true; still = standing; held = Boolean(o.held); break; }
              }
            }
            p.blockT = blocked && still ? (p.blockT || 0) + dt : 0;
            p.held = held;
            // (each has a patience of their own, so that of two only one steps out)
            if (p.blockT > (held ? 45 : 1.2 + (i * 0.37) % 1.6)) { p.blockT = 0; if (Math.abs(p.keep) === 0.6 && laWalkSideFree(p, -p.keep) || !laTurnBackWalker(W, p)) p.passT = 3; }
            if (!blocked) {
              const step = Math.min(d, p.speed * dt);
              if (d > 0.001) { p.pos.x += dx / d * step; p.pos.z += dz / d * step; p.pos.y += (n.y - p.pos.y) * Math.min(1, step / Math.max(d, 0.001)); p.yawT = Math.atan2(dx, dz); }
              // (at the end of the way: a pause there, unless someone is already standing on that spot)
              if (d - step < 0.05) {
                p.legFrom = p.path.shift();
                p.crossOk = false;
                if (!p.path.length) {
                  const near = laCrowdNear(p.root.position.x, p.root.position.z);
                  let occupied = false;
                  for (let j = 0; j < near.length && !occupied; j++) occupied = near[j] !== p && Math.hypot(near[j].root.position.x - p.root.position.x, near[j].root.position.z - p.root.position.z) < LA_PERSON_GAP * 2.4;
                  p.wait = occupied ? 0 : 2 + Math.random() * 6;
                }
              }
            }
            p.walking = !blocked; p.aside = aside;
          }
          if (p.wait > 0 || !p.path.length) p.walking = p.aside = p.held = false;
          // (keep to the right of the sidewalk's middle line, so two passing never meet head on)
          // (and clear of what stands there: laWalkSide)
          const keep = p.path.length ? laWalkSide(p) : p.keep === undefined ? -0.6 : p.keep; p.keep = keep;
          const side = p.passT > 0 && Math.abs(keep) === 0.6 && laWalkSideFree(p, -keep) ? -keep : keep;
          p.sideNow = (p.sideNow === undefined ? side : p.sideNow + (side - p.sideNow) * Math.min(1, dt * 3));
          // (a person turns at a walking pace, about 4 rad/s, never in one step: at a corner the body and the
          // keep-right offset swing round together, so nobody jumps sideways)
          if (p.yawT !== undefined) {
            let dy = p.yawT - p.yaw;
            dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
            const turn = LA_PERSON_TURN * dt;
            p.yaw += Math.abs(dy) <= turn ? dy : Math.sign(dy) * turn;
          }
          p.root.position.set(p.pos.x + Math.cos(p.yaw) * p.sideNow, p.pos.y, p.pos.z - Math.sin(p.yaw) * p.sideNow);
          p.root.rotation.y = p.yaw;
          const want = p.walking || p.aside ? 1 : 0;
          p.w += (want - p.w) * Math.min(1, dt * 6);
          if (p.walk) p.walk.weight = p.w;
          if (p.idle) p.idle.weight = 1 - p.w;
        } else if (!p.fixed) {
          p.root.position.set(p.pos.x, p.pos.y, p.pos.z);
          p.root.rotation.y = p.yaw;
        }
        const far = Math.hypot(p.root.position.x - cx, p.root.position.z - cz);
        p.root.visible = far < (p.server ? p.near : 240) && (!p.shell || laSellerSeen(p, cx, cz));
        // (one behind a hatch too far off to see is out of the scene: hidden, his skeleton was still worked out every frame)
        if (p.server) { if (!p.root.visible) { if (p.root.parent) p.root.parent.remove(p.root); } else if (!p.root.parent) { W.group.add(p.root); p.off = true; } }   // (off: posed in this very frame, not a few later: he stood there in the middle of a step)
        const off = p.root.visible && laCrowdOff(p), back = p.off && !off; p.off = off;
        const every = off ? 6 : far < 60 ? 1 : far < 140 ? 3 : 6;
        // (our people: the walk clip runs at the rate that keeps the planted foot still on the ground)
        p.now = back;
        if (p.root.visible && (back || (laCrowdFrame + i) % every === 0)) p.mixer.update(dt * every * (p.walking ? (p.rate ? p.speed / p.rate : p.speed * 0.8) : 1));
      }
      laClosePeople(C, cx, cam.y, cz);
      // nobody stands inside anybody: a walker closer than LA_PERSON_GAP to another person eases away from them
      // (the other way along their sidewalk only ever a few centimetres)
      for (let i = 0; i < C.people.length; i++) {
        const p = C.people[i];
        if (p.fixed || p.idleOnly || !p.pos) continue;
        // and from Kelo-1 (he is a little wider than a person), whichever way he comes
        if (kp && laTrip.inLA) {
          const dx = p.root.position.x - kx, dz = p.root.position.z - kz, d = Math.hypot(dx, dz), gap = LA_PERSON_GAP + 0.35;
          if (d < gap && d > 1e-4) { const k = (gap - d) / d; laPushPerson(p, dx * k, dz * k); }
        }
        const near = laCrowdNear(p.root.position.x, p.root.position.z);
        for (let j = 0; j < near.length; j++) {
          const o = near[j];
          if (o === p) continue;
          let dx = p.root.position.x - o.root.position.x, dz = p.root.position.z - o.root.position.z, d = Math.hypot(dx, dz);
          if (d >= LA_PERSON_GAP) continue;
          // (exactly on the same spot: apart sideways, a different way for each)
          if (d < 1e-4) { dx = Math.cos(i * 2.4); dz = Math.sin(i * 2.4); d = 1; }
          const k = (LA_PERSON_GAP - Math.min(d, LA_PERSON_GAP)) * (o.fixed || o.idleOnly ? 1 : 0.5) / d;
          laPushPerson(p, dx * k, dz * k);
        }
      }
    }
// No room to pass here: round, back along this stretch and somewhere else. False when that way too leads on through here
function laTurnBackWalker(W, p) {
      const a = p.legFrom, b = p.path[0], N = W.nav.nodes, to = N[Math.floor(Math.random() * N.length)];
      if (!a || !b || a === b || to === a) return false;
      const path = laNavPath(W, a, to); if (!path || path.length < 2 || path[1] === b) return false;
      p.path = path; p.legFrom = b; p.node = to; p.crossOk = true;
      return true;
    }
// Out of somebody's way by (dx, dz), but not into what stands there: at the roller coaster he pushed one into its frame, who stood in it for 6 s
function laPushPerson(p, dx, dz) {
      const r = p.root.position;
      if (typeof solidStill === 'function' && !window.KELO_SOLID_OFF) {
        const X = LA_ORIGIN.x + r.x, Z = LA_ORIGIN.z + r.z, list = solidStill(X, Z, r.y, 0.5 + Math.hypot(dx, dz));
        if (list.length && !solidClear(list, { x: X, z: Z }, { x: X + dx, z: Z + dz }, r.y, LA_PERSON_R)) return false;
      }
      p.pos.x += dx; p.pos.z += dz; r.x += dx; r.z += dz;
      return true;
    }
// Someone before or beside a car that waits for them: a slow step straight away from it (0.5 m/s), not into anything that stands
// there. Before its bumper until they can go on past it; beside it until they are out of its way, and then it goes first. True when they moved
function laStepRoundCar(car, p, dt) {
      const c = Math.cos(car.car.rotation.y), s = Math.sin(car.car.rotation.y), px = p.root.position.x, pz = p.root.position.z, ox = px - car.pos.x, oz = pz - car.pos.z;
      const along = ox * c - oz * s, across = ox * s + oz * c, step = 0.8 * dt, ahead = Math.abs(along) > car.len / 2, k = Math.sign(ahead ? along : across) || 1;
      if (!ahead) {
        // (as far as a car needs that turns their way; one that drives has them step back no further than an arm's length from it)
        const waits = car.v < 0.05; if (waits && car.why !== 'red light') { p.letT = 1.5; p.letCar = car; }
        if (Math.abs(across) > (waits ? 4.6 : 2.8)) return false;
      } else if (p.letT > 0) return false;
      const mx = (ahead ? c : s) * k, mz = (ahead ? -s : c) * k, y = p.pos.y;
      if (typeof solidStill === 'function' && !window.KELO_SOLID_OFF) {
        const X = LA_ORIGIN.x + px, Z = LA_ORIGIN.z + pz, q = { x: X + mx * (step + 0.1), z: Z + mz * (step + 0.1) }, list = solidStill(X, Z, y, 0.6);
        if (list.length && !solidClear(list, { x: X, z: Z }, q, y, LA_PERSON_R)) return false;
      }
      p.pos.x += mx * step; p.pos.z += mz * step;
      return true;
    }
// --- What stands there is solid to them too, by the one index (js/solid.js) ---------------------------------------
// Until the index has been round LA once (js/latrip.js: behind the black)
async function laSolidKnown(W) {
      if (typeof solid === 'undefined' || typeof scene === 'undefined' || !scene) return;
      for (let i = 0; i < 200 && laWorld === W && !(W.solidFrom && solid.pass >= W.solidFrom + 2) && !(window.KELO_SOLID_OFF || (typeof document !== 'undefined' && document.hidden)); i++) { solidScanFrame(1.5); await new Promise(r => setTimeout(r, 30)); }
    }
const LA_PERSON_R = 0.22;   // half his thickness, 14 cm: his trunk, not his arms
// Is the straight line a-b (LA-local) free of standing things for a person?
function laPersonClear(a, b, y) {
      const L = Math.hypot(b.x - a.x, b.z - a.z), m = Math.max(1, Math.ceil(L / 6)), at = k => ({ x: LA_ORIGIN.x + a.x + (b.x - a.x) * k, z: LA_ORIGIN.z + a.z + (b.z - a.z) * k });
      for (let i = 0; i < m; i++) { const p = at(i / m), q = at((i + 1) / m), list = solidStill((p.x + q.x) / 2, (p.z + q.z) / 2, y, L / m / 2 + 0.5); if (list.length && !solidClear(list, p, q, y, LA_PERSON_R)) return false; }
      return true;
    }
// The nearest spot to s where a person can stand clear of what is there
function laStandClear(s) {
      if (typeof solidStill !== 'function' || window.KELO_SOLID_OFF) return { ...s };
      const y = s.y !== undefined ? s.y : LA_CURB;
      for (let r = 0; r < 2.6; r += 0.3) for (let i = 0, n = r ? 12 : 1; i < n; i++) {
        const x = s.x + Math.cos(i / n * 6.283) * r, z = s.z + Math.sin(i / n * 6.283) * r, X = LA_ORIGIN.x + x, Z = LA_ORIGIN.z + z;
        if (solidRoom(solidStill(X, Z, y, 0.5), X, Z, y, 0.4).d > 0.39) return { ...s, x, z };
      }
      return { ...s };
    }
// How far to the side of the sidewalk's middle line (+ left, - right) he walks this stretch: right of it, or where nothing stands.
// Worked out once a stretch, one stretch a frame, and only for those who are seen
const laWalkSides = new Map();
let laWalkSideFrame = -1;
function laWalkSide(p) {
      const a = p.legFrom, b = p.path[0], had = p.keep === undefined ? -0.6 : p.keep;
      if (!a || !b || a === b || !p.root.visible || typeof solidStill !== 'function' || window.KELO_SOLID_OFF || !laWorld || solid.pass < (laWorld.solidFrom || Infinity) + 2) return -0.6;
      // (kept with the person for as long as they are on this stretch: the key written out for everybody in every frame cost more than the rest)
      if (p.sideA === a && p.sideB === b) return p.sideK;
      const key = [a.x.toFixed(1), a.z.toFixed(1), b.x.toFixed(1), b.z.toFixed(1)].join(), K = laWalkSides.get(key), kept = k => { p.sideA = a; p.sideB = b; p.freeS = undefined; return (p.sideK = k); };
      if (K !== undefined) return kept(K);
      if (laWalkSideFrame === laCrowdFrame) return had;
      laWalkSideFrame = laCrowdFrame;
      const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
      // (the walker's own offset: cos(yaw), -sin(yaw) with yaw = atan2(ux, uz))
      for (const s of [-0.6, 0.6, -0.3, 0.3, 0, -1.0, 1.0, -1.4, 1.4]) {
        if (laPersonClear({ x: a.x + uz * s, z: a.z - ux * s }, { x: b.x + uz * s, z: b.z - ux * s }, Math.max(a.y || 0, b.y || 0))) { laWalkSides.set(key, s); return kept(s); }
      }
      laWalkSides.set(key, -0.6);
      return kept(-0.6);
    }
// Is the other side of this stretch free as well? (He steps out round somebody who stands there: not through the bus shelter)
function laWalkSideFree(p, s) {
      const a = p.legFrom, b = p.path[0];
      if (!a || !b || a === b || typeof solidStill !== 'function' || window.KELO_SOLID_OFF || !laWorld || solid.pass < (laWorld.solidFrom || Infinity) + 2) return true;
      if (p.sideA === a && p.sideB === b && p.freeS === s) return p.freeK;
      const key = [a.x.toFixed(1), a.z.toFixed(1), b.x.toFixed(1), b.z.toFixed(1), s].join(), K = laWalkSides.get(key), kept = k => { if (p.sideA === a && p.sideB === b) { p.freeS = s; p.freeK = k; } return k; };
      if (K !== undefined) return kept(K);
      const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, free = laPersonClear({ x: a.x + uz * s, z: a.z - ux * s }, { x: b.x + uz * s, z: b.z - ux * s }, Math.max(a.y || 0, b.y || 0));
      laWalkSides.set(key, free);
      return kept(free);
    }
// LA's people, as bodies in his way (js/solid.js)
function laPeopleSolid(x, z, reach, put) {
      if (typeof laTrip === 'undefined' || !laTrip.inLA || !laWorld || !laWorld.crowd) return;
      const lx = x - LA_ORIGIN.x, lz = z - LA_ORIGIN.z;
      for (const p of laWorld.crowd.people) { const q = p.root.position; if (p.root.visible && Math.abs(q.x - lx) < reach + 0.5 && Math.abs(q.z - lz) < reach + 0.5) put(p.root, q.x + LA_ORIGIN.x, q.z + LA_ORIGIN.z, LA_PERSON_R, q.y, q.y + 2.7); }
    }
if (typeof solid !== 'undefined') solid.living.push(laPeopleSolid);
// How fast a walker turns, radians a second (a person turns round in under a second)
const LA_PERSON_TURN = 4;
// Two people's middles never closer than this: 0.5 m (shoulders are about 0.45 m across) at LA_U a metre
const LA_PERSON_GAP = 0.8;
// The people in the 2 m grid cells around (x, z): one reused list (no allocation each frame)
const laCrowdNearList = [];
function laCrowdNear(x, z) {
      const out = laCrowdNearList;
      out.length = 0;
      const gx = Math.floor(x * 0.5) + 2048, gz = Math.floor(z * 0.5) + 2048;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const bucket = laCrowdGrid.get(((gx + dx) << 12) | (gz + dz));
          if (!bucket) continue;
          for (let j = 0; j < bucket.length; j++) out.push(bucket[j]);
        }
      }
      return out;
    }

LA_BUILDERS.push(function laCrowd(W) { laBuildCrowd(W); });

// The Kuber's driver (js/lalife.js laKuberCar): one of the LA people in the driving pose takes the place of the
// drawn figure (dg) once the people's files are in; if they never load, the drawn figure stays. at: the driver's
// hip point on the car floor in the car's frame (+x ahead): the drive clip has the hip 0.28 m above its origin.
// The pose is set once (no mixer each frame): he sits still at the wheel.
const LA_KUBER_DRIVER = 1;   // man-a (1.78 m) in LA_PEOPLE_MODELS
function laKuberDriverModel(car, dg, at) {
      laLoadPeople().then(() => {
        if (!car.parent || car.userData.kuberDriver) return;
        const k = Math.min(LA_KUBER_DRIVER, laCrowdSrc.gltfs.length - 1), src = laCrowdSrc.gltfs[k];
        if (!src || !src.own) return;
        const p = laMakePerson(k, 1);
        if (!p || !p.sit) return;
        const drive = p.mixer.clipAction(src.g.animations.find(a => a.name === 'drive'));
        if (!drive) return;
        if (p.walk) p.walk.stop(); if (p.idle) p.idle.stop();
        drive.play(); p.mixer.update(0.5);
        p.root.position.set(at.x, at.y + 0.015, at.z);   // (soles just on the floor, measured)
        p.root.rotation.y = Math.PI / 2;        // the model faces +z; the car's front is +x
        p.root.userData.laShared = true;
        dg.visible = false;
        car.add(p.root);
        car.userData.kuberDriver = p;
      });
    }
// Before the car's geometry is thrown away: the driver's meshes belong to the loaded file (shared), only his bones go
function laKuberDriverDrop(car) {
      const p = car.userData.kuberDriver;
      if (!p) return;
      car.userData.kuberDriver = null;
      if (p.root.parent) p.root.parent.remove(p.root);
      p.mixer.stopAllAction();
      p.root.traverse(o => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); if (o.userData.laOwnMaterial) o.material.dispose(); });
    }
