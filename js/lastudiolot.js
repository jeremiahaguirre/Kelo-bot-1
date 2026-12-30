// Kelo-bot-1 — js/lastudiolot.js
// The studio lot's fronts that are models. The backlot's street has three film sets that stand there all the time (tools/blender/studio/set_coffee.py,
// set_saloon.py, set_palace.py; what he does with them: js/lastudio.js LA_SETS): the coffee house (front DINER), the saloon, the picture palace (THEATRE).
// Each is fetched when he or the lens comes near the lot, and takes the place of its plain front where that is not seen: far off or behind the lens.

const LA_STREET_SETS = { DINER: 'cafe_extra', SALOON: 'saloon', THEATRE: 'boulevard_heist' };
// ask: from how near its file is fetched; swap: beyond this nobody sees the change, nearer only out of the picture; done: nothing more to do
const LA_STREET = { ask: 420, swap: 150, small: 45 };   // (from the station on: he is a minute's walk away when they change)

// A front's own frame, like Sound Stage 2's: its set's marks and ways are the same numbers on the street as on the stage (js/lastudio.js laStreetStage)
function laStreetFront(W, name) {
      const bk = W.studio && W.studio.backlot, F = bk && bk.fronts[name], kind = LA_STREET_SETS[name], rec = laStudioGlbCache.get(LA_SETS[kind].file);
      if (!F || F.set || !rec || !rec.scene) return F && F.set || null;
      const st = laStreetStage(W, name), set = laSetMade(st, kind);
      if (!set) return null;
      W.group.add(st.g); F.set = set;
      if (F.plain) { F.plain.removeFromParent(); laDisposeObject(F.plain); F.plain = null; }
      return set;
    }

function laStreetTick(W) {
      const T = W.streetSets || (W.streetSets = { at: 0, done: false, box: new THREE.Box3(), cut: new THREE.Frustum(), m: new THREE.Matrix4() }), bk = W.studio && W.studio.backlot;
      const now = performance.now();
      if (!bk || now - T.at < 500) return;
      T.at = now; laBounceTick();
      const c = camera.position, h = indoorTrip.pos; let left = 0;
      for (const R of W.studio.rooms || []) laStudioRoomTick(W, R, c, h);
      if (W.studio.gate) laGateTick(W, W.studio.gate, c, h);
      for (const F of W.studio.faces || []) laFaceTick(W, F, c, h);
      // (cups, keys and the like are drawn from where one can see them)
      for (const name in LA_STREET_SETS) { const F = bk.fronts[name], H = F && F.set && F.set.userData.hand; if (!H) continue; const on = Math.hypot(c.x - F.x - LA_ORIGIN.x, c.z - F.z - LA_ORIGIN.z) < LA_STREET.small; if (F.small !== on) { F.small = on; for (const k in H) H[k].children[0].visible = on; } }
      if (T.done) return;
      for (const name in LA_STREET_SETS) {
        const F = bk.fronts[name]; if (!F || F.set || F.none) continue;
        left++;
        const x = F.x + LA_ORIGIN.x, z = F.z + LA_ORIGIN.z, off = Math.hypot(c.x - x, c.z - z), near = Math.min(off, h ? Math.hypot(h.x - x, h.z - z) : Infinity);
        if (near > LA_STREET.ask) continue;
        const rec = laStudioGlbCache.get(LA_SETS[LA_STREET_SETS[name]].file);
        if (!rec) { laSetAsk(LA_STREET_SETS[name]); return; }   // (one at a time)
        if (rec.failed) { F.none = true; continue; }
        if (!rec.scene) return;
        if (off < LA_STREET.swap) { T.box.min.set(x - F.w / 2, 0, z - 8); T.box.max.set(x + F.w / 2, F.h + 3, z + 8); T.cut.setFromProjectionMatrix(T.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (T.cut.intersectsBox(T.box)) continue; }
        laStreetFront(W, name);
        return;
      }
      if (!left) T.done = true;
    }

// The rooms he uses for each job, furnished (tools/blender/studio/set_rooms.py: metres, the origin on the floor in the middle of the front, the room at -z):
// the casting and production offices, costume and make-up. W.studio.rooms: { file, shop, inner, plain }. Fetched as he comes near the lot, put in while the roof is on
// or he is far; drawn only when one can see in: the roof off, or the lens before its window
const LA_ROOM = { ask: 420, seen: 42, level: 1.9, exposure: 0.6 };   // (level: how bright the painted lamplight of the halls and shops is drawn)
// A hall's floor: the game's own (js/floors.js: ply sheets, floated concrete with its saw cuts), under the hall's painted light. The model's floor carries only that
// light, at its corners; what the floor is made of shines by it alone, no lamp or sun of the game's adds to it
const LA_HALL_FLOORS = {
  stage1: ['deckboards', { size: [2.44, 1.22], bond: 0.5, color: 0x8c7759, contrast: 1.6, tint: 0.16, relief: 0.8, wear: 0.8, stains: 0.5 }], stage3: ['shopfloor', { color: 0x3a3e43, stains: 0.35, wear: 0.8 }],
  scenic: ['shopfloor', { color: 0x9a978f, wear: 0.9, stains: 0.8 }], props: ['shopfloor', { color: 0x8e8b84, wear: 0.8, stains: 0.6 }], grip: ['shopfloor', { color: 0x85898c, wear: 0.7, stains: 0.5 }]
};
function laHallFloor(R) {
      const id = Object.keys(LA_HOUSES).find(k => LA_HOUSES[k] === R.file), [key, look] = LA_HALL_FLOORS[id] || ['shopfloor', {}], g = R.shop.g;
      const m = floorMaterial(key, { ...look, own: true, air: 0.12, still: undefined, at: [g.position.x + LA_ORIGIN.x, g.position.z + LA_ORIGIN.z] });
      m.userData.laNoShare = true; m.vertexColors = true; m.defines = { ...m.defines, KELO_LINEAR_COLORS: '' }; if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m);
      m.color.convertSRGBToLinear(); m.emissive.setScalar(1);
      m.onBeforeCompile = function (sh, r) { floorShader.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= diffuseColor.rgb; diffuseColor.rgb = vec3( 0.0 );'); };
      m.customProgramCacheKey = () => 'keloFloor|hall';
      return m;
    }
const laHallLevel = (m, v) => { if (m.isMeshBasicMaterial) m.color.setScalar(v); else m.emissiveIntensity = v; };
function laStudioRoomIn(W, R) {
      const rec = laStudioGlbCache.get(R.file);
      if (R.room || !rec || !rec.scene) return R.room || null;
      const g = new THREE.Group(), body = rec.scene.clone(true); g.name = 'la-room-' + R.file.replace(/^room-|\.glb$/g, ''); g.userData.laKeep = true;
      const mats = laSetDress(body, R.door ? { floor: laHallFloor(R) } : null, !laLowShadows()), U = R.inner.userData.frRoom; if (U) mats.forEach(m => { if (!m.transparent) laFrRoomLit(m, U); });   // (lit by its ceiling's panels, js/lafronts.js: by night one sees the room through its windows)
      body.traverse(o => { if (o.isMesh) o.userData.keloStandIn = true; });   // (one mesh a kind of surface: the follow view must not fade the whole room for one chair)
      if (R.door || R.painted) { R.lit = new Set(); body.traverse(o => { if (o.isMesh && (o.material.isMeshBasicMaterial || o.material.userData.floor)) { laHallLevel(o.material, LA_ROOM.level); R.lit.add(o.material); } }); }
      g.add(body); R.inner.add(g); laOnLayers(g);
      if (R.plain) { R.plain.removeFromParent(); laDisposeObject(R.plain); R.plain = null; }
      return (R.room = g);
    }
function laStudioRoomTick(W, R, c, h) {
      const g = R.shop.g.position, x = g.x + LA_ORIGIN.x, z = g.z + LA_ORIGIN.z, off = Math.hypot(c.x - x, c.z - z), roof = R.roof || (R.roof = (W.roofs || []).find(r => r.group === R.shop.g)), shut = !roof || roof.roof.visible;
      if (!R.room) { if (Math.min(off, h ? Math.hypot(h.x - x, h.z - z) : Infinity) < LA_ROOM.ask) { if (!laStudioGlbCache.get(R.file)) laLoadStudioGlb(R.file); else if (shut) laStudioRoomIn(W, R); } return; }
      if (R.door || R.wide) { R.shut = shut; return; }   // (laHousesFrame)
      const on = !shut || off < LA_ROOM.seen; if (R.room.visible !== on) { R.room.visible = on; R.room.userData.solidKept = !on; }
    }
// The gate to the boulevard with the guard's room in its east pier, and the railing along the front, one bay of it drawn over and over (tools/blender/studio/set_lot.py gate, rail).
// They take the plain ones' place as the backlot's fronts do: far off or out of the picture
const LA_GATE = { files: ['lot-gate.glb', 'lot-rail.glb'], bay: 6.4, pier: 9.4 };
function laGateTick(W, G, c, h) {
      if (G.set) return;
      const x = G.x + LA_ORIGIN.x, z = G.z + LA_ORIGIN.z, off = Math.hypot(c.x - x, c.z - z);
      if (Math.min(off, h ? Math.hypot(h.x - x, h.z - z) : Infinity) > LA_STREET.ask) return;
      const recs = LA_GATE.files.map(f => laStudioGlbCache.get(f)), ask = recs.findIndex(r => !r);
      if (ask >= 0) { laLoadStudioGlb(LA_GATE.files[ask]); return; }
      if (recs.some(r => !r.scene)) return;
      const T = W.streetSets; T.box.min.set(G.x0 + LA_ORIGIN.x, 0, z - 4); T.box.max.set(G.x1 + LA_ORIGIN.x, 11, z + 3); T.cut.setFromProjectionMatrix(T.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (off > LA_STREET.swap || !T.cut.intersectsBox(T.box)) laGateIn(W, G);
    }
function laGateIn(W, G) {
      if (G.set) return;
      const [gate, rail] = LA_GATE.files.map(f => laStudioGlbCache.get(f).scene.clone(true)), g = new THREE.Group(), low = laLowShadows(), y = 0.1; g.name = 'la-studio-gate'; g.userData.laKeep = true;
      [gate, rail].forEach(b => { const M = [...laSetDress(b, null, !low).values()]; M.forEach(laBounceLit); laPaintedLight(W, M.filter(m => m.isMeshBasicMaterial), 0.85, 0.78, 0.9); }); gate.position.set(G.x, y, G.z); g.add(gate);
      const at = [], m = new THREE.Matrix4(), q = new THREE.Matrix4();
      for (const [a, b, turn] of [[G.x0, G.x - LA_GATE.pier, 0], [G.x1, G.x + LA_GATE.pier, Math.PI]]) { const L = Math.abs(b - a), n = Math.round(L / LA_GATE.bay), s = L / n / LA_GATE.bay; for (let i = 0; i < n; i++) at.push(new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(LA_U * s, LA_U, LA_U)).setPosition(a + (b - a) * i / n, y, G.z)); }
      rail.scale.setScalar(1); rail.updateMatrixWorld(true);
      rail.traverse(o => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material, at.length); at.forEach((M, i) => im.setMatrixAt(i, m.multiplyMatrices(M, q.copy(o.matrixWorld)))); if (typeof perfInstanceBounds === 'function') perfInstanceBounds(im); im.castShadow = o.castShadow; im.receiveShadow = true; im.userData = { laKeep: true, realModel: true, castLocked: true }; im.name = 'la-studio-rail'; g.add(im); });
      G.parent.add(g); laOnLayers(g); G.plain.removeFromParent(); laDisposeObject(G.plain); G.plain = null; G.set = g;
    }

// The light the sunlit ground throws back at the walls. By day the game has the sun and the sky's picture; a wall in the shade has the paving before it
// too, in life the most of its light: without it the stages' fronts, which look north, were nearly black at noon (40 of 255 beside paving of 140). Nothing at
// night and in rain, nothing on what looks up. For the lot's own outsides alone: a material used elsewhere as well gets a copy (as js/lafronts.js laFrRooms)
const LA_BOUNCE = { laBounce: { value: new THREE.Color(0, 0, 0) } }, LA_BOUNCE_GROUND = 0.34, laBounced = new WeakSet();   // (how much of the light concrete and pale asphalt give back)
function laBounceLit(mat) {
      if (!mat || !mat.isMeshStandardMaterial || laBounced.has(mat)) return mat;
      const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey, plain = prev === THREE.Material.prototype.onBeforeCompile;
      mat.onBeforeCompile = function (sh, r) {
        if (!plain) prev.call(this, sh, r);
        Object.assign(sh.uniforms, LA_BOUNCE);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 laBounce;')
          .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n\tirradiance += laBounce * ( 0.5 - 0.5 * dot( normal, viewMatrix[ 1 ].xyz ) );');
      };
      // (js/twins.js draws things of one look in one go, and tells the walls' shaders apart by the last letter of their key; without the mark every copy here was a draw of its own)
      const joins = plain || mat.userData.batchOwn === prev, was = plain ? '' : key.call({ onBeforeCompile: prev }), end = plain ? 'B' : String.fromCharCode(was.charCodeAt(was.length - 1) + 64);
      mat.customProgramCacheKey = () => was + '|laBounce' + end;
      if (joins) mat.userData.batchOwn = mat.onBeforeCompile;
      laBounced.add(mat); mat.needsUpdate = true;
      return mat;
    }
function laBounceTick() {
      const c = LA_BOUNCE.laBounce.value, up = typeof SKY_STATE !== 'undefined' && SKY_STATE.lightDir ? Math.max(0, SKY_STATE.lightDir.y) : 1, night = typeof SKY_STATE !== 'undefined' ? SKY_STATE.night || 0 : 0;
      c.copy(sunLight.color).multiplyScalar(sunLight.intensity * up * LA_BOUNCE_GROUND * (1 - night));
    }
// LA stands and is dressed (js/lamap.js laBuildWorldSteps, after the rooms' light)
function laLotLight(W) {
      if (!W.studio) return;
      const roots = [W.group.getObjectByName('la-studio-north'), W.group.getObjectByName('la-studio-south'), W.studio.stage && W.studio.stage.g, ...(W.studio.rooms || []).map(R => R.shop.g)].filter(Boolean), uses = new Map(), mine = new Map(), list = [], copies = new Map(), seen = new Set();
      W.group.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material)) uses.set(o.material, (uses.get(o.material) || 0) + 1); });
      const linings = new Set((W.roofs || []).flatMap(r => r.lining || [])), walk = o => {
        if (seen.has(o) || o.userData && (o.userData.laInterior || o.userData.laRoof)) return; seen.add(o);
        const m = o.isMesh && o.material; if (m && m.isMeshStandardMaterial && !m.userData.floor && !(m.transparent && m.opacity < 0.85) && !linings.has(m) && m !== laHouseDark) { list.push(o); mine.set(m, (mine.get(m) || 0) + 1); }
        o.children.forEach(walk);
      };
      roots.forEach(walk);
      const M = laMaterials(), big = new Set([M.stucco, M.concrete, M.concreteDark, M.steel]);   // (of what the whole town uses, only what is wall here: every copy is a drawing more)
      for (const o of list) {
        const src = o.material; if (laBounced.has(src) || (mine.get(src) !== uses.get(src) && !big.has(src))) continue;
        if (mine.get(src) === uses.get(src)) { laBounceLit(src); continue; }
        if (!copies.has(src)) {
          const own = src.userData; src.userData = {}; const c = src.clone(); src.userData = own; c.userData = { ...own }; c.onBeforeCompile = src.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(src, 'customProgramCacheKey')) c.customProgramCacheKey = src.customProgramCacheKey;
          copies.set(src, laBounceLit(c)); if (W.frCopies) W.frCopies.push({ src, c, v: src.version });   // (its picture may load later)
        }
        o.material = copies.get(src);
      }
      laBounceTick();
    }

// The outsides after his drawing (tools/blender/studio/set_fronts.py): the casting offices' front and upper storey, the stages' gables, names, pipes and stairs, and what stands
// before the stages. They take the plain ones' place as the gate does: far off or out of the picture. A model's part Front stands always, its part Roof belongs to the
// building's roof: it is away while one looks in from above. wash: the lamps' light on the wall, nothing by day; the rooms upstairs are brighter after dark
function laFaceMats(W) {
      if (W.faceMats) return W.faceMats;
      const own = m => { m.userData.laNoShare = true; return m; }, night = o => { (W.nightMats = W.nightMats || []).push(o); return o.mat; };
      const wall = own(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9 })); if (typeof matchRendererEncoding === 'function') matchRendererEncoding(wall); if (typeof finishMaterial === 'function') { finishMaterial(wall, 'plaster'); laFaceMean(wall.map, wall.color); laBounceLit(wall); }   // (the paint is the model's: the plaster's own picture must not darken it)
      const pane = own(laPolNightMat(W, { color: 0x1b2226, emissive: 0xffab45, on: 0.12, day: 0, roughness: 0.12 })); pane.transparent = true; pane.opacity = 0.34; pane.depthWrite = false;
      const wash = own(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      if (typeof matchRendererEncoding === 'function') matchRendererEncoding(wash);
      const satin = laBounceLit(own(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.42 }))); if (typeof matchRendererEncoding === 'function') matchRendererEncoding(satin);   // (one paint for every front, truck, lamp and case)
      return (W.faceMats = { wall, satin, window: pane, night: own(laPolNightMat(W, { color: 0xf3ead6, emissive: 0xffc06a, on: 0.95, day: 0.05 })), wash: night({ mat: wash, prop: 'opacity', on: 0.8, day: 0 }) });
    }
// What a drawn picture takes off the paint, each colour for itself (linear light): out = one over it
function laFaceMean(tex, out) {
      const im = tex && tex.image; if (!im || !im.width) return out;
      const c = document.createElement('canvas'), x = (c.width = c.height = 8, c.getContext('2d')); x.drawImage(im, 0, 0, 8, 8);
      const d = x.getImageData(0, 0, 8, 8).data, k = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let q = 0; q < 3; q++) k[q] += Math.pow(d[i + q] / 255, 2.2) / 64;
      return out.setRGB(...k.map(v => 1 / Math.min(1, Math.max(0.25, v))));
    }
// The plaster's picture laid out on a model's walls: a repeat every 2.5 m, from the way each face looks (the files carry no picture places)
function laFaceUv(g) {
      if (!g || g.attributes.uv) return; const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), s = g.userData.metres || 1;
      for (let i = 0; i < p.count; i++) { const side = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)), flat = Math.abs(n.getY(i)) > 0.7; uv[i * 2] = (side && !flat ? p.getZ(i) : p.getX(i)) * s / 2.5; uv[i * 2 + 1] = (flat ? p.getZ(i) : p.getY(i)) * s / 2.5; }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
// Rooms and lamps whose light is painted on them: day and night, the level they are drawn at. After dark the picture is taken brighter, so they need less, and lamplight
// is warmer than the daylight that is in a room by day (warm: 0 to 1)
function laPaintedLight(W, mats, day, on, warm) {
      const lit = { set level(n) { const v = day + (on - day) * n, w = warm * n; mats.forEach(m => m.color.setRGB(v, v * (1 - 0.33 * w), v * (1 - 0.66 * w))); } }; lit.level = 0;
      (W.nightMats = W.nightMats || []).push({ mat: lit, prop: 'level', on: 1, day: 0 });
    }
function laFaceAdd(W, F) {
      const g = F.shop.g.position; W.studio = W.studio || {};
      (W.studio.faces = W.studio.faces || []).push({ ...F, files: [F.file], x: g.x, z: g.z, half: F.shop.Wd / 2 + 4, deep: F.shop.D, turned: Math.cos(F.shop.g.rotation.y) < 0 });
    }
function laFaceTick(W, F, c, h) {
      if (F.set || F.none) return;
      const x = F.x + LA_ORIGIN.x, z = F.z + LA_ORIGIN.z, off = Math.hypot(c.x - x, c.z - z);
      if (Math.min(off, h ? Math.hypot(h.x - x, h.z - z) : Infinity) > LA_STREET.ask) return;
      const recs = F.files.map(f => laStudioGlbCache.get(f)), ask = recs.findIndex(r => !r);
      if (ask >= 0) { laLoadStudioGlb(F.files[ask]); return; }
      if (recs.some(r => r.failed)) { F.none = true; return; }
      if (recs.some(r => !r.scene)) return;
      const T = W.streetSets, a = F.turned ? -4 : F.deep + 1, b = F.turned ? F.deep + 1 : 4;
      T.box.min.set(x - F.half, 0, z - a); T.box.max.set(x + F.half, F.h, z + b); T.cut.setFromProjectionMatrix(T.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const roof = F.shop && (W.roofs || []).find(r => r.group === F.shop.g);
      if ((off > LA_STREET.swap || !T.cut.intersectsBox(T.box)) && (!roof || roof.roof.visible)) laFaceIn(W, F);
    }
function laFaceIn(W, F) {
      if (F.set) return;
      if (F.make) { F.set = F.make(); return; }
      const body = laStudioGlbCache.get(F.file).scene.clone(true), mats = laSetDress(body, laFaceMats(W), !laLowShadows()), front = body.getObjectByName('Front'), top = body.getObjectByName('Roof'), roof = (W.roofs || []).find(r => r.group === F.shop.g);
      body.traverse(o => { if (o.isMesh && o.material === W.faceMats.wall) { o.geometry.userData.metres = o.scale.x; laFaceUv(o.geometry); } });   // (the file's corners are parts of the mesh's own box: tools/blender/studio/shrink.mjs)
      for (const o of [front, top]) { o.removeFromParent(); o.scale.setScalar(LA_U); o.userData.laKeep = true; }
      mats.forEach(m => { if (!m.transparent) laBounceLit(m); });
      const far = [...mats.values()].filter(m => m.isMeshBasicMaterial && m !== W.faceMats.wash);
      if (far.length) { laPaintedLight(W, far, 0.8, 1.05, 1); }
      // (no shadow of their own: fronts, pipes and bars lie on a wall that throws one, a stage's gable fields stand under the roof's edge)
      const flat = /front\d/.test(F.file) ? /^(Front_|Roof_wall$)/ : /_satin$/; for (const q of [front, top]) q.traverse(o => { if (o.isMesh && flat.test(o.name)) o.castShadow = false; });
      front.name = 'la-front-' + F.file.replace(/^lot-|\.glb$/g, ''); F.shop.g.add(front); (roof ? roof.roof : F.shop.g).add(top); laOnLayers(front); laOnLayers(top);
      for (const p of F.plain) { p.removeFromParent(); laDisposeObject(p); } F.plain = [];
      F.set = front; laFrontsJoin(W);
    }
// What stands before the stages, off the painted walk and the ways to the doors: each stage's lamps on their stands, tower and cases on the side away from its small door, three trucks
const LA_YARD = { trucks: [[-94, 87, Math.PI / 2], [-63, 81, Math.PI + 0.12], [24, 87, -Math.PI / 2]], beside: { 1: -2, 2: 27, 3: -2 } };   // (beside: from the front's middle to the yard's own zero, units; its things lie 5 to 19 to the west of that)
function laYardAdd(W, g, stages) {
      const cx = st => (st.x0 + st.x1) / 2, at = { 'lot-yard.glb': stages.map(st => [cx(st) + LA_YARD.beside[st.n], st.z0, Math.PI]), 'lot-truck.glb': LA_YARD.trucks };
      stages.forEach(st => { const x = cx(st) + LA_YARD.beside[st.n]; (W.poolSpots = W.poolSpots || []).push({ x: x - 6, y: 0.1, z: st.z0 - 8, size: 9, k: 0.8 }, { x: x - 12, y: 0.1, z: st.z0 - 8, size: 9, k: 0.8 }); });
      laYardPut(W, g, 'la-studio-yard', at, { x: (stages[0].x0 + stages[2].x1) / 2, z: 80, half: (stages[2].x1 - stages[0].x0) / 2, deep: 26 });
    }
// Behind the gate, as in his drawing: a camera crane, lamps on their stands, cases and chairs in the yard's west half, a truck along the costume house. His ways
// (js/lastudio.js castingPts, costumePts, backlotPts) and the drive go free past them
const LA_YARD_IN = { gear: [-26, 9, 0.5], truck: [0.6, 4.4, 0] };
function laYardInAdd(W, g, fronts) {
      W.studio = W.studio || {}; W.studio.faces = W.studio.faces || [];
      const [x, z] = LA_YARD_IN.gear; (W.poolSpots = W.poolSpots || []).push({ x: x + 5, y: 0.1, z: z + 6, size: 9, k: 0.8 }, { x: x - 2, y: 0.1, z: z + 6, size: 9, k: 0.8 });
      const F = fronts && fronts['POST OFFICE'], at = { 'lot-gear.glb': [LA_YARD_IN.gear], 'lot-truck.glb': [LA_YARD_IN.truck] }; if (F) at['lot-backs.glb'] = [[F.x, F.z + LA_BACKS, 0]];
      laYardPut(W, g, 'la-studio-yard-in', at, { x: -25, z: -2, half: 78, deep: 18 });
    }
// Things of the lot that stand still and share their paint, as one drawing a paint: put = [mesh, its place]
function laLotJoin(put, name) {
      const by = new Map(), v = new THREE.Vector3(), q = new THREE.Matrix3(), out = [];
      for (const p of put) { const k = p[0].material; if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
      for (const [mat, list] of by) {
        const n = list.reduce((t, [o]) => t + o.geometry.attributes.position.count, 0), ni = list.reduce((t, [o]) => t + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count), 0), uv = list.every(([o]) => o.geometry.attributes.uv);
        const P = new Float32Array(n * 3), N9 = new Int8Array(n * 3), C = new Uint8Array(n * 3), T = uv ? new Float32Array(n * 2) : null, I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
        for (const [o, M] of list) {
          const g = o.geometry, p = g.attributes.position, r = g.attributes.normal, c = g.attributes.color, x = g.index; q.getNormalMatrix(M);
          for (let i = 0; i < p.count; i++) {
            const e = (a + i) * 3; v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, e); v.fromBufferAttribute(r, i).applyMatrix3(q).normalize(); N9[e] = Math.round(v.x * 127); N9[e + 1] = Math.round(v.y * 127); N9[e + 2] = Math.round(v.z * 127);
            C[e] = c ? Math.round(c.getX(i) * 255) : 255; C[e + 1] = c ? Math.round(c.getY(i) * 255) : 255; C[e + 2] = c ? Math.round(c.getZ(i) * 255) : 255; if (T) { T[(a + i) * 2] = g.attributes.uv.getX(i); T[(a + i) * 2 + 1] = g.attributes.uv.getY(i); }
          }
          const k = x ? x.count : p.count; for (let i = 0; i < k; i++) I[b + i] = a + (x ? x.getX(i) : i); a += p.count; b += k;
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N9, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); if (T) g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
        const o = new THREE.Mesh(g, mat); o.name = name; o.castShadow = list.some(([m]) => m.castShadow); o.receiveShadow = list.some(([m]) => m.receiveShadow); o.userData = { laKeep: true, realModel: true, castLocked: true }; out.push(o);
      }
      return out;
    }
// The three stages' fronts stand always and share their paint: once all three are there they are four drawings, not twelve
function laFrontsJoin(W) {
      const L = (W.studio.faces || []).filter(F => /front\d/.test(F.file || '')), W0 = L[0] && L[0].shop.g.parent; if (W.frontsJoined || L.length < 3 || !W0 || L.some(F => !F.set)) return;
      W.frontsJoined = true; W0.updateWorldMatrix(true, true); const put = [], inv = W0.matrixWorld.clone().invert();
      for (const F of L) F.set.traverse(o => { if (o.isMesh) put.push([o, inv.clone().multiply(o.matrixWorld)]); });
      const all = new THREE.Group(); all.name = 'la-stage-fronts'; all.userData.laKeep = true; laLotJoin(put, 'la-stage-fronts').forEach(o => all.add(o)); W0.add(all); laOnLayers(all); for (const F of L) { F.set.removeFromParent(); F.set = all; }
    }
// at: file -> places [x, z, turned by]; they come as one group the way the gate does; each model drawn once for all its places
function laYardPut(W, g, name, at, box) {
      W.studio.faces.push({ files: Object.keys(at), plain: [], ...box, turned: true, h: 12, make: () => {
        const all = new THREE.Group(), put = [], m = new THREE.Matrix4(); all.name = name; all.userData.laKeep = true;
        for (const f in at) { const b = laStudioGlbCache.get(f).scene.clone(true); laSetDress(b, laFaceMats(W), !laLowShadows()).forEach(laBounceLit); b.scale.setScalar(1); b.updateMatrixWorld(true);
          b.traverse(o => { if (o.isMesh) at[f].forEach(([x, z, ry]) => put.push([o, m.clone().makeRotationY(ry).scale(new THREE.Vector3(LA_U, LA_U, LA_U)).setPosition(x, 0.1, z).multiply(o.matrixWorld)])); }); }
        laLotJoin(put, name).forEach(o => all.add(o));
        g.add(all); laOnLayers(all); return all; } });
    }

// The street's fronts from behind (set_fronts.py backs): the yard saw POST OFFICE and BAKERY as one flat orange wall. 0.32: half as thick as the front's own wall
const LA_BACKS = 0.2;

// Stage 2's big door stands half open too: what one sees behind it is the sound lock (tools/blender/studio/set_lot.py stage2: only its insides, seen from before the door). While
// the lens is in the hall the door is whole and lined, as before (plug); it stays shut for him at all times: his way in is the small door
const LA_LOCK = { file: 'lot-stage2.glb', x0: -8.5, x1: 2.5, h: 7.4 };
function laLockAdd(W) {
      const t = W.studio.stage, inner = new THREE.Group(); if (!t || !t.plug) return; inner.position.y = t.F; inner.userData.laKeep = true; t.g.add(inner); inner.visible = false;
      (W.studio.rooms = W.studio.rooms || []).push({ file: LA_LOCK.file, shop: { g: t.g, F: t.F, Wd: t.w, D: t.d }, inner, lock: t.plug, wide: [LA_LOCK.x0, LA_LOCK.x1, LA_LOCK.h], painted: true });
      for (const st of [-101.9, -39, 23.9]) (W.poolSpots = W.poolSpots || []).push({ x: st - (st === -39 ? -3 : 2), y: 0.1, z: 105.7 - 5, size: 13, k: 1 });   // (the halls' light on the ground before their doors)
    }

// The hall's own things and its crew stand where the lock is: none of them is drawn while one looks at it from outside, and what is hidden costs nothing
function laLockCrew(W, R, open) {
      const st = W.studio.stage, C = st.crew || {}; if (!open && !R.hid) return;
      if (st.inner && st.inner.visible === open) { st.inner.visible = !open; st.inner.userData.solidKept = open; }
      for (const k in C) { const P = C[k] && C[k].userData.person; if (P) { P.behind = open; if (open) P.root.visible = false; } }
      // (cameras, lamps and the like that stand on their own in the same place)
      if (open && !R.hid) R.away = st.g.children.filter(o => o !== st.inner && o !== R.inner && o !== st.plug && o.visible && o.position.z < -1 && o.position.z > -9.5);
      if (open !== !!R.hid) R.away.forEach(o => { o.visible = !open; o.userData.solidKept = open; });
      R.hid = open;
    }

// A working building of the lot (tools/blender/studio/set_lot.py: lot-<id>.glb): the shell with its big door drawn up, the furnished hall behind it, its lamps' light painted on.
// door: [from, to, height] in the shell's own units. It is drawn whenever the lens is before the door or in the hall: nothing of it comes and goes to be seen
const LA_HOUSES = { stage1: 'lot-stage1.glb', scenic: 'lot-scenic.glb', props: 'lot-props.glb', stage3: 'lot-stage3.glb', grip: 'lot-grip.glb' };
let laHouseDark = null;
function laStudioHouse(W, o) {
      const dark = laHouseDark || (laHouseDark = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.95 })), file = LA_HOUSES[o.id];
      const sh = laShopShell(W, { ...o, inner: dark, ceiling: dark }), f = new THREE.Group(), inner = new THREE.Group();
      laFrontWall(f, o.Wd, o.H, [{ x0: o.door[0], x1: o.door[1], y0: 0, y1: o.door[2] }], o.wall); sh.g.add(f);
      inner.position.y = sh.F; inner.userData.laKeep = true; sh.g.add(inner);
      W.studio = W.studio || {}; (W.studio.rooms = W.studio.rooms || []).push({ file, shop: sh, inner, door: o.door });
      return sh;
    }
// Asked every frame (a turn of the lens is quicker than the lot's own half second): is the lens in the hall, or before its door with the door in the picture? The door
// is taken 4 u larger all round, so that the hall is there before its door comes in
function laHousesFrame(W) {
      const T = W.houses || (W.houses = { cut: new THREE.Frustum(), m: new THREE.Matrix4(), list: null }), c = camera.position;
      if (!T.list) T.list = W.studio.rooms.filter(R => R.door || R.wide);
      let asked = false;
      for (const R of T.list) {
        if (!R.room) continue;
        const g = R.shop.g, cs = Math.cos(g.rotation.y), sn = Math.sin(g.rotation.y), dx = c.x - g.position.x - LA_ORIGIN.x, dz = c.z - g.position.z - LA_ORIGIN.z, x = dx * cs - dz * sn, z = dx * sn + dz * cs;
        let on = !R.lock && (R.shut === false || (z <= 0.5 && z > -R.shop.D && Math.abs(x) < R.shop.Wd / 2));
        if (!on && z > 0 && !(R.lock && R.shut === false)) {
          if (!asked) { asked = true; T.cut.setFromProjectionMatrix(T.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
          if (!R.box) { const D = R.door || R.wide, m = (D[0] + D[1]) / 2, p = laShopToLocal(R.shop, m, 0), r = (D[1] - D[0]) / 2 + 4; R.box = new THREE.Box3(new THREE.Vector3(p.x + LA_ORIGIN.x - r, -2, p.z + LA_ORIGIN.z - 4), new THREE.Vector3(p.x + LA_ORIGIN.x + r, D[2] + 4, p.z + LA_ORIGIN.z + 4)); }
          on = T.cut.intersectsBox(R.box);
        }
        if (R.lock) { const open = z > 0 && R.shut !== false; if (R.lock.visible === open) { R.lock.visible = !open; R.lock.userData.solidKept = open; R.inner.visible = open; } laLockCrew(W, R, open); }
        if (R.room.visible !== on) { R.room.visible = on; R.room.userData.solidKept = !on; }
        // (the picture is taken brighter after dark, and on Low: a hall whose light is painted on would be brighter by night than by day)
        if (on && R.lit) { const k = Math.min(1, LA_ROOM.exposure / Math.max(0.05, renderer.toneMappingExposure)); if (R.k === undefined || Math.abs(k - R.k) > 0.01) { R.k = k; R.lit.forEach(m => laHallLevel(m, LA_ROOM.level * k)); } }
      }
    }
// (for a check: both rooms and the three fronts, now)
async function laStreetRooms(W) { if (W.studio.gate) { for (const f of LA_GATE.files) await laLoadStudioGlb(f); laGateIn(W, W.studio.gate); } for (const F of W.studio.faces || []) { for (const f of F.files) await laLoadStudioGlb(f); laFaceIn(W, F); } for (const R of W.studio.rooms) { await laLoadStudioGlb(R.file); laStudioRoomIn(W, R); } for (const n in LA_STREET_SETS) { await laSetAsk(LA_STREET_SETS[n]); laStreetFront(W, n); } }
