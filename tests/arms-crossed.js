'use strict';
// Test helper: do his forearms cross? A palm-to-handle distance can't tell: with the two grips swapped both palms are
// still on the handle, only with his arms through each other (BUG-85).
// keloLeftArm hangs at his -x. He looks along +z, so that is the side a person would call his right: always give the grip
// with the smaller x in keloGroup's space to keloLeftArm / reach.l, whatever it is called.
//
//   const { ARMS_CROSSED } = require('./arms-crossed');
//   runInCtx(ctx, ARMS_CROSSED);                 // after js/kelo-body.js has built him
//   runInCtx(ctx, 'keloArmsCrossed()')           // { crossed, swap, gap }
//   runInCtx(ctx, 'keloGripsSwapped(l, r)')      // two world points meant for reach.l and reach.r: how far they are swapped
//
// swap: how far (game units) keloLeftArm's palm is past keloRightArm's on the wrong side, seen from his chest.
// gap: the smallest distance between the two forearms, leaving out the quarter next to the hands (fists stacked on one
// handle do touch). crossed: the forearms cross seen from the front or from above with the palms swapped, or run into each other
// (0.08 units = 5 cm, about a fist: on one handle the two palms may pass each other by less than that).
const ARMS_CROSSED = `
function keloArmsCrossed() {
  keloGroup.updateMatrixWorld(true);
  const at = (o, v) => keloBody.worldToLocal(o.localToWorld(v));
  const palm = h => keloBody.worldToLocal(keloGroup.localToWorld(keloPalmLocal(h, new THREE.Vector3())));
  const el = [at(keloLeftElbow, new THREE.Vector3()), at(keloRightElbow, new THREE.Vector3())], pm = [palm(keloLeftHand), palm(keloRightHand)];
  const side = (p, q, r, a, b) => (q[a] - p[a]) * (r[b] - p[b]) - (q[b] - p[b]) * (r[a] - p[a]);
  const cut = (a, b) => side(el[0], pm[0], el[1], a, b) * side(el[0], pm[0], pm[1], a, b) < 0 && side(el[1], pm[1], el[0], a, b) * side(el[1], pm[1], pm[0], a, b) < 0;
  let gap = 9;
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= 15; i++) for (let j = 0; j <= 15; j++) gap = Math.min(gap, p.lerpVectors(el[0], pm[0], i / 20).distanceTo(q.lerpVectors(el[1], pm[1], j / 20)));
  const swap = pm[0].x - pm[1].x;
  return { swap, gap, crossed: (swap > 0.08 && (cut('x', 'y') || cut('x', 'z'))) || gap < 0.1 };
}
function keloGripsSwapped(l, r) {
  keloGroup.updateMatrixWorld(true);
  return keloGroup.worldToLocal(l.clone()).x - keloGroup.worldToLocal(r.clone()).x;
}`;
module.exports = { ARMS_CROSSED };
