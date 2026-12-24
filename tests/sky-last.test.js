'use strict';
// The sky is drawn after every solid thing (js/realism.js): what a house or a hill covers is then never worked out. That is only the same
// picture while the sky lies at the far plane, writes no depth, is not see-through itself, and no solid thing is ordered after it.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const dir = path.join(__dirname, '..', 'js'), read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const SKY = Number(/skyMesh\.renderOrder = ([\d.e+-]+);/.exec(read('realism.js'))[1]);
it('no other thing in the game is ordered after the sky', () => {
  const found = [];
  for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.js'))) for (const m of read(f).matchAll(/renderOrder\s*[=:]\s*(-?[\d.]+(?:e\d+)?)/g)) if (!(f === 'realism.js' && Number(m[1]) === SKY)) found.push([f, Number(m[1])]);
  assert.ok(found.length > 20); assert.deepEqual(found.filter(q => q[1] >= SKY), []);
});
it('the sky lies at the far plane, writes no depth, tests it, and is a solid thing', () => {
  const three = read('vendor/three/three-global.js'), at = three.indexOf('class Sky extends Mesh'), sky = three.slice(at, at + 9000);
  assert.ok(at > 0); assert.match(sky, /gl_Position\.z = gl_Position\.w;/); assert.match(sky, /depthWrite: false/); assert.doesNotMatch(sky.slice(0, 900), /transparent|depthTest|blending/);
  assert.doesNotMatch(read('realism.js') + read('look.js'), /skyMesh\.material\.(transparent|depthTest|depthWrite|depthFunc|blending)\s*=/);
});
it('stars and the moon are see-through: three.js draws them after the sky whatever their order', () => {
  const s = read('realism.js'); assert.match(s, /starField = new THREE\.Points\(.*transparent: true/); assert.match(s, /moonSprite = new THREE\.Sprite\(.*transparent: true/);
});
it("Los Angeles' ground comes after what stands on it and before the sky, and gives way where something lies level with it", () => {
  const s = read('lamap.js'), at = s.indexOf('groundPieces.forEach(({ name, geo })'), near = s.slice(at - 300, at + 500);
  assert.ok(at > 0); assert.match(near, /gMat\.depthFunc = THREE\.LessDepth;/); const n = Number(/m\.renderOrder = ([\de.]+);/.exec(near)[1]); assert.ok(n > 9002 && n < SKY);
});
