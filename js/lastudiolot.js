// Kelo-bot-1 — js/lastudiolot.js
// The studio lot's fronts that are models. The backlot's street has three film sets that stand there all the time (tools/blender/studio/set_coffee.py,
// set_saloon.py, set_palace.py; what he does with them: js/lastudio.js LA_SETS): the coffee house (front DINER), the saloon, the picture palace (THEATRE).
// Each is fetched when he or the lens comes near the lot, and takes the place of its plain front where that is not seen: far off or behind the lens.

const LA_STREET_SETS = { DINER: 'cafe_extra', SALOON: 'saloon', THEATRE: 'boulevard_heist' };
// ask: from how near its file is fetched; swap: beyond this nobody sees the change, nearer only out of the picture; done: nothing more to do
// far: from here on (to the nearest edge of the front) a set is drawn as its far shape (tools/blender/studio/set_far.py), back: from here on whole again. All three in
// full were 190,000 triangles in 21 draws in every picture of the beach, 200 u away
const LA_STREET = { ask: 420, swap: 150, small: 45, far: 140, back: 130 };   // (from the station on: he is a minute's walk away when they change)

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

const laFarFile = name => LA_SETS[LA_STREET_SETS[name]].file.replace('.glb', '-far.glb');
function laStreetFarIn(F, name) {
      const rec = laStudioGlbCache.get(laFarFile(name));
      if (F.far || !F.set || !rec || !rec.scene) return F.far || null;
      const g = new THREE.Group(), body = rec.scene.clone(true); g.name = 'la-street-far'; g.userData.solidPass = 'the far shape of what stands there whole';
      laSetDress(body, null, !laLowShadows()); g.add(body); g.position.copy(F.set.position); g.visible = false;
      F.set.parent.add(g); laOnLayers(g);
      return (F.far = g);
    }
// Which of the two each camera's picture gets, asked as the picture begins: right in the same frame when the lens jumps
function laStreetLook(W, cam) {
      const bk = W.studio && W.studio.backlot, e = cam.matrixWorld.elements;
      if (bk) for (const name in LA_STREET_SETS) {
        const F = bk.fronts[name]; if (!F || !F.far || !F.set) continue;
        const off = Math.hypot(Math.max(0, Math.abs(e[12] - F.x - LA_ORIGIN.x) - F.w / 2), Math.max(0, Math.abs(e[14] - F.z - LA_ORIGIN.z) - 8), Math.max(0, e[13] - F.h)), away = off > (F.away ? LA_STREET.back : LA_STREET.far);
        if (F.away !== away) { F.away = away; F.far.visible = away; F.set.visible = !away; F.set.userData.solidKept = away; }   // (solidKept: it stands there all the same, js/solid.js)
      }
    }
function laStreetLookHook() {
      if (typeof scene === 'undefined' || !scene || scene.userData.laStreetLook) return;
      scene.userData.laStreetLook = true; const before = scene.onBeforeRender;
      scene.onBeforeRender = function (r, sc, cam, target) { if (typeof laWorld !== 'undefined' && laWorld) laStreetLook(laWorld, cam); return before.call(this, r, sc, cam, target); };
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
      if (T.done === 'all') return;
      if (T.done) {   // (the fronts stand: now their far shapes, one at a time)
        for (const name in LA_STREET_SETS) { const F = bk.fronts[name]; if (!F || !F.set || F.far) continue; const rec = laStudioGlbCache.get(laFarFile(name)); if (!rec) { laLoadStudioGlb(laFarFile(name)); return; } if (rec.failed) continue; if (rec.scene) laStreetFarIn(F, name); return; }
        laStreetLookHook(); T.done = 'all'; return;
      }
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
const LA_ROOM = { ask: 420, seen: 42 };
function laStudioRoomIn(W, R) {
      const rec = laStudioGlbCache.get(R.file);
      if (R.room || !rec || !rec.scene) return R.room || null;
      const g = new THREE.Group(), body = rec.scene.clone(true); g.name = 'la-room-' + R.file.replace(/^room-|\.glb$/g, ''); g.userData.laKeep = true;
      laSetDress(body, null, !laLowShadows()); body.traverse(o => { if (o.isMesh && !o.geometry.userData.lotAt) o.userData.keloStandIn = true; });   // (one mesh a kind of surface: the follow view must not fade the whole room for one chair. In pieces it knows the chair, js/fadelots.js)
      g.add(body); R.inner.add(g); laOnLayers(g); if (typeof fcamLotsPieced === 'function') fcamLotsPieced(body);
      if (R.plain) { R.plain.removeFromParent(); laDisposeObject(R.plain); R.plain = null; }
      return (R.room = g);
    }
function laStudioRoomTick(W, R, c, h) {
      const g = R.shop.g.position, x = g.x + LA_ORIGIN.x, z = g.z + LA_ORIGIN.z, off = Math.hypot(c.x - x, c.z - z), roof = R.roof || (R.roof = (W.roofs || []).find(r => r.group === R.shop.g)), shut = !roof || roof.roof.visible;
      if (!R.room) { if (Math.min(off, h ? Math.hypot(h.x - x, h.z - z) : Infinity) < LA_ROOM.ask) { if (!laStudioGlbCache.get(R.file)) laLoadStudioGlb(R.file); else if (shut) laStudioRoomIn(W, R); } return; }
      const on = !shut || off < LA_ROOM.seen; if (R.room.visible !== on) { R.room.visible = on; R.room.userData.solidKept = !on; }
    }
// (for a check: both rooms and the three fronts, now)
async function laStreetRooms(W) { for (const R of W.studio.rooms) { await laLoadStudioGlb(R.file); laStudioRoomIn(W, R); } for (const n in LA_STREET_SETS) { await laSetAsk(LA_STREET_SETS[n]); laStreetFront(W, n); await laLoadStudioGlb(laFarFile(n)); if (W.studio.backlot.fronts[n]) laStreetFarIn(W.studio.backlot.fronts[n], n); } laStreetLookHook(); }
