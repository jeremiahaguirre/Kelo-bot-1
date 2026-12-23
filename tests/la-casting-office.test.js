'use strict';
// Studio Casting & Production Offices (js/lastudio.js laOfficeProps, laAudition): the casting board, waiting chairs,
// casting table and casting camera are real-size Blender models; every role's notice is pinned on the board in his
// reach; he unpins his own (his sides), keeps it while he waits, and lays it on the casting table before he reads.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, loadScript, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..'), U = 1.6;
const src = fs.readFileSync(path.join(ROOT, 'js/lastudio.js'), 'utf8');
const body = fs.readFileSync(path.join(ROOT, 'js/kelo-body.js'), 'utf8');
const num = re => Number(body.match(re)[1]);
const REACH = num(/KELO_SHOULDER = (?:KELO_ADULT \? \{[^}]*\} : )?\{ x: [\d.]+, y: ([\d.]+) \}/) + num(/KELO_UPPER_ARM = (?:KELO_ADULT \? [\d.]+ : )?([\d.]+)/) + num(/KELO_FOREARM = (?:KELO_ADULT \? [\d.]+ : )?([\d.]+)/);

function glbSize(file) {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/items', file)), len = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + len).toString());
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; a.min.forEach((v, i) => { mn[i] = Math.min(mn[i], v); }); a.max.forEach((v, i) => { mx[i] = Math.max(mx[i], v); }); }));
  return { min: mn, max: mx, size: mx.map((v, i) => v - mn[i]) };
}

function office() {
  const pre = ['LA_BUILDERS', 'LA_ACTIVITIES'];
  for (let i = 0; i < 40; i++) {
    const ctx = createGameContext([]);
    runInCtx(ctx, `var LA_U = 1.6, state = {}; function laOnReady() {} function laSignPlane() { return new THREE.Mesh(); } var deepStub = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'push' ? () => 0 : deepStub(), apply: () => deepStub(), construct: () => deepStub() });` + pre.map(n => `var ${n} = /^LA_[A-Z_]+$/.test('${n}') ? [] : deepStub();`).join(''));
    try { loadScript(ctx, 'js/lastudio.js'); }
    catch (e) { const m = /^(\w+) is not defined/.exec(e.message); if (!m) throw e; pre.push(m[1]); continue; }
    return JSON.parse(runInCtx(ctx, `const N = laOfficeProps(null, 20); JSON.stringify({ P: LA_OFFICE_PROPS, roles: LA_ROLES.map(r => r.id), notes: N.list.map(n => ({ id: n.id, x: n.holder.position.x, y: n.holder.position.y, z: n.holder.position.z })) })`));
  }
  throw new Error('could not load');
}

describe('the casting office: real furniture, and his sides', () => {
  const { P, roles, notes } = office();
  const sz = Object.fromEntries(['board', 'chair', 'table', 'camera'].map(k => [k, glbSize(P[k].file)]));
  it('the models are real size, on the floor (or the wall), and the stand-ins the same size', () => {
    const spec = { board: [2.52, 1.3, 0.047], chair: [0.532, 0.802, 0.53], table: [1.83, 0.74, 0.76], camera: [0.802, 1.533, 0.844] };
    Object.entries(spec).forEach(([k, v]) => { sz[k].size.forEach((m, i) => assert.ok(Math.abs(m - v[i]) < 0.005, `${k} ${'xyz'[i]} ${m.toFixed(3)} m`)); assert.ok(Math.abs(sz[k].min[1]) < 0.001, `${k} rests on its bottom`); P[k].size.forEach((m, i) => assert.ok(Math.abs(m - sz[k].size[i]) < 0.005, `${k} stand-in`)); });
    assert.ok(Math.abs(sz.table.size[1] - 0.74) < 0.005 && Math.abs(sz.table.size[0] - 1.83) < 0.005, 'a 6 ft folding table, 29 in high');
    // (he sits at 0.69 game units: laEaseChair's seat; the chair's seat top is 0.43 m)
    assert.ok(/LA_CURB \+ 0\.05 \+ 0\.69 - \(KELO_LEG_Y - KELO_THIGH_R\)/.test(src) && Math.abs(0.43 * U - 0.69) < 0.005, 'the seat he sits on is the chair\'s');
  });
  it('a notice for every role, pinned on the cork, apart, every one in his reach', () => {
    assert.deepEqual(notes.map(n => n.id), roles);
    const cork = { y0: P.board.y + 0.04 * U, y1: P.board.y + (1.3 - 0.04) * U, z0: P.board.z - (2.52 / 2 - 0.04) * U, z1: P.board.z + (2.52 / 2 - 0.04) * U };
    const w = P.notice.w * U, h = P.notice.h * U;
    notes.forEach(n => {
      assert.ok(n.y >= cork.y0 && n.y + h <= cork.y1 && n.z - w / 2 >= cork.z0 && n.z + w / 2 <= cork.z1, `${n.id} on the cork`);
      assert.ok(n.y + h / 2 <= REACH + 1e-9, `${n.id} middle ${(n.y + h / 2).toFixed(2)} in his reach ${REACH}`);
      assert.ok(Math.abs(n.x - (-10 + P.board.wall + 0.026 * U)) < 1e-6, `${n.id} on the cork face`);
    });
    for (let i = 0; i < notes.length; i++) for (let j = i + 1; j < notes.length; j++) assert.ok(Math.abs(notes[i].z - notes[j].z) >= w || Math.abs(notes[i].y - notes[j].y) >= h, `${notes[i].id} / ${notes[j].id} apart`);
  });
  it('he unpins his own notice, keeps it, and lays it on the casting table himself', () => {
    const au = src.slice(src.indexOf('async function laAudition'), src.indexOf('// Costume and make-up: in the chair'));
    assert.ok(/await laTake\(sides, pin, \{ back: true, put: \(\) => \{ note\.holder\.visible = false; \} \}\)/.test(au), 'up to the board, and taken off it through his hands (js/latrip.js laTake)');
    assert.ok(/setCarriedObject\(null, 0, \{ to, parent: oi, placed/.test(au), 'laid on the table');
    assert.ok(/laNoticesTidy\(W\)/.test(au) && /N\.left\.notice\.holder\.visible = true/.test(src), 'back on the board next time');
    assert.ok(!/intChairLA\(oi/.test(src), 'no procedural chairs left in the offices');
  });
});
