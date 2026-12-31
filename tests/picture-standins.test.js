'use strict';
// BUG-741: a picture whose file is late or never comes shows its own average colour, never black (js/picturestandins.js),
// and LA waits for the ones on their way before it is shown (js/latrip.js laFirstDraw).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const root = path.join(__dirname, '..'), src = f => fs.readFileSync(path.join(root, 'js', f), 'utf8');

function game() {
  const ctx = createGameContext([]);
  ctx.T3 = require('three');
  runInCtx(ctx, `
    THREE = { ...T3 }; var camera = new T3.PerspectiveCamera(), scene = new T3.Scene(), keloShaderWarmup = { frame: null }, files = {}, gone = 0, renderer = { info: { programs: [] }, properties: { get: () => ({}) }, initTexture() {} }; function keloEveryFrame() {}
    THREE.TextureLoader = class extends T3.TextureLoader {};
    THREE.ImageLoader = class { setCrossOrigin() {} setPath() {} load(url, ok, step, no) { files[url] = { ok, no }; } };
    createImageBitmap = undefined;
    document.createElement = () => ({ width: 0, height: 0, getContext() { const c = this; return { set fillStyle(v) { c.colour = v; }, fillRect() {} }; } });
  `);
  loadScript(ctx, 'js/picturestandins.js'); loadScript(ctx, 'js/shaderwarm.js');
  return c => runInCtx(ctx, c);
}
const BRICK = 'assets/textures/cc0/red_brick_diff_1k.webp';

describe('a picture that is not there yet', () => {
  it('is its own average colour until the file comes, then the file, its old place on the graphics card given up first', () => {
    const run = game();
    run(`var then = 0, t = new THREE.TextureLoader().load('${BRICK}', () => then++), mean = PICTURE_MEANS['cc0/red_brick_diff_1k.webp']; t.addEventListener('dispose', () => { gone++; });`);
    assert.equal(run('t.image.colour'), '#' + run('mean').toString(16).padStart(6, '0'));
    assert.deepEqual([...run('[t.version > 0, pictureIsHere(t), pictureOnItsWay(t)]')], [true, false, true]);
    assert.equal(run('const into = new Set(); picturesOnTheirWay(new THREE.MeshStandardMaterial({ map: t }), into); into.has(t)'), true, 'LA waits for it');
    run(`var real = { width: 1024, height: 1024 }, v = t.version; files['${BRICK}'].ok(real);`);
    assert.deepEqual([...run('[t.image === real, t.version > v, gone, then, pictureIsHere(t), pictureOnItsWay(t)]')], [true, true, 1, 1, true, false]);
  });
  it('is asked for again when the download fails, and comes then', () => {
    const run = game();
    run(`var no = 0, later = []; setTimeout = (f, ms) => { later.push([f, ms]); }; var t = new THREE.TextureLoader().load('${BRICK}', null, null, () => no++), one = files['${BRICK}']; one.no(new Error('reset'));`);
    assert.deepEqual([...run('[Boolean(t.image.colour), later.length, no, pictureOnItsWay(t)]')], [true, 1, 0, true], 'one failure: still waited for');
    run(`later.shift()[0](); files['${BRICK}'].ok({ width: 1024 });`);
    assert.deepEqual([...run('[files[\'' + BRICK + '\'] !== one, pictureIsHere(t), later.length, no]')], [true, true, 0, 0]);
  });
  it('keeps the plain colour when it never comes, and nobody waits for it; asked five times, then no more', () => {
    const run = game();
    run(`var no = 0, later = []; setTimeout = f => { later.push(f); }; var t = new THREE.TextureLoader().load('${BRICK}', null, null, () => no++); files['${BRICK}'].no(); later.shift()(); files['${BRICK}'].no();`);
    assert.equal(run('pictureOnItsWay(t)'), false, 'failed twice: nobody waits');
    run(`var asks = 2; while (later.length) { later.shift()(); asks++; files['${BRICK}'].no(); }`);
    assert.deepEqual([...run('[asks, no, Boolean(t.image.colour), pictureIsHere(t)]')], [5, 1, true, false]);
  });
});

it('a see-through picture (LA\'s brush) is nothing until it comes, waited for and asked for again too', () => {
  const run = game(), leaf = 'assets/textures/blender/la_scrub_leaves.webp';
  run(`var later = []; setTimeout = f => { later.push(f); }; var t = new THREE.TextureLoader().load('${leaf}'); files['${leaf}'].no();`);
  assert.deepEqual([...run('[Boolean(t.image), pictureOnItsWay(t), later.length]')], [false, true, 1]);
  assert.match(src('laland.js'), /K\.map = new THREE\.TextureLoader\(\)\.load\(K\.leaves/, 'the brush has its picture in the material from the start');
});

it('every opaque picture in assets/textures/ has its colour (python3 scripts/picture-means.py)', () => {
  const all = [], walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).forEach(e => (e.isDirectory() ? walk(d + '/' + e.name) : all.push(d + '/' + e.name)));
  walk('assets/textures');
  const known = new Set([...src('picturestandins.js').matchAll(/^ {2}'([^']+)': 0x[0-9a-f]{6}/gm)].map(m => m[1])), files = all.filter(f => /\.(webp|jpg|png)$/.test(f)).map(f => f.slice(16));
  known.forEach(k => assert.ok(files.includes(k), k + ' is gone'));
  // (named as photo sets are: colour, relief, roughness; the see-through ones have none of these names)
  const missing = files.filter(f => /_(diff|nor_gl|rough)_/.test(f) && !known.has(f));
  assert.deepEqual(missing, []);
});

it('LA fetches the pictures of every floor it lays as he sets off', () => {
  const used = new Set(fs.readdirSync(path.join(root, 'js')).filter(f => /^la.*\.js$/.test(f)).flatMap(f => [...src(f).matchAll(/(?:laFloor|floorMaterial)\('([a-z]+)'/g)].map(m => m[1])));
  const list = src('lamap.js').match(/const LA_FLOORS_USED = \[([^\]]+)\]/)[1];
  used.forEach(k => assert.ok(list.includes(`'${k}'`), k));
});
