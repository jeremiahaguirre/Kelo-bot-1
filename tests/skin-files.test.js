'use strict';
// Only the file of the skin he wears stays in memory: changing through skins, a change overtaken by the next one, and a file that cannot be read
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { rig, readGlb, DIR } = require('./skin-attach');
describe('the files of his skins', () => {
  const start = async () => {
    const G = rig(); G.ctx.__read = (u, ok, no) => setTimeout(() => { try { ok({ scene: readGlb(path.join(DIR, path.basename(u))), parser: { getDependency: async (k, a) => a } }); } catch (e) { no(e); } }, 5);
    G.run(`THREE = Object.assign(Object.create(THREE), { GLTFLoader: function () { this.load = (u, ok, on, no) => __read(u, ok, no); } }); document.readyState = 'complete'; scene = new THREE.Scene(); buildKelo1Character3D({ skin: 'classic', detached: true }); scene.add(keloGroup);`);
    await G.run("keloWearSoon('classic')"); return G;
  };
  const kept = G => G.run('[...keloSkinFiles.keys()].join()'), worn = G => G.run('keloSkinBuilt.skin');
  it('one after the other: the last one\'s file goes', async () => {
    const G = await start(); for (const id of ['aegis', 'solar_flare', 'classic', 'twirl']) { await G.run(`keloWearSoon('${id}')`); assert.equal(worn(G), id); assert.equal(kept(G), id); }
  });
  it('overtaken by the next change: only the last one stays', async () => {
    const G = await start(); await Promise.all(['aegis', 'solar_flare', 'twirl'].map(id => G.run(`keloWearSoon('${id}')`))); assert.equal(worn(G), 'twirl'); assert.equal(kept(G), 'twirl');
  });
  it('the same one twice in a row stays', async () => {
    const G = await start(); await Promise.all([G.run("keloWearSoon('aegis')"), G.run("keloWearSoon('aegis')")]); assert.equal(worn(G), 'aegis'); assert.equal(kept(G), 'aegis');
  });
  it('in the drawn body, his file late, he waits two seconds at most for shaders; from one skin to the next until they are there', async () => {
    const G = await start(); G.run("var done = null; shaderWarmModel = () => new Promise(go => { done = go; }); buildKeloFigure = () => ({ group: new THREE.Group() }); { const E = equipKeloSkinLook; equipKeloSkinLook = (id, quiet) => E(id, quiet); }");
    let on = false; const p = G.run("keloWearSoon('aegis')").then(() => { on = true; }); await new Promise(r => setTimeout(r, 2600)); assert.equal(on, false, 'he wears his file: no hurry'); G.run('done()'); await p; assert.equal(worn(G), 'aegis');
    G.run("keloSkinFiles.clear(); equipKeloSkinLook('twirl', true);"); const t = Date.now(); await G.run("keloWearSoon('twirl')"); assert.ok(Date.now() - t < 2600, 'dressed all the same'); assert.equal(kept(G), 'twirl');
  });
});
