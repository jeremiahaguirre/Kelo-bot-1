// Kelo-bot-1 — js/lacrowd.js
// LA's people: Kenney "Mini Characters" (CC0, assets/models/cc0/kenney/mini-characters, see CREDITS.md),
// only in LA (the home map has none of them). The five character files are fetched once, the first time
// LA is built, and each person is a copy with its own skeleton and animation (walk / idle). People walk
// the same sidewalk network Kelo-1 does, from one spot to another, stop now and then, and wait when he is
// just ahead of them; some stand about at the shops, the pier, the plaza and the beach; the studio crew
// and the casting people are dressed as people too. The low graphics level has fewer of them.

const LA_PEOPLE_FILES = ['character-female-a', 'character-male-b', 'character-female-c', 'character-male-e', 'character-worker'];
const LA_PERSON_H = 2.75;                 // a grown-up's height in world units (about 1.72 m)
const laCrowdSrc = { loading: null, gltfs: [] };

// Fetch and parse each character once (a promise of the parsed glTFs)
function laLoadPeople() {
      if (laCrowdSrc.loading) return laCrowdSrc.loading;
      if (!THREE.GLTFLoader) return (laCrowdSrc.loading = Promise.resolve([]));
      const L = new THREE.GLTFLoader();
      laCrowdSrc.loading = Promise.all(LA_PEOPLE_FILES.map(n => new Promise(res => {
        L.load('assets/models/cc0/kenney/mini-characters/' + n + '.glb', g => {
          g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (typeof matchRendererEncoding === 'function') matchRendererEncoding(o.material); } });
          res(g);
        }, undefined, () => res(null));
      }))).then(list => (laCrowdSrc.gltfs = list.filter(Boolean)));
      return laCrowdSrc.loading;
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

// One person: { root, mixer, walk, idle, w }
function laMakePerson(k, scale = 1) {
      const g = laCrowdSrc.gltfs[k % laCrowdSrc.gltfs.length];
      if (!g) return null;
      const model = laCloneSkinned(g.scene);
      model.scale.setScalar(LA_PERSON_H / 0.78 * scale);
      const root = new THREE.Group();
      // (its geometry and materials belong to the loaded file and are reused next visit: never disposed)
      root.userData.laShared = true;
      root.add(model);
      root.traverse(o => { o.layers.enable(LA_LAYER); if (o.isMesh) o.frustumCulled = false; });
      const mixer = new THREE.AnimationMixer(model);
      const clip = n => g.animations.find(a => a.name === n);
      const walk = clip('walk') ? mixer.clipAction(clip('walk')) : null, idle = clip('idle') ? mixer.clipAction(clip('idle')) : null;
      if (walk) walk.play();
      if (idle) { idle.play(); idle.weight = 0; }
      mixer.update(Math.random() * 2);
      return { root, mixer, walk, idle, w: 1 };
    }

// The crowd: built when LA is built (once the files are in), walking the sidewalks
function laBuildCrowd(W) {
      const level = typeof graphicsLevel === 'string' ? graphicsLevel : 'balanced';
      const walkers = level === 'fast' ? 14 : level === 'high' ? 36 : 26;
      W.crowd = { people: [], ready: false };
      laLoadPeople().then(() => {
        if (laWorld !== W || !laCrowdSrc.gltfs.length) return;
        const nodes = W.nav.nodes;
        for (let i = 0; i < walkers; i++) {
          const p = laMakePerson(i, 0.9 + ((i * 37) % 20) / 100);
          if (!p) break;
          const n = nodes[(i * 97) % nodes.length];
          p.pos = { x: n.x, y: n.y, z: n.z };
          p.node = n; p.path = []; p.speed = 1.25 + ((i * 13) % 7) / 14; p.wait = (i % 5) * 1.5; p.yaw = 0;
          W.group.add(p.root);
          W.crowd.people.push(p);
        }
        // people standing about: at the shop fronts, the plaza, the pier, the beach
        const spots = [];
        Object.values(W.places || {}).forEach(pl => { if (pl.id !== 'station') spots.push({ x: pl.door.x + 1.6, z: pl.door.z + 1.2, y: pl.door.y || LA_CURB }); });
        spots.slice(0, level === 'fast' ? 6 : 14).forEach((s, i) => {
          const p = laMakePerson(i + 2, 0.92);
          if (!p) return;
          p.pos = { ...s }; p.idleOnly = true; p.yaw = (i * 1.3) % (Math.PI * 2);
          if (p.walk) p.walk.weight = 0; if (p.idle) p.idle.weight = 1; p.w = 0;
          W.group.add(p.root);
          W.crowd.people.push(p);
        });
        laDressCrew(W);
        W.crowd.ready = true;
      });
      W.ticks.push((t, dt) => laCrowdTick(W, dt));
    }

// The studio's crew and casting people become people too (the plain figures are hidden)
function laDressCrew(W) {
      const swap = (fig, k, sit) => {
        if (!fig || !fig.parent) return;
        const p = laMakePerson(k, 0.95);
        if (!p) return;
        p.root.position.copy(fig.position);
        p.root.rotation.y = fig.rotation.y;
        // (no sitting animation in these characters: they stand at their places)
        p.idleOnly = true; p.fixed = true;
        if (p.walk) p.walk.weight = 0; if (p.idle) p.idle.weight = 1; p.w = 0;
        fig.visible = false;
        W.group.add(p.root);
        W.crowd.people.push(p);
      };
      const st = W.studio || {};
      (st.casters || []).forEach((c, i) => swap(c, i, true));
      if (st.stage && st.stage.crew) { swap(st.stage.crew.director, 1, true); swap(st.stage.crew.camera, 4); swap(st.stage.crew.boom, 4); }
    }

// Each frame: walkers follow their path along the sidewalks; anyone near the camera animates every frame,
// far ones every few frames
let laCrowdFrame = 0;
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
            // Kelo-1 just ahead: wait for him
            const ax = kx - p.pos.x, az = kz - p.pos.z, ad = Math.hypot(ax, az);
            let blocked = ad < 1.8 && d > 0.01 && (ax * dx + az * dz) / d > 0.2;
            // at the kerb of a signalled crossing: wait for the green going this way (js/latraffic.js)
            if (!blocked && !p.crossOk) { if (typeof laWalkSignalOk !== 'function' || laWalkSignalOk(W, p.pos.x, p.pos.z, n.x, n.z)) p.crossOk = true; else blocked = true; }
            // someone just ahead on the same side of the sidewalk: slow to their pace (wait); someone standing
            // still there (they will not move on): after a moment, step out and pass them on the other side
            let still = false;
            if (p.passT > 0) p.passT -= dt;
            if (!blocked && d > 0.01) {
              const near = laCrowdNear(p.root.position.x, p.root.position.z);
              for (let j = 0; j < near.length; j++) {
                const o = near[j];
                if (o === p || !o.root.visible) continue;
                const standing = o.fixed || o.idleOnly || (!o.walking && o.wait > 0);
                if (standing && p.passT > 0) continue;
                const ox = o.root.position.x - p.root.position.x, oz = o.root.position.z - p.root.position.z, along = (ox * dx + oz * dz) / d, across = Math.abs(ox * dz - oz * dx) / d;
                if (along > 0.1 && along < LA_PERSON_GAP + 0.6 && across < LA_PERSON_GAP + 0.05) { blocked = true; still = standing; break; }
              }
            }
            p.blockT = blocked && still ? (p.blockT || 0) + dt : 0;
            if (p.blockT > 1.5) { p.passT = 3; p.blockT = 0; }
            if (!blocked) {
              const step = Math.min(d, p.speed * dt);
              if (d > 0.001) { p.pos.x += dx / d * step; p.pos.z += dz / d * step; p.pos.y += (n.y - p.pos.y) * Math.min(1, step / Math.max(d, 0.001)); p.yaw = Math.atan2(dx, dz); }
              // (at the end of the way: a pause there, unless someone is already standing on that spot)
              if (d - step < 0.05) {
                p.path.shift();
                p.crossOk = false;
                if (!p.path.length) {
                  const near = laCrowdNear(p.root.position.x, p.root.position.z);
                  let occupied = false;
                  for (let j = 0; j < near.length && !occupied; j++) occupied = near[j] !== p && Math.hypot(near[j].root.position.x - p.root.position.x, near[j].root.position.z - p.root.position.z) < LA_PERSON_GAP * 2;
                  p.wait = occupied ? 0 : 2 + Math.random() * 6;
                }
              }
            }
            p.walking = !blocked;
          }
          if (p.wait > 0 || !p.path.length) p.walking = false;
          // (keep to the right of the sidewalk's middle line, so two passing never meet head on)
          const side = p.passT > 0 ? 0.6 : -0.6;
          p.sideNow = (p.sideNow === undefined ? side : p.sideNow + (side - p.sideNow) * Math.min(1, dt * 3));
          p.root.position.set(p.pos.x + Math.cos(p.yaw) * p.sideNow, p.pos.y, p.pos.z - Math.sin(p.yaw) * p.sideNow);
          p.root.rotation.y = p.yaw;
          const want = p.walking ? 1 : 0;
          p.w += (want - p.w) * Math.min(1, dt * 6);
          if (p.walk) p.walk.weight = p.w;
          if (p.idle) p.idle.weight = 1 - p.w;
        } else if (!p.fixed) {
          p.root.position.set(p.pos.x, p.pos.y, p.pos.z);
          p.root.rotation.y = p.yaw;
        }
        const far = Math.hypot(p.root.position.x - cx, p.root.position.z - cz);
        p.root.visible = far < 240;
        const every = far < 60 ? 1 : far < 140 ? 3 : 6;
        if (p.root.visible && (laCrowdFrame + i) % every === 0) p.mixer.update(dt * every * (p.walking ? p.speed * 0.8 : 1));
      }
      // nobody stands inside anybody: a walker closer than LA_PERSON_GAP to another person eases away from them
      // (the other way along their sidewalk only ever a few centimetres)
      for (let i = 0; i < C.people.length; i++) {
        const p = C.people[i];
        if (p.fixed || p.idleOnly || !p.pos) continue;
        // and from Kelo-1 (he is a little wider than a person), whichever way he comes
        if (kp && laTrip.inLA) {
          const dx = p.root.position.x - kx, dz = p.root.position.z - kz, d = Math.hypot(dx, dz), gap = LA_PERSON_GAP + 0.35;
          if (d < gap && d > 1e-4) { const k = (gap - d) / d; p.pos.x += dx * k; p.pos.z += dz * k; p.root.position.x += dx * k; p.root.position.z += dz * k; }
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
          p.pos.x += dx * k; p.pos.z += dz * k;
          p.root.position.x += dx * k; p.root.position.z += dz * k;
        }
      }
    }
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
