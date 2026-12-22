// The menu: Roofs Auto / On / Off in the World tab, and every post of the Life tab within reach
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the World tab has a button for each roof setting, and it shows the same choice as the Places button', () => {
  const html = read('index.html');
  const world = html.slice(html.indexOf('id="tab-world"'), html.indexOf('id="tab-map"'));
  const card = world.slice(0, world.indexOf('<details'));   // (not inside a closed section)
  assert.deepEqual([...card.matchAll(/data-roof-mode="(\w+)"/g)].map(m => m[1]), ['auto', 'on', 'off']);

  const look = read('js/look.js');
  const code = look.slice(look.indexOf('const LOOK_ROOF_KEY'), look.indexOf('// the building a roof belongs to'));
  const store = new Map(), label = { textContent: '' };
  const chips = ['auto', 'on', 'off'].map(m => ({ dataset: { roofMode: m }, pressed: '', setAttribute(k, v) { if (k === 'aria-pressed') this.pressed = v; } }));
  const ctx = {
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) },
    document: { querySelector: () => label, querySelectorAll: () => chips }
  };
  vm.createContext(ctx);
  vm.runInContext(code + '\nthis.lookRoof = lookRoof;', ctx);
  const pressed = () => chips.filter(c => c.pressed === 'true').map(c => c.dataset.roofMode);
  ctx.lookRoofSet('off');
  assert.deepEqual([ctx.lookRoof.mode, store.get('kelo-roofs'), label.textContent, pressed()], ['off', 'off', 'Roofs: Off', ['off']]);
  ctx.lookRoofCycle();
  assert.deepEqual([ctx.lookRoof.mode, label.textContent, pressed()], ['on', 'Roofs: On', ['on']]);
  ctx.lookRoofSet('nonsense');
  assert.equal(ctx.lookRoof.mode, 'on');
});

test('the Life tab lists every post its number counts, in a list that scrolls', () => {
  const html = read('index.html'), polish = read('js/polish.js');
  assert.match(html.match(/<div id="feedList"[^>]*>/)[0], /max-h-\S+ overflow-y-auto/);
  const draw = polish.slice(polish.indexOf("getElementById('feedList')"));
  assert.match(draw.slice(0, draw.indexOf('.join(')), /bond\.feed\.map\(/, 'all of them, not only the first few');
});
