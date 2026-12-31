// LA's shade by day (js/realism.js LA_SHADE): lit by the sky and by what the sunlit ground throws back, a fifth to a quarter of the sun; none at home,
// by night and in a room (BUG-732)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'realism.js'), 'utf8'), from = src.indexOf('const LA_SHADE ='), code = src.slice(from, src.indexOf('const _laShade = new THREE.Color();', from) + 36);
const THREE = require('three');
function make() {
  const c = vm.createContext({ THREE, Math, Boolean, laTrip: { inLA: true }, inside: false, shadowIndoors: () => c.inside, sunLight: { intensity: 4.6, color: new THREE.Color(1, 0.96, 0.91) }, hemiLight: null });
  vm.runInContext(code + ';this.S = LA_SHADE; this.set = laShadeSet; this.mix = laShadeMix;', c);
  c.sky = (day, night, y) => { c.hemiLight = { color: new THREE.Color(0.55, 0.68, 0.9), groundColor: new THREE.Color(0.22, 0.2, 0.14), intensity: 0.14 }; c.set({ day, night, overcast: 0, lightDir: { y } }); return c.hemiLight; };
  c.light = h => [h.color.g * h.intensity, h.groundColor.g * h.intensity]; return c;
}
it('gives the shade its light by day in LA, in the measure of the sun', () => {
  const c = make(), [up, down] = c.light(c.sky(1, 0, 0.54)), sun = 4.6 * 0.54;
  assert.ok(up > 0.1 * sun && up < 0.25 * sun, 'from above ' + up); assert.ok(down > 0.1 * sun && down < 0.25 * sun, 'from below ' + down);
});
it('leaves home and the night as they were', () => {
  const c = make(); assert.ok(Math.abs(c.light(c.sky(0, 1, 0.5))[0] - 0.68 * 0.14) < 1e-9);
  c.laTrip.inLA = false; assert.ok(Math.abs(c.light(c.sky(1, 0, 0.54))[0] - 0.68 * 0.14) < 1e-9);
});
it('goes while he is in a room and comes back, never at once', () => {
  const c = make(), h = c.sky(1, 0, 0.54), full = c.light(h)[0]; c.inside = true; let most = 0, was = full;
  for (let i = 0; i < 200; i++) { c.mix(1 / 60); const v = c.light(h)[0]; most = Math.max(most, Math.abs(v - was)); was = v; }
  assert.ok(Math.abs(was - 0.68 * 0.14) < 1e-6); assert.ok(most < full * 0.02); c.inside = false; for (let i = 0; i < 200; i++) c.mix(1 / 60); assert.ok(Math.abs(c.light(h)[0] - full) < 1e-6);
});
