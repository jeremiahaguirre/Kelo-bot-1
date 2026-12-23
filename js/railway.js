// Kelo-bot-1 — js/railway.js
// Map 2026: the railway to LA exists ONLY while the LA expansion is on (state.unlockedFeatures.laExpansion,
// set by the store when it is unlocked). Off (the default): no rails, no stations, no tunnel portal (the
// hill is a plain hillside), no crossings, and nothing mentions them; the corridor stays reserved land that
// Kelo-1 never builds, plants, digs or parks on (offLimits, js/landscape.js), so turning it on always fits.
// On: the line along SITE.railCorridor (ballast, sleepers, rails), a cutting and a portal into the hill
// east of the runway's approach, the north platform beside the north yard, the LA stop beside the campus
// a level crossing where it crosses the East Road and the road bridge north of the north platform
// (js/railbridge.js; it replaced Helipad Lane's level crossing). Off again: all removed, the ground
// as it was, the save untouched.

function laExpansionOn() {
      return Boolean(typeof state !== 'undefined' && state.unlockedFeatures && state.unlockedFeatures.laExpansion);
    }

// The track's level along the corridor: the valley floor smoothed out (a railway climbs gently), level
// for the last stretch into the tunnel
const RAIL_GAUGE = 1.435 * SITE.unitsPerMetre;
const RAIL_TOP = 0.325;                         // the rail top above the profile's y (rails 0.17 tall, centred 0.24 up)
const RAIL_PLATFORM_H = 1.1 * SITE.unitsPerMetre; // platform top above the rail top: 1.1 m, level boarding
let railProfile = null;
function railBuildProfile() {
      const R = SITE.railCorridor, pts = [];
      for (let i = 1; i < R.pts.length; i++) {
        const [ax, az] = R.pts[i - 1], [bx, bz] = R.pts[i], len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 2);
        for (let k = (i === 1 ? 0 : 1); k <= n; k++) pts.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n });
      }
      let s = 0;
      pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; p.g = siteNaturalHeightNoRail(p.x, p.z); });
      // a wide moving average, then never below the ground's low points by much (no deep cuts in the valley)
      const W = 40;
      pts.forEach((p, i) => { let a = 0, n = 0; for (let j = i; j >= 0 && p.s - pts[j].s < W; j--) { a += pts[j].g; n++; } for (let j = i + 1; j < pts.length && pts[j].s - p.s < W; j++) { a += pts[j].g; n++; } p.y = Math.max(0.3, a / n) + 0.6; });
      // the last 120 units run level into the portal
      const end = pts[pts.length - 1].s, level = (pts.find(p => p.s >= end - 120) || pts[0]).y;
      pts.forEach(p => { if (p.s >= end - 120) p.y = level; });
      railProfile = pts;
      return pts;
    }
// (the ground without the cutting, for the profile)
function siteNaturalHeightNoRail(x, z) { railCutOff = true; try { return siteNaturalHeight(x, z); } finally { railCutOff = false; } }
let railCutOff = false;
const railCutFrom = { of: null, k: 0, down: true };   // (where the cutting's part of the line begins)
// The cutting in front of the portal (only while the expansion is on): the ground along the line is cut
// down to the track's bed with 1:1.5 side slopes
function railCutAt(x, z, h) {
      if (railCutOff || !laExpansionOn() || !railProfile) return 0;
      const P = SITE.railCorridor.portal;
      if (z > P.z + 260 || Math.abs(x - P.x) > 80) return 0;
      // (the nearest of the line's points, looked for outward from the one that is level with it: 1 to 20 of them, not all 150.
      // Asked for every blade of grass here, and for all the ground there when he comes home from LA)
      const L = railProfile, n = L.length;
      if (railCutFrom.of !== L) { let k = n; while (k > 0 && L[k - 1].z < P.z + 270) k--; let down = true; for (let i = k + 1; i < n; i++) if (L[i].z > L[i - 1].z) down = false; Object.assign(railCutFrom, { of: L, k, down }); }
      const k = railCutFrom.k, down = railCutFrom.down;
      let lo = k, hi = n;   // (the line runs down in z to the portal: the first point below z)
      if (down) while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].z > z) lo = m + 1; else hi = m; } else lo = n;
      let best = null, bd = Infinity, bi = -1;
      const look = i => { const p = L[i], d = Math.hypot(x - p.x, z - p.z); if (d < bd || (d === bd && i > bi)) { bd = d; best = p; bi = i; } };
      for (let i = lo; i < n && L[i].z - z > -bd - 1e-9; i++) look(i);
      for (let i = lo - 1; i >= k && (!down || L[i].z - z < bd + 1e-9); i--) look(i);
      if (!best) return 0;
      const bed = best.y - 0.5, half = 5;
      const allowed = bd <= half ? bed : bed + (bd - half) / 1.5;
      return Math.max(0, h - allowed);
    }

// --- Over the line on foot (BUG-298) ---
// The ballast is a low bank with sloped shoulders, and it is his floor there: he steps up, over the sleepers and the rails, and down.
// (Drawn as a box with upright sides it hung a hand over the ground, he walked under it, and as a solid thing it shut the way for good.)
const RAIL_BED = { half: 2.1 * SITE.unitsPerMetre, shoulder: 1.3, deep: 0.5, bank: 1.4, sleepers: 0.1 };
// How deep the ballast goes down at p: to the ground; where that is more than a bank he can walk over, the bed alone as before
function railBedDepth(p, dir = 0) {
      const o = RAIL_BED.half + RAIL_BED.shoulder, sx = Math.sin(dir), sz = Math.cos(dir);
      const g = Math.min(getAnalyticalGroundHeight(p.x, p.z), getAnalyticalGroundHeight(p.x + sx * o, p.z + sz * o), getAnalyticalGroundHeight(p.x - sx * o, p.z - sz * o));
      const d = p.y - g + 0.05;
      return d <= RAIL_BED.bank ? Math.max(RAIL_BED.deep, d) : RAIL_BED.deep;
    }
// The top of that bank at (x, z), or null off it (js/scene.js keloFloorAt)
function railFloorAt(x, z) {
      if (!railShown || !railProfile || x < 100 || x > 190) return null;
      const L = railProfile, n = L.length, B = RAIL_BED;
      if (z > L[0].z + B.shoulder || z < L[n - 1].z) return null;
      let lo = 0, hi = n - 1;   // (the line runs down in z: between which two of its points)
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m].z >= z) lo = m; else hi = m; }
      const a = L[lo], b = L[hi], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1, f = Math.max(0, Math.min(1, (a.z - z) / (a.z - b.z || 1)));
      const off = Math.abs((x - a.x) * dz - (z - a.z) * dx) / len;
      if (off > B.half + B.shoulder || !a.bank || !b.bank) return null;
      const out = Math.max(0, off - B.half, z - L[0].z), y = a.y + (b.y - a.y) * f, deep = a.bank + (b.bank - a.bank) * f;
      return y - deep * out / B.shoulder + B.sleepers * Math.max(0, Math.min(1, (2.5 - off) / 0.4)) * (out ? 0 : 1);
    }

let railGroup = null, railShown = false, railLightMats = [], railTradeObstacle = null, railPlatformObstacles = [], railCrossings = [];

// --- For the LA expansion's train (branch agent/la): the home station, the line and the Trade Counter ---
// Conventions: rotY is a heading as Math.atan2(dx, dz) (forward = (sin rotY, 0, cos rotY)); doorSide +1
// means the platform is on the right of a train travelling toward the portal (-1: on its left).
// Valley Station (SITE.railCorridor.laStop, beside the campus) is the LA line's home stop; North Yard
// Station is a second platform on the same line that the train passes. All null while the expansion is off.
function railTrackY(z) {
      if (!railProfile) railBuildProfile();
      return railProfile.reduce((b, p) => (Math.abs(p.z - z) < Math.abs(b.z - z) ? p : b), railProfile[0]).y;
    }
// Valley Station's stairs from East Road up to the platform's south end (they replace a 1:5.8 ramp, much
// steeper than the 1:12 a ramp may be): equal rises of at most 0.19 m and 0.28 m treads, the rise worked out
// from the platform's height over the ground at their foot. Steps descend south (+z) from z0, the platform end.
const RAIL_STAIR_TREAD = 0.28 * SITE.unitsPerMetre, RAIL_STAIR_MAX_RISE = 0.19 * SITE.unitsPerMetre;
function railHomeStairs(platformX, platformY, z0) {
      let n = 2, g = 0, rise = 0;
      for (let k = 0; k < 4; k++) {   // (the foot moves as steps are added: settle the count on its ground)
        g = getAnalyticalGroundHeight(platformX, z0 + (n - 1) * RAIL_STAIR_TREAD);
        n = Math.max(2, Math.ceil((platformY - g) / RAIL_STAIR_MAX_RISE));
      }
      rise = (platformY - g) / n;
      const run = (n - 1) * RAIL_STAIR_TREAD, points = [];
      // his walk up: onto the bottom step, every step's tread, then the platform
      for (let k = n - 1; k >= 1; k--) points.push({ x: platformX, z: z0 + (k - 0.5) * RAIL_STAIR_TREAD, y: platformY - k * rise });
      return { n, rise, tread: RAIL_STAIR_TREAD, g, run, points };
    }
// Where a line south from (x, z) meets East Road, `inside` units in from its north edge (his walk from the stairs
// ends 1 unit in; the footway stops at the edge)
function railHomeRoadEdge(x, z, inside = 1.0) {
      const E = SITE.roads.find(r => r.id === 'east_road');
      let k = z;
      while (k < z + 40 && sitePolylineDistance(E.pts, x, k) > E.w / 2 - inside) k += 0.1;
      return Math.round(k * 100) / 100;
    }
// The canopy (0.7 of the platform, on its middle) slides along it to stay out from under the rail bridge's deck
// and 2 units clear of its edges (SITE.railBridge): only Valley Station's north end runs under the deck
function railCanopyZ(cz, len) {
      const B = SITE.railBridge, half = len * 0.35, b0 = B.z - B.w / 2 - 2, b1 = B.z + B.w / 2 + 2;
      if (cz + half <= b0 || cz - half >= b1) return cz;
      return cz > B.z ? b1 + half : b0 - half;
    }
function railHomeStationInfo(force = false) {
      if (!force && !laExpansionOn()) return null;
      const S = SITE.railCorridor.laStop, PU = SITE.unitsPerMetre, y = railTrackY(S.z);
      const platformX = S.x + RAIL_GAUGE / 2 + 2.82 * PU, platformY = y + RAIL_TOP + RAIL_PLATFORM_H;   // (1.1 m above the rail top, clear of 4.64-wide train)
      const z0 = S.z + S.len / 2, stairs = railHomeStairs(platformX, platformY, z0), road = railHomeRoadEdge(platformX, z0 + stairs.run);
      return {
        name: 'Valley Station (LA line)', platformX,
        stop: { x: S.x, y: y + RAIL_TOP, z: S.z, rotY: Math.PI },   // (y: the rail top)          // the train's centre; it leaves north (-z) toward the portal
        platformY, doorSide: +1,                                        // the platform is east of the track: the right side going north
        // the ticket machine stands against the platform's back edge, mid-platform between two canopy columns,
        // well away from the level crossing at the south end; he stands 1.6 units in front of it, facing east
        ticketMachine: { x: platformX + 2.6, y: platformY, z: S.z - 6, rotY: -Math.PI / 2, stand: { x: platformX + 1.0, z: S.z - 6, rotY: Math.PI / 2 } },   // faces the platform (west)
        waitSpot: { x: platformX - 0.6, z: S.z + 6 },                   // (clear of the columns, 2.6 back from the edge)
        entrance: { x: platformX, z: road },                            // on East Road's edge, south of the stairs
        stairs, footway: { w: 2 * PU, z0: z0 + stairs.run, z1: railHomeRoadEdge(platformX + PU, z0 + stairs.run, 0) },   // 2 m paving from the stairs' foot to the road's edge
        // the way up from the road (points with a y are steps; the rest stand on the ground)
        ramp: [{ x: platformX, z: road }, { x: platformX, z: z0 + stairs.run + 0.6 }, ...stairs.points, { x: platformX, z: z0 - 0.5, y: platformY }]
      };
    }
// The line from Valley Station to 40 units inside the portal, in order
function railLinePoints() {
      if (!laExpansionOn()) return null;
      if (!railProfile) railBuildProfile();
      const S = SITE.railCorridor.laStop, pts = railProfile.filter(p => p.z <= S.z + 0.01).map(p => ({ x: p.x, y: p.y + RAIL_TOP, z: p.z }));   // (y: the rail top)
      const a = pts[pts.length - 2], b = pts[pts.length - 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      for (let k = 4; k <= 40; k += 4) pts.push({ x: b.x + dx / l * k, y: b.y, z: b.z + dz / l * k });
      return pts;
    }
// Where he stands at the Trade Counter: outside its door (facing it), and the counter inside
function tradeCounterSpot() {
      if (!laExpansionOn()) return null;
      const T = SITE.tradeCounter, y = getAnalyticalGroundHeight(T.x, T.z) + 0.4;
      return { x: T.door.x - 4.6, z: T.door.z + 1.6, rotY: Math.PI, counter: { x: T.x, y: y + 1.1 * SITE.unitsPerMetre, z: T.z + T.d / 2 - 2.2 }, name: 'Trade Counter' };
    }
// Crossing lights and barriers follow the LA train (laTrainOnLine, from the LA branch): within 140 units
// the lights flash alternately and the arms come down; otherwise dark and up
function railCrossingsTick() {
      if (!railShown || !railCrossings.length) return;
      const tr = typeof laTrainOnLine === 'function' ? laTrainOnLine() : null;
      const now = performance.now(), flash = Math.floor(now / 500) % 2;
      railCrossings.forEach(c => {
        const near = tr && Math.hypot(tr.x - c.x, tr.z - c.z) < 140;
        c.lights.forEach((l, i) => { l.material.emissiveIntensity = near ? (i === flash ? 2.4 : 0.1) : 0; });
        const want = near ? 0 : c.sd * 1.3;
        c.pivot.rotation.x += (want - c.pivot.rotation.x) * 0.2;
      });
    }
// For the LA expansion (built on its own branch): where its pieces stand on the home map. Each returns
// null while the expansion is off.
function laHomeStationSpot() { if (!laExpansionOn()) return null; const P = SITE.railCorridor.laStop; return { x: P.x + RAIL_GAUGE / 2 + 2.82 * SITE.unitsPerMetre, z: P.z, platformY: (railProfile ? (railProfile.reduce((b, p) => (Math.abs(p.z - P.z) < Math.abs(b.z - P.z) ? p : b), railProfile[0])).y : 0) + RAIL_TOP + RAIL_PLATFORM_H, trackX: P.x, name: 'Valley Station (LA line)' }; }
function laTunnelPortalSpot() { if (!laExpansionOn()) return null; const P = SITE.railCorridor.portal; return { x: P.x, z: P.z }; }
function laTradeCounterSpot() { if (!laExpansionOn()) return null; const T = SITE.tradeCounter; return { x: T.door.x - 4.6, z: T.door.z + 1.6, inside: { x: T.x, z: T.z }, name: 'Trade Counter' }; }
function railBuild3D() {
      if (typeof scene === 'undefined' || !scene) return;
      railRemove3D();
      const pts = railBuildProfile(), PU = SITE.unitsPerMetre, R = SITE.railCorridor;
      railGroup = new THREE.Group(); railGroup.name = 'railway';
      const std = (color, rough = 0.8, metal = 0.1) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
      const M = { ballast: floorMaterial('ballast', { color: 0x7f7a72 }), sleeper: std(0x5b5650, 0.9), rail: std(0x8e9196, 0.35, 0.85), concrete: floorMaterial('paving', { color: 0xb0aca3 }), dark: std(0x0b0c0e, 1),
        canopy: std(0x3f4d5c, 0.6, 0.4), yellow: std(0xf2c230, 0.6), red: new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2020, emissiveIntensity: 0 }), white: std(0xf3f4f6, 0.5) };
      railLightMats = [M.red];
      // Ballast bed, sleepers and rails: instanced along the line with smooth slope pitch (no stair steps)
      const n = pts.length, dirs = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; return Math.atan2(-(b.z - a.z), b.x - a.x); });
      const pitches = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; return Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z) || 1); });
      const bedGeo = new THREE.BoxGeometry(2.35, 1, RAIL_BED.half * 2), sleeperGeo = new THREE.BoxGeometry(0.25 * PU, 0.16, 2.6 * PU), railGeo = new THREE.BoxGeometry(2.35, 0.17, 0.1);
      const bed = new THREE.InstancedMesh(bedGeo, M.ballast, n), rails = new THREE.InstancedMesh(railGeo, M.rail, n * 2);
      const sleepers = [], deep = new THREE.Vector3(1, 1, 1);
      { const b = bedGeo.attributes.position; if (b) for (let i = 0; i < b.count; i++) if (b.getY(i) < 0) b.setZ(i, b.getZ(i) + Math.sign(b.getZ(i)) * RAIL_BED.shoulder); bedGeo.translate(0, -0.5, 0); bedGeo.computeVertexNormals(); }
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'XYZ'), sc = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
      pts.forEach((p, i) => {
        q.setFromEuler(eul.set(0, dirs[i], pitches[i], 'XYZ'));
        const d = railBedDepth(p, dirs[i]); p.bank = p.y - Math.min(getAnalyticalGroundHeight(p.x, p.z), p.y) <= RAIL_BED.bank && d > RAIL_BED.deep ? d : 0;
        m.compose(v.set(p.x, p.y, p.z), q, deep.set(1, d, 1)); bed.setMatrixAt(i, m);
        const ox = Math.sin(dirs[i]) * RAIL_GAUGE / 2, oz = Math.cos(dirs[i]) * RAIL_GAUGE / 2;
        m.compose(v.set(p.x + ox, p.y + 0.24, p.z + oz), q, sc); rails.setMatrixAt(i * 2, m);
        m.compose(v.set(p.x - ox, p.y + 0.24, p.z - oz), q, sc); rails.setMatrixAt(i * 2 + 1, m);
      });
      for (let s = 0; s < pts[n - 1].s; s += 0.6 * PU) {
        const i = Math.min(n - 2, Math.floor(s / 2)), f = (s / 2) - i;
        sleepers.push([pts[i].x + (pts[i + 1].x - pts[i].x) * f, pts[i].y + (pts[i + 1].y - pts[i].y) * f + 0.08, pts[i].z + (pts[i + 1].z - pts[i].z) * f, dirs[i], pitches[i]]);
      }
      const sl = new THREE.InstancedMesh(sleeperGeo, M.sleeper, sleepers.length);
      sleepers.forEach(([x, y, z, r, p], i) => { q.setFromEuler(eul.set(0, r, p, 'XYZ')); m.compose(v.set(x, y, z), q, sc); sl.setMatrixAt(i, m); });
      [bed, rails, sl].forEach(o => { o.userData.solidPass = 'the line: his floor goes over it (railFloorAt)'; o.receiveShadow = true; o.castShadow = o !== bed; railGroup.add(o); });
      const add = (geo, mat, x, y, z, ry = 0, label = '') => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; o.userData.plantLabel = label; railGroup.add(o); return o; };
      const gy = (x, z) => getAnalyticalGroundHeight(x, z);
      // The tunnel portal: a concrete face with wing walls, and the dark bore
      const P = R.portal, last = pts[n - 1], pry = dirs[n - 1] - Math.PI / 2;
      const face = new THREE.Group(); face.position.set(P.x, last.y, P.z); face.rotation.y = pry;
      const fadd = (geo, mat, x, y, z, label) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.plantLabel = label; face.add(o); return o; };
      fadd(new THREE.BoxGeometry(18, 13, 2.4), M.concrete, 0, 6, 0, 'Tunnel portal');
      const bore = fadd(new THREE.CylinderGeometry(4.2, 4.2, 2.6, 24, 1, false, 0, Math.PI), M.dark, 0, 5.2, 0, 'Tunnel to LA');
      bore.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      fadd(new THREE.BoxGeometry(8.4, 5.2, 2.6), M.dark, 0, 2.6, 0, 'Tunnel to LA');
      [-1, 1].forEach(sd => { const w = fadd(new THREE.BoxGeometry(1.6, 9, 14), M.concrete, sd * 9.5, 4.5, -6, 'Wing wall'); w.rotation.y = sd * 0.35; });
      railGroup.add(face);
      // The north platform beside the north yard, and the LA stop beside the campus
      const lampMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfde68a, emissiveIntensity: 1.2, roughness: 0.3 });
      const benchMat = std(0x7c4a2d, 0.7, 0.1);
      const platform = (cx, cz, len, name, extra) => {
        const y = (railProfile.reduce((b, p) => (Math.abs(p.z - cz) < Math.abs(b.z - cz) ? p : b), railProfile[0])).y;
        const top = y + RAIL_TOP + RAIL_PLATFORM_H, depth = top - y + 0.6;
        const px = cx + RAIL_GAUGE / 2 + 2.82 * PU;
        add(new THREE.BoxGeometry(4 * PU, depth, len), M.concrete, px, top - depth / 2, cz, 0, `${name}: platform`);
        // Trackside concrete coping edge + tactile yellow warning strip
        add(new THREE.BoxGeometry(0.45, 0.06, len), std(0xd6d3d1, 0.7), px - 2 * PU + 0.22, top + 0.02, cz, 0, 'Platform coping');
        add(new THREE.BoxGeometry(0.32, 0.025, len), M.yellow, px - 2 * PU + 0.42, top + 0.04, cz, 0, 'Platform tactile strip');
        const cc = railCanopyZ(cz, len);   // (the canopy's middle: off the platform's when the bridge is over that)
        for (let z = cc - len * 0.35 + 2; z < cc + len * 0.35; z += 8) add(new THREE.CylinderGeometry(0.16, 0.16, 4.4), M.canopy, px + 1.4 * PU, top + 2.2, z, 0, `${name}: canopy column`);
        add(new THREE.BoxGeometry(3.6 * PU, 0.25, len * 0.7), M.canopy, px + 0.4 * PU, top + 4.5, cc, 0, `${name}: canopy`);
        // Under-canopy warm LED light strip
        add(new THREE.BoxGeometry(0.24, 0.06, len * 0.66), lampMat, px + 0.2 * PU, top + 4.35, cc, 0, `${name}: canopy light`);
        // Platform benches & trash/recycling bins
        [-len * 0.2, len * 0.2].forEach(dz => {
          add(new THREE.BoxGeometry(0.75, 0.1, 2.6), benchMat, px + 1.15 * PU, top + 0.55, cz + dz, 0, `${name}: bench`);
          add(new THREE.BoxGeometry(0.12, 0.5, 2.4), benchMat, px + 1.45 * PU, top + 0.85, cz + dz, 0, `${name}: bench back`);
          add(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 8), M.canopy, px + 1.15 * PU, top + 0.28, cz + dz - 1.0, 0, `${name}: bench leg`);
          add(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 8), M.canopy, px + 1.15 * PU, top + 0.28, cz + dz + 1.0, 0, `${name}: bench leg`);
        });
        add(new THREE.CylinderGeometry(0.26, 0.24, 0.95, 10), std(0x334155, 0.6, 0.4), px + 1.4 * PU, top + 0.48, cz - 2.5, 0, `${name}: bin`);
        // Back safety guardrail along the drop-off edge
        add(new THREE.BoxGeometry(0.08, 0.08, len - 4), M.canopy, px + 1.9 * PU, top + 1.05, cz, 0, `${name}: back rail`);
        for (let z = cz - len / 2 + 2; z <= cz + len / 2 - 2; z += 4) add(new THREE.BoxGeometry(0.08, 1.05, 0.08), M.canopy, px + 1.9 * PU, top + 0.52, z, 0);
        if (typeof makeSignMesh === 'function') {
          const s = makeSignMesh(name.toUpperCase(), { bg: '#1e3a5f', fg: '#ffffff', width: 6.4, height: 1.0 });
          s.position.set(px + 1.4 * PU, top + 3.4, cz + len * 0.36); s.rotation.y = Math.PI / 2; railGroup.add(s);
          const dep = makeSignMesh('LA EXPRESS · PLATFORM 1 · ON TIME', { bg: '#090d16', fg: '#fbbf24', width: 4.8, height: 0.75 });
          dep.position.set(px + 0.2 * PU, top + 3.7, cc); dep.rotation.y = -Math.PI / 2; railGroup.add(dep);
        }
        if (typeof obstacleBox === 'function' && typeof worldObstacles !== 'undefined') {
          const ob = obstacleBox(px, cz, 2 * PU, len / 2, extra || {});
          railPlatformObstacles.push(ob);
          worldObstacles.push(ob);
        }
      };
      platform(R.platform.x, R.platform.z, R.platform.len, 'North Yard Station');
      // Valley Station's ramp up from East Road, and its ticket machine
      {
        const I = railHomeStationInfo(true);
        platform(R.laStop.x, R.laStop.z, R.laStop.len, 'Valley Station (LA line)', { door: I.entrance });
        const z0 = R.laStop.z + R.laStop.len / 2, ST = I.stairs, rl = Math.max(ST.run, 0.5);
        // the stairs: each step a solid block from below the ground to its tread
        for (let k = 1; k < ST.n; k++) {
          const top = I.platformY - k * ST.rise, bottom = ST.g - 0.4;
          add(new THREE.BoxGeometry(4 * PU, top - bottom, ST.tread), M.concrete, I.platformX, (top + bottom) / 2, z0 + (k - 0.5) * ST.tread, 0, 'Valley Station: stairs from East Road');
        }
        // handrails both sides, 0.9 m over the step nosings, along the pitch
        const pitch = Math.atan2(ST.rise, ST.tread), len = Math.hypot(ST.run + ST.tread, ST.n * ST.rise);
        [-1.85 * PU, 1.85 * PU].forEach(ox => {
          const hr = add(new THREE.BoxGeometry(0.08, 0.08, len), M.canopy, I.platformX + ox, (I.platformY + ST.g) / 2 + 0.9 * PU, z0 + (ST.run + ST.tread) / 2 - ST.tread / 2, 0, 'Stair handrail');
          hr.rotation.x = pitch;
        });
        // the paving from the stairs' foot to East Road (the stairs come down north of the road, clear of it)
        const F = I.footway, fy = gy(I.platformX, (F.z0 + F.z1) / 2);
        add(new THREE.BoxGeometry(F.w, 0.3, F.z1 - F.z0), M.concrete, I.platformX, fy - 0.1, (F.z0 + F.z1) / 2, 0, 'Valley Station: footway to East Road');
        if (typeof obstacleBox === 'function' && typeof worldObstacles !== 'undefined') {
          const rob = obstacleBox(I.platformX, z0 + rl / 2, 2 * PU, rl / 2, { door: I.entrance });
          railPlatformObstacles.push(rob);
          worldObstacles.push(rob);
        }
        const tm = add(new THREE.BoxGeometry(1.1, 2.6, 0.8), std(0x1e3a5f, 0.5, 0.3), I.ticketMachine.x, I.platformY + 1.3, I.ticketMachine.z, I.ticketMachine.rotY, 'Ticket machine (LA line)');
        add(new THREE.BoxGeometry(0.7, 0.5, 0.05), std(0x93c5fd, 0.2, 0.1), I.ticketMachine.x - 0.42, I.platformY + 1.8, I.ticketMachine.z, Math.PI / 2, 'Ticket machine screen');
        add(new THREE.BoxGeometry(0.18, 0.14, 0.06), std(0x0f172a, 0.4, 0.6), I.ticketMachine.x - 0.42, I.platformY + 1.28, I.ticketMachine.z + 0.18, Math.PI / 2, 'Card reader');
        add(new THREE.BoxGeometry(0.28, 0.12, 0.06), std(0x0f172a, 0.4, 0.6), I.ticketMachine.x - 0.42, I.platformY + 0.92, I.ticketMachine.z - 0.12, Math.PI / 2, 'Ticket tray');
        tm.userData.ticketMachine = true;
      }
      // Level crossings: boards across the rails, a light post each side, striped barrier arms
      const crossing = (cx, cz) => {
        const y = gy(cx, cz);
        // (each light gets its own material so the pair can flash alternately)
        add(new THREE.BoxGeometry(4.2 * PU, 0.1, 9), M.concrete, cx, y + 0.3, cz, 0, 'Level crossing deck');
        const armRed = std(0xdc2626, 0.5);
        [-1, 1].forEach(sd => {
          const px = cx + sd * 10.5, pz = cz + sd * 5;   // (10.5 out from the track: clear of Valley Station's ramp)
          add(new THREE.CylinderGeometry(0.14, 0.14, 4.2), M.white, px, y + 2.1, pz, 0, 'Crossing light post');
          const l1 = add(new THREE.SphereGeometry(0.32, 12, 8), M.red.clone(), px - 0.5, y + 3.2, pz, 0, 'Crossing light');
          const l2 = add(new THREE.SphereGeometry(0.32, 12, 8), M.red.clone(), px + 0.5, y + 3.2, pz, 0, 'Crossing light');
          l1.userData.blink = 0; l2.userData.blink = 1;
          const pivot = new THREE.Group(); pivot.position.set(px, y + 1.6, pz); pivot.rotation.x = sd * 1.3; pivot.userData.opensForVehicles = true; railGroup.add(pivot);   // (raised: no train)
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 8), M.white); arm.position.z = -sd * 4.2; arm.castShadow = true; arm.userData.plantLabel = 'Crossing barrier arm'; pivot.add(arm);
          for (let s = 1; s <= 7; s += 2) {
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.9), armRed);
            stripe.position.z = -sd * s; pivot.add(stripe);
          }
          railCrossings.push({ x: cx, z: cz, lights: [l1, l2], pivot, sd });
        });
      };
      crossing(R.crossing.x, R.crossing.z);
      // (Helipad Lane's crossing at (116, -110) is gone: with the railway the way to the helipad is over the
      // rail bridge, js/railbridge.js, and the lane starts east of the line)
      // The Trade Counter: a small shopfront west of town (its counter and trading are the LA expansion's)
      {
        const T = SITE.tradeCounter, y = gy(T.x, T.z), H = 3.4 * PU;
        add(new THREE.BoxGeometry(T.w + 0.6, 0.4, T.d + 0.6), M.concrete, T.x, y + 0.2, T.z, 0, 'Trade Counter: base');
        add(new THREE.BoxGeometry(T.w, H, T.d), std(0xe8dcc4, 0.85), T.x, y + 0.4 + H / 2, T.z, 0, 'Trade Counter');
        add(new THREE.BoxGeometry(T.w + 1.2, 0.35, T.d + 1.2), M.canopy, T.x, y + 0.4 + H + 0.18, T.z, 0, 'Trade Counter: roof');
        add(new THREE.BoxGeometry(T.w * 0.6, 2.2 * PU, 0.1), std(0x9ec5e8, 0.15, 0.3), T.x + 2, y + 0.4 + 1.3 * PU, T.z + T.d / 2 + 0.06, 0, 'Trade Counter: shop window');
        add(new THREE.BoxGeometry(1.0 * PU, 2.2 * PU, 0.12), M.dark, T.door.x - 4.6, y + 0.4 + 1.1 * PU, T.z + T.d / 2 + 0.08, 0, 'Trade Counter: door');
        add(new THREE.BoxGeometry(T.w + 1.2, 0.2, 2.4), std(0x2f6f4f, 0.7), T.x, y + 0.4 + 2.8 * PU, T.z + T.d / 2 + 1.1, 0, 'Trade Counter: awning');
        if (typeof makeSignMesh === 'function') { const s = makeSignMesh('TRADE COUNTER', { bg: '#2f6f4f', fg: '#ffffff', width: 7.2, height: 1.1 }); s.position.set(T.x, y + 0.4 + H - 0.9, T.z + T.d / 2 + 0.12); railGroup.add(s); }
        railTradeObstacle = { x: T.x, z: T.z, r: Math.max(T.w, T.d) / 2, tradeCounter: true };
        if (typeof worldObstacles !== 'undefined') worldObstacles.push(railTradeObstacle);
      }
      scene.add(railGroup);
      railShown = true;
    }
function railRemove3D() {
      railCrossings = [];
      if (railTradeObstacle && typeof worldObstacles !== 'undefined') worldObstacles = worldObstacles.filter(o => o !== railTradeObstacle);
      railTradeObstacle = null;
      if (railPlatformObstacles.length && typeof worldObstacles !== 'undefined') worldObstacles = worldObstacles.filter(o => !railPlatformObstacles.includes(o));
      railPlatformObstacles = [];
      if (railGroup) { scene.remove(railGroup); railGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); railGroup = null; }
      railShown = false;
    }
// The ground along the corridor is redrawn when the cutting comes or goes
function railRefreshGround(overFrames = false) {
      if (typeof siteRefreshValley !== 'function') return;
      const P = SITE.railCorridor.portal;
      return (overFrames ? siteRefreshValleySteps : siteRefreshValley)({ minX: P.x - 90, maxX: P.x + 90, minZ: P.z - 40, maxZ: P.z + 280 });
    }
// On or off: follow the store's unlock (checked every couple of seconds; cheap)
// overFrames: in play, the bridge's part a piece a frame (js/railbridge.js: 233 ms in one)
let railComing = false;
function railSync(overFrames = false) {
      const on = laExpansionOn();
      if (on === railShown || railComing) return;
      if (on && overFrames === true) {
        // (its height, the cutting's ground, the track: a frame each)
        const steps = [railBuildProfile, () => railRefreshGround(true), railBuild3D, () => { if (typeof railBridgeSync === 'function') railBridgeSync(true, true); }];
        railComing = true;
        let part = null;
        const next = () => { try { if (part) { for (const t0 = performance.now(); part && performance.now() - t0 < 4;) if (part.next().done) part = null; } else { const more = steps.shift()(); if (more && typeof more.next === 'function') part = more; } } catch (e) { part = null; console.warn('railway', e); } if (part || steps.length) setTimeout(next, part ? 16 : 30); else railComing = false; };
        next();
        return;
      }
      if (on) { railBuildProfile(); railRefreshGround(); railBuild3D(); }
      else { railRemove3D(); railRefreshGround(); }
      if (typeof railBridgeSync === 'function') railBridgeSync(on, overFrames === true);
    }
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
      try { railSync(); } catch (e) { console.warn('railway', e); }
      const railSyncTick = () => { try { railSync(true); } catch (e) {} };
      const railCrossings = () => { try { railCrossingsTick(); } catch (e) {} };
      if (typeof perfEvery === 'function') {
        perfEvery(2000, railSyncTick);
        perfEvery(100, railCrossings);
      } else {
        setInterval(railSyncTick, 2000);
        setInterval(railCrossings, 100);
      }
    }, 1500));
