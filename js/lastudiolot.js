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
      T.at = now;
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
function laStudioRoomIn(W, R) {
      const rec = laStudioGlbCache.get(R.file);
      if (R.room || !rec || !rec.scene) return R.room || null;
      const g = new THREE.Group(), body = rec.scene.clone(true); g.name = 'la-room-' + R.file.replace(/^room-|\.glb$/g, ''); g.userData.laKeep = true;
      laSetDress(body, null, !laLowShadows()); body.traverse(o => { if (o.isMesh) o.userData.keloStandIn = true; });   // (one mesh a kind of surface: the follow view must not fade the whole room for one chair)
      if (R.door) { R.lit = new Set(); body.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) { o.material.color.setScalar(LA_ROOM.level); R.lit.add(o.material); } }); }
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
const LA_GATE = { files: ['lot-gate.glb', 'lot-rail.glb'], bay: 6.4, pier: 8.4 };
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
      laSetDress(gate, null, !low); laSetDress(rail, null, !low); gate.position.set(G.x, y, G.z); g.add(gate);
      const at = [], m = new THREE.Matrix4(), q = new THREE.Matrix4();
      for (const [a, b, turn] of [[G.x0, G.x - LA_GATE.pier, 0], [G.x1, G.x + LA_GATE.pier, Math.PI]]) { const L = Math.abs(b - a), n = Math.round(L / LA_GATE.bay), s = L / n / LA_GATE.bay; for (let i = 0; i < n; i++) at.push(new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(LA_U * s, LA_U, LA_U)).setPosition(a + (b - a) * i / n, y, G.z)); }
      rail.scale.setScalar(1); rail.updateMatrixWorld(true);
      rail.traverse(o => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material, at.length); at.forEach((M, i) => im.setMatrixAt(i, m.multiplyMatrices(M, q.copy(o.matrixWorld)))); if (typeof perfInstanceBounds === 'function') perfInstanceBounds(im); im.castShadow = o.castShadow; im.receiveShadow = true; im.userData = { laKeep: true, realModel: true, castLocked: true }; im.name = 'la-studio-rail'; g.add(im); });
      G.parent.add(g); laOnLayers(g); G.plain.removeFromParent(); laDisposeObject(G.plain); G.plain = null; G.set = g;
    }

// The outsides after his drawing (tools/blender/studio/set_fronts.py): the casting offices' front and upper storey, the stages' gables, names, pipes and stairs, and what stands
// before the stages. They take the plain ones' place as the gate does: far off or out of the picture. A model's part Front stands always, its part Roof belongs to the
// building's roof: it is away while one looks in from above. wash: the lamps' light on the wall, nothing by day; the rooms upstairs are brighter after dark
function laFaceMats(W) {
      if (W.faceMats) return W.faceMats;
      const own = m => { m.userData.laNoShare = true; return m; }, night = o => { (W.nightMats = W.nightMats || []).push(o); return o.mat; };
      const wall = own(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9 })); if (typeof matchRendererEncoding === 'function') matchRendererEncoding(wall); if (typeof finishMaterial === 'function') { finishMaterial(wall, 'plaster'); wall.color.setScalar(1 / laFaceMean(wall.map)); }   // (the paint is the model's: the plaster's own picture must not darken it)
      const pane = own(laPolNightMat(W, { color: 0x1b2226, emissive: 0xffab45, on: 2.0, day: 0, roughness: 0.12 })); pane.transparent = true; pane.opacity = 0.34; pane.depthWrite = false;
      const wash = own(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      if (typeof matchRendererEncoding === 'function') matchRendererEncoding(wash);
      return (W.faceMats = { wall, window: pane, night: own(laPolNightMat(W, { color: 0xf3ead6, emissive: 0xffdc9c, on: 1.8, day: 0.05 })), wash: night({ mat: wash, prop: 'opacity', on: 0.55, day: 0 }) });
    }
// How bright a drawn picture is on the whole (linear light, 0.4 to 1)
function laFaceMean(tex) {
      const im = tex && tex.image; if (!im || !im.width) return 1;
      const c = document.createElement('canvas'), x = (c.width = c.height = 8, c.getContext('2d')); x.drawImage(im, 0, 0, 8, 8);
      const d = x.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += Math.pow((d[i] + d[i + 1] + d[i + 2]) / 765, 2.2);
      return Math.min(1, Math.max(0.4, s / 64));
    }
// The plaster's picture laid out on a model's walls: a repeat every 2.5 m, from the way each face looks (the files carry no picture places)
function laFaceUv(g) {
      if (!g || g.attributes.uv) return; const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), s = g.userData.metres || 1;
      for (let i = 0; i < p.count; i++) { const side = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)), flat = Math.abs(n.getY(i)) > 0.7; uv[i * 2] = (side && !flat ? p.getZ(i) : p.getX(i)) * s / 2.5; uv[i * 2 + 1] = (flat ? p.getZ(i) : p.getY(i)) * s / 2.5; }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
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
      const far = [...mats.values()].filter(m => m.isMeshBasicMaterial && m !== W.faceMats.wash);
      if (far.length) { const lit = { set level(v) { far.forEach(m => m.color.setScalar(v)); } }; lit.level = 0.8; W.nightMats.push({ mat: lit, prop: 'level', on: 1.7, day: 0.8 }); }
      front.name = 'la-front-' + F.file.replace(/^lot-|\.glb$/g, ''); F.shop.g.add(front); (roof ? roof.roof : F.shop.g).add(top); laOnLayers(front); laOnLayers(top);
      for (const p of F.plain) { p.removeFromParent(); laDisposeObject(p); } F.plain = [];
      F.set = front;
    }
// What stands before the stages, off the painted walk and the ways to the doors: each stage's lamps on their stands, tower and cases on the side away from its small door, three trucks
const LA_YARD = { trucks: [[-94, 87, Math.PI / 2], [-63, 81, Math.PI + 0.12], [24, 87, -Math.PI / 2]], beside: { 1: -2, 2: 27, 3: -2 } };   // (beside: from the front's middle to the yard's own zero, units; its things lie 5 to 19 to the west of that)
function laYardAdd(W, g, stages) {
      const y = 0.1, put = (x, z, ry) => new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(LA_U, LA_U, LA_U)).setPosition(x, y, z);
      const cx = st => (st.x0 + st.x1) / 2, at = { 'lot-yard.glb': stages.map(st => put(cx(st) + LA_YARD.beside[st.n], st.z0, Math.PI)), 'lot-truck.glb': LA_YARD.trucks.map(t => put(...t)) };
      stages.forEach(st => { const x = cx(st) + LA_YARD.beside[st.n]; (W.poolSpots = W.poolSpots || []).push({ x: x - 6, y: 0.1, z: st.z0 - 8, size: 9, k: 0.8 }, { x: x - 12, y: 0.1, z: st.z0 - 8, size: 9, k: 0.8 }); });
      const x0 = stages[0].x0, x1 = stages[2].x1;
      W.studio.faces.push({ files: Object.keys(at), plain: [], x: (x0 + x1) / 2, z: 80, half: (x1 - x0) / 2, deep: 26, turned: true, h: 9, make: () => {
        const all = new THREE.Group(); all.name = 'la-studio-yard'; all.userData.laKeep = true;
        for (const f in at) { const b = laStudioGlbCache.get(f).scene.clone(true), m = new THREE.Matrix4(); laSetDress(b, laFaceMats(W), !laLowShadows()); b.scale.setScalar(1); b.updateMatrixWorld(true);
          b.traverse(o => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, o.material, at[f].length); at[f].forEach((M, i) => im.setMatrixAt(i, m.multiplyMatrices(M, o.matrixWorld))); if (typeof perfInstanceBounds === 'function') perfInstanceBounds(im); im.castShadow = o.castShadow; im.receiveShadow = true; im.userData = { laKeep: true, realModel: true, castLocked: true }; im.name = 'la-studio-yard'; all.add(im); }); }
        g.add(all); laOnLayers(all); return all; } });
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
        let on = R.shut === false || (z <= 0.5 && z > -R.shop.D && Math.abs(x) < R.shop.Wd / 2);
        if (!on && z > 0) {
          if (!asked) { asked = true; T.cut.setFromProjectionMatrix(T.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
          if (!R.box) { const D = R.door || R.wide, m = (D[0] + D[1]) / 2, p = laShopToLocal(R.shop, m, 0), r = (D[1] - D[0]) / 2 + 4; R.box = new THREE.Box3(new THREE.Vector3(p.x + LA_ORIGIN.x - r, -2, p.z + LA_ORIGIN.z - 4), new THREE.Vector3(p.x + LA_ORIGIN.x + r, D[2] + 4, p.z + LA_ORIGIN.z + 4)); }
          on = T.cut.intersectsBox(R.box);
        }
        if (R.room.visible !== on) { R.room.visible = on; R.room.userData.solidKept = !on; }
        // (the picture is taken brighter after dark, and on Low: a hall whose light is painted on would be brighter by night than by day)
        if (on && R.lit) { const k = Math.min(1, LA_ROOM.exposure / Math.max(0.05, renderer.toneMappingExposure)); if (R.k === undefined || Math.abs(k - R.k) > 0.01) { R.k = k; R.lit.forEach(m => m.color.setScalar(LA_ROOM.level * k)); } }
      }
    }
// (for a check: both rooms and the three fronts, now)
async function laStreetRooms(W) { if (W.studio.gate) { for (const f of LA_GATE.files) await laLoadStudioGlb(f); laGateIn(W, W.studio.gate); } for (const F of W.studio.faces || []) { for (const f of F.files) await laLoadStudioGlb(f); laFaceIn(W, F); } for (const R of W.studio.rooms) { await laLoadStudioGlb(R.file); laStudioRoomIn(W, R); } for (const n in LA_STREET_SETS) { await laSetAsk(LA_STREET_SETS[n]); laStreetFront(W, n); } }
