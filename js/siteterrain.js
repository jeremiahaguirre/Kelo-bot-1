// Kelo-bot-1 — js/siteterrain.js
// Map 2026: the natural ground of the whole home map, from SITE (js/sitedata.js). Loaded before
// js/scene.js, whose getAnalyticalGroundHeight builds on it (his digs, hills, the runway field, the
// Workshop's pad and the rest are added on top there, in groundAboveNatural).
//   - The town, the Workshop campus and the north yard stand on the same nearly flat ground as before.
//   - The valley floor rolls gently; foothills rise toward the west and north at about 1:7 (never steeper
//     than 1:6 inside the valley) and only turn into mountains past the map's edges.
//   - North of the north yard the runway field runs up a low gap in the foothills (hills capped low
//     either side of it as far as its approach), the mountains closing in again beyond.
//   - Site pads (the plants, the balloon field, the quarry yard, the helipad) are levelled, blending
//     back into the slope over gentle banks.
//   - South of the shore the lake bed drops away as it always did.

// The same for shaders: the shore at world x (an expression in GLSL; north of z 4 no point is asked)
function siteShoreGlsl(x, z) {
      const P = SITE.southShore.line, f = v => (v < 0 ? `( ${v.toFixed(3)} )` : v.toFixed(3));
      const sum = P.slice(1).map((p, i) => `${f(p[1] - P[i][1])} * clamp( ( ${x} - ${f(P[i][0])} ) / ${f(p[0] - P[i][0])}, 0.0, 1.0 )`).join(' + ');
      return `( ${z ? `${z} < 4.0 ? ${f(SITE.lake.shoreZ)} : ` : ''}${f(SITE.lake.shoreZ)} + ${sum} )`;
    }

// The land pushed out into the lake has its beach by the real distance to the water, not by z: on its slanting
// sides a rule by z fell between the ground's half-unit rows and drew teeth. 0 to 1: how much a spot is its beach; `from`
// to `to` are units past the level ground's edge (the water starts 1.35 past it), the line between a little uneven.
function siteNewBeach(x, z, from, to) {
      const S = SITE.southShore, L = typeof KELO_ADDED_LAND !== 'undefined' && KELO_ADDED_LAND.find(l => l.id === 'south-shore');
      if (!L || x < S.west || x > S.east || z < S.minZ || z > S.maxZ + 6) return 0;
      const join = siteSmooth((x - S.west) / 3) * (1 - siteSmooth((x - S.east + 3) / 3)) * siteSmooth((z - S.minZ) / 2);
      return join * siteSmooth((L.shoreDist(x, z) + 0.45 * Math.sin(x * 0.9 + z * 0.35) + 0.25 * Math.sin(z * 1.3 - x * 0.5) - from) / (to - from));
    }
// How well snow lies at a spot by the lake: 1 on the land, 0 on the wet beach and in the water
function siteSnowHolds(x, z) {
      if (z >= siteShoreZ(x) + 0.3) return 0;
      // (toward the shore's bare gravel it thins out in patches over a unit and a half: full snow up to its edge was a hard dark line there)
      const d = typeof shoreGroundEdge === 'function' ? shoreGroundEdge(x, z) : Infinity, k = d > 4 ? 1 : siteSmooth((d + 0.7 * Math.sin(x * 1.3 + z * 0.6) * Math.sin(z * 1.1 - x * 0.5) - 0.4) / 1.4);
      return k * (1 - siteNewBeach(x, z, -0.9, 1.1));
    }

// How much the broad valley roll applies: none in and close round the town, the campus and the north
// yard (their buildings and every spot in them keep the ground they always had), full 40 units out
function siteRollWeight(x, z) {
      // (46 units from each: all of it, without a square root)
      const far = b => x <= b.minX - 46 || x >= b.maxX + 46 || z <= b.minZ - 46 || z >= b.maxZ + 46;
      if (far(SITE.town) && far(SITE.campus) && far(SITE.northYard)) return 1;
      const boxDist = b => Math.hypot(Math.max(0, b.minX - x, x - b.maxX), Math.max(0, b.minZ - z, z - b.maxZ));
      const d = Math.min(boxDist(SITE.town), boxDist(SITE.campus), boxDist(SITE.northYard));
      return siteSmooth((d - 6) / 40);
    }

// Height of a foothill zone `d` units in from its foot: 1:7 foothills, then mountains
function siteHillRise(d) {
      const T = SITE.terrain;
      if (d <= 0) return 0;
      // (a soft start so the foot of the slope doesn't show as a crease)
      const soft = d < 12 ? d * d / 24 : d - 6;
      if (d <= T.footDepth) return soft * T.footGrade;
      return (T.footDepth - 6) * T.footGrade + Math.min(70, Math.pow(d - T.footDepth, 1.18) * T.mountainK);
    }

// Behind the east meadow, where his farm goes, the north foothills start a little further back: `dN` units in from their foot, there. The farm's
// north quarter lay 13 u deep in the hillside, 44,000 m3 of earth to cut that went nowhere (BUG-286); 300 units in the hills are as they were
function siteMeadowFoot(x, dN) {
      const M = SITE.terrain.meadowFoot, k = dN > 0 && dN < M.over ? siteSmooth((x - M.minX) / M.ease) * (1 - siteSmooth((x - M.maxX) / M.ease)) * M.back : 0;
      return k ? Math.max(0, dN - k) * M.over / (M.over - k) : dN;
    }

// The ground before anything is built or dug: valley floor, foothills, mountains and the lake bed
function siteNaturalHeight(x, z) {
      const T = SITE.terrain, L = SITE.lake, R = SITE.runway;
      // the small swell the town has always had
      let h = Math.sin(x * 0.11) * Math.cos(z * 0.11) * 0.32;
      // the valley's broad roll (fading out toward the shore so the beach is where it was)
      const shoreK = siteSmooth((L.shoreZ - 4 - z) / 30);
      h += T.roll * siteRollWeight(x, z) * shoreK * (1.4 + Math.sin(x * 0.019 + 1.1) * Math.cos(z * 0.015 - 0.4) + 0.35 * Math.sin(x * 0.051 - z * 0.037));   // (1.4: the open meadows stay above the town's level)
      // Foothills: west, north and east. North of the north yard the runway's gap keeps them low
      // (hills capped at about 4 m within 170 units of its centre line, easing to full height by 420)
      const dW = T.westFoot - x, dN = T.northFoot - z, dE = x - T.eastFoot;
      let hN = siteHillRise(siteMeadowFoot(x, dN));
      const approachEnd = R.maxZ - R.metres.length * SITE.unitsPerMetre - R.approach;
      const gapAcross = siteSmooth((Math.abs(x - R.centerX) - 170) / 250);
      const gapAlong = siteSmooth((approachEnd - z) / 120);   // past the approach the mountains close in
      const gapK = Math.max(gapAcross, gapAlong);
      if (hN > 6.5) hN = 6.5 + (hN - 6.5) * gapK;
      const rise = Math.max(siteHillRise(dW), hN, siteHillRise(dE));
      // (the corner where two ranges meet takes a little of both, so it reads as one hillside)
      const both = Math.min(siteHillRise(dW), hN) * 0.25;
      // ridges and gullies on the hills, growing with height
      const ridges = rise + both === 0 ? 0 : (Math.sin(x * 0.045 + 0.6) * Math.cos(z * 0.04) * 0.6 + Math.abs(Math.sin(x * 0.11 + z * 0.07)) * 0.4 - 0.2)
        * Math.min(1, (rise + both) / 14) * 4.5;
      h += rise + both + ridges;
      // single hills (SITE.terrain.hills)
      for (const H of T.hills || []) { const d = Math.hypot(x - H.x, z - H.z) / H.r; if (d < 1) h += H.h * (1 - d * d) * (1 - d * d); }
      // Levelled pads, and the quarry's cut (js/quarry.js) once he has opened it
      h = sitePadHeight(x, z, h);
      if (typeof quarryCutAt === 'function') h -= quarryCutAt(x, z, h);
      if (typeof railCutAt === 'function') h -= railCutAt(x, z, h);   // (the railway's cutting: only with the LA expansion, js/railway.js)
      // The lake: a gentle beach, then the bed drops away a few steps out (water at -0.18)
      if (z > L.shoreZ) {
        h -= (z - L.shoreZ) * 0.12;
        if (z > L.bedZ) h -= Math.min(5.5, (z - L.bedZ) * 0.75);
        return h;
      }
      // (the promenade by the cafe and NetNode is a bank 13 cm over the lake: the paving lay a little under the water's level, and the lake over it, BUG-691)
      if (x < -5 && x > -27 && z > 4.5 && z < 8.5) return Math.max(Math.max(-0.25, h), -0.1 - 0.16 * Math.max(0, 5.9 - z) - 0.5 * Math.max(0, z - 7.35));
      return Math.max(-0.25, h);
    }

// The site pads (SITE.pads): flat inside, blending back to the slope over each pad's bank
function sitePadHeight(x, z, base) {
      let h = base;
      for (const p of SITE.pads) {
        const dx = Math.max(0, p.minX - x, x - p.maxX), dz = Math.max(0, p.minZ - z, z - p.maxZ);
        if (dx > p.blend || dz > p.blend) continue;
        const k = siteSmooth(Math.hypot(dx, dz) / p.blend);
        h = p.y + (h - p.y) * k;
      }
      return h;
    }

// The colour of the open land (the terrain material reads it to choose grass, forest floor, rock,
// sand or snow): meadow on the valley floor, darker forest ground in the forests and on the hills,
// rock on the mountains and the quarry's faces, snow on the high peaks, sand at the shore
const siteMeadow = new THREE.Color(0x5d7d33), siteMeadowDeep = new THREE.Color(0x46662a), siteDryGrass = new THREE.Color(0x87884a), siteForest = new THREE.Color(0x3d5a28), siteLitter = new THREE.Color(0x5a4a30),
  siteRock = new THREE.Color(0x77736a), siteMown = new THREE.Color(0x6a8a3a), siteQuarryRock = new THREE.Color(0x8a8378), siteBeachSand = new THREE.Color(0xd2c09a);
function siteLandColour(c, x, y, z) {
      if (y > 115) return c.setHex(0xeef1f5).lerp(siteRock, Math.max(0, 1 - (y - 115) / 25) * 0.5);   // (snow only on the high peaks)
      if (z > siteShoreZ(x) + 0.7 && y < 0.3) return c.setHex(0xd2c09a);
      // (the same wobble and dry patches as the island's own mesh, js/scene.js, so the meshes meet unseen)
      const wobble = Math.sin(x * 0.9) * Math.cos(z * 0.7) * 0.5 + Math.sin(x * 0.23 + z * 0.31) * 0.5;
      const dry = Math.max(0, Math.sin(x * 0.13 - z * 0.21) * Math.cos(z * 0.09 + x * 0.05));
      c.copy(siteMeadow).lerp(siteMeadowDeep, Math.max(0, wobble)).lerp(siteDryGrass, dry * 0.55);
      // wildflower patches and lusher clover on the open meadow (js/meadowlife.js)
      if (y < 8 && typeof meadowGroundColour === 'function') meadowGroundColour(c, x, z);
      const inForest = SITE.forests.some(f => siteInBox(f, x, z, -4));
      if (inForest || y > 6) c.lerp(inForest ? siteLitter : siteForest, inForest ? 0.9 : Math.min(0.8, (y - 6) / 14));
      if (y > 30) c.lerp(siteRock, Math.min(1, (y - 30) / 30));
      // the quarry's ground is bare rock and crushed stone
      if (siteInBox(SITE.quarry, x, z, -2)) c.lerp(siteQuarryRock, 0.95); // (less, and the green left in it made it grass)
      // the runway field is kept mown, a shade lighter than the meadows round it
      if (z < SITE.runway.maxZ && typeof onRunwayField === 'function' && onRunwayField(x, z, -2)) c.lerp(siteMown, 0.55);
      const beach = siteNewBeach(x, z, -3.4, -1.0);
      if (beach > 0) c.lerp(siteBeachSand, beach);
      if (typeof keloRoadColour === 'function' && y < 40) keloRoadColour(c, x, z);
      return c;
    }

// Where the hills begin going north at x (code that asks "is this the mountain?" compares z with it):
// the north foothills' foot, or everywhere in the west foothills
function valleyFootZ(x) {
      return x < SITE.terrain.westFoot ? Infinity : SITE.terrain.northFoot;
    }

// A drifting cloud that leaves the sky over the valley comes back in on the other side
function siteWrapCloud(c) {
      const V = SITE.valley, x0 = V.minX - 60, x1 = V.maxX + 60, z0 = V.minZ, z1 = V.maxZ + 60, p = c.position;
      if (p.x > x1) p.x = x0; else if (p.x < x0) p.x = x1;
      if (p.z > z1) p.z = z0; else if (p.z < z0) p.z = z1;
    }

// --- Broadleaf clumps on the open meadows ---------------------------------------------------------
// Seeded clumps of 3-8 broadleaf trees (and a few loners) across the valley floor and the lower
// foothills, never on his roads, the works sites, the runway field, the rail corridor, the farm sites
// (the farm clears its own land), the forests (firs there) or the island's own ground (its trees are
// the choppable ones, js/scene.js). Instanced: one crown mesh and one trunk mesh, swaying on the GPU.
function siteMeadowTreeSpots() {
      const rng = typeof makeRng === 'function' ? makeRng('kelo1-meadow-trees-2026') : Math.random, V = SITE.valley, spots = [];
      const ok = (x, z) => !islandContains(x, z, -6) && !inRectXZ(NORTH_PATCH, x, z, -4) && !siteInBox(SITE.northYard, x, z, 10)
        && !onRunwayReserve(x, z, 12) && !(Math.abs(x - SITE.runway.centerX) < 160 && z < SITE.runway.maxZ)
        && !onReservedSite(x, z, 8) && !onRailCorridor(x, z, 6) && !SITE.farmSites.some(f => siteInBox(f, x, z, 6))
        && !SITE.forests.some(f => siteInBox(f, x, z)) && !(typeof keloRoadAtLaOff === 'function' && keloRoadAtLaOff(x, z, 4))
        && z < SITE.lake.shoreZ - 4;
      const cap = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'high' ? 320 : graphicsLevel === 'fast' ? 140 : 220;   // (by the chosen graphics level)
      for (let c = 0; c < 70 && spots.length < cap; c++) {
        const cx = V.minX + 40 + rng() * (V.maxX - V.minX - 80), cz = -700 + rng() * 690, n = rng() < 0.2 ? 1 : 3 + Math.floor(rng() * 6);
        for (let k = 0; k < n; k++) {
          const x = cx + (rng() - 0.5) * 26, z = cz + (rng() - 0.5) * 18;
          if (!ok(x, z)) continue;
          const y = getAnalyticalGroundHeight(x, z);
          if (y < 0.1 || y > 26 || Math.abs(getAnalyticalGroundHeight(x + 2, z) - y) > 1.2) continue;
          spots.push([x, y - 0.1, z, 1.4 + rng() * 1.3, rng() * 6.28, rng(), Math.floor(rng() * 3)]);
        }
      }
      return spots;
    }
function buildMeadowTrees3D() {
      if (typeof naturalTreeMaterials !== 'function' || typeof roughen !== 'function' || typeof joinGeometries !== 'function') return null;
      // (laid out round the roads as they are with LA off; a tree whose crown reaches an LA-only road or its verge
      // goes last, and the meshes' count leaves it out while LA is on: siteMeadowTreesLaSync)
      const { spots, keep } = siteMeadowTreeLayout();
      if (!spots.length) return null;
      const M = naturalTreeMaterials();
      const lumps = [[0, 4.6, 0, 1.9], [1.1, 4.0, 0.4, 1.4], [-1.0, 4.1, -0.3, 1.5], [0.2, 5.4, -0.6, 1.3], [-0.4, 3.6, 0.9, 1.2]].map(([x, y, z, r], i) => {
        const g = roughen(new THREE.IcosahedronGeometry(r, 0), 0.12, i * 5 + 3);   // (20 faces a lump: about 100 a crown, so 300 trees stay cheap)
        g.translate(x, y, z);
        return g;
      });
      let crown = joinGeometries(lumps);
      if (typeof markSway === 'function') crown = markSway(crown, -3, 3.7, 0.45);
      const trunk = new THREE.CylinderGeometry(0.14, 0.26, 3.6, 6);
      trunk.translate(0, 1.8, 0);
      const crowns = new THREE.InstancedMesh(crown, M.leaves[1], spots.length), trunks = new THREE.InstancedMesh(trunk, M.bark, spots.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
      spots.forEach(([x, y, z, k, turn, shade], i) => {
        q.setFromAxisAngle(up, turn);
        m.compose(p.set(x, y, z), q, s.set(k, k * (0.85 + shade * 0.35), k));
        crowns.setMatrixAt(i, m); trunks.setMatrixAt(i, m);
        c.setRGB(0.8 + shade * 0.35, 0.88 + shade * 0.22, 0.78 + shade * 0.2);
        crowns.setColorAt(i, c);
      });
      crowns.castShadow = trunks.castShadow = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'high';   // (shadows from the meadow trees on High only: the shadow pass covers the valley)
      crowns.receiveShadow = trunks.receiveShadow = true;
      crowns.userData.castLocked = trunks.userData.castLocked = true;
      crowns.name = 'meadowTrees';
      scene.add(crowns, trunks);
      (window.KELO_ROWS = window.KELO_ROWS || []).push([crowns, trunks]);   // (js/followcam.js)
      siteMeadowTrees = { crowns, trunks, n: spots.length, keep: keep.length, la: null };
      siteMeadowTreesLaSync(typeof laExpansionOn === 'function' && laExpansionOn());
      return crowns;
    }
// The meadow trees in drawing order: those that stay while LA is on first (keep: how many)
function siteMeadowTreeLayout() {
      const laAt = sp => Boolean(typeof laOnlyGroundAt === 'function' && laOnlyGroundAt(sp[0], sp[2], SITE_TREE_CROWN_R * sp[3]));
      const all = siteMeadowTreeSpots(), keep = all.filter(sp => !laAt(sp));
      return { spots: keep.concat(all.filter(laAt)), keep };
    }
// The crown's reach from the trunk per unit of a tree's size (the drawn crown's lumps reach 2.6 units at size 1;
// the Blender far broadleaf that replaces it is narrower)
const SITE_TREE_CROWN_R = 2.6;
let siteMeadowTrees = null;
// The LA expansion on or off (js/railbridge.js railBridgeSync): no meadow tree on or over an LA-only road while it is on
function siteMeadowTreesLaSync(on) {
      const T = siteMeadowTrees;
      on = Boolean(on);
      if (!T || T.la === on) return;
      T.la = on;
      [T.crowns, T.trunks].forEach(m => { m.count = on ? T.keep : T.n; perfInstanceBounds(m); });
    }
