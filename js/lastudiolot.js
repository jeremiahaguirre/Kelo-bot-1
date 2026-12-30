// Kelo-bot-1 — js/lastudiolot.js
// The studio lot's fronts that are models. The backlot's street has three film sets that stand there all the time (tools/blender/studio/set_coffee.py,
// set_saloon.py, set_palace.py; what he does with them: js/lastudio.js LA_SETS): the coffee house (front DINER), the saloon, the picture palace (THEATRE).
// Each is fetched when he or the lens comes near the lot, and takes the place of its plain front where that is not seen: far off or behind the lens.

const LA_STREET_SETS = { DINER: 'cafe_extra', SALOON: 'saloon', THEATRE: 'boulevard_heist' };
// ask: from how near its file is fetched; swap: beyond this nobody sees the change, nearer only out of the picture; done: nothing more to do
const LA_STREET = { ask: 230, swap: 150 };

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
      if (T.done || !bk || now - T.at < 500) return;
      T.at = now;
      const c = camera.position, h = indoorTrip.pos; let left = 0;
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
