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
