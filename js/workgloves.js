// Kelo-bot-1 — js/workgloves.js
// Loaded after js/nitrilegloves.js. His gloves for hot and for sharp things, worn again and again: long looped-aramid
// ones for the furnace, the DED cell and the glass studio, cut-resistant knit ones for fresh-cut steel and glass. A pair
// lies on a small stand beside the job (tools/blender/workshop/glove_stand.py); he pulls them on over his fingers, one
// after the other, and lays them back there, by the same code as his welding gloves (js/weldgloves.js). What he took out
// hot or sharp lies on the stand's tray while he takes them off. Never at a turning spindle, router, drill press or
// lathe: a glove is pulled in there. Nothing of it is saved: loaded again in the middle, his hands are bare and the
// gloves lie on their stand. They come from Jeremiah like every supply; he has none, none are drawn.
// The same numbers as tools/blender/items/models/heat-gloves.py and cut-gloves.py.
const HEAT_GLOVE = Object.assign({}, WELD_GLOVE, {
  H: 0.024, apart: 0.126, mouth: 0.2885, over: 0.46,
  half: [[-0.165, 0.047, 0.0135], [-0.094, 0.047, 0.0135], [-0.083, 0.058, 0.018], [-0.06, 0.061, 0.02], [-0.03, 0.063, 0.02], [0, 0.07, 0.019], [0.03, 0.08, 0.02], [0.08, 0.091, 0.0213], [0.14, 0.099, 0.0222], [0.2, 0.107, 0.023], [0.29, 0.1175, 0.0238]],
  round: [[-0.165, 0.047, 0.028], [-0.094, 0.059, 0.032], [-0.083, 0.064, 0.036], [-0.06, 0.063, 0.036], [-0.03, 0.062, 0.039], [0, 0.057, 0.05], [0.03, 0.065, 0.061], [0.08, 0.07, 0.068], [0.14, 0.075, 0.074], [0.2, 0.08, 0.079], [0.29, 0.088, 0.087]],
  fing: { w: 0.95, h: 1.28, tw: 1, th: 1.36 }, wrinkle: 0.8,
  look: { hide: ['terry', 0xc99a2e], cuff: ['terry', 0xc2932f], welt: ['canvas', 0x4d3f24] }
});
const CUT_GLOVE = Object.assign({}, WELD_GLOVE, {
  H: 0.0072, apart: 0.094, mouth: 0.075, tip: -0.1615, snug: 0.0032, palm: { x: 0.03, y: 0.094, z: 0.039 },
  half: [[-0.165, 0.045, 0.0062], [-0.094, 0.045, 0.0062], [-0.083, 0.052, 0.0062], [-0.06, 0.054, 0.0062], [-0.03, 0.052, 0.0062], [0, 0.05, 0.0062], [0.03, 0.053, 0.0064], [0.076, 0.0566, 0.0068]],
  round: [[-0.165, 0.047, 0.0255], [-0.094, 0.049, 0.0275], [-0.083, 0.051, 0.029], [-0.06, 0.051, 0.0305], [-0.03, 0.051, 0.031], [0, 0.0515, 0.0375], [0.02, 0.0515, 0.0515], [0.076, 0.0515, 0.0515]],
  grab: 0.062, over: 0.25, openFrom: 0.025, openOver: 0.03, wrinkle: 0.45, fing: { w: 0.98, h: 2.87, tw: 1, th: 2.95 }, fore: 0.0035, thumbIn: 0.012,
  look: { knit: ['knit', 0x7d858d], coat: ['rubber', 0x383b40], rib: ['knit', 0x6d757d], edge: ['knit', 0xb8501c] }
});
// The leather work gloves for outdoors (js/leathergloves.js), tools/blender/items/models/leather-gloves.py
const LEATHER_GLOVE = Object.assign({}, WELD_GLOVE, {
  H: 0.0185, apart: 0.106, mouth: 0.137, tip: -0.1628,
  half: [[-0.165, 0.045, 0.0105], [-0.094, 0.045, 0.0105], [-0.083, 0.054, 0.0145], [-0.06, 0.057, 0.016], [-0.03, 0.058, 0.016], [0, 0.061, 0.0155], [0.03, 0.0695, 0.0165], [0.08, 0.077, 0.0175], [0.138, 0.0845, 0.018]],
  round: [[-0.165, 0.046, 0.026], [-0.094, 0.054, 0.029], [-0.083, 0.059, 0.0325], [-0.06, 0.0585, 0.033], [-0.03, 0.0575, 0.035], [0, 0.0545, 0.0435], [0.03, 0.059, 0.056], [0.08, 0.063, 0.0615], [0.138, 0.068, 0.067]],
  grab: 0.105, over: 0.32, openFrom: 0.06, openOver: 0.055, wrinkle: 0.7, fing: { w: 0.97, h: 1.5, tw: 1, th: 1.6 }, fore: 0.006,
  look: { hide: ['leather', 0xb58548], cuff: ['leather', 0xa8763c], welt: ['leather', 0x6b4420] }
});
const workGloves = {
  heat: { kind: 'heat', W: HEAT_GLOVE, file: '../items/heat-gloves', left: null, right: null, st: null, busy: false },
  cut: { kind: 'cut', W: CUT_GLOVE, file: '../items/cut-gloves', left: null, right: null, st: null, busy: false },
  leather: { kind: 'leather', W: LEATHER_GLOVE, file: '../items/leather-gloves', left: null, right: null, st: null, busy: false },
  // (the garage hall's own welding gloves, the same as at the Welding Studio's bay: he welded frames there with bare hands)
  weld: { kind: 'weld', W: Object.assign({}, WELD_GLOVE, { look: { hide: ['leather', 0x802b1a], cuff: ['leather', 0x2b2421], welt: ['leather', 0xd9ad52] } }), file: '../items/welding-gloves', left: null, right: null, st: null, busy: false }
};
// (the long rubber ones that hang in a closed station's ports, js/additive.js amPortArms: on his hands only while his arms are in there)
workGloves.port = { kind: 'port', W: Object.assign({}, HEAT_GLOVE, { look: { hide: ['rubber', 0x1d1f22], cuff: ['rubber', 0x1d1f22], welt: ['rubber', 0x141517] } }), file: '../items/heat-gloves', left: null, right: null, st: null, busy: false };
wgMore.push(workGloves.heat, workGloves.cut, workGloves.leather, workGloves.weld, workGloves.port);
Object.assign(WORKSHOP_SUPPLIES, {
  heatGloves: { ask: 'Two pairs of long heat-resistant gloves', re: /heat.?resistant gloves/i, kind: 'safety', label: 'long heat-resistant gloves (furnace and DED cell)', uses: ['wear'] },
  hallWeldGloves: { ask: 'A pair of leather welding gloves', re: /welding (gloves|gauntlets)|welder'?s gloves/i, kind: 'safety', label: 'welding gloves (garage hall)', uses: ['wear'] },
  cutGloves: { ask: 'Two pairs of cut-resistant gloves', re: /cut.?resistant gloves/i, kind: 'safety', label: 'cut-resistant gloves (plasma table and Haas)', uses: ['wear'] }
});
if (typeof ITEM_KINDS !== 'undefined') ITEM_KINDS.unshift(
  { kind: 'ws heatGloves', label: 'heat-resistant gloves', re: /heat.?resistant gloves/i, uses: ['wear'] },
  { kind: 'ws cutGloves', label: 'cut-resistant gloves', re: /cut.?resistant gloves/i, uses: ['wear'] }
);

function workGloveMat(W, name) {
      const L = W.look[name] || Object.values(W.look)[0];
      return typeof surfaceMaterial === 'function' ? surfaceMaterial(L[0], L[1], { side: THREE.DoubleSide }) : weldMat(L[1], 0.9, 0, { side: THREE.DoubleSide });
    }
// The model with its cloth laid out at real size (js/surfaces.js), once for each kind
function workGloveRoot(set, root) {
      if (set.root) return set.root;
      const g = root.clone(true); g.updateMatrixWorld(true);
      g.traverse(o => { if (o.isMesh && typeof surfaceUVs === 'function') o.geometry = surfaceUVs(o.geometry.clone(), (set.W.look[o.material.name] || ['knit'])[0], { x: 1, y: 1, z: 1 }); });
      return set.root = g;
    }
// The pair lying on a stand: one mesh for each of its materials
function workGloveLying(set, root) {
      const g = new THREE.Group();
      if (!set.lying) {
        const by = new Map(), from = workGloveRoot(set, root), z0 = (set.W.mouth + set.W.tip) / 2 / WSH_U;   // (its middle, as weldGloveRest lays the real ones: half way along, on the top)
        from.traverse(o => { if (o.isMesh) { const n = o.material.name || ''; if (!by.has(n)) by.set(n, []); by.get(n).push(o); } });
        set.lying = [...by].map(([name, list]) => {
          const pos = [], nor = [], uv = [], idx = [], P = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix3();
          list.forEach(o => {
            const G = o.geometry, a = G.attributes, base = pos.length / 3; M.getNormalMatrix(o.matrixWorld);
            for (let k = 0; k < a.position.count; k++) {
              P.fromBufferAttribute(a.position, k).applyMatrix4(o.matrixWorld); N.fromBufferAttribute(a.normal, k).applyMatrix3(M).normalize();
              pos.push(P.x, P.y, P.z - z0); nor.push(N.x, N.y, N.z); if (a.uv) uv.push(a.uv.getX(k), a.uv.getY(k)); else uv.push(P.x, P.z);
            }
            for (let k = 0, n = G.index ? G.index.count : a.position.count; k < n; k++) idx.push(base + (G.index ? G.index.getX(k) : k));
          });
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
          geo.userData.surfaceUV = 'glove';
          return { name, geo };
        });
      }
      set.lying.forEach(({ name, geo }) => { const m = new THREE.Mesh(geo, workGloveMat(set.W, name)); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.realModel = m.userData.sharedGeometry = true; g.add(m); });
      g.scale.setScalar(WSH_U);
      return g;
    }
function gloveStandModel(kind, tray, supply) {
      const file = tray ? `glove-stand-${tray}` : 'glove-stand', w = tray ? 1.056 : 0.576;
      const g = new THREE.Group(), rec = wshGlb(file), plain = new THREE.Group(); g.add(plain);
      mmBox(plain, w, 0.03, 0.528, 'steel', 0, 1.122, 0); mmCyl(plain, 0.04, 1.12, 'dark', 0, 0.56, 0);
      g.userData.supply = supply; g.userData.glb = true;   // (real size, standing by its own origin)
      const put = scene => {
        if (!scene) return;
        const c = scene.clone(true); c.scale.setScalar(WSH_U);
        c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        g.remove(plain); g.add(c); g.updateWorldMatrix(true, true);
        g.userData.gloveNode = n => c.getObjectByName(n);
        const at = n => { const o = c.getObjectByName(n); return o ? g.worldToLocal(o.getWorldPosition(new THREE.Vector3())) : null; }, t = at('tray'), l = at('gloves');
        if (t) g.userData.plate = { x: t.x, y: t.y, z: t.z };
        const set = workGloves[kind], gl = wshGlb(set.file), lay = root => { if (!root || g.userData.lying) return; const p = workGloveLying(set, root); p.position.copy(l); g.userData.lying = p; g.add(p); workGlovesShown(); };
        if (gl.scene) lay(gl.scene); else gl.promise.then(lay);
      };
      if (rec.scene) put(rec.scene); else rec.promise.then(put);
      workGloveStands.add(g);
      return g;
    }
// A pair lies on its stand when he owns one and is not wearing it
const workGloveStands = new Set();
function workGlovesShown() {
      workGloveStands.forEach(g => {
        const p = g.userData.lying; if (!p) return;
        p.visible = Boolean(supplyOwned(g.userData.supply)) && !Object.values(workGloves).some(q => q.st === g);
      });
    }
if (typeof perfEvery === 'function' && typeof document !== 'undefined') perfEvery(3000, () => {
      workGloveStands.forEach(g => { let o = g; while (o.parent) o = o.parent; if (typeof scene !== 'undefined' && scene && o !== scene && g.userData.was) workGloveStands.delete(g); else if (typeof scene !== 'undefined' && o === scene) g.userData.was = true; });   // (floor 3 is taken down as he leaves it)
      workGlovesShown();
    });
[
  { key: 'glovesHot1', floor: 1, at: { x: -0.8, z: 0.05, ry: Math.PI / 2 }, tray: 'hot', gloves: 'heat', supply: 'heatGloves', learnAs: 'ded' },
  { key: 'glovesHotN', floor: 2, building: 'north', side: 'east', at: { x: 10.25, z: -9.25, ry: -Math.PI / 2 }, tray: 'hot', gloves: 'heat', supply: 'heatGloves', learnAs: 'furnace', noPD: true },
  { key: 'glovesHot3', floor: 3, at: { x: -5.6, z: 1.5, ry: Math.PI }, gloves: 'heat', supply: 'kevlarGloves', learnAs: 'glass' },
  { key: 'glovesCut1', floor: 1, at: { x: 2.3, z: -14.95, ry: -Math.PI / 2 }, tray: 'sharp', gloves: 'cut', supply: 'cutGloves', learnAs: 'plasma' },
  { key: 'glovesCutN', floor: 1, building: 'north', side: 'west', at: { x: -0.9, z: -2.74, ry: Math.PI / 2 }, tray: 'sharp', gloves: 'cut', supply: 'cutGloves', learnAs: 'haasvs1', noPD: true },
  { key: 'glovesWeldG', floor: 1, building: 'hall', at: { x: 11.3, z: -11.7, ry: 0 }, gloves: 'weld', supply: 'hallWeldGloves', learnAs: 'garage' }   // (before the shelving, between the welding helmet on its hook and the parts washer)
].forEach(d => registerWorkshopMachine({ name: d.gloves === 'heat' ? 'Heat gloves on their stand' : d.gloves === 'weld' ? 'Welding gloves on their stand' : 'Cut-resistant gloves on their stand', short: d.gloves === 'heat' ? 'heat gloves' : d.gloves === 'weld' ? 'welding gloves' : 'cut gloves', kind: 'post',
  size: { w: d.tray ? 1.056 : 0.576, h: 1.2, d: 0.53 }, color: 0x4b5563, model: () => gloveStandModel(d.gloves, d.tray, d.supply),
  stand: { x: d.at.x + Math.sin(d.at.ry) * WORK_GLOVE_STAND, z: d.at.z + Math.cos(d.at.ry) * WORK_GLOVE_STAND }, ...d }));

const WORK_GLOVE_SAY = { heat: ['heat gloves', 'Long ones, past the wrist: it is hot.'], cut: ['cut-resistant gloves', 'Fresh-cut edges are like knives.'], weld: ['welding gloves', 'Thick leather: sparks and hot steel.'], leather: ['leather work gloves', 'Leather on: no blisters, no splinters.'] };
// The nearest station with this kind of gloves on the floor he is on (its walk from here and on to the job)
function gloveStation(ctx, kind) {
      if (ctx && ctx.place) return ctx.place.gloves === kind ? ctx.place : null;   // (outdoors and in the Storehouse, js/leathergloves.js)
      const def = ctx && ctx.def, here = def && def.building || '', floor = ctx && (ctx.floor || def && def.floor) || 1, to = def && def.at;
      const G = ctx && ctx.site && ctx.site.group, k = G && typeof keloGroup !== 'undefined' && keloGroup ? { x: keloGroup.position.x - G.position.x, z: keloGroup.position.z - G.position.z } : to;
      const far = d => (k ? Math.hypot(d.at.x - k.x, d.at.z - k.z) : 0) + (to ? Math.hypot(d.at.x - to.x, d.at.z - to.z) : 0);
      return Object.values(WORKSHOP_MACHINES).filter(d => d.gloves === kind && (d.building || '') === here && (d.floor || 1) === floor).sort((a, b) => far(a) - far(b))[0] || null;
    }
function workGloveWorn() { return wgMore.find(q => q.st && q.left && (q.left.at === 'on' || q.right.at === 'on')) || null; }
async function workGloveLoad(set) {
      if (set.left) return true;
      if (typeof weldRig === 'undefined' || !weldRig.built || typeof scene === 'undefined') return false;
      const rec = wshGlb(set.file), root = rec.scene || await rec.promise;
      if (!root) return false;
      if (!set.left) { weldGlovesFrom(workGloveRoot(set, root), set, set.W, scene); weldGlovesSettle('cart', set); ['left', 'right'].forEach(k => { set[k].group.visible = false; }); }
      return true;
    }
// Off his hands and back on the stand at once (his visit cut short, a job stopped): never left on him
function workGloveSettle(set) {
      set.st = null;
      if (set.left) { weldGlovesSettle('cart', set); ['left', 'right'].forEach(k => { set[k].group.visible = false; }); }
      workGlovesShown();
    }
function workGlovesStay(set) {
      if (typeof gloveHome === 'function' && gloveHome(set)) return true;   // (his outdoor pair: on until he lays it back)
      return typeof indoorTrip === 'undefined' || indoorTrip.active || (typeof wnTrip !== 'undefined' && wnTrip.active) || (typeof wshHolding === 'function' && wshHolding() && typeof workshopJobRunning !== 'undefined' && Boolean(workshopJobRunning));
    }
// Every frame while a pair is off its stand (js/weldgloves.js weldGlovesFrame)
function workGloveFrame(set, g, dt) {
      const hand = weldGloveHand(g.side); if (!hand) return false;
      if (!set.busy && !workGlovesStay(set)) { workGloveSettle(set); return false; }
      g.group.visible = true;
      return weldGloveFollow(g, hand, dt);
    }
// Both on. True when he has them on
async function workGloveOn(ctx, kind, why = '') {
      const set = workGloves[kind], worn = workGloveWorn();
      if (worn === set) return true;
      if (worn && !(await workGloveOff(ctx))) return false;
      if (nitrileWorn() && !(await nitrileOff(ctx))) return false;
      const st = gloveStation(ctx, kind);
      if (!st || !ctx.walk || wshHolding()) return false;
      if (!supplyOwned(st.supply)) { requestSupplies(ctx.def || st, [st.supply]); return false; }   // (a job begun before he had any: he asks for them and goes on as he did)
      if (!(await workGloveLoad(set))) return false;
      const G = WORK_GLOVE_SAY[kind]; ctx.say(`Pulling the ${G[0]} on`, why || G[1]);
      let on = false;
      try {
        await gloveAt(ctx, st, 'gloves', async (at, node, model) => {
          const o = at('gloves');
          weldGlovesSettle('cart', set); set.st = model; set.key = st.key; set.busy = true;
          ['left', 'right'].forEach(k => { set[k].rest = { o, yaw: st.at.ry }; set[k].tail = null; });
          workGlovesShown();
          await weldGlovesOn(set);
          on = true;
        });
      } finally { set.busy = false; if (!on || set.left.at !== 'on' || set.right.at !== 'on') { workGloveSettle(set); on = false; } }
      return on;
    }
// Off again and laid back on the stand they came from
async function workGloveOff(ctx) {
      const set = workGloveWorn(); if (!set) return true;
      const st = gloveStationOf(set.key);
      if (!st || !ctx.walk || wshHolding() || (GLOVE_PLACES[set.key] && ctx.place !== st)) return false;
      ctx.say(`Taking the ${WORK_GLOVE_SAY[set.kind][0]} off`, 'Off by the fingertips, back on their stand.');
      try { return await gloveAt(ctx, st, 'gloves', async () => { set.busy = true; await weldGlovesOff(set); }); } finally { set.busy = false; workGloveSettle(set); }
    }
// For a step of a job, and back to its machine (key null: the job walks on by itself)
async function gloveFor(ctx, kind, key = null, why = '') {
      if (kind === 'nitrile') { if (workGloveWorn()) await workGloveOff(ctx); return nitrileFor(ctx, key, why); }
      if (workGloveWorn() === workGloves[kind]) return;
      if (await workGloveOn(ctx, kind, why) && key) await wshToStand(ctx, key);
    }
async function gloveDone(ctx, key = null) {
      if (workGloveWorn()) { await workGloveOff(ctx); if (key) await wshToStand(ctx, key); }
      else await nitrileDone(ctx, key);
    }
// What he took out hot or sharp, in his gloves: onto the stand's tray, the gloves off, and it is taken up again. work: what
// he does to it there with the gloves still on (it cools, its edges are broken with a file)
async function gloveTray(ctx, { title, speech = '', ms = 1500, hot = 0 } = {}) {
      const set = workGloveWorn(), st = set && WORKSHOP_MACHINES[set.key], m = set && set.st;
      if (!set || !st || !m.userData.plate || !ctx.walk || !wshHolding()) return false;
      const p = m.userData.plate, s = machineStand(st), ry = st.at.ry, ox = Math.cos(ry) * p.x, oz = -Math.sin(ry) * p.x;
      ctx.say(title, speech);
      await ctx.walk(s.x + ox, s.z + oz); ctx.face(st.at.x + ox, st.at.z + oz); await ctx.wait(300);
      const part = amMark(amPieceLike(carriedObject, m), carriedObject.userData.amName);
      part.visible = false; m.add(part);
      await wshPut(part); part.visible = true;
      if (hot && typeof hotThing === 'function') hotThing(part, { heat: hot, secs: 2 });
      const hands = hot ? () => {} : wshHands(() => { const c = new THREE.Box3().setFromObject(part).getCenter(new THREE.Vector3()), y = keloGroup.rotation.y, a = Math.cos(y) * 0.1, b = -Math.sin(y) * 0.1; return { l: new THREE.Vector3(c.x - a, c.y + 0.03, c.z - b), r: new THREE.Vector3(c.x + a, c.y + 0.03, c.z + b) }; });
      try { await ctx.wait(ms); } finally { hands(); }
      await workGloveOff(ctx);
      await ctx.walk(s.x + ox, s.z + oz); ctx.face(st.at.x + ox, st.at.z + oz);
      await wshTake(part); if (part.parent === m) m.remove(part);
      return true;
    }
