// BUG-161: LA by day under its own sun, by night without a fog of light; lamps that light, one light only
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), part = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
describe('The sun over Los Angeles', () => {
  const ctx = vm.createContext({ Math, THREE, skyMesh: {}, n: 0 });
  vm.runInContext('function applyTimeOfDay() { n++; }\n' + part(read('realism.js'), 'const KELOWNA_LAT', 'function buildRealisticSky'), ctx);
  const noon = d => vm.runInContext(`Math.asin(sunDirection(13, ${d}, new THREE.Vector3()).y) * 180 / Math.PI`, ctx);
  it('stands 33 degrees up at noon in December, not 17, and Kelowna keeps its own', () => {
    assert.ok(Math.abs(noon(355) - 16.7) < 1); vm.runInContext('skyOver(true)', ctx); assert.ok(Math.abs(noon(355) - 32.5) < 1); assert.ok(noon(172) > 78);
    vm.runInContext('skyOver(true); skyOver(false)', ctx); assert.ok(Math.abs(noon(355) - 16.7) < 1); assert.equal(ctx.n, 2, 'the sky drawn again once a change');
  });
});
describe('The glow round LA\'s lamps', () => {
  const make = () => ({ radius: 0.52, compositeMaterial: { uniforms: { bloomFactors: { value: [1, 0.8, 0.6, 0.4, 0.2] } } } });
  const ctx = vm.createContext({ laView: { world: null }, bloomPass: null });
  vm.runInContext(part(read('lalook.js'), 'const LA_GLOW =', 'function laLookRefinish'), ctx);
  it('keeps close to them, on a new pass too, and home gets its own back', () => {
    const a = ctx.bloomPass = make(), F = p => p.compositeMaterial.uniforms.bloomFactors.value;
    vm.runInContext('laLookGlow(true)', ctx); assert.ok(F(a)[4] === 0 && F(a)[3] < 0.05 && a.radius === 0);
    const b = ctx.bloomPass = make(); vm.runInContext('laLookGlowFrame()', ctx); assert.equal(F(b)[4], 0);
    vm.runInContext('laLookGlow(false)', ctx); assert.equal(F(b)[4], 0.2); assert.equal(b.radius, 0.52); assert.equal(F(a)[4], 0.2);
    ctx.bloomPass = null; vm.runInContext('laLookGlow(true); laLookGlowFrame(); laLookGlow(false)', ctx);
  });
});
describe('LA\'s one light among the lamps out of doors', () => {
  const lots = { park: { x0: -100, x1: 0, z0: 200, z1: 280 } };
  const make = () => { const ctx = vm.createContext({ Math, LA_ORIGIN: { x: 1000, z: 0 }, LA_PLATFORM_Y: 0.3, dark: 1, skyDarkness: () => ctx.dark, laSheet: () => ({ x: 0, z: 0 }), laLot: k => lots[k] && { ...lots[k] }, camera: { position: new THREE.Vector3(950, 5, 250) }, indoorTrip: { active: true, pos: { x: 950, y: 0, z: 240 } }, laTrip: { room: null, shot: null },
      laWorld: { station: { hall: { x0: 300, x1: 330, z0: 100, z1: 150, h: 12 } }, roomLight: { intensity: 0, position: new THREE.Vector3() } } });
    vm.runInContext(part(read('lashops.js'), 'const LA_HALL_LAMP =', '// A building\'s inside'), ctx);
    ctx.run = n => { let most = 0; for (let i = 0; i < n; i++) { const a = ctx.laWorld.roomLight.intensity; vm.runInContext('laHallLightFrame(0, 1 / 60)', ctx); most = Math.max(most, Math.abs(ctx.laWorld.roomLight.intensity - a)); } return most; }; return ctx; };
  it('comes up slowly where the lamps are, stays in their place, and goes as he walks away or the day comes', () => {
    const c = make(), L = c.laWorld.roomLight; assert.ok(c.run(300) < 0.6); assert.ok(L.intensity > 10 && Math.abs(L.position.x + 50) < 1);
    c.indoorTrip.pos.x = 1000 + 24; assert.ok(c.run(600) < 0.6); assert.ok(L.intensity < 2 && L.position.x <= 0);
    const d = make(); d.dark = 0; d.run(300); assert.ok(d.laWorld.roomLight.intensity < 0.01);
  });
});
describe('What LA\'s glass mirrors at night (BUG-754)', () => {
  it('leaves out the street lamps of the night photo in LA, not at home and not by day', () => {
    const ctx = vm.createContext({ laTrip: { inLA: false } }); vm.runInContext(part(read('realism.js'), 'function envNightTop', '// Re-render the lighting'), ctx); const top = n => vm.runInContext(`envNightTop({ night: ${n} })`, ctx);
    assert.equal(top(1), 1e4); ctx.laTrip.inLA = true; assert.equal(top(1), 1); assert.equal(top(0), 1e4);
  });
  it('has no fireflies in LA', () => { assert.match(read('ambience.js'), /season === 'Summer' && !inLA \? 'fireflies' : null/); });
});
