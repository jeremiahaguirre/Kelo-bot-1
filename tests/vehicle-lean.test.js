// A machine on four wheels or tracks leans out of a turn and hardly at all (the whole of it is turned, its wheels too: leaning in by
// 11 degrees the pickup's inner tyres were 16 cm in the ground); a bicycle leans into it.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'motion.js'), 'utf8');
const lean = kind => {
  const cut = (a, b) => { const i = src.indexOf(a); return src.slice(i, src.indexOf(b, i) + b.length); };
  const box = vm.createContext({ Math, keloMotion: { speed: 9, yawRate: 1.2, bank: 0 }, keloAnim: { lastT: 0 }, keloMotionSpeed: () => 9, dampTo: (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), mesh: { rotation: {} } });
  return vm.runInContext(cut('const KELO_VEHICLE_GAIT', '\n};') + `const keloGaitNow = () => KELO_VEHICLE_GAIT.${kind};` + cut('function keloVehicleBank', '\n    }') + 'for (let i = 0; i < 90; i++) keloVehicleBank(mesh, 1 / 30); mesh.rotation.x', box);
};
test('a car leans out of a left turn, its tyres no more than 2 cm in the ground', () => { const a = lean('land'); assert.ok(a > 0 && Math.sin(a) * 1.35 / 1.6 < 0.02, String(a)); });
test('a bicycle leans into it', () => assert.ok(lean('bike') < -0.15));
