// Kelo-bot-1 — js/bites.js
// Loaded before needs.js. What he picks and eats out of his hand (BUG-689): one peach, one tomato, one carrot, a handful of blueberries, each a
// Blender model at its real size (tools/blender/items/models/*-bites.py) that holds the piece whole (bite0) and after every bite (bite1...). He
// holds it in his right fist (js/animations.js userData.fist) and it is a bite smaller each time it has been at his mouth (js/kelo-clips.js eatStand, eatLong, eatPalm).
//
// metres: the longest side of the file; act: the movement; fist: the point of it that lies in his palm (metres, its foot on y = 0), thick: how far
// that point is off his palm, tilt: how it leans; grip: that point after each bite (he takes a carrot further down as it gets short); s: seconds
// from one bite to the next, chewing and all
const BITE_FOODS = {
  'Okanagan Peaches': { name: 'A peach', file: 'items/peach-bites.glb', metres: 0.0750, act: 'eatStand', fist: [0, 0.034, 0], thick: 0.034, states: 6, s: 7 },
  'Heritage Tomatoes': { name: 'A tomato', file: 'items/tomato-bites.glb', metres: 0.0818, act: 'eatStand', fist: [0, 0.030, 0], thick: 0.036, states: 6, s: 7 },
  'Carrots': { name: 'A carrot', file: 'items/carrot-bites.glb', metres: 0.2872, act: 'eatLong', fist: [0, 0.200, 0], thick: 0.012, tilt: [-0.45, 0.55], grip: [0.200, 0.170, 0.142, 0.122, 0.122, 0.122, 0.122], states: 7, s: 8 },
  'Blueberries': { name: 'A handful of blueberries', file: 'items/blueberries-bites.glb', metres: 0.0713, act: 'eatPalm', fist: [0, 0.016, 0], thick: 0.010, states: 6, s: 6 },
  'Bread': { name: 'A slice of bread', file: 'items/bread-slice-bites.glb', metres: 0.1100, act: 'eatStand', fist: [0, 0.018, 0], thick: 0.010, states: 6, s: 8 }
};
// Which of them a thing from the Storehouse is eaten as (a whole loaf went to his mouth, or stayed at his belt); null: as it is, in his hand
const BITE_STORED = [[/\b(bread|loaf|loaves|toast)\b/i, 'Bread'], [/\bpeach(es)?\b/i, 'Okanagan Peaches'], [/\btomato(es)?\b/i, 'Heritage Tomatoes'], [/\bcarrots?\b/i, 'Carrots'], [/\bblueberr(y|ies)\b/i, 'Blueberries']];
function biteOfStored(name) {
      if (/\b(jam|soup|juice|sauce|cake|pie|tart|cobbler|crumble|crumbs|salad|sandwich|muffins?|seeds?|jar|tin|can|canned|pudding|butter|mix|flour)\b/i.test(name)) return null;
      const hit = BITE_STORED.find(([re]) => re.test(name));
      return hit ? hit[1] : null;
    }
function biteEntry(food) { const F = BITE_FOODS[food]; return F ? { file: F.file, metres: F.metres } : null; }
// (fetched on his way to the bed, so the real one is there when he picks it)
function biteReady(food) { const e = biteEntry(food); return e && typeof loadRealModelFile === 'function' ? loadRealModelFile(e) : Promise.resolve(null); }
function biteShow(o, k) {
      const n = o.userData.biteStates || 1, at = Math.max(0, Math.min(n - 1, k));
      o.userData.bite = at;
      const F = o.userData.fist;
      if (F && F.grip) F.at[1] = F.grip[at];
      o.traverse(c => { const m = /^bite(\d+)$/.exec(c.name || ''); if (m) c.visible = +m[1] === at; });
      return o;
    }
// One of them for his hand; null when its file is not there (he then eats nothing he does not hold: js/needs.js)
function biteFood(food) {
      const F = BITE_FOODS[food], rec = F && realModelFiles.get(F.file);
      if (!rec || !rec.scene) return null;
      rec.usedAt = Date.now();
      const g = realSize(new THREE.Group());
      g.add(copyRealModel(rec.scene));
      Object.assign(g.userData, { itemName: F.name, realModelFile: F.file, biteStates: F.states, eatAct: F.act, fist: { at: F.fist.slice(), thick: F.thick, tilt: F.tilt, grip: F.grip } });
      return biteShow(g, 0);
    }
// How long he takes over one of them: a bite and its chewing, times the bites
function biteFoodMs(food) { const F = BITE_FOODS[food]; return F ? (F.states - 1) * F.s * 1000 : 0; }
// --- What he buys to eat at a stall (tools/blender/items/models/la-food-bites.py): the same models, whole and after every bite -------------------------------
// dish: it stands on the table before him and "piece" goes from it to his mouth (len: how far that sticks out of his fingers, metres; side: how high up the bowl's own side his palms are). The others are in his
// right fist: fist, thick, tilt as above, tips: how far along `up` its end is after each bite (metres), which is what goes to his mouth
const EAT_OUT = [
  { re: /\btacos?\b/i, file: 'items/fish-tacos-bites.glb', metres: 0.2, dish: true, len: 0.03, high: 0.05 },
  { re: /\bfunnel cakes?\b/i, file: 'items/funnel-cake-bites.glb', metres: 0.229, dish: true, len: 0.03, high: 0.035 },
  { re: /\bsalad\b/i, file: 'items/salad-bowl-bites.glb', metres: 0.185, dish: true, len: 0.105, high: 0.075, side: 0.04 },
  { re: /\bcorn ?dogs?\b/i, file: 'items/corn-dog-bites.glb', metres: 0.216, fist: [-0.078, 0.022, 0], thick: 0.01, tilt: [-0.95, Math.PI / 2], up: [1, 0.022], tips: [0.108, 0.085, 0.06, 0.035, 0.01, -0.012] },
  { re: /\bpretzels?\b/i, file: 'items/soft-pretzel-bites.glb', metres: 0.155, fist: [0, 0.012, 0.048], thick: 0.012, tilt: [Math.PI / 2, 0] },
  { re: /\bcrepes?\b/i, file: 'items/crepe-cone-bites.glb', metres: 0.197, fist: [0, 0.06, 0], thick: 0.016, tilt: [-0.75, 0], up: [0, 0], tips: [0.197, 0.178, 0.158, 0.135, 0.11, 0.085] },
  { re: /\bcones?\b/i, file: 'items/ice-cream-cone-strawberry-bites.glb', metres: 0.166, fist: [0, 0.045, 0], thick: 0.016, tilt: [-0.75, 0], up: [0, 0], tips: [0.166, 0.125, 0.108, 0.09, 0.07, 0.05] }
];
const eatOutOf = name => EAT_OUT.find(q => q.re.test(name || '')) || null;
// One of them, whole, for his hands (null when it is none of these or its file does not come in time: the plain model then)
async function eatOutMeal(name) {
      const F = eatOutOf(name); if (!F || typeof loadRealModelFile !== 'function') return null;
      let m = null; try { m = await Promise.race([loadRealModelFile({ file: F.file, metres: F.metres }), new Promise(q => setTimeout(q, 5000))]); } catch (e) { m = null; }
      if (!m || !m.isObject3D) return null;
      const g = realSize(new THREE.Group()); g.add(copyRealModel(m));
      let piece = null; g.traverse(o => { if (o.name === 'piece') piece = o; });
      if (piece) piece.visible = false;
      Object.assign(g.userData, { itemName: name, realModelFile: F.file, biteStates: 7, eatOut: F, piece });
      if (F.fist) g.userData.fist = { at: F.fist.slice(), thick: F.thick, tilt: F.tilt };
      // (by the bowl itself, js/kelo-handoff.js keloGrips: its box holds the fork that is not to be seen yet as well, and he held it by the leaves)
      if (F.side) { g.updateMatrixWorld(true); const b = new THREE.Box3(); g.traverse(o => { if (o.name === 'dish') b.expandByObject(o); }); if (!b.isEmpty()) g.userData.sideGrip = { x: (b.max.x - b.min.x) * 0.46 / g.scale.x, y: b.min.y / g.scale.y + F.side }; }
      return biteShow(g, 0);
    }
// Where the end he bites is, in the world: from his palm as it is at this moment. (Asked for while his arms are being worked out, they are still in the pose
// before, and what he holds where it was drawn last: taken from there his fist was sent 15 cm too low, and the last bites ended up to 26 cm from his mouth.)
// drawn: where it is drawn, for the checks
const _biteQ = new THREE.Quaternion(), _biteP = new THREE.Vector3(), _biteM = new THREE.Vector3(), biteOff = { o: null, v: new THREE.Vector3() };
// (his head leans to it only after his arm has been sent: what is still between the two as they are drawn, near his mouth, is made up over the next moments. In his own frame)
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null, B = biteOff; if (!o || !o.userData.eatOut || !o.userData.eatOut.tips || typeof keloMouth === 'undefined' || !keloMouth) { B.o = null; return; }
      const dt = Math.min(0.1, keloAnim.dt || 0); if (B.o !== o) { B.o = o; B.v.set(0, 0, 0); }
      const a = keloGroup.rotation.y; keloMouth.getWorldPosition(_biteM); _biteM.x += Math.sin(a) * 0.05; _biteM.z += Math.cos(a) * 0.05; _biteM.sub(eatOutTip(o, _biteP, true).clone());
      if (_biteM.length() < 0.5) B.v.addScaledVector(_biteM.applyQuaternion(keloGroup.getWorldQuaternion(_biteQ).invert()), 1 - Math.exp(-3 * dt)).clampLength(0, 0.4);
    });
function eatOutTip(o, out, drawn = false) {
      const F = o.userData.eatOut, G = o.userData.fist, t = F.tips[Math.min(F.tips.length - 1, o.userData.bite || 0)];
      if (F.up[0]) out.set(t, F.up[1], 0); else out.set(0, t, 0);
      if (drawn || !G || o.parent !== keloGroup) return o.localToWorld(out);
      const at = G.now || G.at; out.x -= at[0]; out.y -= at[1]; out.z -= at[2];
      out.multiplyScalar(o.scale.x * keloGroup.scale.x).applyQuaternion(o.quaternion).applyQuaternion(keloGroup.getWorldQuaternion(_biteQ));
      if (biteOff.o === o) out.sub(_biteP.copy(biteOff.v).applyQuaternion(_biteQ));
      return out.add(keloRightHand.localToWorld(_biteP.set(0, -KELO_PALM, 0)));
    }
