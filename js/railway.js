// Kelo-bot-1 — js/railway.js
// Map 2026: the railway to LA exists ONLY while the LA expansion is on (state.unlockedFeatures.laExpansion,
// set by the store when it is unlocked). Off (the default): no rails, no stations, no tunnel portal (the
// hill is a plain hillside), no crossings, and nothing mentions them; the corridor stays reserved land that
// Kelo-1 never builds, plants, digs or parks on (offLimits, js/landscape.js), so turning it on always fits.
// On: the line along SITE.railCorridor (ballast, sleepers, rails), a cutting and a portal into the hill
// east of the runway's approach, the north platform beside the north yard, the LA stop beside the campus
// and level crossings where it crosses the East Road and Helipad Lane. Off again: all removed, the ground
// as it was, the save untouched.

function laExpansionOn() {
      return Boolean(typeof state !== 'undefined' && state.unlockedFeatures && state.unlockedFeatures.laExpansion);
    }

// The track's level along the corridor: the valley floor smoothed out (a railway climbs gently), level
// for the last stretch into the tunnel
const RAIL_GAUGE = 1.435 * SITE.unitsPerMetre;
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
// The cutting in front of the portal (only while the expansion is on): the ground along the line is cut
// down to the track's bed with 1:1.5 side slopes
function railCutAt(x, z, h) {
      if (railCutOff || !laExpansionOn() || !railProfile) return 0;
      const P = SITE.railCorridor.portal;
      if (z > P.z + 260 || Math.abs(x - P.x) > 80) return 0;
      let best = null, bd = Infinity;
      for (let i = railProfile.length - 1; i >= 0 && railProfile[i].z < P.z + 270; i--) { const p = railProfile[i], d = Math.hypot(x - p.x, z - p.z); if (d < bd) { bd = d; best = p; } }
      if (!best) return 0;
      const bed = best.y - 0.5, half = 5;
      const allowed = bd <= half ? bed : bed + (bd - half) / 1.5;
      return Math.max(0, h - allowed);
    }

let railGroup = null, railShown = false, railLightMats = [], railTradeObstacle = null;
// For the LA expansion (built on its own branch): where its pieces stand on the home map. Each returns
// null while the expansion is off.
function laHomeStationSpot() { if (!laExpansionOn()) return null; const P = SITE.railCorridor.laStop; return { x: P.x + RAIL_GAUGE / 2 + 2.6 * SITE.unitsPerMetre, z: P.z, platformY: (railProfile ? (railProfile.reduce((b, p) => (Math.abs(p.z - P.z) < Math.abs(b.z - P.z) ? p : b), railProfile[0])).y : 0) + 1.1, trackX: P.x, name: 'Valley Station (LA line)' }; }
function laTunnelPortalSpot() { if (!laExpansionOn()) return null; const P = SITE.railCorridor.portal; return { x: P.x, z: P.z }; }
function laTradeCounterSpot() { if (!laExpansionOn()) return null; const T = SITE.tradeCounter; return { x: T.door.x - 4.6, z: T.door.z + 1.6, inside: { x: T.x, z: T.z }, name: 'Trade Counter' }; }
function railBuild3D() {
      if (typeof scene === 'undefined' || !scene) return;
      railRemove3D();
      const pts = railBuildProfile(), PU = SITE.unitsPerMetre, R = SITE.railCorridor;
      railGroup = new THREE.Group(); railGroup.name = 'railway';
      const std = (color, rough = 0.8, metal = 0.1) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
      const M = { ballast: std(0x77726a, 1), sleeper: std(0x5b5650, 0.9), rail: std(0x8e9196, 0.35, 0.85), concrete: std(0xb9b5ad, 0.9), dark: std(0x0b0c0e, 1),
        canopy: std(0x3f4d5c, 0.6, 0.4), yellow: std(0xf2c230, 0.6), red: new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2020, emissiveIntensity: 0 }), white: std(0xf3f4f6, 0.5) };
      railLightMats = [M.red];
      // Ballast bed, sleepers and rails: instanced along the line
      const n = pts.length, dirs = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; return Math.atan2(-(b.z - a.z), b.x - a.x); });
      const bedGeo = new THREE.BoxGeometry(2.1, 0.5, 4.2 * PU), sleeperGeo = new THREE.BoxGeometry(0.25 * PU, 0.16, 2.6 * PU), railGeo = new THREE.BoxGeometry(2.1, 0.17, 0.1);
      const bed = new THREE.InstancedMesh(bedGeo, M.ballast, n), rails = new THREE.InstancedMesh(railGeo, M.rail, n * 2);
      const sleepers = [];
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      pts.forEach((p, i) => {
        q.setFromAxisAngle(up, dirs[i]);
        m.compose(v.set(p.x, p.y - 0.25, p.z), q, sc); bed.setMatrixAt(i, m);
        const ox = Math.sin(dirs[i]) * RAIL_GAUGE / 2, oz = Math.cos(dirs[i]) * RAIL_GAUGE / 2;
        m.compose(v.set(p.x + ox, p.y + 0.24, p.z + oz), q, sc); rails.setMatrixAt(i * 2, m);
        m.compose(v.set(p.x - ox, p.y + 0.24, p.z - oz), q, sc); rails.setMatrixAt(i * 2 + 1, m);
      });
      for (let s = 0; s < pts[n - 1].s; s += 0.6 * PU) { const i = Math.min(n - 1, Math.round(s / 2)); sleepers.push([pts[i].x + (pts[Math.min(n - 1, i + 1)].x - pts[i].x) * ((s / 2) % 1), pts[i].y + 0.08, pts[i].z + (pts[Math.min(n - 1, i + 1)].z - pts[i].z) * ((s / 2) % 1), dirs[i]]); }
      const sl = new THREE.InstancedMesh(sleeperGeo, M.sleeper, sleepers.length);
      sleepers.forEach(([x, y, z, r], i) => { q.setFromAxisAngle(up, r); m.compose(v.set(x, y, z), q, sc); sl.setMatrixAt(i, m); });
      [bed, rails, sl].forEach(o => { o.receiveShadow = true; o.castShadow = o !== bed; railGroup.add(o); });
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
      const platform = (cx, cz, len, name) => {
        const y = (railProfile.reduce((b, p) => (Math.abs(p.z - cz) < Math.abs(b.z - cz) ? p : b), railProfile[0])).y;
        add(new THREE.BoxGeometry(4 * PU, 1.1 * PU / 1.6 * 1.6, len), M.concrete, cx + RAIL_GAUGE / 2 + 2.6 * PU, y + 0.5, cz, 0, `${name}: platform`);
        add(new THREE.BoxGeometry(0.3, 0.02, len), M.yellow, cx + RAIL_GAUGE / 2 + 0.95 * PU, y + 1.12, cz, 0, 'Platform edge line');
        for (let z = cz - len / 2 + 4; z < cz + len / 2; z += 8) add(new THREE.CylinderGeometry(0.16, 0.16, 4.4), M.canopy, cx + RAIL_GAUGE / 2 + 4 * PU, y + 3.3, z, 0, `${name}: canopy column`);
        add(new THREE.BoxGeometry(3.6 * PU, 0.25, len * 0.7), M.canopy, cx + RAIL_GAUGE / 2 + 3 * PU, y + 5.6, cz, 0, `${name}: canopy`);
        if (typeof makeSignMesh === 'function') { const s = makeSignMesh(name.toUpperCase(), { bg: '#1e3a5f', fg: '#ffffff', width: 6.4, height: 1.0 }); s.position.set(cx + RAIL_GAUGE / 2 + 4 * PU, y + 4.6, cz + len * 0.36); s.rotation.y = Math.PI / 2; railGroup.add(s); }
      };
      platform(R.platform.x, R.platform.z, R.platform.len, 'North Yard Station');
      platform(R.laStop.x, R.laStop.z, 50, 'Valley Station (LA line)');
      // Level crossings: boards across the rails, a light post each side, barrier arms
      const crossing = (cx, cz) => {
        const y = gy(cx, cz);
        add(new THREE.BoxGeometry(4.2 * PU, 0.1, 9), M.concrete, cx, y + 0.3, cz, 0, 'Level crossing deck');
        [-1, 1].forEach(sd => {
          const px = cx + sd * 6.2, pz = cz + sd * 5;
          add(new THREE.CylinderGeometry(0.14, 0.14, 4.2), M.white, px, y + 2.1, pz, 0, 'Crossing light post');
          const l1 = add(new THREE.SphereGeometry(0.32, 12, 8), M.red, px - 0.5, y + 3.2, pz, 0, 'Crossing light');
          const l2 = add(new THREE.SphereGeometry(0.32, 12, 8), M.red, px + 0.5, y + 3.2, pz, 0, 'Crossing light');
          l1.userData.blink = 0; l2.userData.blink = 1;
          add(new THREE.BoxGeometry(0.25, 0.25, 8), M.white, px, y + 1.6, pz - sd * 4.2, 0, 'Crossing barrier arm (raised when no train)').rotation.x = sd * 1.3;
        });
      };
      crossing(R.crossing.x, R.crossing.z);
      crossing(116, -112);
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
      if (railTradeObstacle && typeof worldObstacles !== 'undefined') worldObstacles = worldObstacles.filter(o => o !== railTradeObstacle);
      railTradeObstacle = null;
      if (railGroup) { scene.remove(railGroup); railGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); railGroup = null; }
      railShown = false;
    }
// The ground along the corridor is redrawn when the cutting comes or goes
function railRefreshGround() {
      if (typeof siteRefreshValley !== 'function') return;
      const P = SITE.railCorridor.portal;
      siteRefreshValley({ minX: P.x - 90, maxX: P.x + 90, minZ: P.z - 40, maxZ: P.z + 280 });
    }
// On or off: follow the store's unlock (checked every couple of seconds; cheap)
function railSync() {
      const on = laExpansionOn();
      if (on === railShown) return;
      if (on) { railBuildProfile(); railRefreshGround(); railBuild3D(); }
      else { railRemove3D(); railRefreshGround(); }
    }
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
      try { railSync(); } catch (e) { console.warn('railway', e); }
      setInterval(() => { try { railSync(); } catch (e) {} }, 2000);   // (the crossing lights stay dark and the arms up: no trains run in the valley yet)
    }, 1500));
