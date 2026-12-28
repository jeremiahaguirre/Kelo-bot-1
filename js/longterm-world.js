// Kelo-bot-1 — js/longterm-world.js
// 3D world evolution & atmospheric landmarks for multi-year play:
// Mega-project 3D landmarks (lighthouse, observatory, ferry pier, footbridge, boathouse),
// workshop hall-of-fame pedestal, porch wreath/anniversary banner/radio, heirloom tree,
// spring wildflowers, winter aurora, meteor streaks, and LA Hollywood star/poster/loft.

(function initKeloLongTermWorld() {
  if (typeof window === 'undefined' || typeof keloEveryFrame !== 'function') return;

  let built = false;
  let lighthouse = null, lhBeam = null, observatory = null, ferryPier = null;
  let footbridge = null, boathouse = null, hallPedestal = null, annivBanner = null, porchRadio = null;
  // The northern lights: three folded curtains low in the north, behind every hill (at the far plane, like the sky), brightest along
  // their lower edge, in fine rays, green below and violet above. They stand still over the land as he walks, like stars.
  const AURORA_BANDS = [[0, 1.5, 0.13, 0.30, 1], [-0.5, 1.0, 0.24, 0.26, 0.6], [0.55, 0.9, 0.2, 0.24, 0.5]];   // middle and half width (rad, 0 is north), foot, height, strength
  // (its folds never turn back over themselves, 0.07 * 9 + 0.01 * 23 is less than the least half width: there hard bright wedges stood in them)
  function buildAuroraCurtains() {
    const N = 72, at = [], idx = [];
    AURORA_BANDS.forEach((b, k) => { for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++) at.push(i / N, j, k); for (let i = 0; i < N; i++) { const q = k * (N + 1) * 2 + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, glow: { value: 0 }, bands: { value: AURORA_BANDS.map(b => new THREE.Vector4(b[0], b[1], b[2], b[3])) }, power: { value: AURORA_BANDS.map(b => b[4]) } },
      vertexShader: `uniform float time; uniform vec4 bands[3]; uniform float power[3]; varying vec3 vAt; varying float vPower;
        void main() { int k = int(position.z + 0.5); vec4 b = bands[k]; float s = position.x * 2.0 - 1.0, w = position.z * 2.1;
          float a = b.x + s * b.y + 0.07 * sin(s * 9.0 + time * 0.05 + w) + 0.01 * sin(s * 23.0 - time * 0.08 + w);
          float e = b.z + 0.05 * sin(s * 4.0 + time * 0.04 + w) + 0.02 * sin(s * 13.0 - time * 0.06) + position.y * b.w * (0.75 + 0.25 * sin(s * 6.0 + time * 0.07 + w));
          vAt = vec3(position.x, position.y, position.z); vPower = power[k];
          vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)), 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `uniform float time, glow; varying vec3 vAt; varying float vPower;
        float n1(float x) { float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 127.1) * 43758.5), fract(sin((i + 1.0) * 127.1) * 43758.5), f); }
        void main() { float x = vAt.x * 40.0 + vAt.z * 17.0, y = vAt.y;
          float rays = 0.45 + 0.35 * n1(x * 3.0 + time * 0.25) + 0.35 * n1(x * 9.0 - time * 0.4), folds = smoothstep(0.15, 0.85, n1(x * 0.35 + time * 0.03));
          float up = smoothstep(0.0, 0.14, y) * pow(1.0 - y, 2.2), ends = smoothstep(0.0, 0.18, vAt.x) * smoothstep(1.0, 0.82, vAt.x);
          vec3 c = mix(vec3(0.16, 0.85, 0.48), vec3(0.42, 0.26, 0.72), smoothstep(0.25, 0.85, y));
          gl_FragColor = vec4(c * rays * (0.25 + 0.75 * folds) * up * ends * vPower * glow * 0.55, 1.0); }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false
    });
    const o = new THREE.Mesh(g, m); o.name = 'northernLights'; o.frustumCulled = false; o.renderOrder = -7; o.raycast = () => {}; return o;
  }
  // One winter night in three, the same for the whole night (the night belongs to the day it begins on)
  function auroraNight() {
    if (typeof worldNow !== 'function') return true;
    const w = worldNow(), n = Math.floor(w.day - (w.hour < 12 ? 1 : 0));
    return ((n * 7 + 1) % 3 + 3) % 3 === 0;
  }
  let porchWreath = null, heirloomTree = null, wildflowerGroup = null, aurora = null, meteor = null;
  let laStar = null, laPoster = null, laPropsFor = null;
  let meteorNextAt = 0, meteorStartAt = 0;
  // (filled when the world is built; read through window.keloLandmarkSites)
  const LT_LANDMARK_SITES = [];
  let ltFast = false;
  window.keloLandmarkSites = () => LT_LANDMARK_SITES;
  const LT_WREATH_COLOURS = { Spring: 0xf472b6, Summer: 0xfacc15, Autumn: 0xea580c, Winter: 0x16a34a };

  // A landmark blocks paths from the moment it appears (once), and the scattered trees standing in its
  // footprint go the way a chopped tree goes (removeValleyTree: marked removed, so saves and scatter know).
  // A tree something hangs in (t.hosting) or a project stands in (its treeId) is never cleared.
  // (addObstacle bumps obstacleVersion, so path and scatter caches notice.)
  function ltObstacle(g) {
    const list = g.userData.obstacles || (g.userData.obstacle ? [g.userData.obstacle] : []);
    if (!list.length || g.userData.obstacleAdded || typeof addObstacle !== 'function') return;
    g.userData.obstacleAdded = true;
    if (typeof valleyTrees !== 'undefined' && typeof removeValleyTree === 'function') {
      // (a project's tree, js/projects.js, and an assembly build's site tree, js/assembly.js)
      const st = typeof state !== 'undefined' && state ? state : {};
      const projectTrees = new Set([
        ...(Array.isArray(st.projects) ? st.projects : []).map(p => p && p.treeId),
        ...(Array.isArray(st.buildProjects) ? st.buildProjects : []).map(p => p && p.site && p.site.treeId)
      ].filter(Boolean));
      // (plus g.userData.treeClear: ground kept clear of trees without being solid, like a boardwalk's end)
      const clear = list.concat(g.userData.treeClear || []);
      valleyTrees.filter(t => !t.removed && !t.hosting && !projectTrees.has(t.id) && clear.some(o => {
        const reach = o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r;
        return Math.hypot(t.x - o.x, t.z - o.z) <= reach + 0.6;
      })).forEach(t => removeValleyTree(t.id, t.x, t.z));
    }
    addObstacle(list);
  }

  // A mega-project shows only what is built: its parts (children, in build order) appear stage by stage
  // as lt.megaProgress[id] climbs to the project's steps, all of them once it is complete. Returns how
  // far along it is (0 = nothing built, 1 = complete).
  function ltStage(g, id, lt, inLA) {
    if (!g.userData.steps) {
      const api = globalThis.keloLongTermApi;
      const P = api && api.MEGA_PROJECTS ? api.MEGA_PROJECTS.find(p => p.id === id) : null;
      g.userData.steps = P ? P.steps : 1;
    }
    const steps = g.userData.steps;
    const done = Boolean(lt && Array.isArray(lt.megaCompleted) && lt.megaCompleted.includes(id));
    const built = done ? steps : Math.min(steps, (lt && lt.megaProgress && lt.megaProgress[id]) || 0);
    const frac = built / steps;
    // the stage he is working on now rises on its site as the hours go in (js/projects.js megaStageWorkFrac):
    // its parts grow up from their footings by how far along it is
    const w = !done && typeof megaStageWorkFrac === 'function' ? megaStageWorkFrac(id) : null;
    const part = w && w.stage === built + 1 && w.frac > 0 ? Math.round(w.frac * 50) / 50 : 0;
    const key = frac + ':' + part;
    if (g.userData.stageKey !== key) {
      g.userData.stageKey = key;
      const n = g.children.length, show = Math.ceil(frac * n), upto = part ? Math.ceil(((built + 1) / steps) * n) : show;
      for (let i = 0; i < n; i++) {
        const c = g.children[i];
        if (!c.userData.grow) {
          // (its bottom, in its parent's frame: where it grows up from)
          g.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(c), lo = box.isEmpty() ? c.position.y : box.min.y - g.getWorldPosition(new THREE.Vector3()).y;
          c.userData.grow = { y: c.position.y, sy: c.scale.y, bottom: Number.isFinite(lo) ? lo : c.position.y };
        }
        const G = c.userData.grow, growing = i >= show && i < upto;
        c.visible = i < show || growing;
        const f = growing ? Math.max(0.04, part) : 1;
        c.scale.y = G.sy * f;
        c.position.y = G.bottom + (G.y - G.bottom) * f;
      }
    }
    g.visible = !inLA && (frac > 0 || part > 0);
    return frac;
  }

  // The home buildings' look on a landmark's own materials: the finish with real-size texture coordinates (`tile`
  // units a texture) and, for steel and timber, the heavy machines' weathering (js/heavykit.js hvGrime: dirt below
  // `top` units of the landmark's floor and on upward faces, worn paint on the edges). Not on the 'fast' level,
  // where nothing here is drawn.
  function ltDress(root, list) {
    if (ltFast) return;
    if (typeof dressBuilding === 'function') dressBuilding(root, list.map(([m, key, tile]) => [m, key, tile]));
    if (typeof hvGrime === 'function') list.forEach(([m, , , g]) => { if (g) hvGrime(m, g); });
  }

  // Each build stage's parts joined per material (js/perf.js): a few draw calls a stage instead of one a board. The
  // stage groups themselves stay, in their order: ltStage shows and grows those.
  function ltJoinStages(root) {
    if (ltFast || typeof mergeStaticMeshes !== 'function') return;
    root.children.forEach(stage => mergeStaticMeshes(stage));
  }

  // The lowest ground under a point: the drawn ground or, out in the lake, its natural bed
  function ltBed(x, z) {
    const g = getIslandGroundHeight(x, z);
    return typeof siteNaturalHeight === 'function' ? Math.min(g, siteNaturalHeight(x, z)) : g;
  }

  function ensureBuilt() {
    if (built || typeof scene === 'undefined' || !scene) return;
    // (on the 'fast' graphics level nothing here is drawn, but the landmarks are still worked out, so their
    // table of sites, footprints and work spots is there: they are made, then taken out and freed below)
    ltFast = typeof graphicsLevel === 'string' && graphicsLevel === 'fast';
    built = true;

    // Real sizes (1.6 units a metre), sat on the ground where they stand, outside the town, and solid
    // to paths (ltObstacle) once they appear.
    // 1. Island Lighthouse (Mega-Project #1): a 14 m tower on a rock plinth at the water's edge, west of town
    lighthouse = new THREE.Group();
    const lhX = -50, lhZ = 9.2, lhY = Math.max(0, getIslandGroundHeight(lhX, lhZ));
    // (the rock reaches down to the lowest bed under its edge, so no side of it floats over the water)
    let lhBed = lhY;
    for (let a = 0; a < 12; a++) lhBed = Math.min(lhBed, ltBed(lhX + Math.cos(a * Math.PI / 6) * 5, lhZ + Math.sin(a * Math.PI / 6) * 5));
    const lhRockH = lhY + 0.2 - (lhBed - 0.4);
    const lhRock = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 5.0, lhRockH, 10),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95, flatShading: true })
    );
    lhRock.position.y = 0.2 - lhRockH / 2;
    const lhTower = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0, 3.2, 22.4, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
    );
    lhTower.position.y = 0.2 + 11.2;
    const lhBand = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.65, 4.8, 16),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
    );
    lhBand.position.y = 15.5;
    const lhGallery = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 2.7, 0.3, 16),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.5 })
    );
    lhGallery.position.y = 22.75;
    const lhLantern = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 2.4, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lhLantern.position.y = 24.1;
    const lhCap = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 1.6, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
    );
    lhCap.position.y = 26.1;
    lhBeam = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 26, 12, 1, true).rotateZ(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    lhBeam.geometry.translate(-13, 0, 0);   // (its tip at the lantern, so the beam swings round the lantern)
    lhBeam.position.set(0, 24.1, 0);
    lighthouse.add(lhRock, lhTower, lhBand, lhGallery, lhLantern, lhCap, lhBeam);
    lighthouse.position.set(lhX, lhY, lhZ);
    lighthouse.userData.obstacle = { x: lhX, z: lhZ, r: 4.4 };
    lighthouse.visible = false;
    scene.add(lighthouse);

    // 2. Solar Observatory (Mega-Project #2): a 5 m dome on a 3 m drum, on the open ground north-west of town
    observatory = new THREE.Group();
    const obsBase = new THREE.Mesh(
      new THREE.CylinderGeometry(4.0, 4.2, 4.8, 18),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 })
    );
    obsBase.position.y = 2.4;
    const obsDome = new THREE.Mesh(
      new THREE.SphereGeometry(4.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.28 })
    );
    obsDome.position.y = 4.8;
    const obsDoor = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.4, 0.12), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }));
    obsDoor.position.set(0, 1.7, 4.15);
    // (it stands on a concrete plinth at the highest ground under its rim, sunk to the lowest)
    let obsHi = -Infinity, obsLo = Infinity;
    for (let a = 0; a < 12; a++) {
      const gy = getIslandGroundHeight(-28 + Math.cos(a * Math.PI / 6) * 4.4, -32 + Math.sin(a * Math.PI / 6) * 4.4);
      obsHi = Math.max(obsHi, gy); obsLo = Math.min(obsLo, gy);
    }
    obsHi = Math.max(obsHi, getIslandGroundHeight(-28, -32));
    const obsPlinthH = obsHi + 0.15 - (obsLo - 0.3);
    const obsPlinth = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.6, obsPlinthH, 18), new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.9 }));
    obsPlinth.position.y = 0.15 - obsPlinthH / 2;
    [obsBase, obsDome, obsDoor].forEach(m => { m.position.y += 0.15; });
    // stage 5: the telescope pier inside, and the telescope on it seen through the opened dome shutter
    const obsScope = new THREE.Group();
    obsScope.name = 'telescope pier';
    const obsScopeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4, metalness: 0.5 });
    const obsPier = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 2.0, 12), new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.9 }));
    obsPier.position.y = 0.15 + 1.0; obsScope.add(obsPier);
    const obsTube = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.2, 16), obsScopeMat);
    obsTube.rotation.x = Math.PI / 2 - 0.7; obsTube.position.set(0, 2.6 + Math.sin(0.7) * 3.1, Math.cos(0.7) * 3.1); obsTube.castShadow = true; obsScope.add(obsTube);
    const obsSlit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 3.4), new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.9 }));
    obsSlit.position.set(0, 4.95 + 4.13 * Math.sin(Math.PI / 4), 4.13 * Math.cos(Math.PI / 4)); obsSlit.rotation.x = Math.PI / 4; obsScope.add(obsSlit);
    observatory.add(obsPlinth, obsBase, obsDome, obsDoor, obsScope);
    observatory.position.set(-28, obsHi, -32);
    observatory.userData.obstacle = { x: -28, z: -32, r: 4.6 };
    observatory.visible = false;
    scene.add(observatory);

    // 3. Expanded Ferry Pier (Mega-Project #3): a timber pier 3 m wide and 10 m long off the town shore,
    // its deck about 0.5 m over the water, on four bents of two 0.3 m piles (timber piles are 0.25-0.35 m
    // across) under 0.2 x 0.3 m cap beams, about 2.8 m apart; then the deck on three stringers, its bull rails,
    // cleats, two lamp posts and a ladder down to the water at the lake end. Its five build stages are five
    // groups: the four bents, one at a time, and the deck (ltStage shows them in order).
    ferryPier = new THREE.Group();
    // (it begins 1.1 m off the Post Office's step: at 7.95 the way between the two was 1.2 u wide, too narrow for him to
    // find, and he stood at the Post Office's door once the pier was built)
    const fpLen = 15.5, fpW = 4.8, fpTop = 0.6, fpX = 10.5, fpZ = 8.45 + fpLen / 2;
    const pierDeck = floorMaterial('deckboards');
    const pierPostMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    const fpSteel = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.45, metalness: 0.7 });
    const fpBox = (g, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    [-6.8, -2.27, 2.27, 6.8].forEach((bz, k) => {
      const bent = new THREE.Group();
      bent.name = `bent ${k + 1}`;
      [-1.95, 1.95].forEach(bx => {
        const bed = ltBed(fpX + bx, fpZ + bz), len = Math.max(0.6, fpTop - 0.5 - bed + 0.5);
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, len, 10), pierPostMat);
        pile.position.set(bx, fpTop - 0.5 - len / 2, bz); pile.castShadow = true; bent.add(pile);
      });
      fpBox(bent, fpW + 0.2, 0.48, 0.32, pierPostMat, 0, fpTop - 0.5 - 0.24 + 0.1, bz);
      ferryPier.add(bent);
    });
    const fpDeckG = new THREE.Group();
    fpDeckG.name = 'deck';
    [-1.6, 0, 1.6].forEach(x => fpBox(fpDeckG, 0.16, 0.4, fpLen, pierPostMat, x, fpTop - 0.36, 0));
    const fpBoards = fpBox(fpDeckG, fpW, 0.1, fpLen, pierDeck, 0, fpTop - 0.05, 0);
    if (typeof worldScaleUVs === 'function') worldScaleUVs(fpBoards.geometry, 1.6);   // (boards at real size: a texture repeat a metre)
    [-1, 1].forEach(sx => fpBox(fpDeckG, 0.24, 0.24, fpLen - 0.6, pierPostMat, sx * (fpW / 2 - 0.12), fpTop + 0.12, 0));   // bull rails
    [[-1, -4], [-1, 5], [1, -4], [1, 5]].forEach(([sx, z]) => {                                                         // cleats
      fpBox(fpDeckG, 0.12, 0.1, 0.5, fpSteel, sx * (fpW / 2 - 0.12), fpTop + 0.29, z);
    });
    [[-1, -6.5], [1, 6.5]].forEach(([sx, z]) => {                                                                       // lamp posts, lit at dusk
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.8, 8), fpSteel);
      post.position.set(sx * (fpW / 2 - 0.4), fpTop + 2.4, z); fpDeckG.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), typeof bldKit === 'function' ? bldKit().bulb : fpSteel);
      bulb.position.set(sx * (fpW / 2 - 0.4), fpTop + 4.9, z); fpDeckG.add(bulb);
    });
    for (let r = 0; r < 4; r++) fpBox(fpDeckG, 0.6, 0.06, 0.06, fpSteel, 0, fpTop - 0.3 - r * 0.45, fpLen / 2 + 0.1);   // the ladder's rungs
    [-0.32, 0.32].forEach(x => fpBox(fpDeckG, 0.06, 2.0, 0.06, fpSteel, x, fpTop - 0.8, fpLen / 2 + 0.1));
    ferryPier.add(fpDeckG);
    ferryPier.position.set(fpX, 0, fpZ);
    ferryPier.visible = false;
    scene.add(ferryPier);
    window.keloFerryPierBox = { x0: fpX - fpW / 2 - 0.6, x1: fpX + fpW / 2 + 0.6, z0: fpZ - fpLen / 2, z1: fpZ + fpLen / 2 + 0.6 };

    // 4. Foothill Scenic Footbridge (#4): a steel footbridge carrying the walk from the balloon field to
    // the west forest over the Quarry Haul Road, with 5.5 m clear under its girders for the haul trucks,
    // a stair at each end beside the road (never over it) and a 1.1 m railing. Its four build stages are
    // four groups: the east tower, the west tower, the span, the railings (ltStage shows them in order).
    footbridge = new THREE.Group();
    const fbRoad = typeof SITE !== 'undefined' && SITE.roads ? SITE.roads.find(r => r.id === 'quarry_road') : null;
    const fbA = fbRoad ? fbRoad.pts[2] : [-150, -100], fbB = fbRoad ? fbRoad.pts[3] : [-160, -150];
    const fbX = (fbA[0] + fbB[0]) / 2, fbZ = (fbA[1] + fbB[1]) / 2;
    const fbLen = Math.hypot(fbB[0] - fbA[0], fbB[1] - fbA[1]);
    const fbRd = { x: (fbB[0] - fbA[0]) / fbLen, z: (fbB[1] - fbA[1]) / fbLen };   // along the road
    const fbAcross = { x: -fbRd.z, z: fbRd.x };                                     // across it
    const fbY = getIslandGroundHeight(fbX, fbZ);
    const fbSpan = 26, fbW = 2.4, fbRun = 14.4;   // span, width, stair run
    // local x runs across the road, local z back up it: a local point's world place and ground (relative)
    const fbWorld = (lx, lz) => ({ x: fbX + fbAcross.x * lx - fbRd.x * lz, z: fbZ + fbAcross.z * lx - fbRd.z * lz });
    const fbG = (lx, lz) => { const w = fbWorld(lx, lz); return getIslandGroundHeight(w.x, w.z) - fbY; };
    // the deck is set so the girders' underside is 5.5 m (8.8 units) over the highest point of the road under it
    let fbRoadTop = -Infinity;
    for (let lx = -6; lx <= 6; lx += 1) fbRoadTop = Math.max(fbRoadTop, fbG(lx, 0));
    const fbGirderDrop = 0.3 + 0.35 / 2;   // deck centre to the girders' underside
    const fbH = fbRoadTop + 5.5 * 1.6 + fbGirderDrop;
    const fbSteel = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.6 });
    const fbDeckMat = floorMaterial('deckboards', { color: 0x94795a, turn: 90 });
    // (each part's geometry is built where it stands, so the weathering knows what is low: ltDress)
    const fbBox = (g, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z), mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    const fbObs = [];
    // stages 1 and 2: a tower at each end (east first): its column pair, landing and stair, all standing on
    // the ground where they are
    [1, -1].forEach(sx => {
      const tower = new THREE.Group();
      tower.name = sx > 0 ? 'east tower' : 'west tower';
      const ex = sx * fbSpan / 2;
      [-1, 1].forEach(sz => {
        const cz = sz * (fbW / 2 - 0.2), g0 = fbG(ex, cz);
        fbBox(tower, 0.4, fbH - g0, 0.4, fbSteel, ex, g0 + (fbH - g0) / 2, cz);
        const w = fbWorld(ex, cz);
        fbObs.push({ x: w.x, z: w.z, r: 0.5 });
      });
      fbBox(tower, 3.0, 0.3, fbW + 0.4, fbDeckMat, ex + sx * 0.3, fbH, 0);
      // the stair runs down beside the road from the landing to the ground at its foot
      const sx0 = ex + sx * (fbW / 2 + 0.6), gFoot = fbG(sx0, fbW / 2 + fbRun);
      const rise = fbH - gFoot, slope = Math.atan2(rise, fbRun), flight = Math.hypot(rise, fbRun);
      const stair = new THREE.Group();
      stair.position.set(sx0, gFoot + rise / 2, fbW / 2 + fbRun / 2);
      stair.rotation.x = slope;
      const st = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z), mat); m.castShadow = m.receiveShadow = true; stair.add(m); };
      st(fbW - 0.4, 0.22, flight, fbDeckMat, 0, 0, 0);
      [-1, 1].forEach(s2 => { st(0.12, 0.45, flight, fbSteel, s2 * (fbW - 0.4) / 2, 0, 0); st(0.08, 0.08, flight, fbSteel, s2 * (fbW - 0.4) / 2, 1.76, 0); });
      // the handrails' posts, plumb, about every 1.5 m from the stringer to the rail, and a mid rail
      const posts = Math.max(3, Math.round(flight / 2.4) + 1), postH = 1.76 / Math.cos(slope);
      [-1, 1].forEach(s2 => {
        st(0.06, 0.06, flight, fbSteel, s2 * (fbW - 0.4) / 2, 0.98, 0);
        for (let k = 0; k < posts; k++) {
          const z = -flight / 2 + 0.6 + k * (flight - 1.2) / (posts - 1);
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, postH, 0.08).rotateX(-slope).translate(s2 * (fbW - 0.4) / 2, 0.88, z), fbSteel);
          m.castShadow = m.receiveShadow = true;
          stair.add(m);
        }
      });
      const treads = Math.max(8, Math.round(rise / 0.28));
      for (let k = 0; k < treads; k++) st(fbW - 0.5, 0.06, 0.12, fbSteel, 0, 0.14, -flight / 2 + (k + 0.5) * flight / treads);
      tower.add(stair);
      // a prop under the middle of the flight, from the ground to the flight's underside
      const gMid = fbG(sx0, fbW / 2 + fbRun / 2), propTop = gFoot + rise / 2 - 0.15;
      fbBox(tower, 0.3, Math.max(0.1, propTop - gMid), 0.3, fbSteel, sx0, gMid + Math.max(0.1, propTop - gMid) / 2, fbW / 2 + fbRun / 2);
      footbridge.add(tower);
      // (the work spot: beside the east stair's foot, off the road and outside the stair's footprint)
      if (sx > 0) footbridge.userData.workSpot = fbWorld(sx0 + 3.2, fbW / 2 + fbRun + 1.5);
      // solid where the stair stands on the ground
      for (let k = 0; k <= 4; k++) {
        const w = fbWorld(sx0, k * (fbW / 2 + fbRun) / 4);
        fbObs.push({ x: w.x, z: w.z, r: 1.6 });
      }
    });
    // stage 3: the span (deck and edge girders)
    const span = new THREE.Group();
    span.name = 'span';
    fbBox(span, fbSpan, 0.3, fbW, fbDeckMat, 0, fbH, 0);
    [-1, 1].forEach(sz => fbBox(span, fbSpan, 0.35, 0.18, fbSteel, 0, fbH - 0.3, sz * fbW / 2));
    footbridge.add(span);
    // stage 4: the railings along both sides of the span
    const rails = new THREE.Group();
    rails.name = 'railings';
    [-1, 1].forEach(sz => {
      fbBox(rails, fbSpan, 0.12, 0.12, fbSteel, 0, fbH + 1.76, sz * fbW / 2);
      for (let x = -fbSpan / 2; x <= fbSpan / 2 + 0.01; x += fbSpan / 10) fbBox(rails, 0.1, 1.76, 0.1, fbSteel, x, fbH + 0.88, sz * fbW / 2);
    });
    footbridge.add(rails);
    footbridge.position.set(fbX, fbY, fbZ);
    footbridge.rotation.y = Math.atan2(-fbAcross.z, fbAcross.x);
    footbridge.userData.obstacles = fbObs;
    footbridge.userData.clearanceM = Math.round((fbH - fbGirderDrop - fbRoadTop) / 1.6 * 100) / 100;
    // the home world's steelwork: painted steel and timber treads, dirt low down and wear on the edges
    ltDress(footbridge, [[fbSteel, 'painted', 1.6, { top: 1.6, dirt: 0.45, wear: 0.7, wearColor: 0x8d8a84 }], [fbDeckMat, 'wood', 1.6, { top: 0.6, dirt: 0.5, wear: 0.3 }]]);
    ltJoinStages(footbridge);
    footbridge.visible = false;
    scene.add(footbridge);

    // 5. Restored Shoreline Boathouse (#6): 4 x 6 m with 3.5 m walls, astride the water's edge off the west
    // shore beyond the lighthouse (at x -62 the beach meets the water between z 7.6 and 8.8 and the bed
    // drops away past z 10): its landward end stands on the beach with a person door and a step down to
    // the sand; the rest stands on piles over the water, with the boat door at the lake end. Clear of the
    // airfield's made land, build site, crates and wingspan (js/assembly.js, all east of x -30), the
    // lighthouse's rock, West Road, the trailer row, the boat launch and every straight row his boats take
    // (all east of the town). Its four build stages are four groups: the piles, the deck, the walls, the
    // roof and doors (ltStage shows them in order).
    boathouse = new THREE.Group();
    const bhX = -62, bhZ = 11.6, bhY = 0.35;   // (z 6.8 to 16.4: the first 1.4 units on the beach)
    const bhMat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const bhPileMat = bhMat(0x451a03), bhDeckMat = floorMaterial('deckboards');
    // (each part's geometry is built where it stands, so the weathering knows what is low: ltDress)
    const bhPart = (g, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo.translate(x, y, z), mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    // stage 1: the piles, each from the floor down to the bed under it
    const bhPiles = new THREE.Group();
    bhPiles.name = 'piles';
    [-4.5, -1.5, 1.5, 4.5].forEach(pz => [-2.9, 2.9].forEach(px => {
      const len = Math.max(0.3, bhY - ltBed(bhX + px, bhZ + pz) + 0.3);
      bhPart(bhPiles, new THREE.CylinderGeometry(0.16, 0.16, len, 8), bhPileMat, px, -len / 2, pz);
    }));
    // stage 2: the deck: a walkway down each side of the boat slip and a landing across the landward end,
    // with a step down to the beach outside the person door
    const bhDeck = new THREE.Group();
    bhDeck.name = 'deck';
    [-1, 1].forEach(sx => bhPart(bhDeck, new THREE.BoxGeometry(1.4, 0.2, 9.6), bhDeckMat, sx * 2.5, -0.1, 0));
    bhPart(bhDeck, new THREE.BoxGeometry(3.6, 0.2, 2.2), bhDeckMat, 0, -0.1, -3.7);
    // (its tread halfway down from the floor, its underside on the sand)
    const bhSand = Math.min(ltBed(bhX, bhZ - 5.75), ltBed(bhX, bhZ - 4.85)) - bhY, bhStepH = Math.max(0.1, -bhSand / 2);
    bhPart(bhDeck, new THREE.BoxGeometry(1.8, bhStepH, 0.9), bhDeckMat, 0, bhSand + bhStepH / 2, -5.3);
    // stage 3: the walls
    const bhWalls = new THREE.Group();
    bhWalls.name = 'walls';
    const bhWallMat = bhMat(0xe2e8f0);
    [-1, 1].forEach(sx => bhPart(bhWalls, new THREE.BoxGeometry(0.2, 5.6, 9.6), bhWallMat, sx * 3.1, 2.8, 0));
    // the landward wall with the person door's opening (1.44 x 3.36 units: 0.9 x 2.1 m); the end walls stop
    // at the side walls' inner faces (x 3.0)
    [-1, 1].forEach(sx => bhPart(bhWalls, new THREE.BoxGeometry(2.28, 5.6, 0.2), bhWallMat, sx * 1.86, 2.8, -4.7));
    bhPart(bhWalls, new THREE.BoxGeometry(1.44, 2.24, 0.2), bhWallMat, 0, 3.36 + 1.12, -4.7);
    // the lake wall over the boat door's opening (4.2 x 3.8 units)
    [-1, 1].forEach(sx => bhPart(bhWalls, new THREE.BoxGeometry(0.9, 5.6, 0.2), bhWallMat, sx * 2.55, 2.8, 4.7));
    bhPart(bhWalls, new THREE.BoxGeometry(4.2, 1.8, 0.2), bhWallMat, 0, 3.8 + 0.9, 4.7);
    // stage 4: the roof and both doors
    const bhTop = new THREE.Group();
    bhTop.name = 'roof and doors';
    // (a hip roof over the walls with 0.3 m eaves: 7.36 x 10.56 units; flat faces, so each slope is lit as one)
    const bhRoofMat = bhMat(0x0f766e);
    const bhRoofGeo = new THREE.CylinderGeometry(0.01, 3.68 * Math.SQRT2, 2.4, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 5.28 / 3.68).toNonIndexed();
    bhRoofGeo.computeVertexNormals();
    { // the seams run down each slope: across it by distance along the eave, down it by distance up the slope
      // (worldScaleUVs would take these 33 degree slopes for flat roofs)
      const p = bhRoofGeo.attributes.position, n = bhRoofGeo.attributes.normal, uv = bhRoofGeo.attributes.uv, tile = 2.56;
      for (let i = 0; i < p.count; i++) {
        const side = Math.abs(n.getX(i)) >= Math.abs(n.getZ(i));
        uv.setXY(i, (side ? p.getZ(i) : p.getX(i)) / tile, p.getY(i) / Math.max(0.35, Math.sqrt(1 - n.getY(i) ** 2)) / tile);
      }
      bhRoofGeo.userData.worldUVs = tile;
    }
    bhPart(bhTop, bhRoofGeo, bhRoofMat, 0, 5.6 + 1.2, 0);
    const bhDoorMat = bhMat(0x1e3a5f);
    bhPart(bhTop, new THREE.BoxGeometry(4.2, 3.8, 0.1), bhDoorMat, 0, 1.9, 4.85);
    bhPart(bhTop, new THREE.BoxGeometry(1.44, 3.36, 0.08), bhDoorMat, 0, 1.68, -4.84);
    // the town kit's joinery (js/materials.js bldKit: shared, never freed here), each piece in its stage: corner
    // boards and two framed windows a side with the walls; fascia, door casings, handles and a dusk lamp with the roof
    if (!ltFast && typeof bldKit === 'function') {
      const K = bldKit();
      const face = (parent, x, y, z, ry = 0) => { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; f.scale.setScalar(1.6); parent.add(f); return f; };
      bldBase(face(bhWalls, 0, 0, 0), 4, 6, 3.5, { foundation: false });
      [-1, 1].forEach(sx => [-2.2, 2.2].forEach(z => bldWindow(face(bhWalls, sx * 3.21, 3.1, z, sx * Math.PI / 2), 0, 0, 0.9, 0.7)));
      bldEaves(face(bhTop, 0, 0, 0), 4, 6, 3.46, { overhang: 0.3, gutters: false });
      const landF = face(bhTop, 0, 0, -4.88, Math.PI);
      bldDoor(landF, 0, 0.9, 2.1, { step: false });
      bldLamp(landF, -0.75, 2.3);
      bldDoor(face(bhTop, 0, 0, 4.9), 0, 2.625, 2.375, { step: false });
    }
    boathouse.add(bhPiles, bhDeck, bhWalls, bhTop);
    // the home buildings' look: painted lap siding (150 mm boards) and a standing-seam steel roof (0.4 m seams),
    // tarred piles, plank decking, painted doors. Walls, roof and doors weather as the town's do (js/look.js
    // lookWeatherMaterial, through finishMaterial); the piles and the deck get theirs here, most at the water
    ltDress(boathouse, [
      [bhWallMat, 'siding', 1.92],
      [bhRoofMat, 'metalroof', 2.56],
      [bhPileMat, 'wood', 1.6, { top: 0.4, dirt: 0.9, wear: 0.2, dirtColor: 0x3d3a2e }],
      [bhDeckMat, 'wood', 1.6, { top: 0.4, dirt: 0.5, wear: 0.3 }],
      [bhDoorMat, 'paintedwood', 1.6]
    ]);
    ltJoinStages(boathouse);
    boathouse.position.set(bhX, bhY, bhZ);
    // solid over the walls and the step; the person door is reached from the beach outside it
    boathouse.userData.obstacle = typeof obstacleBox === 'function' ? obstacleBox(bhX, bhZ - 0.475, 3.4, 5.3, { building: 'boathouse' }) : { x: bhX, z: bhZ - 0.475, r: 6.3 };
    // he works from the first dry ground landward of the step: 0.1 over the water all round him (more than
    // openGroundAt's 0.08 margin)
    const bhWater = typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18;
    // (at x -61: still in front of the 1.8-wide step, and a cell inside the path grid's west edge, x -62)
    const bhWorkX = bhX + 1;
    const bhDry = z => [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].every(([dx, dz]) => getIslandGroundHeight(bhWorkX + dx, z + dz) >= bhWater + 0.1);
    let bhWorkZ = bhZ - 6.6;
    while (bhWorkZ > bhZ - 16 && !bhDry(bhWorkZ)) bhWorkZ -= 0.5;
    boathouse.userData.workSpot = { x: bhWorkX, z: bhWorkZ };
    // (trees off the beach in front of the person door and where he stands to work)
    boathouse.userData.treeClear = [{ x: bhX, z: bhZ - 5.6, r: 1.6 }, { x: bhWorkX, z: bhWorkZ, r: 1.6 }];
    boathouse.visible = false;
    scene.add(boathouse);

    // 6. Workshop Hall of Fame Pedestal (#8): a 1 m plinth with the trophy, on the Workshop's front apron
    // west of the person door (clear of the vehicle and hangar doors)
    hallPedestal = new THREE.Group();
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 1.6, 12),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 })
    );
    pedBase.position.y = 0.8;
    const pedTrophy = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
    );
    pedTrophy.position.y = 1.95;
    hallPedestal.add(pedBase, pedTrophy);
    hallPedestal.userData.trophy = pedTrophy;
    const hfS = typeof WORKSHOP_SITE !== 'undefined' ? WORKSHOP_SITE : { x: 53.5, z: -7.1, d: 15 };
    const hfX = hfS.x - 2.0, hfZ = hfS.z + hfS.d / 2 + 0.9;
    hallPedestal.position.set(hfX, typeof WORKSHOP_PAD_Y !== 'undefined' ? WORKSHOP_PAD_Y : getIslandGroundHeight(hfX, hfZ), hfZ);
    hallPedestal.userData.obstacle = { x: hfX, z: hfZ, r: 0.7 };
    hallPedestal.visible = false;
    scene.add(hallPedestal);

    // 7. House Porch Wreath (#9), Anniversary Banner (#9) & Porch Radio (#13)
    const hx = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.x : -10;
    const hz = typeof HOUSE !== 'undefined' && HOUSE ? HOUSE.z : -8;
    porchWreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.06, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 })
    );
    porchWreath.position.set(hx + 0.05, 2.25, hz + 3.05);
    porchWreath.userData.solidDoor = true;   // (part of the door: js/solid.js)
    scene.add(porchWreath);
    // (it hangs on the left leaf and slides away with it; in the middle of the doorway it stayed in the air when the door opened)
    if (typeof keloEveryFrame === 'function') keloEveryFrame(() => { if (porchWreath && HOUSE.doorLeaf) porchWreath.position.x = HOUSE.x + HOUSE.doorLeaf.position.x; });

    annivBanner = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.32, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 })
    );
    annivBanner.position.set(hx, 3.35, hz + 3.85);
    annivBanner.visible = false;
    scene.add(annivBanner);

    porchRadio = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.22, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    porchRadio.position.set(hx + 1.45, 0.86, hz + 3.35);
    scene.add(porchRadio);

    // 8. Heirloom Garden Tree (#12) & Spring Wildflowers (#45)
    heirloomTree = new THREE.Group();
    const hTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    hTrunk.position.y = 0.9;
    const hCrown = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.05, 1),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 })
    );
    hCrown.position.y = 2.2;
    heirloomTree.add(hTrunk, hCrown);
    heirloomTree.userData.crown = hCrown;
    heirloomTree.position.set(-15.5, 0, -2.5);
    scene.add(heirloomTree);

    wildflowerGroup = new THREE.Group();
    const wfGeo = new THREE.SphereGeometry(0.12, 6, 5);
    const wfCols = [0xf472b6, 0xfacc15, 0xa855f7, 0x38bdf8];
    for (let i = 0; i < 14; i++) {
      const fm = new THREE.Mesh(wfGeo, new THREE.MeshStandardMaterial({ color: wfCols[i % wfCols.length], roughness: 0.8 }));
      fm.position.set(-16 + (i % 7) * 4.5, 0.12, -1 + Math.floor(i / 7) * 4.5);
      wildflowerGroup.add(fm);
    }
    wildflowerGroup.visible = false;
    scene.add(wildflowerGroup);

    // 9. Winter Aurora Borealis Ribbon (#42) & Night Meteor Streak (#43)
    aurora = buildAuroraCurtains();
    aurora.visible = false;
    scene.add(aurora);

    meteor = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 4.5),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0, depthWrite: false })
    );
    meteor.visible = false;
    scene.add(meteor);

    // 10. The LA Walk of Fame star and film poster (#35, #36) are built into the LA world at their real
    // places (buildLaProps)
    // (his LA home is the Tower B penthouse, js/ladowntown.js: the old loft sign is gone)

    // One table of the landmarks for whatever builds them stage by stage (js/projects.js MEGA_BUILDS when
    // the branches meet): where each stands, its footprint (the path obstacles) and a dry spot outside
    // that footprint where Kelo-1 stands to work on it
    // The home world's surfaces on every landmark (js/materials.js finishMaterial: its textures, the normal
    // detail of js/surfacedetail.js, the CC0 sets and the weathered-wall shader of js/look.js), as on the
    // North Yard sheds and the town: stone and concrete, painted plaster, metal roofs, steel, timber
    if (!ltFast && typeof finishMaterial === 'function') {
      const fin = (m, key) => { if (m && m.material) finishMaterial(m.material, key); else if (m && m.isMaterial) finishMaterial(m, key); };
      fin(lhRock, 'stone'); fin(lhTower, 'plaster'); fin(lhBand, 'plaster'); fin(lhGallery, 'steel'); fin(lhCap, 'metalroof');
      fin(obsPlinth, 'stone'); fin(obsBase, 'plaster'); fin(obsDome, 'metalroof'); fin(obsDoor, 'painted');
      fin(pierDeck, 'wood'); fin(pierPostMat, 'wood');
      // (the footbridge and the boathouse are dressed where they are built: ltDress)
    }
    // The building detail the town's buildings have (js/materials.js bld kit: door casings with handles, wall
    // lamps that light at dusk, framed windows with sills, a canopy), in metres on a face scaled to 1.6 units
    // a metre; each detail belongs to the part of its stage, so it appears (and grows) with it
    if (!ltFast && typeof bldDoor === 'function') {
      const K = bldKit();
      const face = (parent, x, y, z, ry = 0) => { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; f.scale.setScalar(1.6); parent.add(f); return f; };
      // the lighthouse: a steel door at the foot of the tower facing the shore, its lamp and canopy; three small
      // windows up the stair; a 1.07 m railing round the gallery
      const lhR = y => 3.2 - (y + 11.2) / 22.4 * 1.2;    // the tower's radius at a height (tower-local)
      const lhDoorF = face(lhTower, 0, -11.2, lhR(-11.2) - 0.08, 0);
      bldBox(lhDoorF, 0.9, 2.1, 0.06, K.darkMetal, 0, 1.05, 0.0);
      bldDoor(lhDoorF, 0, 0.9, 2.1, { step: false });
      bldLamp(lhDoorF, 0.75, 2.35);
      bldBox(lhDoorF, 1.4, 0.06, 0.55, K.darkMetal, 0, 2.3, 0.28);
      [-4, 1.5, 6.5].forEach(y => bldWindow(face(lhTower, 0, y, lhR(y) - 0.04, 0), 0, 0, 0.45, 0.75, { sill: true }));
      const railMat = K.darkMetal;
      for (let a = 0; a < 16; a++) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.71, 6), railMat);
        post.position.set(Math.cos(a / 16 * Math.PI * 2) * 2.6, 0.15 + 0.86, Math.sin(a / 16 * Math.PI * 2) * 2.6); lhGallery.add(post);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.06, 6, 40), railMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.15 + 1.71; lhGallery.add(ring);
      // the observatory: a canopy and a lamp over its door
      const obsF = face(obsDoor, 0, -1.7, 0.06, 0);
      bldBox(obsF, 1.3, 0.06, 0.6, K.darkMetal, 0, 2.3, 0.3);
      bldLamp(obsF, 0.72, 2.1);
      bldDoor(obsF, 0, 0.94, 2.12, { step: false, doorDepth: 0 });
    }
    const ltSpot = (x, z) => ({ x, z, y: getIslandGroundHeight(x, z) });
    LT_LANDMARK_SITES.length = 0;
    LT_LANDMARK_SITES.push(
      { id: 'lighthouse', x: -50, z: 9.2, footprint: [lighthouse.userData.obstacle], workSpot: ltSpot(-50, 3.2) },
      { id: 'observatory', x: -28, z: -32, footprint: [observatory.userData.obstacle], workSpot: ltSpot(-28, -26.5) },
      { id: 'ferry_pier', x: 10.5, z: 7.95 + 8, footprint: [], workSpot: ltSpot(10.5, 7.9) },
      { id: 'foothill_bridge', x: footbridge.position.x, z: footbridge.position.z, footprint: footbridge.userData.obstacles,
        workSpot: ltSpot(footbridge.userData.workSpot.x, footbridge.userData.workSpot.z) },
      { id: 'boathouse_restore', x: boathouse.position.x, z: boathouse.position.z, footprint: [boathouse.userData.obstacle], workSpot: ltSpot(boathouse.userData.workSpot.x, boathouse.userData.workSpot.z) },
      { id: 'hall_of_fame', x: hallPedestal.position.x, z: hallPedestal.position.z, footprint: [hallPedestal.userData.obstacle], workSpot: ltSpot(hallPedestal.position.x - 1.5, hallPedestal.position.z) }
    );
    // (on 'fast' nothing here is drawn: the meshes are taken out of the scene and their geometry and
    // materials freed; the table above keeps only numbers)
    const shared = new Set(typeof bldKitMats !== 'undefined' && bldKitMats ? Object.values(bldKitMats) : []);
    if (ltFast) [lighthouse, observatory, ferryPier, footbridge, boathouse, hallPedestal, porchWreath, annivBanner, porchRadio, heirloomTree, wildflowerGroup, aurora, meteor].forEach(o => {
      if (!o) return;
      scene.remove(o);
      o.traverse(m => {
        if (m.geometry) m.geometry.dispose();
        // (their own materials; the town kit's shared ones and the cached textures stay)
        (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach(mt => { if (!shared.has(mt)) mt.dispose(); });
      });
    });
  }

  // LA props live in the LA world's own group (LA-local; disposed with it) at the real places: his star
  // set into the Walk of Fame outside Star Lane, his film's poster in a lightbox on the casting office
  function buildLaProps() {
    const W = typeof laWorld !== 'undefined' ? laWorld : null;
    if (!W || !W.group) { laPropsFor = null; laStar = laPoster = null; return; }
    if (laPropsFor !== W) { laPropsFor = W; laStar = laPoster = null; }
    const curb = typeof LA_CURB !== 'undefined' ? LA_CURB : 0.15;
    const shop = W.shops && W.shops.starLane;
    if (!laStar && shop && shop.g && typeof laShopToLocal === 'function') {
      // a 0.9 m five-point brass star in a pink terrazzo square, flush with the paving
      laStar = new THREE.Group();
      const sq = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.6 }));
      const shape = new THREE.Shape();
      for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.29 : 0.72; k ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const star = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.3 }));
      star.position.y = 0.006;
      laStar.add(sq, star);
      const at = laShopToLocal(shop, shop.door.x + 3.2, shop.door.z + 3.6);
      laStar.position.set(at.x, curb + 0.012, at.z);
      laStar.rotation.y = laShopYaw(shop, 0);
      laStar.visible = false;
      W.group.add(laStar);
      if (typeof laOnLayers === 'function') laOnLayers(laStar);   // (the LA camera draws only the LA layer)
    }
    const off = W.studio && W.studio.offices;
    if (!laPoster && off && off.g && typeof laShopToLocal === 'function') {
      // a one-sheet (69 x 102 cm) in a lit poster case on the casting office front, beside its door
      laPoster = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.9, 0.12), new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.5, roughness: 0.4 }));
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.63), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.35 }));
      sheet.position.z = 0.065;
      laPoster.add(frame, sheet);
      const at = laShopToLocal(off, 3.4, 0.24);   // (proud of the 0.3 wall, clear of the door sconce)
      laPoster.position.set(at.x, 0.1 + 1.6, at.z);
      laPoster.rotation.y = laShopYaw(off, 0);
      laPoster.visible = false;
      W.group.add(laPoster);
      if (typeof laOnLayers === 'function') laOnLayers(laPoster);
    }
  }

  keloEveryFrame((now) => {
    ensureBuilt();
    if (!lighthouse || ltFast) return;
    const inLA = typeof laTrip !== 'undefined' && laTrip.inLA;
    const api = globalThis.keloLongTermApi;
    // the shared in-memory copy (the Life panel's own), never a localStorage read per frame
    const lt = api ? api.liveLongTerm(window.localStorage) : null;
    const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
    const year = typeof worldNow === 'function' ? (worldNow().year || 1) : 1;

    // (each shows the stages built so far; the lighthouse's beam only once it is complete)
    const lhFrac = ltStage(lighthouse, 'lighthouse', lt, inLA);
    if (lhBeam) {
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      lhBeam.visible = lhFrac >= 1 && dark > 0.2;
      if (lhBeam.visible) lhBeam.rotation.y = now * 0.0009;
    }
    const obsFrac = ltStage(observatory, 'observatory', lt, inLA);
    ltStage(ferryPier, 'ferry_pier', lt, inLA);
    const fbFrac = ltStage(footbridge, 'foothill_bridge', lt, inLA);
    const bhFrac = ltStage(boathouse, 'boathouse_restore', lt, inLA);
    // (solid from the first stage: the site is fenced off while it is built)
    if (lhFrac > 0) ltObstacle(lighthouse);
    if (obsFrac > 0) ltObstacle(observatory);
    if (bhFrac > 0) ltObstacle(boathouse);
    if (fbFrac > 0) ltObstacle(footbridge);

    if (hallPedestal) {
      hallPedestal.visible = !inLA && Boolean(lt && (lt.masterworks > 0 || (typeof keloLifeTally === 'function' && keloLifeTally().crafts > 0)));
      if (hallPedestal.visible) ltObstacle(hallPedestal);
      if (hallPedestal.visible && hallPedestal.userData.trophy) hallPedestal.userData.trophy.rotation.y = now * 0.0012;
    }

    if (porchWreath) {
      porchWreath.visible = !inLA;
      porchWreath.material.color.setHex(LT_WREATH_COLOURS[season] || 0x16a34a);
    }

    if (annivBanner) annivBanner.visible = !inLA && year >= 2;
    if (porchRadio) porchRadio.visible = !inLA;
    if (wildflowerGroup) wildflowerGroup.visible = !inLA && season === 'Spring';

    if (heirloomTree) {
      heirloomTree.visible = !inLA;
      const sc = lt ? Math.min(1.8, 0.85 + (lt.soilRichness || 1) * 0.15) : 1;
      heirloomTree.scale.setScalar(sc);
      heirloomTree.userData.crown.material.color.setHex(
        season === 'Spring' ? 0xf9a8d4 : season === 'Autumn' ? 0xf97316 : season === 'Winter' ? 0xcbd5e1 : 0x22c55e
      );
    }

    // (LA thrown away: its star and poster went with it, and so does the note of that world)
    if (inLA || (laPropsFor && typeof laWorld !== 'undefined' && !laWorld)) buildLaProps();
    if (laStar) laStar.visible = Boolean(inLA && lt && lt.laGigs > 0);
    if (laPoster) laPoster.visible = Boolean(inLA && lt && lt.laFilms && lt.laFilms.length > 0);

    const t = now * 0.001;
    const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
    const reduced = Boolean(window.keloReducedMotion);

    if (aurora) {
      // (one winter night in three; rain clouds hide them, the thin cloud of winter's light flakes hardly)
      const clear = Math.max(0, Math.min(1, 2.2 - 3.2 * (typeof SKY_STATE !== 'undefined' && SKY_STATE.overcast || 0)));
      const showAurora = !inLA && !reduced && season === 'Winter' && dark > 0.55 && auroraNight(), u = aurora.material.uniforms;
      u.glow.value += ((showAurora ? clear * (0.8 + 0.2 * Math.sin(t * 0.21)) : 0) - u.glow.value) * 0.01;
      aurora.visible = u.glow.value > 0.02;
      if (aurora.visible) {
        u.time.value = t % 3600;
        if (api && lt && !lt.fieldGuide.aurora) {
          api.recordFieldSighting(lt, 'aurora');
          api.saveLongTerm(lt, window.localStorage);
        }
      }
    }

    if (meteor && !reduced) {
      if (dark > 0.5 && now > meteorNextAt) {
        meteorNextAt = now + 22000 + Math.random() * 25000;
        meteorStartAt = now;
        meteor.position.set(-45 + Math.random() * 90, 48, -60 - Math.random() * 35);
        meteor.rotation.set(-0.35, 0.4, 0.25);
        meteor.visible = true;
        // (the field guide's Perseid streak: a meteor he saw on a summer night)
        if (season === 'Summer' && !inLA && api && lt && !lt.fieldGuide.meteor) {
          api.recordFieldSighting(lt, 'meteor');
          api.saveLongTerm(lt, window.localStorage);
        }
      }
      if (meteor.visible) {
        const u = (now - meteorStartAt) / 1100;
        if (u >= 1) {
          meteor.visible = false;
        } else {
          meteor.position.x += 0.65;
          meteor.position.y -= 0.28;
          meteor.material.opacity = Math.sin(u * Math.PI) * 0.85;
        }
      }
    }
  });
})();
