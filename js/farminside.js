// Kelo-bot-1 — js/farminside.js
// Loaded after farm2view.js. The insides of the farm's buildings (assets/models/farm, tools/blender/farm/barn.py and
// stalls.py): fetched and drawn only when somebody is there to see them, their doors on their tracks and hinges, their
// lamps, and the barn's stalls as the cattle use them: every cow has her own, walks in by the gate, lies with her head
// to the wall, backs out and eats at the feed alley. Metres in a building's own frame (x, z from its middle, +z its front).

const FARM_IN = {
  see: 14,          // metres from the walls the inside is drawn at (through its windows)
  seeOpen: 45,      // and through an open door
  load: 70,         // and fetched at
  doorAt: 4.2,      // metres from its middle somebody has a door opened at
  doorSpeed: 1.1,   // m/s along the track (a 4.3 m leaf by hand)
  leaf: 4.35,       // metres the leaf slides
  swing: 1.5, swingSpeed: 1.1
};
// The barn's one real light, among the drawn lamps (barn_in.glb): over whoever is in there, between the lofts
const FARM_BARN_LAMP = { colour: 0xffdfb0, y: 4.1, intensity: 95, distance: 30, decay: 1.6, up: 0.5 };
const farmIn = { group: null, asked: false, lamp: null, k: 0, lens: null, t: 0, shown: null, doors: { n: 0, s: 0, pen0: 0, pen1: 0 } };

function farmInFlip() { const S = farmSite(); return S && S.id === 'west' ? -1 : 1; }
function farmInAt(key, x, z) { const r = farmBuildingRect(key), f = farmInFlip(); return { x: r.x + f * x * FARM_U, z: r.z + f * z * FARM_U }; }
// Where a world point is in the barn, in its own metres
function farmInLocal(key, p, out) { const r = farmBuildingRect(key), f = farmInFlip(); out.x = (p.x - r.x) / FARM_U * f; out.z = (p.z - r.z) / FARM_U * f; return out; }

// --- The cattle in the barn -------------------------------------------------------------------------------------
// Stalls 0..11: west and east in turn from the door; x of a cow's middle in her stall, of the cow alley, at the feed
const FARM_BARN = { stall: 7.2, alley: 4.45, feed: 4.4, in: 13.2, z0: 11.25, pitch: 1.25, pen: { x: 5.6, z: -3.6, gate: -1.9 }, calf: { x: 5.6, z: -1.95, gate: -1.9 } };
const farmBarnStallZ = i => FARM_BARN.z0 - ((i >> 1) + 0.5) * FARM_BARN.pitch;
function farmBarnSlot(s, a = s.ref) {
      const herd = farm2State().herd, me = herd.indexOf(a), calf = Boolean(a && a.calf);
      let n = 0; for (let i = 0; i < me; i++) if (Boolean(herd[i].calf) === calf) n++;
      if (me < 0) n = 0;
      if (!calf && n < 12) return { side: n % 2 ? 1 : -1, z: farmBarnStallZ(n), n };
      // (calves in the calf pen, a grown one past the twelve in the calving pen: each a spot of its own there)
      const P = calf ? FARM_BARN.calf : FARM_BARN.pen, k = calf ? n : n - 12;
      return { side: calf ? 1 : -1, pen: true, x: P.x + ((k * 0.62) % 1 - 0.5) * 3, z: P.z + ((k * 0.38 + 0.5) % 1 - 0.5) * (calf ? 1.4 : 4.4), n };
    }
const farmBarnPt = (x, z, back) => { const p = farmInAt('barn', x, z); if (back) p.back = true; return p; };
// What is under her feet in the barn: the slab, up over the curb onto a stall's bed, the straw of the pens (null: outside it, or the drawn stand-in)
const farmInFloorTmp = { x: 0, z: 0 };
function farmInFloor(x, z) {
      const g = farmBuildingMeshes.barn; if (!g || !g.userData.glb) return null;
      farmInFloorTmp.x = x; farmInFloorTmp.z = z; const p = farmInLocal('barn', farmInFloorTmp, farmInFloorTmp), ax = Math.abs(p.x); if (ax > 8.9 || Math.abs(p.z) > 15) return null;
      const bed = p.z > 3.75 && p.z < 11.25 ? Math.max(0, Math.min(1, (ax - 5.6) / 0.8)) * 0.29 : ax > 2.7 && p.z < -0.2 && p.z > (p.x < 0 ? -7.5 : -3.75) ? 0.12 : 0;
      return g.position.y + 0.25 + bed * FARM_U;
    }
// On along her path from the barn's door bay to her own place
function farmBarnIn(s) {
      const q = s.stall = farmBarnSlot(s), B = FARM_BARN, a = q.side; s.feeding = false;
      if (q.pen) s.path.push(farmBarnPt(0, B.pen.gate), farmBarnPt(a * 3.4, B.pen.gate), farmBarnPt(a * q.x, q.z));
      else s.path.push(farmBarnPt(a * B.alley, B.in), farmBarnPt(a * B.alley, q.z), farmBarnPt(a * B.stall, q.z));
    }
// And from it back to the door bay ([] anywhere else)
function farmBarnOut(s) {
      const q = s.area === 'barn' && s.stall, B = FARM_BARN; if (!q) return [];
      s.stall = null;
      if (q.pen) return [farmBarnPt(q.side * 3.4, B.pen.gate), farmBarnPt(0, B.pen.gate), farmBarnPt(0, B.in)];
      return [farmBarnPt(q.side * B.alley, q.z, !s.feeding), farmBarnPt(q.side * B.alley, B.in), farmBarnPt(0, B.in)];
    }
// There already as the game starts: standing in it, head to the wall
function farmBarnPut(s, a) {
      const q = s.stall = farmBarnSlot(s, a), p = farmInAt('barn', q.side * (q.pen ? q.x : FARM_BARN.stall), q.z);
      s.x = p.x; s.z = p.z; s.tx = p.x; s.tz = p.z; s.path.length = 0; s.pi = 0; s.mode = 'stand'; s.feeding = false;
      if (!q.pen) s.h = q.side * farmInFlip() > 0 ? 0 : Math.PI;
    }
// What she does next in the barn: lies or stands in her stall, now and then out to the feed and back (true: she is seen to)
function farmBarnNext(s, night) {
      const q = s.stall, B = FARM_BARN;
      if (!q) { if (s.ref) farmBarnPut(s, s.ref); return true; }
      if (q.pen) { s.mode = Math.random() < (night ? 0.7 : 0.35) ? 'lie' : 'graze'; s.t = 20 + Math.random() * 40; return true; }
      if (s.feeding) { s.path = [farmBarnPt(q.side * (B.alley + 0.35), q.z, true), farmBarnPt(q.side * B.stall, q.z)]; s.pi = 0; s.mode = 'walk'; s.feeding = false; }
      else if (Math.random() < (night ? 0.12 : 0.4)) { s.path = [farmBarnPt(q.side * B.alley, q.z, true), farmBarnPt(q.side * B.feed, q.z)]; s.pi = 0; s.mode = 'walk'; s.feeding = true; }
      else { s.mode = Math.random() < (night ? 0.8 : 0.5) ? 'lie' : 'stand'; s.t = 25 + Math.random() * 50; }
      return true;
    }

// --- Drawn only when it can be seen ---------------------------------------------------------------------------------
function farmInBuild() {
      const b = farmState().buildings.barn, shell = farmBuildingMeshes.barn;
      if (!shell || !shell.userData.glb || !b || b.stage !== 'done') { if (farmIn.group) { if (farmIn.group.parent) farmIn.group.parent.remove(farmIn.group); farmIn.group = null; } return; }
      if (farmIn.group && farmIn.group.parent === farmGroup) return;
      const sc = farmGlbLoad('barnIn'); if (!sc) return;
      const g = farmBuildingFromGlb('barnIn', sc); g.name = 'farmInside:barn'; g.position.copy(shell.position); g.rotation.copy(shell.rotation);
      g.traverse(o => { if (o.isMesh) { delete o.userData.piece; delete o.userData.glb; o.castShadow = false; if (/^own\.lens/.test(o.material.name)) { farmIn.lens = o.material; o.material.emissive.setHex(0xffe2b0); } } });
      delete g.userData.stages; farmJoin(g); farmGroup.add(g); farmIn.group = g;
    }
const farmInTmp = { a: { x: 0, z: 0 }, near: { n: false, s: false, pen0: false, pen1: false } };
function farmInsideFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return;
      const shell = farmBuildingMeshes.barn; if (!shell || !shell.userData.glb) return;
      const I = farmIn, dt = Math.min(0.1, Math.max(0, (now - (I.t || now)) / 1000)), L = farmInTmp.a, near = farmInTmp.near; I.t = now;
      farmInLocal('barn', camera.position, L);
      const out = Math.hypot(Math.max(0, Math.abs(L.x) - 9), Math.max(0, Math.abs(L.z) - 15)), low = camera.position.y - shell.position.y < 10 * FARM_U, inside = out === 0 && low;
      if (out < FARM_IN.load) farmInBuild();
      // the doors: for whoever comes to one, him, an animal, or somebody looking round
      near.n = near.s = near.pen0 = near.pen1 = false;
      const ask = (x, z) => { const D = FARM_IN.doorAt; if (Math.abs(x) < 3 && Math.abs(z - 15) < D) near.s = true; if (Math.abs(x) < 3 && Math.abs(z + 15) < D) near.n = true; };
      if (low && out < 6) ask(L.x, L.z);
      if (state.botPos) { farmInLocal('barn', state.botPos, L); if (Math.abs(L.x) < 5 && Math.abs(L.z) < 16) ask(L.x, L.z); }
      if (farm2V.big) for (const s of farm2V.big) if (s.path.length > s.pi) { farmInLocal('barn', s, L); ask(L.x, L.z); if (s.stall || s.area !== 'barn') { if (Math.abs(L.z + 1.9) < 2.6 && Math.abs(L.x) < 6.2) near[L.x < 0 ? 'pen0' : 'pen1'] = true; } }
      let open = false;
      const D = I.doors, dr = shell.userData.doors || {}, st = farmBuildingMeshes.stalls, pens = st && st.userData.doors || {};
      for (const k of ['n', 's']) {
        const step = FARM_IN.doorSpeed / FARM_IN.leaf * dt; D[k] = Math.max(0, Math.min(1, D[k] + (near[k] ? step : -step)));
        if (dr[k]) dr[k].position.x = D[k] * FARM_IN.leaf * FARM_U; if (D[k] > 0.01) open = true;
      }
      for (const k of ['pen0', 'pen1']) if (pens[k]) {
        // (hung on its post: turned about the hinge at x 2.55, z -0.12, out into the feed alley's width)
        const step = FARM_IN.swingSpeed / FARM_IN.swing * dt, s = k === 'pen0' ? -1 : 1; D[k] = Math.max(0, Math.min(1, D[k] + (near[k] ? step : -step)));
        const a = -s * D[k] * FARM_IN.swing, hx = s * 2.55 * FARM_U, hz = -0.12 * FARM_U, c = Math.cos(a), n = Math.sin(a); pens[k].rotation.y = a; pens[k].position.set(hx - (c * hx + n * hz), 0, hz - (-n * hx + c * hz));
      }
      const show = out < (open ? FARM_IN.seeOpen : FARM_IN.see);
      if (I.group && I.group.visible !== show) I.group.visible = show;
      if (st && st.userData.glb && st.visible !== show && (farmState().buildings.stalls || {}).stage === 'done') st.visible = show;
      // the lamps: on while somebody is in there, and from dusk while the doors are open or he is by
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, on = Boolean(I.group) && (inside || (show && (open || dark > 0.25)));
      if (!I.lamp) {
        if (!on) return;
        const B = FARM_BARN_LAMP; I.lamp = new THREE.PointLight(B.colour, 0, B.distance * FARM_U, B.decay); I.lamp.visible = false; scene.add(I.lamp);
      }
      I.k = Math.max(0, Math.min(1, I.k + (on ? dt : -dt) / FARM_BARN_LAMP.up)); I.lamp.visible = on || I.k > 0;
      if (I.lens) I.lens.emissiveIntensity = 2.2 * I.k;
      if (!I.lamp.visible) return;
      farmInLocal('barn', camera.position, L); const p = farmInAt('barn', 0, Math.max(-9, Math.min(9, L.z)));
      I.lamp.position.set(p.x, shell.position.y + FARM_BARN_LAMP.y * FARM_U, p.z); I.lamp.intensity = FARM_BARN_LAMP.intensity * I.k * (3 - 2 * I.k) * I.k;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmInsideFrame);
