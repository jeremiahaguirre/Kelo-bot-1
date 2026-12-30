'use strict';
// BUG-732: the backlot's street fronts (assets/models/la-kit/setfronts.glb, js/lasetfronts.js) and the towers' glass (js/lafacade.js)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f)), src = read('js/lasetfronts.js').toString(), lot = read('js/lastudio.js').toString();
const b = read('assets/models/la-kit/setfronts.glb'), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
const heads = [...lot.match(/const fronts = (\[\[.*?\]\]);/)[1].matchAll(/'([A-Z ]+)'/g)].map(m => m[1]);
const film = [...read('js/lastudiolot.js').toString().match(/const LA_STREET_SETS = \{(.*?)\}/)[1].matchAll(/([A-Z ]+):/g)].map(m => m[1].trim());   // (these three are film sets, js/lastudiolot.js)
it('every front of the lot is in the model, 22 m wide and as high as the plan says, standing on the ground', () => {
  assert.equal(heads.length, 8); assert.equal(film.length, 3); assert.equal(J.nodes.filter(n => n.children && heads.includes(n.name.replace(/_/g, ' '))).length, 5, 'and no front twice');
  heads.forEach((name, i) => {
    if (film.includes(name)) return;
    const part = J.nodes.find(n => n.children && n.name.replace(/_/g, ' ') === name); assert.ok(part, name);
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    part.children.forEach(k => { const n = J.nodes[k], a = J.accessors[J.meshes[n.mesh].primitives[0].attributes.POSITION]; for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], n.translation[q] + a.min[q] / 32767 * n.scale[q]); hi[q] = Math.max(hi[q], n.translation[q] + a.max[q] / 32767 * n.scale[q]); } });
    const high = (10.5 + (i % 3) * 2.2) / 1.6;
    assert.ok(hi[0] - lo[0] > 21.8 && hi[0] - lo[0] < 22.8, name + ' wide ' + (hi[0] - lo[0])); assert.ok(Math.abs(hi[1] - high) < 0.5, name + ' high ' + hi[1] + ' of ' + high); assert.ok(Math.abs(lo[1]) < 0.15, name + ' foot ' + lo[1]);
    assert.ok(hi[2] < 2.4, name + ': the street stays free');
  });
});
it('each colour names what it is, and the game knows every kind; every front has its name and its lamp', () => {
  const kinds = new Set(J.materials.map(m => { const q = /^set:(\w+):[0-9a-f]{6}$/.exec(m.name); assert.ok(q, m.name); return q[1]; }));
  assert.deepEqual([...kinds].sort(), ['brick', 'glass', 'paint', 'stucco']);
  kinds.forEach(k => assert.match(src, new RegExp(`\\b${k}: \\[`)));
  heads.filter(n => !film.includes(n)).forEach(n => assert.equal(src.split(`'${n}': `).length, 3, n));
});
it('not more shape than the brush before it took away: under 30,000 triangles, under 0.9 MB', () => {
  const t = J.meshes.reduce((a, m) => a + J.accessors[m.primitives[0].indices].count / 3, 0); assert.ok(t < 30000, t); assert.ok(b.length < 0.9e6, b.length);
});
it('the street lamps and the moon make no glare in the towers\' panes; the lift\'s shaft is plain panel', () => {
  const f = read('js/lafacade.js').toString(); assert.match(f, /paneNoLamps\( ?sh ?\)/); assert.match(f, /min\( reflectedLight\.directSpecular/);
  const y = +read('js/ladowntown.js').toString().match(/const o = \[0\.5 \/ 16, ([\d.]+) \/ 8\]/)[1]; assert.ok(y * 4 < 1.1, 'below the sill');
});
it('what stands out from a front lower than his head is in his way; a marquee over him and a doorstep are not', () => {
  const { createGameContext, runInCtx } = require('./harness'), ctx = createGameContext([]); ctx.T3 = require('three');
  runInCtx(ctx, 'THREE = T3;' + src.match(/function laSetStandsOut[\s\S]*?\n {4}\}\n/)[0]);
  const r = JSON.parse(runInCtx(ctx, `JSON.stringify(laSetStandsOut([[22, 9, 0.1, 0, 4.5, 0], [1.8, 2.4, 0.7, 0, 1.2, 0.35], [12, 1, 2.1, 0, 3.2, 1], [2, 0.12, 0.4, 6, 0.06, 0.2], [0.3, 4, 0.3, -5, 2, 0.4]].map(([w, h, d, x, y, z]) => ({ geo: new THREE.BoxGeometry(w, h, d), at: new THREE.Matrix4().makeTranslation(x, y, z) }))))`));
  assert.deepEqual(r.map(q => q.map(v => +v.toFixed(2) + 0)), [[-5.15, -4.85, 0, 2.1, 0.55], [-0.9, 0.9, 0, 2.1, 0.7]]);
  assert.match(src, /of laSetStandsOut\(LA_SET_KIT\.parts\[name\]/);
});
