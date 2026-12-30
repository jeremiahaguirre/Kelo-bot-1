// js/shaderkeys.js: what three.js wrote down about a material is kept for each way it is drawn and put back before the next draw of that way. Here three.js's own bookkeeping
// (WebGLRenderer renderObject, setProgram, getProgram) stands in small: it must come to the same shader as without it at every draw, and ask for a name only when something changed.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../js/shaderkeys.js'), 'utf8');
function game(on) {
  class Material { constructor(o) { Object.assign(this, { side: 0, version: 0, transparent: false, forceSinglePass: false, blending: 1 }, o); } onBeforeRender() {} onBeforeCompile() {} customProgramCacheKey() { return 'plain'; } set needsUpdate(v) { if (v) this.version++; } }
  const props = new WeakMap(), r = { names: 0, drawn: [], lamps: 1, properties: { get(m) { let p = props.get(m); if (!p) props.set(m, p = {}); return p; }, remove(m) { props.delete(m); } } };
  const flags = (m, o) => ({ instancing: o.isInstancedMesh === true, instancingColor: Boolean(o.isInstancedMesh) && o.instanceColor !== null, skinning: o.isSkinnedMesh === true });
  r.renderBufferDirect = (cam, scene, geo, m, o) => {
    const P = r.properties.get(m), f = flags(m, o);
    if (m.version !== P.__version || P.lightsStateVersion !== r.lamps || Object.keys(f).some(k => f[k] !== P[k])) {
      P.__version = m.version; r.names++; const key = JSON.stringify([m.side, m.transparent, Boolean(m.map), f, r.lamps]); P.programs = P.programs || new Map(); if (!P.programs.has(key)) { P.programs.set(key, { key }); P.uniforms = {}; }
      Object.assign(P, f, { needsLights: true, lightsStateVersion: r.lamps, currentProgram: P.programs.get(key), uniformsList: null }); P.uniforms.lamps = r.lamps;
    }
    r.drawn.push(P.currentProgram.key + '|' + P.uniforms.lamps);
  };
  r.object = (m, o = {}) => { const geo = { attributes: {}, morphAttributes: {} }; o = { instanceColor: null, morphTexture: null, ...o }; m.onBeforeRender(); if (m.transparent && m.side === 2 && !m.forceSinglePass) { m.side = 1; m.needsUpdate = true; r.renderBufferDirect(0, 0, geo, m, o); m.side = 0; m.needsUpdate = true; r.renderBufferDirect(0, 0, geo, m, o); m.side = 2; } else r.renderBufferDirect(0, 0, geo, m, o); };
  const hooks = [], c = vm.createContext({ THREE: { Material, DoubleSide: 2 }, renderer: r, keloEveryFrame: f => hooks.push(f) }); c.window = c; vm.runInContext(src, c); if (on) hooks.forEach(f => f()); return { r, Material, c };
}
it('a see-through thing with two sides, frame after frame: three names in all, not two a frame', () => {
  const { r, Material } = game(true), m = new Material({ transparent: true, side: 2 }); for (let i = 0; i < 50; i++) r.object(m);
  // (the second shader gives the material new uniforms, so the first is looked up once more; then never again)
  assert.equal(r.names, 3); const old = game(false), n = new old.Material({ transparent: true, side: 2 }); for (let i = 0; i < 50; i++) old.r.object(n); assert.equal(old.r.names, 100); assert.deepEqual(r.drawn, old.r.drawn);
});
it('one material on single things and on many copies in one: a name for each kind', () => {
  const { r, Material } = game(true), m = new Material(); for (let i = 0; i < 50; i++) { r.object(m); r.object(m, { isInstancedMesh: true }); r.object(m, { isSkinnedMesh: true }); } assert.equal(r.names, 5);
});
it('whatever happens to it, at every draw the shader three.js would have taken by itself', () => {
  for (let seed = 1; seed <= 200; seed++) {
    let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, two = [game(true), game(false)], mats = two.map(g => Array.from({ length: 4 }, (_, i) => new g.Material({ transparent: i < 2, side: i % 2 ? 0 : 2 })));
    for (let i = 0; i < 300; i++) {
      const what = R(), k = Math.floor(R() * 4), q = Math.floor(R() * 3), kind = [{}, { isInstancedMesh: true, instanceColor: R() < 0.5 ? {} : null }, { isSkinnedMesh: true }][q], late = R() < 0.5, side = Math.floor(R() * 3);
      two.forEach((g, n) => { const m = mats[n][k];
        if (what < 0.03) { m.map = m.map ? null : {}; if (late || !(m.transparent && m.side === 2)) m.needsUpdate = true; }          // a picture comes: said, or (two passes) not said
        else if (what < 0.05) g.r.lamps++;
        else if (what < 0.07) { m.side = side; m.needsUpdate = true; }
        else if (what < 0.09) { m.transparent = !m.transparent; m.needsUpdate = true; }
        else if (what < 0.1) g.r.properties.remove(m);                                                                        // let go of
        else if (what < 0.12) { const P = g.r.properties.get(m); if (P.programs) { m.needsUpdate = true; g.r.renderBufferDirect(0, 0, { attributes: {}, morphAttributes: {} }, m, { instanceColor: null, morphTexture: null, ...kind }); g.r.drawn.pop(); } }   // made ahead for something else (js/shaderwarm.js)
        else g.r.object(m, kind); });
    }
    assert.deepEqual(two[0].r.drawn, two[1].r.drawn, 'seed ' + seed); assert.ok(two[0].r.names < two[1].r.names);
  }
});
it('the rows for the numbers sent: the graphics card hears the same as from three.js alone, call by call', async () => {
  const { WebGLUniforms } = await import('three/src/renderers/webgl/WebGLUniforms.js'), T = await import('three');
  const N = [['lampAt', 0x8b51, 1], ['tint', 0x8b51, 1], ['two', 0x8b50, 1], ['four', 0x8b52, 1], ['m3', 0x8b5b, 1], ['m4', 0x8b5c, 1], ['one', 0x1406, 1], ['yes', 0x8b56, 1], ['lamps[0].position', 0x8b51, 1], ['lamps[0].reach', 0x1406, 1], ['lamps[1].position', 0x8b51, 1], ['row[0]', 0x8b51, 2]];
  const make = rows => { const said = [], gl = new Proxy({}, { get: (_, k) => k === 'ACTIVE_UNIFORMS' ? 1 : k === 'getProgramParameter' ? () => N.length : k === 'getActiveUniform' ? (_p, i) => ({ name: N[i][0], type: N[i][1], size: N[i][2] }) : k === 'getUniformLocation' ? (_p, n) => n : (...a) => { said.push([k, ...a.map(x => (x && x.length && typeof x !== 'string' ? Array.from(x) : x))]); } });
    const U = new WebGLUniforms(gl, {}); if (rows) { const g = game(true); const p = { getUniforms: () => U }, was = p.getUniforms; g.r.info = { programs: [p] }; vm.runInContext('uniformRowsFrame()', g.c); assert.equal(p.getUniforms(), U); assert.equal(p.getUniforms, was); assert.equal(Object.prototype.toString.call(U.map.lampAt.cache), '[object Float64Array]'); assert.equal(Object.prototype.toString.call(U.map.lamps.map[1].map.position.cache), '[object Float64Array]'); assert.ok(Array.isArray(U.map.yes.cache) && Array.isArray(U.map.one.cache)); } return { U, gl, said }; };
  const A = make(false), B = make(true); let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, v = () => [0, -0, 1, 0.1, R(), 1e-9][Math.floor(R() * 6)];
  for (let i = 0; i < 4000; i++) { const [name] = N[Math.floor(R() * N.length)], x = [v(), v(), v(), v()];
    const val = name === 'tint' ? (R() < 0.5 ? new T.Color(x[0], x[1], x[2]) : x.slice(0, 3)) : name === 'two' ? new T.Vector2(x[0], x[1]) : name === 'four' ? new T.Vector4(...x) : name === 'm3' ? new T.Matrix3().set(...x, ...x, x[0]) : name === 'm4' ? new T.Matrix4().makeTranslation(x[0], x[1], x[2]) : name === 'one' ? (R() < 0.1 ? undefined : x[0]) : name === 'yes' ? x[0] > 0 : name === 'row[0]' ? [new T.Vector3(...x), new T.Vector3(x[1], 0, 0)] : /reach/.test(name) ? x[0] : new T.Vector3(x[0], x[1], x[2]);
    for (const g of [A, B]) { const m = /^lamps\[(\d)\]\.(\w+)/.exec(name), u = m ? g.U.map.lamps.map[m[1]].map[m[2]] : g.U.map[name.replace('[0]', '')]; u.setValue(g.gl, val, null); } }
  assert.ok(A.said.length > 1000 && A.said.length < 3900); assert.deepEqual(B.said, A.said);
});
