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
const LA_ROOM = { ask: 420, seen: 42, level: 1.9 };   // (level: how bright the painted lamplight of the halls and shops is drawn)
function laStudioRoomIn(W, R) {
      const rec = laStudioGlbCache.get(R.file);
      if (R.room || !rec || !rec.scene) return R.room || null;
      const g = new THREE.Group(), body = rec.scene.clone(true); g.name = 'la-room-' + R.file.replace(/^room-|\.glb$/g, ''); g.userData.laKeep = true;
      laSetDress(body, null, !laLowShadows()); body.traverse(o => { if (o.isMesh) o.userData.keloStandIn = true; });   // (one mesh a kind of surface: the follow view must not fade the whole room for one chair)
      if (R.door) body.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial) o.material.color.setScalar(LA_ROOM.level); });
      g.add(body); R.inner.add(g); laOnLayers(g);
      if (R.plain) { R.plain.removeFromParent(); laDisposeObject(R.plain); R.plain = null; }
      return (R.room = g);
    }
function laStudioRoomTick(W, R, c, h) {
      const g = R.shop.g.position, x = g.x + LA_ORIGIN.x, z = g.z + LA_ORIGIN.z, off = Math.hypot(c.x - x, c.z - z), roof = R.roof || (R.roof = (W.roofs || []).find(r => r.group === R.shop.g)), shut = !roof || roof.roof.visible;
      if (!R.room) { if (Math.min(off, h ? Math.hypot(h.x - x, h.z - z) : Infinity) < LA_ROOM.ask) { if (!laStudioGlbCache.get(R.file)) laLoadStudioGlb(R.file); else if (shut) laStudioRoomIn(W, R); } return; }
      const on = !shut || (R.door ? laHouseSeen(R, c) : off < LA_ROOM.seen); if (R.room.visible !== on) { R.room.visible = on; R.room.userData.solidKept = !on; }
    }
// A working building of the lot (tools/blender/studio/set_lot.py: lot-<id>.glb): the shell with its big door drawn up, the furnished hall behind it, its lamps' light painted on.
// door: [from, to, height] in the shell's own units. It is drawn whenever the lens is before the door or in the hall: nothing of it comes and goes to be seen
const LA_HOUSES = { stage1: 'lot-stage1.glb', scenic: 'lot-scenic.glb', props: 'lot-props.glb' };
let laHouseDark = null;
function laStudioHouse(W, o) {
      const dark = laHouseDark || (laHouseDark = new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.95 })), file = LA_HOUSES[o.id];
      const sh = laShopShell(W, { ...o, inner: dark, ceiling: dark }), f = new THREE.Group(), inner = new THREE.Group();
      laFrontWall(f, o.Wd, o.H, [{ x0: o.door[0], x1: o.door[1], y0: 0, y1: o.door[2] }], o.wall); sh.g.add(f);
      inner.position.y = sh.F; inner.userData.laKeep = true; sh.g.add(inner);
      W.studio = W.studio || {}; if (file) (W.studio.rooms = W.studio.rooms || []).push({ file, shop: sh, inner, door: o.door });
      return sh;
    }
function laHouseSeen(R, c) {
      const p = laShopToLocalInv(R.shop, { x: c.x - LA_ORIGIN.x, z: c.z - LA_ORIGIN.z });
      return p.z > -0.6 || (p.z > -R.shop.D && Math.abs(p.x) < R.shop.Wd / 2);
    }
// (for a check: both rooms and the three fronts, now)
async function laStreetRooms(W) { for (const R of W.studio.rooms) { await laLoadStudioGlb(R.file); laStudioRoomIn(W, R); } for (const n in LA_STREET_SETS) { await laSetAsk(LA_STREET_SETS[n]); laStreetFront(W, n); } }
