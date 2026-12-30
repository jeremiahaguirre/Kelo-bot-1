// Kelo-bot-1 — js/vehicleparked.js
// Loaded after js/cabdoors.js. A parked vehicle's moving parts (doors, wheels' rims, levers, pedals, the steering wheel, booms) are each a draw of their
// own for every material: 20 to 40 a vehicle, and nothing of it moves while it stands there. While he is away from it and nothing on it moves, the
// parts are drawn as one shape a material, and their shadows as one. The parts themselves stay where they are, visible and measured and clicked as before:
// only the game's own camera draws the one shape instead of them (the layers' test below). As soon as anything of it moves, changes its look or he comes
// near, they are drawn by themselves again, in the same frame. window.KELO_PARKED_OFF = true turns it off (for comparisons).
const KELO_PARKED = { near: 4 * 1.6, still: 2500, everyMs: 100, name: 'parked' };
const keloParked = new Map();   // vehicle id -> { m, nodes, pose, rest, restPose, since, on, group, parts, looks }
const _kpM = new THREE.Matrix4(), _kpI = new THREE.Matrix4(), _kpN = new THREE.Matrix3(), _kpV = new THREE.Vector3();
class KeloParkedLayers extends THREE.Layers {   // a part while its vehicle is drawn as one: every camera but the game's own sees it
  constructor(was) { super(); this.was = was; this.mask = was.mask; this.shadowOnly = was.shadowOnly; this.of = was.of; }
  test(layers) { return (typeof camera === 'undefined' || !camera || layers !== camera.layers) && this.was.test(layers); }
}
class KeloParkedOneLayers extends THREE.Layers {   // the one shape: only the game's own camera sees it
  constructor(o, shadow) { super(); this.shadowOnly = shadow; this.of = o; }
  test(layers) { return typeof camera !== 'undefined' && Boolean(camera) && layers === camera.layers && (this.mask & layers.mask) !== 0 && (!this.shadowOnly || (typeof chunkShadowPhase !== 'undefined' && Boolean(chunkShadowPhase))); }
}
const keloParkedLook = q => [q.color ? q.color.getHex() : 0, q.emissive ? q.emissive.getHex() : 0, q.emissiveIntensity || 0, q.opacity, q.metalness, q.roughness, q.transparent, q.visible, q.side, q.depthWrite].join();
// The parts that may go together: opaque meshes of the model's file under any part but the body, by material and what their corners carry
function keloParkedParts(m) {
      const L = { by: new Map(), shadows: [], nodes: [], body: null, all: 0 }, up = new Set();
      m.traverse(o => { if (!L.body && o.name === 'vglb:body') L.body = o; }); if (!L.body) return null;
      const go = (o, part) => {
        if (!o.visible) { up.add(o); return; } if (/^vglb:/.test(o.name || '')) part = o.name !== 'vglb:body';
        if (o.isMesh && part && o.userData.vglb) {
          if (o.keloShadow) { const g = o.keloShadow.geometry, e = o.matrixWorld.elements; if (g.boundingSphere.radius * Math.hypot(e[0], e[1], e[2]) >= 0.3) L.shadows.push(o); up.add(o); }
          else if (!Array.isArray(o.material) && !o.material.transparent && !o.userData.tyre && !o.isSkinnedMesh && !o.isInstancedMesh && vehicleLists.has(o.geometry)) {
            const A = o.geometry.attributes, S = vehicleLists.get(o.geometry), k = [o.material.name, keloParkedLook(o.material), Object.keys(A).sort().map(n => n + A[n].itemSize).join(), Boolean(S.picture), S.front, o.receiveShadow, o.material.customProgramCacheKey ? o.material.customProgramCacheKey() : ''].join('|');
            if (!L.by.has(k)) L.by.set(k, []); L.by.get(k).push(o); up.add(o); L.all++;
          }
        }
        for (const c of o.children) go(c, part);
      };
      go(m, false); for (const o of [...up]) for (let q = o; q && q !== m; q = q.parent) up.add(q);
      L.nodes = [...up].filter(o => !o.isMesh && o.visible); L.rest = [...up].filter(o => o.isMesh || !o.visible); return L;   // (what turns, asked every frame; the meshes on it and what is hidden, and its looks, twice a second)
    }
// (the same as numbers, to ask after it again and again)
function keloParkedLooks(list, out) {
      let i = 0, same = true; for (const q of list) { const L = [q.color ? q.color.r : 0, q.color ? q.color.g : 0, q.color ? q.color.b : 0, q.emissive ? q.emissive.r + q.emissive.g * 7 + q.emissive.b * 49 : 0, q.emissiveIntensity || 0, q.opacity, q.metalness || 0, q.roughness || 0, (q.transparent ? 1 : 0) + (q.visible ? 2 : 0) + (q.depthWrite ? 4 : 0) + q.side * 8]; for (let k = 0; k < 9; k++, i++) if (out[i] !== L[k]) { same = false; out[i] = L[k]; } }
      return same;
    }
function keloParkedPose(nodes, out) {
      let i = 0; for (const o of nodes) { const p = o.position, q = o.quaternion, s = o.scale; out[i++] = p.x; out[i++] = p.y; out[i++] = p.z; out[i++] = q.x; out[i++] = q.y; out[i++] = q.z; out[i++] = q.w; out[i++] = s.x; out[i++] = s.y; out[i++] = s.z; out[i++] = o.visible ? 1 : 0; }
      return out;
    }
function keloParkedSame(nodes, P) {
      let i = 0; for (const o of nodes) { const p = o.position, q = o.quaternion, s = o.scale; if (P[i] !== p.x || P[i + 1] !== p.y || P[i + 2] !== p.z || P[i + 3] !== q.x || P[i + 4] !== q.y || P[i + 5] !== q.z || P[i + 6] !== q.w || P[i + 7] !== s.x || P[i + 8] !== s.y || P[i + 9] !== s.z || (P[i + 10] === 1) !== o.visible) return false; i += 11; }
      return true;
    }
const keloParkedShown = L => { if (L) for (let i = 0; i < L.length; i++) if (L[i].visible) return true; return false; };
// Shapes of one material become one, in the frame of the body (inv): every list of triangles with its likes
function keloParkedJoin(list, inv) {
      const total = list.reduce((n, o) => n + o.geometry.attributes.position.count, 0), out = new THREE.BufferGeometry(), A = list[0].geometry.attributes, T = total < 65535 ? Uint16Array : Uint32Array, starts = [];
      for (const n in A) out.setAttribute(n, new THREE.BufferAttribute(new Float32Array(total * A[n].itemSize), A[n].itemSize));
      let at = 0; for (const o of list) {
        starts.push(at); _kpM.multiplyMatrices(inv, o.matrixWorld); _kpN.getNormalMatrix(_kpM); const flip = _kpM.determinant() < 0; starts.flip = starts.flip || flip;
        for (const n in A) { const a = o.geometry.attributes[n], b = out.attributes[n].array, s = a.itemSize, c = a.count; if (n === 'position' || n === 'normal') for (let i = 0, k = at * 3; i < c; i++, k += 3) { _kpV.fromBufferAttribute(a, i); if (n === 'position') _kpV.applyMatrix4(_kpM); else _kpV.applyMatrix3(_kpN).normalize(); b[k] = _kpV.x; b[k + 1] = _kpV.y; b[k + 2] = _kpV.z; } else for (let i = 0, k = at * s; i < c; i++) for (let j = 0; j < s; j++) b[k++] = a.getComponent(i, j); }
        at += o.geometry.attributes.position.count;
      }
      if (starts.flip) { out.dispose(); return null; }
      const one = pick => { const P = list.map(o => pick(vehicleLists.get(o.geometry)).array), ix = new T(P.reduce((n, p) => n + p.length, 0)); let k = 0; P.forEach((p, i) => { for (let j = 0; j < p.length; j++) ix[k++] = p[j] + starts[i]; }); return new THREE.BufferAttribute(ix, 1); };
      const S = vehicleLists.get(list[0].geometry), near = one(l => l.near); out.setIndex(near); out.computeBoundingBox(); out.computeBoundingSphere();
      vehicleLists.set(out, { near, far: S.far.map((_, i) => one(l => l.far[i])), picture: S.picture ? S.picture.map((_, i) => (i ? one(l => l.picture[i]) : near)) : null, cast: [0, 0, 0], front: S.front });
      return out;
    }
function keloParkedShadow(list, inv) {
      const total = list.reduce((n, o) => n + o.keloShadow.geometry.attributes.position.count, 0), pos = new Float32Array(total * 3), T = total < 65535 ? Uint16Array : Uint32Array, starts = []; let at = 0;
      for (const o of list) { starts.push(at); _kpM.multiplyMatrices(inv, o.matrixWorld); const a = o.keloShadow.geometry.attributes.position; for (let i = 0; i < a.count; i++) _kpV.fromBufferAttribute(a, i).applyMatrix4(_kpM).toArray(pos, (at + i) * 3); at += a.count; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const lists = [0, 1, 2].map(q => { const P = list.map(o => o.keloShadow.lists[q].array), ix = new T(P.reduce((n, p) => n + p.length, 0)); let k = 0; P.forEach((p, i) => { for (let j = 0; j < p.length; j++) ix[k++] = p[j] + starts[i]; }); return new THREE.BufferAttribute(ix, 1); });
      g.setIndex(lists[0]); g.computeBoundingBox(); g.computeBoundingSphere(); return { geometry: g, lists };
    }
// Its parts stand as long as it is drawn as one (keloParkedFrame asks them every frame): js/matrixfast.js need not go through each of them too, 90 a vehicle, visible all along.
// Only what the one shape is drawn for, the shadows' stand-ins and the parts asked every frame: what is still drawn by itself (glass, tyres, the body's own meshes) is looked at as ever.
// What is hidden is passed by as long as it is hidden: that alone is asked every frame (keloParkedShown).
// (all of the model was passed by at first: as he climbed in, his seat's cushion slid 0.135 u after him three pictures late, js/kelo-cab.js)
function keloParkedStill(E) {
      if (typeof keloStandsStill !== 'function') return; const asked = new Set(E.nodes), one = new Set(E.parts), hid = E.hid = [], hides = o => !o.visible && o.userData.solidKept !== true, own = o => hides(o) || (o.isMesh ? one.has(o) || Boolean(o.keloShadow) : asked.has(o) || o === E.group) && (o === E.group || o.children.every(own)), out = E.still = [];
      const go = o => { for (const c of o.children) if (own(c)) out.push(c); else go(c); }; go(E.m); const find = o => { for (const c of o.children) if (hides(c)) hid.push(c); else find(c); }; for (const o of out) if (hides(o)) hid.push(o); else find(o); for (const o of out) keloStandsStill(o, true);
    }
function keloParkedOff(E) {
      if (!E.on) return; E.on = false; if (E.still) for (const o of E.still) keloStandsStill(o, false); E.still = E.hid = null; for (const o of E.parts) if (o.layers instanceof KeloParkedLayers) o.layers = o.layers.was;
      if (E.group) { if (E.group.parent) E.group.parent.remove(E.group); E.group.children.forEach(o => { o.geometry.dispose(); if (o.keloShadow) o.material.dispose(); }); E.group = null; } E.parts = [];
    }
function keloParkedOn(E) {
      const L = keloParkedParts(E.m); if (!L) return false; E.m.updateMatrixWorld(true); _kpI.copy(L.body.matrixWorld).invert(); const inv = _kpI.clone(), G = new THREE.Group(); G.name = KELO_PARKED.name; G.userData.vglb = true; E.parts = []; E.looks = [];
      const put = (o, shadow) => { o.raycast = () => {}; o.layers = new KeloParkedOneLayers(o, shadow); Object.assign(o.userData, { vglb: true, still: true, castLocked: true, realModel: true, solidPass: true, parkedOne: true }); G.add(o); };
      for (const list of L.by.values()) { if (list.length < 2) continue; const g = keloParkedJoin(list, inv); if (!g) continue; const o = new THREE.Mesh(g, list[0].material); o.name = 'parked_' + list[0].material.name; o.castShadow = false; o.receiveShadow = list[0].receiveShadow; o.onBeforeRender = vehicleDrawBefore; o.onAfterRender = vehicleDrawAfter; put(o, false); E.parts.push(...list); }
      if (L.shadows.length > 1) { const S = keloParkedShadow(L.shadows, inv), o = new THREE.Mesh(S.geometry, L.shadows[0].material.clone()); o.name = 'shadow'; o.keloShadow = S; o.castShadow = true; o.receiveShadow = false; o.onBeforeShadow = vehicleShadowBefore; o.onAfterShadow = vehicleShadowAfter; o.userData.vehicleShadow = true; put(o, true); E.parts.push(...L.shadows); }
      if (!G.children.length) return false;
      for (const o of E.parts) { o.layers = new KeloParkedLayers(o.layers); if (!o.keloShadow) E.looks.push(o.material); } E.lookPose = new Float64Array(E.looks.length * 9); keloParkedLooks(E.looks, E.lookPose);
      L.body.add(G); G.updateMatrixWorld(true); G.matrixAutoUpdate = false; G.children.forEach(o => { o.matrixAutoUpdate = false; }); E.group = G; E.on = true; return true;
    }
// Near him on his feet, or his to work on: its parts are drawn by themselves (driving by he touches nothing of it)
function keloParkedLeave(E, id) { const p = E.m.position, k = keloGroup.position; return state.riding === id || !E.m.parent || (!state.riding && Math.hypot(p.x - k.x, p.z - k.z) < KELO_PARKED.near + (E.m.userData.boardLen || 0) / 2) || (typeof vehClimb !== 'undefined' && vehClimb && vehClimb.id === id); }
let keloParkedAt = 0, keloParkedLooked = 0, keloParkedTurn = false;
// Whether anything of a parked one moved. Asked when all of the frame's movers are done, just before the places are worked out and the picture drawn (js/matrixfast.js calls it):
// asked among the other every-frame functions, a door turned by one after it was drawn where it had been for one picture
function keloParkedWatch() {
      // (in LA none of them is drawn, js/homeaway.js: asked again before the first picture of home)
      if (!keloParked.size || (typeof homeAwayNow === 'function' && typeof camera !== 'undefined' && camera && homeAwayNow(scene, camera))) return; const now = performance.now(), turn = keloParkedTurn; keloParkedTurn = false; let nth = 0;
      // (something on it that never rests, a lamp that blinks: each time twice as long till the next try)
      for (const [id, E] of keloParked) if (E.on && (vehicleMeshes[id] !== E.m || keloParkedLeave(E, id) || !keloParkedSame(E.nodes, E.pose) || keloParkedShown(E.hid) || (turn && nth++ % 6 === keloParkedLooked % 6 && (!keloParkedSame(E.rest, E.restPose) || !keloParkedLooks(E.looks, E.lookPose))))) { E.wait = keloParkedLeave(E, id) ? 0 : Math.min(60000, 2 * (E.wait || KELO_PARKED.still)); keloParkedOff(E); E.nodes = null; E.since = now; }
    }
function keloParkedFrame() {
      const now = performance.now(), off = window.KELO_PARKED_OFF; let made = false;
      for (const [id, E] of keloParked) if (vehicleMeshes[id] !== E.m || off) { keloParkedOff(E); keloParked.delete(id); }
      if (off) return;
      const turn = now - keloParkedAt > KELO_PARKED.everyMs; if (turn) { keloParkedAt = now; keloParkedLooked++; keloParkedTurn = true; }
      if (!turn) return;
      for (const id in vehicleMeshes) {
        const m = vehicleMeshes[id]; if (!m) continue; let E = keloParked.get(id); if (!E) keloParked.set(id, E = { m, on: false, nodes: null, pose: null, since: now, parts: [], looks: [], group: null, none: false });
        if (E.on || E.none === m.userData.glbModel + '/' + m.children.length || keloParkedLeave(E, id)) { if (!E.on) E.nodes = null; continue; }
        if (!E.nodes) { const L = keloParkedParts(m); if (!L) continue; E.nodes = L.nodes; E.pose = keloParkedPose(L.nodes, new Float64Array(L.nodes.length * 11)); E.rest = L.rest; E.restPose = keloParkedPose(L.rest, new Float64Array(L.rest.length * 11)); E.since = now; continue; }
        if (!keloParkedSame(E.nodes, E.pose) || !keloParkedSame(E.rest, E.restPose)) { E.nodes = null; continue; }
        if (made || now - E.since < (E.wait || KELO_PARKED.still)) continue; made = true;   // (one vehicle at a time)
        const L = keloParkedParts(m); if (!L || L.nodes.length !== E.nodes.length || L.rest.length !== E.rest.length) { E.nodes = null; continue; }
        if (keloParkedOn(E)) keloParkedStill(E); else E.none = m.userData.glbModel + '/' + m.children.length;
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(keloParkedFrame);
