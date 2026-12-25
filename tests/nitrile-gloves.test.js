'use strict';
// His nitrile gloves (js/nitrilegloves.js, bent by js/weldgloves.js; assets/models/items/nitrile-gloves.glb and
// workshop/glove-station.glb): the model and the game's numbers agree, worn they cover his fingers in every grip and
// lie close on them, the peel turns the glove inside out from cuff to fingertips without a jump, and every job that
// handles resin or powder asks for them and takes them off again.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
const ROOT = path.join(__dirname, '..'), src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let ctx, THREE, station; const run = s => runInCtx(ctx, s);

before(async () => {
  THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const load = f => { const b = fs.readFileSync(path.join(ROOT, f)); return new Promise((res, rej) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', res, rej)); };
  const gltf = await load('assets/models/items/nitrile-gloves.glb'); station = (await load('assets/models/workshop/glove-station.glb')).scene;
  const body = src('js/kelo-body.js'), cut = (a, b) => body.slice(body.indexOf(a), body.indexOf(b, body.indexOf(a)));
  ctx = createGameContext([], { THREE, GLOVES: gltf.scene, performance });
  run(`var KELO_ADULT = false, KELO_PROPS = { hand: 1 }, KELO_REST_GRIP = 0.3, KELO_PALM = 0.055, ITEM_LIFE_SCALE = 1.6, keloPartTags = new WeakMap(), keloBuiltParts = new WeakSet(), keloAnim = { dt: 1 / 60 };
    function keloMesh(geo, mat, o = {}) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); if (o.pos) m.position.set(...o.pos); return m; }`);
  run(cut('function keloCapsuleProfile', '\n    }') + '\n    }'); run(cut('function keloRoundedBox', '\n    }') + '\n    }'); run(cut('let _keloHandParts', '// The middle of a palm'));
  run(src('js/weldgloves.js'));
  run(`var state = { weldSetup: {} }, weldRig = { group: new THREE.Group() }, home = new THREE.Group(), keloGroup = new THREE.Group();
    function weldMat() { return new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); }
    function weldPalmWorld(out, hand) { return hand.localToWorld(out.set(-hand.userData.side * 0.024, -KELO_PALM - 0.02, 0)); }
    var arms = [-1, 1].map(s => { const e = new THREE.Group(), h = new THREE.Group(); e.position.set(s * 0.33, 1.5, 0.1); e.rotation.x = -1.4; h.position.y = -0.32; e.add(h); buildKeloHand(h, s, {});
      e.add(new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.05, 0.27, 16).translate(0, -0.16, 0))); return h; }), keloLeftHand = arms[0], keloRightHand = arms[1];
    weldGlovesFrom(GLOVES, nitrileGloves, NITRILE_GLOVE, home);
    var bendN = g => { arms.forEach(h => h.parent.updateMatrixWorld(true)); weldGloveShape(g, 1 / 60); home.updateMatrixWorld(true); },
      ptsN = g => { const a = g.parts[0].mesh.geometry.attributes.position, o = []; for (let i = 0; i < a.count; i++) o.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(g.parts[0].mesh.matrixWorld)); return o; };`);
});

describe('the nitrile gloves', () => {
  it('the model: a pair, thin and flat, as long as the game says', () => {
    const b = new THREE.Box3().setFromObject(run('GLOVES')), s = b.getSize(new THREE.Vector3());
    assert.equal(run('nitrileGloves.left.parts.length + nitrileGloves.right.parts.length'), 2);
    assert.ok(Math.abs(s.z * 1.6 - run('NITRILE_GLOVE.mouth - NITRILE_GLOVE.tip')) < 0.004, `length ${s.z * 1.6}`);
    assert.ok(s.y < 0.006, `lies ${s.y * 1000} mm high`);
  });
  it('worn, it goes round every finger and close to it, open hand to fist', () => {
    const r = run(`(() => { let least = 9, most = 0, where = '';
      for (const k of ['left', 'right']) { const g = nitrileGloves[k]; Object.assign(g, { at: 'on', grab: 'cuff', sl: 0, lie: 0, d: 0, by: null, hold: 0 });
        for (const grip of [0, 0.3, 0.6, 0.87, 1]) { const hand = weldGloveHand(k), u = hand.userData, part = g.parts[0], m = part.mesh; setKeloGrip(hand, grip); bendN(g); m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); m.geometry.boundingBox = null;
          [...u.fingers.map(f => [f.tip, 0.032, 0.0145]), [u.thumbTip, 0.028, 0.015]].forEach(([b, lb, rad], i) => { for (const l of [lb * 0.4, lb - 0.0135]) { const c = b.localToWorld(new THREE.Vector3(0, -l, 0));
            for (let q = 0; q < 8; q++) { const d = new THREE.Vector3(Math.cos(q * Math.PI / 4), 0, Math.sin(q * Math.PI / 4)).transformDirection(b.matrixWorld);
              const hits = new THREE.Raycaster(c, d, 0, 0.06).intersectObject(m).filter(x => part.fin[x.face.a] === i), room = hits.length ? hits[hits.length - 1].distance - rad * 0.92 : -1;
              if (room < least) { least = room; where = [k, i, grip, q, l].join(); } most = Math.max(most, room); } } }); } }
      return { least, most, where }; })()`);
    assert.ok(r.least > 0, `a finger shows by ${r.least} at ${r.where}`); assert.ok(r.most < 0.009, `loose by ${r.most}`);
  });
  it('peeled: inside out from the cuff to the fingertips, no point jumps, all of it off his hand at the end', () => {
    const r = run(`(() => { const g = nitrileGloves.right, h = keloRightHand; setKeloGrip(h, 0.05); let worst = 0, was = null;
      Object.assign(g, { at: 'on', grab: 'cuff', sl: 0, lie: 0, d: 0, by: null, hold: 0 }); bendN(g); was = ptsN(g);
      Object.assign(g, { grab: 'peel', fold: g.W.mouth, at: 'held', sl: 1 });
      for (let i = 0; i <= 120; i++) { g.fold = wgLerp(g.W.mouth, g.W.tip, wgStep(i / 120)); bendN(g); const p = ptsN(g); p.forEach((v, j) => { worst = Math.max(worst, v.distanceTo(was[j])); }); was = p; }
      let inside = 0; was.forEach(v => { if (h.worldToLocal(v.clone()).y > -0.15) inside++; });
      return { worst, inside, nan: was.some(v => !Number.isFinite(v.x)) }; })()`);
    assert.equal(r.nan, false); assert.ok(r.worst / 1.6 < 0.05, `a point moved ${r.worst / 1.6 * 100} cm in a frame`); assert.equal(r.inside, 0);
  });
  it('the station: box slot and bin mouth at his reach, standing on the floor, as big as its footprint', () => {
    const b = new THREE.Box3().setFromObject(station), at = n => station.getObjectByName(n).getWorldPosition(new THREE.Vector3());
    assert.ok(Math.abs(b.min.y) < 0.002, `floor gap ${b.min.y}`);
    const S = src('js/nitrilegloves.js').match(/w: ([\d.]+), d: ([\d.]+), h: ([\d.]+).*box: ([-\d.]+), bin: ([\d.]+)/).slice(1).map(Number), s = b.getSize(new THREE.Vector3());
    [[s.x, S[0]], [s.z, S[1]], [s.y, S[2]]].forEach(([m, u]) => assert.ok(Math.abs(m * 1.6 - u) < 0.05, `${m * 1.6} against ${u}`));
    assert.ok(Math.abs(at('slot').x * 1.6 - S[3]) < 0.002 && Math.abs(at('rim').x * 1.6 - S[4]) < 0.002);
  });
  it('every resin and powder job needs them, puts them on and takes them off', () => {
    const add = src('js/additive.js');
    const defs = add.split(/(?=registerWorkshopMachine\(\{|deskPrinterDef\(')/);
    for (const key of ['sls', 'dmls', 'mjf', 'binder', 'ebm', 'polyjet']) { const d = defs.find(t => new RegExp(`key: '${key}'`).test(t) && /needs:/.test(t)); assert.ok(d, key); assert.match(d, /needs: \[[^\]]*'gloves'/, key); assert.match(d, /nitrileFor\([\s\S]*nitrileDone\(/, key); }
    assert.match(add.slice(add.indexOf('function resinPlan')), /nitrileFor/); assert.match(src('js/electronics.js'), /nitrileFor[\s\S]*nitrileDone/);
  });
  it('he lifts a powder or gel part out in them, and they come off once it is in the station that cleans it', async () => {
    const add = src('js/additive.js'), cut = (a, b) => add.slice(add.indexOf(a), add.indexOf(b, add.indexOf(a)));
    const defs = add.split(/(?=registerWorkshopMachine\(\{)/);
    for (const [key, at] of Object.entries({ sls: 'beadblast', mjf: 'beadblast', dmls: 'furnace', binder: 'furnace', ebm: 'depowder', polyjet: 'waterjet' })) {
      const d = defs.find(t => new RegExp(`key: '${key}'`).test(t) && /needs:/.test(t));
      const clean = d.split('\n').filter(l => /postStop\(/.test(l) && /clean: true/.test(l));
      assert.equal(clean.length, 1, key); assert.match(clean[0], new RegExp(`postStop\\('${at}'`), key);
    }
    // the code itself, run with stand-ins: the order of gloves, part, station
    const run2 = async key => {
      const log = [], c = createGameContext([], { THREE, LOG: log });
      runInCtx(c, `var held = null, worn = false, carriedObject = null;
        var nitrileFor = async (x, k) => { if (!worn) { LOG.push('on'); worn = true; } }, nitrileDone = async () => { if (worn) { LOG.push(held ? 'off-holding' : 'off'); worn = false; } };
        var wshHolding = () => Boolean(held), wshTake = async p => { LOG.push(worn ? 'take-gloved' : 'take-bare'); held = p; carriedObject = p; return true; }, wshPut = async p => { LOG.push('put'); held = null; carriedObject = null; };
        var amDoorIsOpen = () => false, wshStepIn = async () => {}, wshHands = () => () => {}, wshLeaving = () => false, machineSkill = () => {}, useWorkshopSupply = () => {}, mmSetTower = () => {}, wsGlowSet = () => {}, amOutAt = () => new THREE.Vector3(), AM_PORTS = {};
        var machineStep = async (x, t, ms, a) => { LOG.push('work'); if (a) a(1, 1); };
        var amMark = (p, n) => { p.userData.amPart = true; p.userData.amName = n; return p; }, amPiece = () => new THREE.Group(), amPieceLike = () => new THREE.Group(), amOffPlate = () => {};
        var amFindPart = m => { let f = null; m.traverse(o => { if (!f && o.userData.amPart) f = o; }); return f; };`);
      runInCtx(c, cut('function postStop', '\n    }\n') + '\n    }\n' + cut('const AM_DIRTY', '\n};\n') + '\n};\n' + cut('async function amBigCollect', '\n    }\n') + '\n    }');
      await runInCtx(c, `(async () => { const m = () => new THREE.Group(), x = () => ({ model: m(), say() {}, wait: async () => {}, animate: async () => {} });
        await amBigCollect(x(), 't', '${key}', 'part'); await postStop('a', 't', 1, null, { part: 'part' }).act(x()); await postStop('b', 't', 1, null, { part: 'part', clean: true }).act(x()); })()`);
      return log.join(' ');
    };
    for (const key of ['sls', 'polyjet']) assert.equal(await run2(key), 'on take-gloved put work take-gloved put off work take-bare', key);
    assert.equal(await run2('lom'), 'take-bare put work take-bare put work take-bare');   // (paper: dry, no gloves)
  });
});
