// Kelo-bot-1 — js/farmsheds.js
// Loaded after farmcoop.js. The machine shed with its workshop corner and the two mills (assets/models/farm/shed.glb, shed_in.glb, workshop.glb, mill.glb; tools/blender/farm/shed.py,
// shed_in.py): the man door, the overhead doors on their tracks, its lamps, what of it is drawn from where, his way in, and his jobs there. Metres in the shed's own frame, +z its front.
const FARM_SHED = {
  hw: 15, hd: 8, floor: 0.25, see: 45, load: 60, high: 8, doors: [-7.5, 7.5], half: 3, open: 5, arc: 0.3, track: 7.76, sections: 5, roll: 5.2, rollS: 7, wall: 0.7,   // floor: units over the ground; roll: metres a door goes up, in rollS seconds
  man: { hinge: 1.62, z: 7.97, swing: -1.75, near: 4 }, step: { x: 2.1, z: 10.5 }, out: { x: 2.1, z: 8.9 }, sill: { x: 2.1, z: 5 }, beside: [[1.5, 8.5, 0.05, 0.4]],
  ways: [[2.1, 6.5], [2.1, 1.5], [2.1, -5.9], [6.5, -6.0], [9.3, -5.9], [9.3, 0.6], [11.9, 1.0], [11.9, 3.4], [-1.0, 6.5], [-7.5, 0], [-12.6, 0], [-9.6, -5.9], [-4.7, -4.6], [-4.7, 4.5], [-11.6, 4.5], [-3.7, 6.5]],
  bay: { in: [-7.5, 0.6], at: [-3.756, 7.39], up: [-3.55, 1.145, 7.8], down: [-3.55, 1.055, 7.8] },   // (the west door: where the tractor stands in there, and the door's buttons)
  sight: { eave: 6, ridge: 7.6, pane: [2.5, 3.5], windows: [['b', -12.76, 1.5], ['b', -7.5, 1.8], ['b', 7.5, 1.8], ['b', 2.14, 1.8], ['e', -3.6, 1.8], ['e', 2.6, 1.8], ['w', 0, 1.8]], strip: [5.2, 2.2, 2.8], man: [2.1, 1, -0.12, 2.15], leaf: [2.2, 0.42, 1.34, 1.86] },   // (metres: the panes in its walls and doors, as tools/blender/farm/shed.py has them; sides as its back, east and west)
  lamp: { y: 4.4, lit: 90, day: 60, distance: 26, decay: 1.5 },
  flour: { x: 14.05, z: -0.1, stand: [13.05, 0.55], lip: 1.5, up: [14.05, 0.565], steps: [[13.42, 13.74, 0.21], [13.74, 14.42, 0.42]], stepZ: [0.26, 0.82],   // (his shoulders are 1.04 m up and his arms 46 cm long: two steps to the hopper)
    sacks: { cols: [12.95, 13.26, 13.57], y: [0.79, 0.93], z: 1.455, at: 0.945, crate: [12.55, 0.745, 1.55] }, bin: { at: [13.16, -0.3], dig: [13.5, 0.74, -0.12], bag: [13.42, 0.98, -0.42], hold: [13.5, 0.86, -0.58] } }, roller: { x: 13.05, z: 3.2, stand: [12.28, 3.2], wheel: [12.65, 0.95, 3.3], r: 0.07, rest: [12.69, 0.985, 3.0] }, mills: { flour: [[14.05, -0.1, 0.31, 0.31], [13.69, -0.1, 0.19, 0.19], [13.05, 1.55, 0.7, 0.25], [13.64, -0.62, 0.17, 0.17]], roller: [[13.05, 3.25, 0.42, 0.45], [13.9, 5.3, 0.62, 0.62], [14.2, 1.95, 0.56, 0.6]] },
  grind: { at: [3.98, -6.395], wheel: [4.16, 1.02, -6.848] }, gun: { at: [8.62, -6.45], lie: [8.62, 0.96, -7.08] }, broom: { at: [-1.17, 7.39], rail: [-1.0, 0.5, 7.76] },
  sweep: [[0.6, 4.6], [0.6, 2.2], [3.4, -2.2], [6.6, -4.9]], days: { sweep: 6, sharp: 16, grease: 12, weld: 18 }
};
const farmShed = { t: 0, man: 0, roll: [0, 0], hall: null, mill: null, k: 0, sig: '', lens: [], tools: {}, gunOut: false, want: [0, 0], shut: true };
const farmShedAt = (x, z) => farmInAt('shed', x, z), farmShedV = (x, y, z, o = new THREE.Vector3()) => { const q = farmInAt('shed', x, z); return o.set(q.x, farmBuildingMeshes.shed.position.y + FARM_SHED.floor + y * FARM_U, q.z); };
function farmShedMade() { const g = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.shed, b = farmBuiltAt('shed'); return Boolean(g && g.userData.glb && b && b.stage === 'done') && g; }
function farmShedCorner() { const b = farmState().buildings.workshop, g = farmBuildingMeshes.workshop; return Boolean(b && b.stage === 'done' && g && g.userData.glb); }
// What he walks round in there: the parts' own bounds from the files, the overhead doors' openings (he goes by the man door), the mills he owns
function farmShedSolids() {
      const g = farmShedMade(); if (!g) return null; const out = [], F = farmState(), S = FARM_SHED, put = (x, z, hw, hd, wall) => { const p = farmShedAt(x, z), o = { x: p.x, z: p.z, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, shed: true, low: !wall, seen: Math.abs(x) > S.hw || Math.abs(z) > S.hd }; out.push(o);
        // (for a machine that goes by, js/farm.js farmPathClear: seen, outside the walls, the spouts' feet, as they are drawn; a wall no farther out than the building's own size)
        if (!o.seen && (Math.abs(x) + hw > S.hw || Math.abs(z) + hd > S.hd)) { const cut = (c, h, m) => { const l = Math.max(c - h, -m), r = Math.min(c + h, m); return [(l + r) / 2, (r - l) / 2]; }, [u, a] = cut(x, hw, S.hw), [w, b] = cut(z, hd, S.hd), q = farmShedAt(u, w); o.flush = { x: q.x, z: q.z, hw: a * FARM_U, hd: b * FARM_U, farm: true, shed: true }; } };
      for (const key of ['shed', 'shedIn', 'workshop']) { if (key === 'workshop' && !farmShedCorner()) continue; const sc = farmBarnSolidsHave(key), L = sc && sc.userData.solids; if (!L) { if (key === 'shed') return null; continue; } for (const q of L) put(...q); }
      S.doors.forEach((d, i) => { if (farmShed.roll[i] < 1) put(d, S.hd - 0.1, S.half, 0.12, 1); }); for (const q of S.beside) put(...q);   // (the open leaf)
      const v = farmShedHeld(); if (v && state.riding !== v.id) { const p = farmInLocal('shed', v, {}); put(p.x, p.z, 1.1, 2.3); }   // (the tractor in there, nose north)
      for (const [own, key] of [['mill', 'flour'], ['rollermill', 'roller']]) if (F.owned[own] && farmBarnSolidsHave('mill')) for (const q of S.mills[key]) put(...q);
      return out;
    }
// The machine that stands in there, if one does
function farmShedHeld() { return (state.vehicles || []).find(v => { if (!/^farm/.test(v.kind || '')) return false; const p = farmInLocal('shed', v, farmShed.v || (farmShed.v = {})); return Math.abs(p.x) < FARM_SHED.hw && Math.abs(p.z) < FARM_SHED.hd; }) || null; }
function farmShedOpen() { return Boolean(farmShedMade()) && farmObstacleList.some(o => o.shed); }
function farmShedIn(p, m = 0) { const q = farmInLocal('shed', p, farmShed.p || (farmShed.p = {})); return Math.abs(q.x) < FARM_SHED.hw + m && Math.abs(q.z) < FARM_SHED.hd + m; }
function farmShedFloorAt(x, z) {
      const g = farmShedMade(); if (!g) return null; const S = FARM_SHED, p = farmInLocal('shed', { x, z }, farmShed.q || (farmShed.q = {})); if (Math.abs(p.x) >= S.hw || p.z < -S.hd) return null; if (p.z <= S.hd) return g.position.y + S.floor + (p.x > 13 && farmState().owned.mill ? farmShedStepAt(p.x, p.z) * FARM_U : 0);
      const d = p.z - S.hd, on = Math.abs(p.x - 2.1) < 0.75 || S.doors.some(c => Math.abs(p.x - c) < 3.15); return on && d < 1.15 ? g.position.y + S.floor * (1 - d / 1.15) : null;   // (the ramps)
    }
// The two steps before the stone mill, metres over the slab: up in the 16 cm before each edge, his foot is lifted there
function farmShedStepAt(x, z) { const F = FARM_SHED.flour; if (z < F.stepZ[0] || z > F.stepZ[1] || x > F.steps[1][1]) return 0; let y = 0; for (const [x0, , h] of F.steps) y += (h - y) * farmLifeSmooth(Math.max(0, Math.min(1, (x - x0 + 0.14) / 0.16))); return y; }
// The hall as the follow camera's room (js/followcam.js), but not for a machine that drives in or out: it is seen through the open door. The same object as long as the shed stands there
function farmShedViewBox(p) {
      const g = p && !state.riding && farmShedMade(); if (!g) return null; const S = FARM_SHED, q = farmInLocal('shed', p, farmShed.c || (farmShed.c = {})), y0 = g.position.y + S.floor; if (Math.abs(q.x) > S.hw - 0.2 || Math.abs(q.z) > S.hd - 0.2 || p.y < y0 - 1 || p.y > y0 + 6 * FARM_U) return null;
      const r = farmBuildingRect('shed'), w = (S.hw - 0.3) * FARM_U, d = (S.hd - 0.35) * FARM_U, b = farmShed.box; if (b && b.x0 === r.x - w && b.z0 === r.z - d && b.y0 === y0) return b; return farmShed.box = { x0: r.x - w, x1: r.x + w, z0: r.z - d, z1: r.z + d, y0, y1: y0 + 5.2 * FARM_U };
    }
// The hall as a room for js/roomsight.js, as the big barn is one: with the lens in there, what stands outside is drawn only where a window, a door's panes or an open door shows it
function farmShedSight() {
      const g = farmShedMade(); if (!g || !g.userData.panes || !g.userData.still) return null; const S = FARM_SHED, W = S.sight, U = FARM_U, f = farmInFlip('shed'), c = farmShedAt(0, 0), y0 = g.position.y - 0.3 * U, y = v => g.position.y + S.floor + v * U, y1 = y(W.ridge), hw = S.hw * U, hd = S.hd * U, box = { x0: c.x - hw, x1: c.x + hw, z0: c.z - hd, z1: c.z + hd, y0, y1 };
      const wall = (axis, at, a, b) => ({ axis, at, a, b, y0, y1, holes: [] }), w = { b: wall('x', c.z - f * hd, box.x0, box.x1), f: wall('x', c.z + f * hd, box.x0, box.x1), w: wall('z', c.x - f * hw, box.z0, box.z1), e: wall('z', c.x + f * hw, box.z0, box.z1) };
      const hole = (side, at, wide, lo, hi, shut) => { const m = (side === 'b' || side === 'f' ? c.x : c.z) + f * at * U, h = [m - wide * U / 2, m + wide * U / 2, y(lo), y(hi)]; if (shut) h.shut = shut; w[side].holes.push(h); };
      for (const [side, at, wide] of W.windows) hole(side, at, wide, ...W.pane);
      S.doors.forEach((x, i) => { hole('f', x, S.half * 2, -0.12, S.open, () => farmShed.roll[i] === 0); hole('f', x, ...W.strip); });
      hole('f', ...W.man, () => farmShed.man === 0); hole('f', ...W.leaf);
      const q = { x: 0, z: 0 };
      return { box, walls: Object.values(w), ok: () => { if (farmBuildingMeshes.shed !== g || !g.visible) return false; farmInLocal('shed', camera.position, q); const h = (camera.position.y - g.position.y - S.floor) / U; return Math.abs(q.x) < S.hw - 0.15 && Math.abs(q.z) < S.hd - 0.15 && h > 0 && h < W.eave + (W.ridge - W.eave) * (1 - Math.abs(q.z) / S.hd) - 0.4; } };
    }
// In and out by the man door, round what stands in there by the open places between it. null: neither end is in it
function farmShedWay(from, to) {
      if (state.riding || !farmShedOpen()) return null; const S = FARM_SHED, a = farmShedIn(from), b = farmShedIn(to); if (!a && !b) return null;
      currentPathPartial = false; const step = farmShedAt(S.step.x, S.step.z), sill = farmShedAt(S.sill.x, S.sill.z), out = farmShedAt(S.out.x, S.out.z);   // (out: straight through the frame before he turns: a forearm brushed it)
      if (!a) return [...farmPathInside(from, step), out, ...farmShedRound(sill, to, true)]; if (!b) return [...farmShedRound(from, sill, true), out, step, ...farmPathInside(step, to)];
      return farmShedRound(from, to);
    }
function farmShedRound(from, to, keep, ways = FARM_SHED.ways.map(q => farmShedAt(...q))) {
      const clear = (p, q) => segmentClear(p.x, p.z, q.x, q.z, to), P = [{ x: from.x, z: from.z }, ...ways, { x: to.x, z: to.z }], n = P.length, D = P.map(() => Infinity), via = [], done = new Set(); D[0] = 0;
      for (;;) { let i = -1; for (let k = 0; k < n; k++) if (!done.has(k) && D[k] < Infinity && (i < 0 || D[k] < D[i])) i = k; if (i < 0 || i === n - 1) break; done.add(i); for (let k = 1; k < n; k++) { const d = D[i] + Math.hypot(P[k].x - P[i].x, P[k].z - P[i].z) + 0.01; if (d < D[k] && clear(P[i], P[k])) { D[k] = d; via[k] = i; } } }
      if (D[n - 1] === Infinity) return [...(keep ? [P[0]] : []), P[n - 1]]; const out = []; for (let k = n - 1; k > 0; k = via[k]) out.unshift(P[k]); return keep ? [P[0], ...out] : out;
    }
// --- How it is drawn: the shell always; its doors as one still thing while they are down; the hall, the corner and the mills for whoever is in there or looks in at an open door
function farmShedDress(g) {
      farmInSplit(g); const D = g.userData.doors, still = new THREE.Group(), secs = Object.keys(D).filter(k => /^[we]\d$/.test(k)); still.name = 'farmShed:shut'; still.userData.solidDoor = still.userData.opensForVehicles = true;   // (js/vehiclesolid.js plans through it: farmShedDriveIn has it up first)
     
      // (its brackets, seals and backs only with the inside, as the rest of the frame: js/farminside.js)
      const back = new THREE.Group(); back.name = 'farmInside:shut'; back.userData.part = true;
      for (const k of secs) D[k].traverse(o => { if (o.isMesh) { const c = new THREE.Mesh(o.geometry.clone(), o.material); o.updateMatrix(); c.applyMatrix4(o.matrix); c.receiveShadow = true; (o.parent.name === 'farmInside:frame' ? back : still).add(c); } }); farmJoin(still); farmJoin(back); still.add(back); g.userData.inner.push(back);
      // (the panes in its doors: dark from the yard as those in the walls are, js/farminside.js farmInPanes; clear from in there)
      if (g.userData.panes) { const m = g.userData.doorPane = g.userData.panes.m.clone(); m.name = 'farmShed:pane'; m.userData.keepLook = true; for (const at of [still, ...Object.values(D)]) at.traverse(o => { if (o.isMesh && o.material.name === 'own.glass') { o.material = m; o.name = 'farmShed:pane'; o.userData.noShadow = o.userData.castLocked = true; } }); } g.add(still); g.userData.still = still;
      secs.forEach(k => { D[k].visible = false; D[k].userData.opensForVehicles = true; }); if (D.man) D.man.userData.fadeWhole = true;
    }
// A point of a door's track, `up` metres from the floor along it: straight up, round the bend, back under the roof
function farmShedTrack(up, o) {
      const S = FARM_SHED, L = S.arc * Math.PI / 2; if (up <= S.open) return Object.assign(o, { y: up, z: S.track }); const a = (up - S.open) / S.arc;
      return up < S.open + L ? Object.assign(o, { y: S.open + Math.sin(a) * S.arc, z: S.track - S.arc + Math.cos(a) * S.arc }) : Object.assign(o, { y: S.open + S.arc, z: S.track - S.arc - (up - S.open - L) });
    }
const farmShedTmp = { a: {}, b: {}, l: {}, h: {} };
function farmShedRoll(g, i) {
      const S = FARM_SHED, k = farmLifeSmooth(farmShed.roll[i]) * S.roll, D = g.userData.doors, fy = S.floor / FARM_U, A = farmShedTmp.a, B = farmShedTmp.b;
      for (let n = 0; n < S.sections; n++) {
        const d = D['we'[i] + n]; if (!d) continue; farmShedTrack(n + 0.06 + k, A); farmShedTrack(n + 0.94 + k, B); const t = Math.atan2(B.z - A.z, B.y - A.y), my = (A.y + B.y) / 2, mz = (A.z + B.z) / 2, c = Math.cos(t), s = Math.sin(t), py = n + 0.5 + fy, pz = S.track;
        d.rotation.x = t; d.position.set(0, (my + fy - (c * py - s * pz)) * FARM_U, (mz - (s * py + c * pz)) * FARM_U);
      }
    }
function farmShedPiece(name) {
      if (farmShed.tools[name]) return farmShed.tools[name].clone(); const sc = farmGlbScene({ broom: 'shedIn', scoop: 'mill', wheatsack: 'mill' }[name] || 'workshop'), n = sc && sc.children.find(o => o.name === 'tool__' + name); if (!n) return null;
      const g = new THREE.Group(); g.name = 'farmShed:' + name; g.userData.solidPass = 'in his hands'; g.userData.ownSize = true; n.traverse(o => { if (o.isMesh) { const c = new THREE.Mesh(o.geometry, farmGlbMat(o.material)); c.applyMatrix4(o.matrixWorld); c.castShadow = true; g.add(c); } }); g.scale.setScalar(FARM_U); farmShed.tools[name] = g; return g.clone();
    }
// A file's parts as one group in the hall, a draw a material; `re`: only those
function farmShedPart(key, name, re) {
      const sc = farmGlbLoad(key); if (!sc) return null; const g = new THREE.Group(); g.name = name; g.position.copy(farmBuildingMeshes.shed.position);
      sc.children.forEach(node => { if (!re.test(node.name)) return; node.traverse(o => { if (!o.isMesh) return; const c = new THREE.Mesh(o.geometry.clone(), farmGlbMat(o.material)); c.applyMatrix4(o.matrixWorld); c.position.multiplyScalar(FARM_U); c.scale.multiplyScalar(FARM_U); farmShedLook(c); if (/^stock__hoses/.test(node.name)) c.userData.solidPass = 'lies on the floor'; g.add(c); }); });
      if (key === 'shedIn') g.add(farmShedDirt()); farmJoin(g); g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.userData.castLocked = o.userData.fcamKeep = true; } }); farmGroup.add(g); return g;
    }
// The dirt on its floor: one picture over the whole slab (tools/blender/farm/shed_floor.py)
function farmShedDirt() {
      const S = FARM_SHED, t = new THREE.TextureLoader().load('assets/textures/farm/shed_floor_2k.webp', () => { m.visible = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const m = new THREE.MeshStandardMaterial({ name: 'farmShed:dirt', map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.92, visible: false }), straw = new THREE.TextureLoader().load('assets/textures/farm/straw_tile.webp'), o = new THREE.Mesh(new THREE.PlaneGeometry(S.hw * 2 * FARM_U, S.hd * 2 * FARM_U).rotateX(-Math.PI / 2), m); o.position.y = S.floor + 0.003; o.userData.solidPass = 'dirt on the floor';
      // (chaff and straw in the same draw, a fine tile of 2 m: its blades are numbered, a place shows those below its own share: most along the walls and at the mills, next to none in the drive ways)
      straw.wrapS = straw.wrapT = THREE.RepeatWrapping; straw.anisotropy = 8; m.customProgramCacheKey = () => 'farmShedStraw';
      m.onBeforeCompile = q => {
        q.uniforms.shedStraw = { value: straw };
        q.fragmentShader = 'uniform sampler2D shedStraw;\n' + q.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          { vec2 p = (vMapUv - 0.5) * vec2(30.0, -16.0); float wall = min(15.0 - abs(p.x), 8.0 - abs(p.y)), n = 0.5 + 0.25 * sin(p.x * 1.7 + 1.3 * sin(p.y * 1.1)) + 0.25 * sin(p.y * 2.3 + 1.7 * sin(p.x * 0.9)), way = smoothstep(3.3, 2.6, abs(abs(p.x) - 7.5)) * smoothstep(-5.0, -4.0, p.y);
          vec2 mill = (p - vec2(13.5, 0.7)) / vec2(1.5, 2.6); float share = (0.06 + 1.1 * exp(-wall / 0.7) * (0.5 + 0.5 * n)) * (1.0 - 0.9 * way) + 1.15 * exp(-dot(mill, mill)) * (0.5 + 0.5 * n);
          vec4 s = texture2D(shedStraw, p / 2.0); float a = max(s.a * (1.0 - smoothstep(share - 0.04, share + 0.04, s.g)), 0.34 * share * share); vec3 c = mix(vec3(0.50, 0.36, 0.12), vec3(0.84, 0.68, 0.30), clamp((s.r - 0.62) * 2.6, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, c, a); diffuseColor.a = a + diffuseColor.a * (1.0 - a); }`);
      };
      return o;
    }
function farmShedLook(o) {
      const m = o.material; if (/^own\.lens/.test(m.name)) { if (!farmShed.lens.includes(m)) farmShed.lens.push(m); m.emissive.setHex(0xfff0d8); } if (/^own\.pane/.test(m.name)) { farmPane(m, 0.25); }
      farmInTint(o);
    }
function farmShedMill(key) { return Boolean((key === 'mill' || key === 'rollermill') && farmShedMade() && farmShed.mill); }   // (the drawn stand-in is not needed: js/farm.js farmRenderImplements)
function farmShedFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return; const g = farmShedMade(), C = farmShed, S = FARM_SHED; if (!g || !g.userData.still) return;
      if (farmFar('shed', C, C.man > 0 || C.look || C.of !== g || (C.roll[0] > 0 && C.roll[0] < 1) || (C.roll[1] > 0 && C.roll[1] < 1))) return;
      const dt = Math.min(0.1, Math.max(0, (now - (C.t || now)) / 1000)), L = farmInLocal('shed', camera.position, farmShedTmp.l), H = farmInLocal('shed', state.botPos, farmShedTmp.h), F = farmState(); C.t = now;
      const out = Math.hypot(Math.max(0, Math.abs(L.x) - S.hw), Math.max(0, Math.abs(L.z) - S.hd)), low = camera.position.y - g.position.y < S.high * FARM_U, he = Math.abs(H.x) < S.hw && Math.abs(H.z) < S.hd, inside = out <= (he ? S.wall : 0) && low;   // (he is in and the lens comes after him through the wall: the hall was gone for half a second, and what he welds with hung in the air)
      if (C.of !== g) { for (const k of ['hall', 'mill']) if (C[k]) { farmGroup.remove(C[k]); C[k] = null; } C.of = g; }
      if (out < S.load || he) {
        if (!C.hall) C.hall = farmShedPart('shedIn', 'farmShed:hall', /^(fit|stock)__/);
        if (!C.mill && farmGlbLoad('mill')) { C.mill = { flour: farmShedPart('mill', 'farmShed:flour', /^stock__flour/), roller: farmShedPart('mill', 'farmShed:roller', /^stock__roller/) }; C.mill = Object.assign(new THREE.Group(), C.mill); C.mill.add(C.mill.flour, C.mill.roller); farmGroup.add(C.mill); farmRenderImplements(); }
      }
      const sig = [Boolean(farmBarnSolidsHave('shedIn')), Boolean(C.mill), farmShedCorner(), Boolean(F.owned.mill), Boolean(F.owned.rollermill), C.roll[0] >= 1, C.roll[1] >= 1, C.held && state.riding !== C.held].join(); if (sig !== C.sig) { C.sig = sig; farmBuildingObstacles(); }
      // the man door for him; the overhead ones by their buttons, never down on a machine that stands in there
      if (!(C.n = ((C.n || 0) + 1) % 12) || C.of !== C.seen) { const v = farmShedHeld(); C.held = v ? v.id : null; if (v && C.of !== C.seen) { const s = farmBay(v.kind); if (s && state.riding !== v.id) { v.x = s[0]; v.z = s[1]; v.rotY = s[2]; C.held = null; } } C.seen = C.of; }   // (a game closed with the tractor in there: it stands in its bay again)
      const M = S.man, near = (typeof fcamInFarmDoor === 'function' && fcamInFarmDoor('shed', 2.1, S.hd)) || Math.abs(H.x - 2.1) < 1.8 && Math.abs(H.z - S.hd) < M.near, leaf = g.userData.doors.man, was = C.man; C.man = Math.max(0, Math.min(1, C.man + (near ? dt : -dt) * 2.2));
      if (leaf && (was !== C.man || leaf.userData.at !== C.man)) { leaf.userData.at = C.man; const a = farmLifeSmooth(C.man) * M.swing, c = Math.cos(a), n = Math.sin(a), hx = M.hinge * FARM_U, hz = M.z * FARM_U; leaf.rotation.y = a; leaf.position.set(hx - (c * hx + n * hz), 0, hz - (-n * hx + c * hz)); if (typeof solidLookAll === 'function') { leaf.updateMatrixWorld(); for (const o of leaf.children) if (solid.recs.has(o)) solidLookAll(o); } }
      let ajar = false, moved = false; for (let i = 0; i < 2; i++) { const r = C.roll[i], to = Math.max(0, Math.min(1, r + (C.want[i] || (r > 0 && C.held && i === 0) ? dt : -dt) / S.rollS)); if (to !== r) { C.roll[i] = to; farmShedRoll(g, i); moved = true; } if (to > 0.01) ajar = true; if (to !== r && (to === 0 || to === 1)) C.look = 2; }
      if (C.look && !--C.look && typeof solidLookAll === 'function') { g.updateMatrixWorld(true); for (const o of [g.userData.still, ...Object.values(g.userData.doors)]) o.traverse(q => { if (solid.recs.has(q)) solidLookAll(q); }); }   // (where they are now they stand: the tractor waited 10 s for a door that was up)
      const parts = C.roll.some(r => r > 0); if (parts !== C.parts) { C.parts = parts; g.userData.still.visible = !parts; for (const k in g.userData.doors) if (k !== 'man') g.userData.doors[k].visible = parts; if (parts && !moved) farmShedRoll(g, 0); }
      else if (!parts && g.userData.doors.w0.visible) for (const k in g.userData.doors) if (k !== 'man') g.userData.doors[k].visible = false;   // (js/farmmodels.js farmApplyBuildingLook shows every wall again: both doors were drawn twice, their shadows too)
      const show = C.drawn = inside || (out < S.see && L.z > S.hd - 0.2 && (ajar || C.man > 0)); for (const q of g.userData.inner || []) farmInShow(q, show); for (const q of g.userData.small || []) farmInShow(q, out < S.see); farmInShow(C.hall, show); if (farmShedCorner()) { farmShedCornerDress(farmBuildingMeshes.workshop); farmInShow(farmBuildingMeshes.workshop, show); }
      // (its outer sheets and roof behind the white lining: nothing of them shows in there, and from across the hall they came through it as dark dashes)
      if (!g.userData.skin || g.userData.skin.some(o => !o.parent)) { g.userData.skin = []; g.traverse(o => { if (o.isMesh && /^own\.(sheet|roof)/.test(o.material.name)) g.userData.skin.push(o); }); } for (const o of g.userData.skin) farmInShow(o, !inside);
      if (C.mill) { farmInShow(C.mill.flour, show && Boolean(F.owned.mill)); farmInShow(C.mill.roller, show && Boolean(F.owned.rollermill)); farmShedSacks(show && Boolean(F.owned.mill)); }
      const gun = C.gun; if (gun) farmInShow(gun, show && !C.gunOut && farmShedCorner()); if (C.broom) farmInShow(C.broom, show && !C.broomOut);
      if (show && !C.broom && farmGlbScene('shedIn')) { C.broom = farmShedPiece('broom'); if (C.broom) { farmShedV(...S.broom.rail, C.broom.position); C.broom.userData.solidPass = 'hangs on its rail'; scene.add(C.broom); } }
      // its lamps: while somebody is in there; the one real light (the farmhouse's own, he is never in both) hangs over whoever looks
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, on = he || (show && dark > 0.25) || inside; C.k = Math.max(0, Math.min(1, C.k + (on ? dt : -dt) / 0.5)); for (const m of C.lens) m.emissiveIntensity = 2.4 * C.k; farmInGlass(g, show, dt, C.k * dark); { const P = g.userData.panes, q = g.userData.doorPane; if (P && q) { q.opacity = 1 - 0.72 * P.k; q.emissiveIntensity = P.m.emissiveIntensity; } }
      if (on && show) { if (!farmHouse.lamp) { const P = FARM_HOUSE.lamp; farmHouse.lamp = new THREE.PointLight(P.colour, 0, P.distance * FARM_U, P.decay); scene.add(farmHouse.lamp); } const l = farmHouse.lamp, P = S.lamp, c = he ? H : L; farmShedV(Math.max(-11, Math.min(11, c.x)), P.y, Math.max(-4, Math.min(4, c.z)), l.position); l.color.setHex(0xfff1dc); l.intensity = C.k * (P.lit * dark + P.day * (1 - dark)); l.distance = P.distance * FARM_U; l.decay = P.decay; l.visible = l.intensity > 0.01; C.lampOn = true; }
      else if (C.lampOn && farmHouse.lamp) { const P = FARM_HOUSE.lamp; C.lampOn = false; farmHouse.lamp.distance = P.distance * FARM_U; farmHouse.lamp.decay = P.decay; farmHouse.lamp.intensity = 0; farmHouse.lamp.visible = false; }
    }
// The workshop corner, built by js/farm.js as a building of its own: its colours in the corners, no shadows, and the grease gun lying on the bench by itself
function farmShedCornerDress(g) {
      if (g.userData.dressed) return; g.userData.dressed = true; g.traverse(o => { if (o.isMesh) { farmShedLook(o); o.castShadow = false; o.receiveShadow = true; o.userData.castLocked = o.userData.fcamKeep = true; } }); farmJoin(g); if (farmShed.gun) scene.remove(farmShed.gun);
      const gun = farmShed.gun = farmShedPiece('greasegun'); if (gun) { farmShedV(...FARM_SHED.gun.lie, gun.position); gun.rotation.y = 1.3; gun.userData.solidPass = 'lies on the bench'; scene.add(gun); }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmShedFrame);
// Wheels on its slab and ramps, while a door is open (js/vehicles.js asks under each axle)
if (typeof wheelFloorAt === 'function') { const orig = wheelFloorAt; wheelFloorAt = function (x, z) { const y = farmShed.roll[0] > 0 || farmShed.roll[1] > 0 ? farmShedFloorAt(x, z) : null; return y !== null ? y : orig(x, z); }; }

// --- His work in it: he sweeps, sharpens the mower's blades on the grinder, greases a tractor, fills and empties the stone mill
const farmShedSpot = (x, z, dx, dz) => ({ ...farmShedAt(x, z), face: Math.atan2(farmInFlip('shed') * dx, farmInFlip('shed') * dz) });
function farmShedLog() { const X = farm2State(); return X.shedWork || (X.shedWork = {}); }
function farmShedChores(add) {
      if (!farmShedOpen() || !farmShedCorner() || !farmGlbScene('shedIn')) return; const T = farmShedLog(), D = FARM_SHED.days, day = Math.floor(farmDayNow()), due = (k, n) => { if (T[k] === undefined) T[k] = day - n + 2 + n % 3; return day - T[k] >= n; };
      if (due('sweep', D.sweep)) add(34, 'shed:sweep', 'Sweep the workshop in the machine shed', farmShedSweep); if (due('sharp', D.sharp) && !worldNow().frozen) add(35, 'shed:sharpen', 'Sharpen the mower blades', farmShedSharpen);
      if (due('grease', D.grease) && farmMachineOf('tractor') && !state.riding) add(36, 'shed:grease', 'Grease and check the tractor', farmShedGrease);
      if (typeof farmShedWeld === 'function' && farmSite().id !== 'west' && farmWeldPlace() && due('weld', D.weld)) add(37, 'shed:weld', 'Weld the cracked gate hinge', farmShedWeld);
    }
// One stretch of work with both hands where hands(t) says, every frame; false when he was called away
async function farmShedWork(ms, hands, each) {
      const c = keloClock(), fn = () => hands(c()); setKeloReach(fn, ms + 4000); try { while (c() < ms) { await keloNextFrame(); if (each) each(c()); if (state.riding) return false; } return true; } finally { clearKeloReach(fn); }
    }
// A tool in his hands as he walks: at `at` before him (metres, his own frame), turned by `rot`, his hands on it at l and r (the tool's own metres). Drawn where his hands hold it, not set down
// and taken up again between two places as js/items3d.js setCarriedObject does it (that put the broom away as he began to sweep)
// (ms: how long it takes to come there from where it was, seen from him: the hay fork fell from over his head to his hip in one picture)
function farmShedCarry(tool, at, rot, l, r, ms = 0) {
      const L = new THREE.Vector3(), Q = new THREE.Vector3(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), up = new THREE.Quaternion(), P1 = new THREE.Vector3(...at).multiplyScalar(FARM_U), c = keloClock(); let P0 = null, Q0 = null;
      if (ms && tool.parent === scene) { keloGroup.updateWorldMatrix(true, false); keloGroup.getWorldQuaternion(up).invert(); P0 = tool.position.clone().sub(keloGroup.position).applyQuaternion(up); Q0 = up.clone().multiply(tool.quaternion); if (P0.distanceTo(P1) > 2.5 * FARM_U) P0 = null; }
      const fn = () => { keloGroup.updateWorldMatrix(true, false); keloGroup.getWorldQuaternion(up); const k = P0 ? farmLifeSmooth(Math.min(1, c() / ms)) : 1; if (k < 1) { tool.position.lerpVectors(P0, P1, k); tool.quaternion.slerpQuaternions(Q0, q, k).premultiply(up); } else { P0 = null; tool.position.copy(P1); tool.quaternion.copy(up).multiply(q); } tool.position.applyQuaternion(up).add(keloGroup.position); tool.updateMatrixWorld(true); return { l: l ? L.set(...l).applyMatrix4(tool.matrixWorld) : null, r: Q.set(...r).applyMatrix4(tool.matrixWorld) }; };
      tool.visible = true; if (tool.parent !== scene) scene.add(tool); setKeloReach(fn, 10 * 60000, { held: true }); return () => clearKeloReach(fn);
    }
// (what he still carried from another job is set down first: a compressor hose hung over his arm at the grinder)
async function farmShedFree() { if (typeof carriedObject !== 'undefined' && carriedObject) { setCarriedObject(null); await keloHandoffSettled(); } }
// To a place in there and on it to the centimetre: farm2StandAt ends up to 12 cm off, and his arms are short
async function farmShedStand(q) {   // (js/farmbarnwork.js. One step off he takes that step: planned as a walk of its own it was given up now and then, 46 cm short of the flour bin, and he stood there with his hands still)
      await farmShedFree(); const off = () => Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z); if (off() > 1.2 && !(await farm2StandAt(q)) && off() > 1.2) return false;
      if (!(await farmStepIn(q))) return false; await farmFaceTo(q.face); return true;
    }
async function farmShedSweep() {
      const S = FARM_SHED, C = farmShed, up = new THREE.Vector3(0, 1, 0), head = new THREE.Vector3(), top = new THREE.Vector3(), d = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3(); farmSay('Going to sweep the workshop', '🧹', 'Filings, oat chaff and one bolt I have been looking for since spring.');
      if (!(await farmShedStand(farmShedSpot(S.broom.at[0], S.broom.at[1], 0, 1)))) return farmRouteWait('reaching the machine shed'); const broom = farmShedPiece('broom'); if (!broom) return false; const carry = () => farmShedCarry(broom, [0.25, 0.1, 0.27], [0, Math.PI / 2, 0], null, [0, 0.86, 0]);
      const rail = farmShedV(S.broom.rail[0], S.broom.rail[1] + 0.6, S.broom.rail[2] - 0.02);
      try {
        if (!(await farmShedWork(900, () => ({ l: null, r: rail })))) return false; C.broomOut = true;
        for (const [x, z] of S.sweep) {
          carry(); if (!(await farmShedStand(farmShedSpot(x, z, 0, -1)))) return farmRouteWait('sweeping the machine shed'); farmSay('Sweeping the workshop', '🧹', 'Long strokes, everything towards the door.');
          // (the handle's end before his breast, the head pushed out to 75 cm and drawn back; how high his hands are the handle's length says)
          const hands = t => { const k = (t / 1500) % 1, f = k < 0.6 ? farmLifeSmooth(k / 0.6) : 1 - farmLifeSmooth((k - 0.6) / 0.4), side = -0.03 + ((Math.floor(t / 1500) % 3) - 1) * 0.1 * f, lift = k < 0.6 ? 0 : 0.04 * Math.sin((k - 0.6) / 0.4 * Math.PI), hz = 0.45 + 0.3 * f, tz = 0.16 + 0.04 * f;
            farmShedV(x - side, lift, z - hz, head); farmShedV(x, lift + Math.sqrt(1.21 - (hz - tz) ** 2 - side * side), z - tz, top); d.subVectors(top, head).normalize(); broom.position.copy(head); broom.quaternion.setFromUnitVectors(up, d); r.copy(top); l.copy(head).addScaledVector(d, 0.93 * FARM_U); return { l, r }; };
          if (!(await farmShedWork(Math.max(6000, jobMinutesMs(0.8)), hands))) return false;
        }
        carry(); if (!(await farmShedStand(farmShedSpot(S.broom.at[0], S.broom.at[1], 0, 1)))) return false; await farmShedWork(700, () => ({ l: null, r: rail }));
        farmShedLog().sweep = Math.floor(farmDayNow()); farmDiary('Swept the workshop', '🧹', 'I swept the workshop corner of the machine shed from the bench to the door and hung the broom back on its rail.'); return true;
      } finally { clearKeloReach(); scene.remove(broom); C.broomOut = false; }
    }
async function farmShedSharpen() {
      const S = FARM_SHED, G = S.grind, l = new THREE.Vector3(), r = new THREE.Vector3(); farmSay('Going to sharpen the mower blades', '⚙️', 'A dull blade tears the grass. A sharp one cuts it.'); if (!(await farmShedStand(farmShedSpot(G.at[0], G.at[1], 0, -1)))) return farmRouteWait('reaching the grinder');
      const blade = farmShedPiece('blade'); if (!blade) return false; scene.add(blade); const f = farmInFlip('shed');
      try {
        for (let i = 0; i < 4; i++) {
          farmSay('Sharpening the mower blades', '⚙️', i ? `Blade ${i + 1} of 4. The same angle all along, and not too hot.` : 'Shield down. Sparks go down, fingers stay up.'); 
          // (flat on the rest, the end's bevel to the wheel, drawn along it and back; then off it, end over end in his hands, and the other end)
          const ms = Math.max(8000, jobMinutesMs(0.7)), mid = ms / 2, hands = t => { const w = Math.max(0, Math.min(1, (t - mid + 700) / 1400)), turn = farmLifeSmooth(w), off = 0.12 * Math.max(1 - Math.min(1, t / 700), Math.min(1, Math.sin(Math.PI * w) * 1.6)), u = Math.sin(t / 900) * 0.05;
            farmShedV(G.wheel[0] - 0.165 + u, G.wheel[1] + off * 0.5, G.wheel[2] + 0.048 + off, blade.position); blade.rotation.set(0, f < 0 ? Math.PI : 0, turn * Math.PI); blade.updateMatrixWorld(true); const c = Math.cos(turn * Math.PI), a = 0.03 + 0.14 * Math.abs(c); l.set(-a * Math.sign(c || 1), 0, 0.03).applyMatrix4(blade.matrixWorld); r.set((a - 0.1 * Math.abs(c)) * Math.sign(c || 1), 0, 0.03).applyMatrix4(blade.matrixWorld); return { l, r }; };
          const spark = farmShedV(G.wheel[0], G.wheel[1] - 0.01, G.wheel[2] + 0.012); const ok = await farmShedWork(ms, hands, t => { if (t > 800 && Math.abs(t - mid) > 750) metalSparks(spark, 0, -1, 0.25 * f); else metalSparks(null); }); metalSparks(null); if (!ok) return false;
        }
        farmShedLog().sharp = Math.floor(farmDayNow()); farmDiary('Sharpened the mower blades', '⚙️', 'I took the mower\'s blades to the bench grinder and gave every one its edge back, four of them, the same angle on each.'); return true;
      } finally { metalSparks(null); scene.remove(blade); }
    }
// Where a hand's height over the ground meets the tractor's side, from where he stands: { point, spot }
function farmShedGreasePoint(v, along) {
      const m = vehicleMeshes[v.id]; if (!m) return null; const a = v.rotY || 0, ux = Math.cos(a), uz = -Math.sin(a), b = boardingSpot(v), s = Math.sign((b.x - v.x) * uz * -1 + (b.z - v.z) * ux) || 1, nx = -uz * s, nz = ux * s, o = new THREE.Vector3(v.x + ux * along + nx * 7, wheelFloorAt(v.x, v.z) + 0.95 * FARM_U, v.z + uz * along + nz * 7), ray = new THREE.Raycaster(o, new THREE.Vector3(-nx, 0, -nz), 0, 7); m.updateMatrixWorld(true); const h = ray.intersectObject(m, true).find(q => q.object.visible); if (!h) return null;
      return { p: h.point, n: new THREE.Vector3(nx, 0, nz), spot: { x: h.point.x + nx * 0.62 * FARM_U, z: h.point.z + nz * 0.62 * FARM_U, face: Math.atan2(-nx, -nz) } };
    }
// The tractor into the west bay for its greasing: he opens the door by its button, drives in by one curve, and afterwards backs out the way he came and shuts it. False, and it stays on
// the apron: with a tool on, not in its bay, or something in the way. js/farm.js farmDrive takes it out first if he was called away in between
async function farmShedButton(up) { const B = FARM_SHED.bay, p = farmShedV(...(up ? B.up : B.down)); if (!(await farmShedStand(farmShedSpot(...B.at, 0, 1)))) return false; if (!(await farmShedWork(600, () => ({ l: null, r: p })))) return false; farmShed.want[0] = up ? 1 : 0; return farmShedWork(500, () => ({ l: null, r: p })); }
// Its way in: along the front of the shed, one quarter round and straight through the door; as poses half a step apart
function farmShedCurve(p, h, to, R) {
      const x1 = to.x - R, z1 = p.z - R, out = [], step = 0.35, put = (x, z, a) => out.push({ x, z, h: a }); if (Math.abs(h - Math.PI / 2) > 0.1 || x1 < p.x || z1 < to.z) return null;
      for (let x = p.x; x < x1; x += step) put(x, p.z, h + (Math.PI / 2 - h) * (x - p.x) / Math.max(step, x1 - p.x)); const n = Math.ceil(R * Math.PI / 2 / step); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; put(x1 + Math.sin(a) * R, p.z - (1 - Math.cos(a)) * R, Math.PI / 2 + a); }
      for (let z = z1 - step; z > to.z; z -= step) put(to.x, z, Math.PI); put(to.x, to.z, Math.PI); return out;
    }
async function farmShedDriveIn(v) {
      const C = farmShed, S = FARM_SHED, s = farmBay(v.kind), to = farmShedAt(...S.bay.in); if (!s || !FARM_BARE.test(v.kind) || farmToolOn(v.id) || Math.hypot(v.x - s[0], v.z - s[1]) > 1.5 || state.vehicles.some(o => { const p = farmInLocal('shed', o, {}); return o !== v && Math.abs(p.x - S.doors[0]) < 5 && p.z > -6 && p.z < 17; })) return false;
      if (!(await farmShedButton(true)) || !(await farmBoard(v))) { C.want[0] = 0; return false; } await farmUntil(() => C.roll[0] >= 1, 9000); farmBuildingObstacles();
      const me = drvRiding(), way = C.roll[0] >= 1 && me && me.v && farmShedCurve(state.botPos, state.botRotY, to, me.turnR * 1.08); if (!way || !farmPathClear(me, way)) { C.want[0] = 0; await farmUnboard(v); return false; }
      C.way = way.map(q => ({ x: q.x, z: q.z, h: q.h })); farmSay(`Driving the ${farmPlain(v.name).replace(/ with .*$/, '')} in`, '🚜', 'In off the gravel, under the lamps, where the tools are.'); C.moving = true; try { await farmFollow(v, to, farmPaced(way)); } finally { C.moving = false; } await farmUnboard(v); return farmShedHeld() === v;
    }
async function farmShedDriveOut(v) {
      const C = farmShed, W = C.way; C.want[0] = 1; if (!(await farmBoard(v))) return false; await farmUntil(() => C.roll[0] >= 1, 9000); farmBuildingObstacles(); const me = drvRiding(); if (!me) return false;
      const a = W && W[0], back = a ? W.slice().reverse().map(q => ({ ...q, rev: true })) : null, p = state.botPos; if (back) back[0] = { x: p.x, z: p.z, h: state.botRotY, rev: true }; const out = farmShedAt(FARM_SHED.doors[0], 13), way = back && farmPathClear(me, back) ? back : await farmShuntPath(me, out, Math.PI, 'back'); if (!way) return false;
      const e = way[way.length - 1]; C.way = null; let ok = false; C.moving = true; try { ok = await farmFollow(v, { x: e.x, z: e.z }, farmPaced(way)); } finally { C.moving = false; } return ok;
    }
async function farmShedGrease() {
      const S = FARM_SHED, C = farmShed, v = farmMachineOf('tractor'), name = farmPlain(v.name).replace(/ with .*$/, ''), l = new THREE.Vector3(), r = new THREE.Vector3(), lie = farmShedV(S.gun.lie[0], S.gun.lie[1] + 0.02, S.gun.lie[2]); farmSay(`Going to grease the ${name}`, '🛢️', 'Ten minutes with the grease gun, or a week with the parts dealer.'); await farmShedFree(); const inside = farmShedHeld() === v || (await farmShedDriveIn(v)); if (state.riding) return false;
      if (!(await farmShedStand(farmShedSpot(S.gun.at[0], S.gun.at[1], 0, -1)))) return farmRouteWait('reaching the workshop corner'); const gun = farmShedPiece('greasegun'); if (!gun) return false;
      try {
        if (!(await farmShedWork(1100, t => ({ l: null, r: r.copy(lie).setY(lie.y + 0.3 * FARM_U * (1 - farmLifeSmooth(Math.min(1, Math.max(0, t - 250) / 600)))) })))) return false; C.gunOut = true; const carry = () => farmShedCarry(gun, [-0.05, 0.98, 0.46], [0, 1.25, 0], [0, -0.02, 0.05], [0, 0.03, -0.18]); let done = 0; carry();
        for (const along of [1.9 * FARM_U, 0.2 * FARM_U, -1.6 * FARM_U]) {
          const g = farmShedGreasePoint(v, along); if (!g || pointBlocked(g.spot.x, g.spot.z, g.spot)) continue; carry(); if (!(await farm2StandAt(g.spot))) continue; farmSay(`Greasing the ${name}`, '🛢️', done ? 'Next fitting. Wipe it, on with the coupler, three strokes.' : 'Wipe the fitting first, or the dirt goes in with the grease.');
          const y = Math.atan2(-g.n.x, -g.n.z), tip = 0.44 * FARM_U; const hands = t => { const k = farmLifeSmooth(Math.min(1, t / 700)), pump = Math.max(0, Math.sin(t / 260)) * 0.05 * FARM_U; gun.position.copy(g.p).addScaledVector(g.n, tip + (1 - k) * 0.12 * FARM_U); gun.position.y += 0.05 * FARM_U; gun.rotation.set(0, y, 0); gun.updateMatrixWorld(true); l.set(0, 0, -0.03).applyMatrix4(gun.matrixWorld); r.set(0, 0.05, -0.2).applyMatrix4(gun.matrixWorld); r.y += pump; return { l, r }; };
          if (!(await farmShedWork(Math.max(6000, jobMinutesMs(1)), hands))) return false; done++;
        }
        carry(); if (!(await farmShedStand(farmShedSpot(S.gun.at[0], S.gun.at[1], 0, -1)))) return farmRouteWait('reaching the workshop corner'); await farmShedWork(700, () => ({ l: null, r: lie })); scene.remove(gun); C.gunOut = false; if (inside) { farmSay(`Backing the ${name} out`, '🚜', 'Out the way it came.'); if (await farmShedDriveOut(v)) { await farmUnboard(v); await farmShedButton(false); } } if (!done) return false;
        farmShedLog().grease = Math.floor(farmDayNow()); farmDiary(`Greased the ${name}`, '🛢️', `I went round the ${name} with the grease gun, ${done} fittings, and looked for leaks and loose bolts while I was down there.`); return true;
      } finally { clearKeloReach(); scene.remove(gun); C.gunOut = false; }
    }
// At the roller mill, for the hens' mash (js/farm2year.js): one hand on the housing, the other at the wheel that sets the rolls, a bit at a time while it runs
function farmShedRollSpot() { return farmShedOpen() && farmShed.mill && farmState().owned.rollermill ? farmShedSpot(...FARM_SHED.roller.stand, 1, 0) : null; }
async function farmShedMash(run) {
      const S = FARM_SHED.roller, at = farmShedRollSpot(); if (!at || !(await farmShedStand(at))) return run(); const l = farmShedV(...S.wheel), r = farmShedV(...S.rest), c = keloClock(), y = l.y, z = l.z;
      const fn = () => { const a = Math.sin(c() / 900) * 0.8 + 0.4; l.y = y + Math.sin(a) * S.r * FARM_U; l.z = z + Math.cos(a) * S.r * FARM_U; return { l, r }; }; setKeloReach(fn, 30 * 60000); try { return await run(); } finally { clearKeloReach(fn); }
    }
// --- At the stone mill (js/farm.js farmSellAndMill). Six sacks of wheat on its table, one drawing for all of them: full, in his hands, or empty in the crate; they are full again once nobody looks.
// The scoop stands in the flour
function farmShedSacks(show) {
      const C = farmShed, K = FARM_SHED.flour.sacks; if (!C.sacks && show && farmGlbScene('mill')) {
        const one = farmShedPiece('wheatsack'), m = one && one.children[0]; if (!m) return; const geo = m.geometry.clone().applyMatrix4(m.matrix), I = C.sacks = new THREE.InstancedMesh(geo, m.material, 6); I.name = 'farmShed:sacks'; I.userData.solidPass = 'in his hands'; I.userData.ownSize = true; I.frustumCulled = false; I.receiveShadow = true; I.userData.at = []; scene.add(I);
        const s = C.scoop = farmShedPiece('scoop'); s.userData.solidPass = 'stands in the flour'; scene.add(s); farmShedScoop(0); farmShedSacksFull();
      }
      if (!C.sacks) return; if (!show && C.sacksUsed && !C.milling) farmShedSacksFull(); farmInShow(C.sacks, show); farmInShow(C.scoop, show);
    }
const farmShedSackAt = i => { const K = FARM_SHED.flour.sacks; return [K.cols[i % 3], K.y[i < 3 ? 1 : 0], K.z]; };   // (the upper three first)
const farmShedSackT = { p: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ'), s: new THREE.Vector3(), m: new THREE.Matrix4() };
// One of them at a world point, its mouth where `yaw` looks and tipped down by `tip`, `full` 1 to 0; returns where it is
function farmShedSack(i, p, yaw, tip, full) { const T = farmShedSackT; T.q.setFromEuler(T.e.set(tip, yaw, 0)); T.s.set(FARM_U, FARM_U * (0.12 + 0.88 * full), FARM_U); T.m.compose(p, T.q, T.s); farmShed.sacks.setMatrixAt(i, T.m); farmShed.sacks.instanceMatrix.needsUpdate = true; return T.m; }
function farmShedSacksFull() { const yaw = farmInFlip('shed') < 0 ? Math.PI : 0; for (let i = 0; i < 6; i++) farmShedSack(i, farmShedV(...farmShedSackAt(i), farmShedSackT.p), yaw, 0, 1); farmShed.sacksUsed = 0; }
// The scoop through one turn, k 0 to 1: down in the flour, up, over to the sack, tipped into it, back. Returns where his hand holds it
const farmShedScoopT = { a: new THREE.Vector3(), z: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), m: new THREE.Matrix4() };
function farmShedScoop(k) {
      const B = FARM_SHED.flour.bin, T = farmShedScoopT, f = farmInFlip('shed'), e = (a, b) => farmLifeSmooth(Math.max(0, Math.min(1, (k - a) / (b - a)))), over = e(0.3, 0.5) * (1 - e(0.75, 0.95)), up = e(0.15, 0.35) * (1 - e(0.85, 1)), tip = e(0.5, 0.6) * (1 - e(0.7, 0.78)), dig = Math.sin(Math.PI * Math.min(1, k / 0.15)) * 0.03, m = (i, j) => i + (j - i) * over;
      farmShedV(m(B.dig[0], B.bag[0]), B.dig[1] - dig + (B.bag[1] - B.dig[1]) * up, m(B.dig[2], B.bag[2]), T.a); T.z.set(m(0.35, 0.16) * f, m(-0.93 + 0.8 * up, 0.0 - 0.13 * tip), m(0, -0.17) * f).normalize(); T.x.crossVectors(T.y.set(0, 1, 0), T.z).normalize(); T.y.crossVectors(T.z, T.x); T.m.makeBasis(T.x, T.y, T.z);
      const s = farmShed.scoop; s.position.copy(T.a); s.quaternion.setFromRotationMatrix(T.m); s.updateMatrixWorld(true); return T.a;
    }
function farmShedMillSpot() { return farmShedOpen() && farmShed.mill ? farmShedSpot(...FARM_SHED.flour.stand, 1, 0) : null; }
async function farmShedMillWork(phase, run) {   // (phase: setup, unload or bag)
      const C = farmShed; if (!farmShedMillSpot()) return run(); for (let i = 0; i < 40 && !C.sacks; i++) await keloStay(250); if (!C.sacks) return run(); let over = false; const all = run().then(v => { over = true; return v; }, e => { over = true; throw e; });
      try { C.milling = true; if (phase === 'setup') await farmShedFill(() => over); else await farmShedScooping(() => over); } finally { C.milling = false; clearKeloReach(); if (C.scoop) farmShedScoop(0); } return all;
    }
// His hands in the flour: scoop after scoop into the sack on the stool, the other hand on its rim
async function farmShedScooping(over) {
      const B = FARM_SHED.flour.bin, l = new THREE.Vector3(), r = new THREE.Vector3(); if (!(await farmShedStand(farmShedSpot(...B.at, 1, 0)))) return; farmShedV(...B.hold, r); while (!over()) if (!(await farmShedWork(4400, t => { l.copy(farmShedScoop(Math.max(0, Math.min(1, (t - 400) / 4000)))); return { l, r }; }))) return;
    }
// The wheat into the hopper: a sack from the table, up the two steps, over the lip and tipped until it is empty, down again and the empty one into the crate; as many as the time gives him
async function farmShedFill(over) {
      const M = FARM_SHED.flour, K = M.sacks, C = farmShed, t0 = keloClock(), total = jobSetupMs('farm.mill.run') / farmFastK(), p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3(), his = (o, y, z) => o.set(0, y * FARM_U, z * FARM_U).applyQuaternion(keloGroup.quaternion).add(keloGroup.position), hold = m => { l.set(-0.14, 0, -0.2).applyMatrix4(m); r.set(0.14, 0, -0.2).applyMatrix4(m); return { l, r }; };
      if (C.sacksUsed) farmShedSacksFull(); let full = 1;
      for (let i = 0; i < 6 && !(over() && i); i++) {
        const yaw = () => keloGroup.rotation.y, table = farmShedSackAt(i), left = (total - t0()) / (6 - i), move = (ms, from, to) => farmShedWork(ms, t => hold(farmShedSack(i, p.lerpVectors(from, to, farmLifeSmooth(Math.min(1, t / ms))), yaw(), 0, full))), carry = () => setKeloReach(() => { keloGroup.updateWorldMatrix(true, false); return hold(farmShedSack(i, his(p, 0.88, 0.37), yaw(), 0, full)); }, 60000, { held: true });
        full = 1; if (!(await farmShedStand(farmShedSpot(table[0], K.at, 0, 1)))) return; farmShedV(...table, a); C.sacksUsed = i + 1; if (!(await move(650, a, a)) || !(await move(700, a, his(b, 0.88, 0.37)))) return; carry();
        if (!(await farmShedStand(farmShedSpot(...M.stand, 1, 0))) || !(await farmShedStand(farmShedSpot(...M.up, 0, -1)))) return;
        his(a, 0.88, 0.37); farmShedV(M.x, M.lip + 0.09, M.z + 0.24, b); if (!(await move(800, a, b))) return; const ms = Math.max(4200, Math.min(24000, left - 15000));
        // (it lies on the lip and is tipped about it, further as it empties)
        if (!(await farmShedWork(ms, t => { const k = t / ms, e = farmLifeSmooth(Math.min(1, k / 0.35)) * farmLifeSmooth(Math.min(1, (1 - k) / 0.15)), g = 0.9 * e, up = 0.07 + 0.02 * (1 - e), on = 0.02 + 0.03 * e; full = Math.min(full, 1 - Math.max(0, Math.min(1, (k - 0.2) / 0.6))); farmShedV(M.x, M.lip + up * Math.cos(g) - on * Math.sin(g), M.z + 0.26 - on * Math.cos(g) - up * Math.sin(g) + 0.0, p); return hold(farmShedSack(i, p, yaw(), g, full)); }))) return;
        his(b, 0.88, 0.37); a.copy(p); if (!(await move(700, a, b))) return; carry(); if (!(await farmShedStand(farmShedSpot(...M.stand, -1, 0))) || !(await farmShedStand(farmShedSpot(K.crate[0], K.at, 0, 1)))) return;
        his(a, 0.88, 0.37); farmShedV(K.crate[0], K.crate[1] + 0.21, K.z + 0.05, b); if (!(await move(700, a, b))) return; farmShedV(K.crate[0], K.crate[1] + 0.012 + i * 0.02, K.crate[2], a); const c = keloClock(), y = yaw(); clearKeloReach(); while (c() < 260) { await keloNextFrame(); farmShedSack(i, p.lerpVectors(b, a, Math.min(1, c() / 260) ** 2), y, 0, 0); }
      }
    }
