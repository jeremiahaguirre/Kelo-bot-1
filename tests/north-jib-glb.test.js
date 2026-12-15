'use strict';

// The pillar jib crane by the GM-2-5AX (assets/models/workshop/pillar_jib.glb, tools/blender/workshop/pillar_jib.py;
// its spot js/workshopnorth.js NORTH_JIB): measured. Rated 3.2 t, 5 m jib (ABUS VS example); its arm fits between
// the GM-2-5AX's top and deck 2's underside; its hook reaches both the pallet at P/D A1 and the casting's spot on the
// table; its pillar stands clear of the machines and of the pallets at P/D A1 and A2; moving parts are named.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const ROOT = path.join(__dirname, '..');
const U = 1.6;

async function load() {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/workshop/pillar_jib.glb'));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const g = await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
  g.scene.updateMatrixWorld(true);
  const box = n => { const b = new THREE.Box3().setFromObject(n); return { minX: b.min.x, maxX: b.max.x, minY: b.min.y, maxY: b.max.y, minZ: b.min.z, maxZ: b.max.z }; };
  return { scene: g.scene, box, find: name => g.scene.getObjectByName(name) };
}

describe('the pillar jib crane by the GM-2-5AX', () => {
  const { run } = loadBundle();
  const g = JSON.parse(run(`JSON.stringify({ J: typeof NORTH_JIB === 'undefined' ? null : NORTH_JIB, B: NORTH_BUILDING, gm: WORKSHOP_MACHINES.taurus,
    ms: northMachinesOn(1).map(d => ({ k: d.key, at: d.at, size: d.size })), pd: northBuildingPD().filter(p => p.floor === 1), FL: FL_SIZE })`));
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/blender/workshop/pillar_jib.json'), 'utf8'));

  it('has its spot in the game, rated 3.2 t with a 5 m jib', () => {
    assert.ok(g.J, 'NORTH_JIB is defined');
    assert.equal(g.J.ratedKg, 3200); assert.equal(S.ratedKg, 3200); assert.equal(S.jib, 5);
    assert.equal(g.J.file, 'assets/models/workshop/pillar_jib.glb');
  });

  it('the model is its real size, with its moving parts named', async () => {
    const M = await load();
    ['base__pillar_solid', 'jib_arm', 'jib_trolley', 'jib_hook'].forEach(n => assert.ok(M.find(n), n));
    const all = M.box(M.scene), arm = M.box(M.find('jib_arm'));
    assert.ok(Math.abs(all.minY) < 0.005, `stands on the floor: ${all.minY}`);
    assert.ok(Math.abs(arm.maxX - S.jib) < 0.01, `jib ${arm.maxX} m`);
    const hook = M.box(M.find('jib_hook')), tro = M.find('jib_trolley');
    assert.ok(Math.abs(tro.position.x - S.trolleyMin) < 0.005, 'trolley parked at its inner radius');
    assert.ok(S.armBottom - 0.1 - S.hoist[1] - hook.minY <= S.lift + 0.3, 'hook travel within the 3 m lift');
  });

  it('its arm and hoist fit between the GM-2-5AX and deck 2', async () => {
    const M = await load();
    const top = M.box(M.scene).maxY;
    const gmTop = g.gm.size.h / U, deckUnder = (g.B.floors[1] - 0.3 - g.B.floors[0]) / U;
    assert.ok(S.armBottom - gmTop >= 0.1, `arm ${S.armBottom} m over the GM-2-5AX's ${gmTop.toFixed(2)} m`);
    assert.ok(deckUnder - top >= 0.1, `top ${top.toFixed(2)} m under deck 2's ${deckUnder.toFixed(2)} m`);
  });

  it('its hook reaches the pallet at P/D A1 and the casting spot on the table, and its pillar is clear', async () => {
    const M = await load();
    const J = g.J, a1 = g.pd.find(p => p.key === 'A1');
    const pdLoad = { x: a1.x, z: a1.z };
    const r = (p) => Math.hypot(p.x - J.x, p.z - J.z) / U;
    for (const [what, p] of [['P/D A1', pdLoad], ['table', J.tableSpot]]) {
      assert.ok(r(p) >= S.trolleyMin && r(p) <= S.trolleyMax, `${what} at ${r(p).toFixed(2)} m from the pillar`);
    }
    const pil = M.box(M.find('base__pillar_solid')), hw = Math.max(pil.maxX, -pil.minX) * U, hd = Math.max(pil.maxZ, -pil.minZ) * U;
    g.ms.forEach(m => {
      const w = m.at.ry ? m.size.d : m.size.w, d = m.at.ry ? m.size.w : m.size.d;
      const gx = Math.abs(J.x - m.at.x) - w / 2 - hw, gz = Math.abs(J.z - m.at.z) - d / 2 - hd;
      assert.ok(gx > 0.1 || gz > 0.1, `pillar clear of the ${m.k}: ${gx.toFixed(2)}, ${gz.toFixed(2)}`);
    });
    g.pd.filter(p => /^A[12]$/.test(p.key)).forEach(p => {
      const gx = Math.abs(J.x - p.x) - g.FL.loadHalf.x - hw, gz = Math.abs(J.z - p.z) - g.FL.loadHalf.z - hd;
      assert.ok(gx > 0.3 || gz > 0.3, `pillar clear of the pallet at P/D ${p.key}: ${gx.toFixed(2)}, ${gz.toFixed(2)}`);
    });
  });
});
