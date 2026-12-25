'use strict';
// BUG-552: what is far off and behind the town is not drawn (js/lacoast.js laSightBox): the graphics card is asked whether one dot of a box round it is to be seen.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three'), src = fs.readFileSync(path.join(__dirname, '../js/lacoast.js'), 'utf8');
function gate() {
  const from = src.indexOf('const LA_SIGHT ='), to = src.indexOf('function laCarouselForm('); assert.ok(from > 0 && to > from);
  const cam = {}, g = new THREE.Group(), card = { ready: false, dots: 1, asked: 0, ANY_SAMPLES_PASSED_CONSERVATIVE: 1, QUERY_RESULT_AVAILABLE: 2, QUERY_RESULT: 3, createQuery: () => ({}), beginQuery() { this.asked++; }, endQuery() {}, isContextLost: () => false, getQueryParameter(q, w) { return w === 2 ? this.ready : this.dots; } };
  const c = vm.createContext({ THREE, camera: cam }); vm.runInContext(src.slice(from, to) + '\nthis.make = laSightBox;', c);
  const S = c.make(g, 0, 7, 0, 17, 15, 17), draw = (as = cam) => { S.box.onBeforeRender({ getContext: () => card }, null, as); S.box.onAfterRender(); };
  return { S, card, draw, frame: (d = 300) => { const h = S.look(d); if (S.box.visible) draw(); return h; } };
}
it('drawn until the card says that no dot of it is seen, and again as soon as one is', () => {
  const { card, frame } = gate(); assert.equal(frame(), false); assert.equal(frame(), false, 'no answer yet: drawn');
  card.ready = true; card.dots = 0; assert.equal(frame(), true); assert.equal(frame(), true); card.dots = 1; assert.equal(frame(), false);
});
it('close by, out of the picture, or on a card that cannot say, it is always drawn', () => {
  const { S, card, frame, draw } = gate(); card.ready = true; card.dots = 0; frame(); assert.equal(frame(), true);
  assert.equal(frame(40), false, 'close by'); frame(); frame(); assert.equal(frame(), true);
  S.look(300); S.look(300); assert.equal(S.look(300), false, 'its box was not in the picture: as he turns to it, it is there');
  const n = card.asked; draw({}); assert.equal(card.asked, n, 'another camera does not ask');
  const o = gate(); delete o.card.beginQuery; for (let i = 0; i < 5; i++) assert.equal(o.frame(), false);
});
it('the box is wider than the carousel all round, takes no light and hides nothing, and the rider is never hidden', () => {
  const { S } = gate(), b = new THREE.Box3().setFromObject(S.box); assert.ok(b.max.x >= 8.7 + 14 && b.max.y >= 14);
  assert.ok(!S.box.material.colorWrite && !S.box.material.depthWrite && !S.box.castShadow); assert.match(src, /hid = sight\.look\(far\) && cr\.rider === null/);
});
