'use strict';
// His heat gloves and cut-resistant gloves (js/workgloves.js, bent by js/weldgloves.js; items/heat-gloves.glb and
// cut-gloves.glb, workshop/glove-stand*.glb): the models and the game's numbers agree; worn they go round every finger and
// his palm in every grip; hung, pulled over and off, nothing jumps; the stands fit and hold a part beside the gloves; the
// hot, sharp and dirty jobs put the right pair on and take it off, and no spinning machine gets a glove near it.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
const ROOT = path.join(__dirname, '..'), src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let ctx, THREE, stands; const run = s => runInCtx(ctx, s);

before(async () => {
  THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const load = f => { const b = fs.readFileSync(path.join(ROOT, f)); return new Promise((res, rej) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', g => res(g.scene), rej)); };
  const HEAT = await load('assets/models/items/heat-gloves.glb'), CUT = await load('assets/models/items/cut-gloves.glb'), LEATHER = await load('assets/models/items/leather-gloves.glb');
  stands = Object.fromEntries(await Promise.all(['', '-hot', '-sharp'].map(async k => [k, await load(`assets/models/workshop/glove-stand${k}.glb`)])));
  const body = src('js/kelo-body.js'), cut = (a, b) => body.slice(body.indexOf(a), body.indexOf(b, body.indexOf(a)));
  ctx = createGameContext([], { THREE, HEAT, CUT, LEATHER, performance });
  run(`var KELO_ADULT = false, KELO_PROPS = { hand: 1 }, KELO_REST_GRIP = 0.3, KELO_PALM = 0.055, ITEM_LIFE_SCALE = 1.6, keloPartTags = new WeakMap(), keloBuiltParts = new WeakSet(), keloAnim = { dt: 1 / 60 };
    function keloMesh(geo, mat, o = {}) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); if (o.pos) m.position.set(...o.pos); return m; }`);
  run(cut('function keloCapsuleProfile', '\n    }') + '\n    }'); run(cut('function keloRoundedBox', '\n    }') + '\n    }'); run(cut('let _keloHandParts', '// The middle of a palm'));
  run(src('js/weldgloves.js'));
  run(`var state = { weldSetup: {} }, weldRig = { group: new THREE.Group() }, scene = new THREE.Group(), keloGroup = new THREE.Group(), WORKSHOP_SUPPLIES = {}, REG = [], WORK_GLOVE_STAND = 0.62;
    function registerWorkshopMachine(d) { REG.push(d); }
    function weldMat() { return new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); }
    function weldPalmWorld(out, hand) { return hand.localToWorld(out.set(-hand.userData.side * 0.024, -KELO_PALM - 0.02, 0)); }
    var arms = [-1, 1].map(s => { const e = new THREE.Group(), h = new THREE.Group(); e.position.set(s * 0.33, 1.5, 0.1); e.rotation.x = -1.4; h.position.y = -0.32; e.add(h); buildKeloHand(h, s, {});
      e.add(new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.05, 0.27, 16).translate(0, -0.16, 0))); return h; }), keloLeftHand = arms[0], keloRightHand = arms[1];`);
  run(src('js/workgloves.js'));
  run(`weldGlovesFrom(HEAT, workGloves.heat, HEAT_GLOVE, scene); weldGlovesFrom(CUT, workGloves.cut, CUT_GLOVE, scene); weldGlovesFrom(LEATHER, workGloves.leather, LEATHER_GLOVE, scene);
    var bendW = g => { arms.forEach(h => h.parent.updateMatrixWorld(true)); weldGloveShape(g, 1 / 60); scene.updateMatrixWorld(true); },
      ptsW = g => g.parts.flatMap(q => { const a = q.mesh.geometry.attributes.position, o = []; for (let i = 0; i < a.count; i += 3) o.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(q.mesh.matrixWorld)); return o; });`);
});

for (const [kind, W, root, thick] of [['heat', 'HEAT_GLOVE', 'HEAT', 0.02], ['cut', 'CUT_GLOVE', 'CUT', 0.0125], ['leather', 'LEATHER_GLOVE', 'LEATHER', 0.0175]]) describe(`the ${kind} gloves`, () => {
  it('the model is as long and as thick as the game says, on both hands', () => {
    const b = new THREE.Box3().setFromObject(run(root)), s = b.getSize(new THREE.Vector3());
    assert.ok(Math.abs(s.z * 1.6 - run(`${W}.mouth - ${W}.tip`)) < 0.006, `length ${s.z * 1.6} against ${run(`${W}.mouth - ${W}.tip`)}`);
    assert.ok(Math.abs(b.max.z * 1.6 - run(`${W}.mouth`)) < 0.004, `mouth at ${b.max.z * 1.6}`); assert.ok(b.min.y > -0.003, `under the table ${b.min.y}`);
    assert.equal(run(`workGloves.${kind}.left.parts.length`), run(`workGloves.${kind}.right.parts.length`));
  });
  it('worn, it goes round every finger and round his palm, open hand to fist', () => {
    const r = run(`(() => { let least = 9, most = 0, where = '', palm = 9, pw = '';
      for (const k of ['left', 'right']) { const g = workGloves.${kind}[k]; Object.assign(g, { at: 'on', grab: 'cuff', sl: 0, lie: 0, d: 0, by: null, hold: 0 });
        for (const grip of [0, 0.3, 0.6, 0.87, 1]) { const hand = weldGloveHand(k), u = hand.userData; setKeloGrip(hand, grip); bendW(g); const P = g.parts.filter(q => /hide|knit|coat/.test(q.mesh.name));
          P.forEach(q => { q.mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); q.mesh.geometry.boundingBox = null; });
          [...u.fingers.map(f => [f.tip, 0.032, 0.0145]), [u.thumbTip, 0.028, 0.015]].forEach(([b, lb, rad], i) => { for (const l of [lb * 0.4, lb - 0.0135]) { const c = b.localToWorld(new THREE.Vector3(0, -l, 0));
            for (let q = 0; q < 8; q++) { const d = new THREE.Vector3(Math.cos(q * Math.PI / 4), 0, Math.sin(q * Math.PI / 4)).transformDirection(b.matrixWorld), ray = new THREE.Raycaster(c, d, 0, 0.07);
              const all = P.flatMap(p => ray.intersectObject(p.mesh).map(x => ({ d: x.distance, own: p.fin[x.face.a] === i }))).sort((a, b) => a.d - b.d), own = all.filter(x => x.own), room = all.length ? all[all.length - 1].d - rad * 0.92 : -1;
              if (room < least) { least = room; where = [k, i, grip, q, l].join(); } if (own.length) most = Math.max(most, own[own.length - 1].d - rad * 0.92); } } });
          const inv = hand.matrixWorld.clone().invert(); g.parts.forEach(p => { const a = p.mesh.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(p.mesh.matrixWorld).applyMatrix4(inv);
            if (v.y > -0.07 && v.y < -0.01 && p.fin[i] < 0) { const o = Math.max(Math.abs(v.x) - 0.026, Math.abs(v.z) - 0.036); if (o < palm) { palm = o; pw = [k, grip, v.x.toFixed(3), v.y.toFixed(3), v.z.toFixed(3)].join(); } } } }); } }
      return { least, most, where, palm, pw }; })()`);
    assert.ok(r.least > 0, `a finger shows by ${r.least} at ${r.where}`); assert.ok(r.most < thick, `loose by ${r.most}`); assert.ok(r.palm > -0.002, `his palm shows by ${r.palm} at ${r.pw}`);
  });
  it('from lying to hanging to pulled over his hand and off again: no point of it jumps, and at the end it is all off', () => {
    const r = run(`(() => { const g = workGloves.${kind}.right, h = keloRightHand; setKeloGrip(h, 0.05); setKeloGrip(keloLeftHand, 0.87); g.rest = { o: new THREE.Vector3(0, 0.96, 0.75), yaw: Math.PI }; let worst = 0, was = null, at = '';
      const go = (n, fn, tag) => { for (let i = 0; i <= n; i++) { fn(wgStep(i / n)); bendW(g); const p = ptsW(g); if (was) p.forEach((v, j) => { const d = v.distanceTo(was[j]); if (d > worst) { worst = d; at = tag + ' ' + i; } }); was = p; } };
      Object.assign(g, { at: 'held', by: 'left', grab: 'cuff', lie: 1, sl: 0, d: g.W.over, hold: 0, tail: null, seq: (g.seq || 0) + 1 });
      go(14, k => { g.hold = k; }, 'grip'); go(60, k => { g.lie = 1 - k; }, 'up'); go(40, k => { g.sl = k; }, 'to the hand'); go(90, k => { g.d = g.W.over * (1 - k); }, 'over');
      g.at = 'on'; const on = g.d; Object.assign(g, { at: 'held', grab: 'tips', sl: 1, hold: 0, seq: g.seq + 1 }); was = null; go(90, k => { g.d = g.W.over * k; }, 'off');
      let inside = 0; ptsW(g).forEach(v => { const y = h.worldToLocal(v.clone()).y; if (y > -0.13) { inside++; at += ' ' + y.toFixed(3); } });
      return { worst, at, inside, on, nan: was.some(v => !Number.isFinite(v.x)) }; })()`);
    assert.equal(r.nan, false); assert.ok(r.worst / 1.6 < 0.07, `a point moved ${(r.worst / 1.6 * 100).toFixed(1)} cm in a frame, ${r.at}`); assert.equal(r.inside, 0, r.at);
  });
});

describe('their stands and their jobs', () => {
  it('the stands: as big as their footprint, on the floor, the gloves on top, the tray within his reach beside them', () => {
    for (const d of run('REG')) {
      const m = stands[d.tray ? '-' + d.tray : ''], b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3());
      assert.ok(Math.abs(b.min.y) < 0.002); assert.ok(Math.abs(s.x * 1.6 - d.size.w) < 0.03, `${d.key} ${s.x * 1.6} wide against ${d.size.w}`); assert.ok(Math.abs(s.z * 1.6 - d.size.d) < 0.03, `${d.key} ${s.z * 1.6} deep`);
      const at = n => { const o = m.getObjectByName(n); return o && o.getWorldPosition(new THREE.Vector3()); }, g = at('gloves');
      assert.ok(g.y > 0.65 && g.y < 0.8); assert.equal(Boolean(at('tray')), Boolean(d.tray));
      assert.ok(Math.hypot(d.stand.x - d.at.x, d.stand.z - d.at.z) < 0.7);
    }
    assert.deepEqual([...new Set(run('REG').map(d => d.supply))].sort(), ['cutGloves', 'hallWeldGloves', 'heatGloves', 'kevlarGloves']);
  });
  it('hot, sharp and dirty jobs put the right pair on and take it off', () => {
    const add = src('js/additive.js'), gar = src('js/garage.js'), glass = src('js/glassstudio.js'), maker = src('js/shopmaker.js'), part = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a) + 10));
    assert.match(part(add, 'async function amStationCollect', '\nasync function amBigCollect'), /gloveFor\(ctx, hot \? 'heat' : 'nitrile'[\s\S]*wshTake\(part\)[\s\S]*amCoolDown/);
    const ded = part(add, "key: 'ded'", "key: 'ebm'"); assert.match(ded, /gloveFor\(ctx, 'heat'[\s\S]*off the turntable[\s\S]*amCoolDown[\s\S]*haasCycle[\s\S]*gloveFor\(ctx, 'cut'[\s\S]*gloveTray/);
    assert.match(part(gar, 'async function plasmaCut', "key: 'migtig'"), /gloveFor\(ctx, 'cut'[\s\S]*off the stack[\s\S]*skeleton[\s\S]*gloveDone/);
    assert.match(glass, /await kevlar\(ctx\);[\s\S]*blowpipe[\s\S]*await gloveDone\(ctx\)/);
    assert.match(maker, /nitrileFor\(ctx, key[\s\S]*collect: ctx => edmCollect[\s\S]*nitrileDone/);
    for (const s of ['tires', 'oil', 'engine', 'hydraulics', 'battery', 'brakes']) assert.match(part(gar, `if (service === '${s}'${/tires|brakes/.test(s) ? ' && !tracked' : ''}) {\n`, '\n    }\n'), /await nitrile\(ctx/, s);
    assert.match(part(gar, "if (service === 'brakes' && tracked) {\n", '\n    }\n'), /await nitrile\(ctx/);
    assert.match(gar, /await nitrileOff\(ctx\);\n/);
  });
  it('no gloves at a turning spindle, router, drill press or lathe', () => {
    for (const f of ['js/woodshop.js', 'js/cnc.js']) assert.doesNotMatch(src(f), /gloveFor|nitrileFor|workGloveOn|nitrileOn/, f);
    const gar = src('js/garage.js'), a = gar.indexOf("at('brakelathe'"); assert.doesNotMatch(gar.slice(a, gar.indexOf('return true', a)), /nitrile\(/);
    const add = src('js/additive.js'), b = add.indexOf('Clamping the part in the vise'); assert.doesNotMatch(add.slice(b, add.indexOf('await haasCycle', b)), /gloveFor/);
  });
});

describe('his outdoor gloves (js/leathergloves.js)', () => {
  const load = () => { const c = createGameContext([], { THREE }); runInCtx(c, 'var WORKSHOP_SUPPLIES = {}, WORKSHOP_MACHINES = {}, LOG = [];'); runInCtx(c, src('js/leathergloves.js')); return c; };
  it('the right pair for each tool, none for a tool that turns or a job for his fingers', () => {
    const c = load(), k = n => runInCtx(c, `leatherKindFor(${JSON.stringify(n)})`);
    for (const n of ['A steel shovel', 'A felling axe', 'A chainsaw', 'A splitting maul', 'A post driver', 'An asphalt rake', 'A pickaxe', 'A bull float']) assert.equal(k(n), 'leather', n);
    for (const n of ['A box of 8 tempered glass panels', 'Galvanized steel sheets', 'Sheet metal flashing']) assert.equal(k(n), 'cut', n);
    for (const n of ['A total station', 'A watering can', 'A picking basket', 'A toy shovel', 'A wood lathe', 'A handheld router', 'A wool blanket']) assert.equal(k(n), null, n);
  });
  it('in the Storehouse: on before he takes the tool, off once it is back, never with something in his hands', async () => {
    const c = load();
    runInCtx(c, `var carriedObject = null, worn = null, workGloves = { leather: { kind: 'leather' }, cut: { kind: 'cut' } }, workGloveWorn = () => worn;
      glovePlacesBuild = () => { for (const p of Object.values(GLOVE_PLACES)) p.model = {}; };
      var workGloveOn = async (x, kind) => { LOG.push('on ' + kind + ' ' + x.place.key); worn = workGloves[kind]; worn.key = x.place.key; return true; }, workGloveOff = async x => { LOG.push('off ' + worn.kind + ' ' + x.place.key); worn = null; return true; };`);
    const go = (jobs, leaving) => runInCtx(c, `gloveInStore({}, ${JSON.stringify(jobs)}, {}, ${leaving}).then(() => { const l = LOG.join(', '); LOG.length = 0; return l; })`);
    const take = n => [{ mode: 'asrs-take', itemName: n }], place = [{ mode: 'asrs-place' }];
    assert.equal(await go(take('A steel shovel'), false), 'on leather store'); assert.equal(await go(take('A steel shovel'), true), '');
    assert.equal(await go(take('A felling axe'), false), ''); assert.equal(await go(take('8 tempered glass panels'), false), 'off leather store, on cut storeCut');
    assert.equal(await go(place, false), ''); runInCtx(c, 'carriedObject = {}'); assert.equal(await go(place, true), ''); runInCtx(c, 'carriedObject = null');
    assert.equal(await go(place, true), 'off cut storeCut'); assert.equal(await go(take('A watering can'), false), '');
  });
  it('BUG-182: a job with glass or sheet metal keeps the cut pair on from its first Storehouse visit to its end', async () => {
    const c = load();
    runInCtx(c, `var carriedObject = null, worn = null, owned = true, state = {}, workGloves = { leather: { kind: 'leather' }, cut: { kind: 'cut' } }, workGloveWorn = () => worn, supplyOwned = () => owned, requestSupplies = (d, l) => LOG.push('asks ' + l), goIndoors = async (k, jobs) => { await gloveInStore({}, jobs, {}, false); await gloveInStore({}, jobs, {}, true); };
      glovePlacesBuild = () => { for (const p of Object.values(GLOVE_PLACES)) p.model = {}; };
      var workGloveOn = async (x, kind) => { LOG.push('on ' + kind + ' ' + x.place.key); worn = workGloves[kind]; worn.key = x.place.key; return true; }, workGloveOff = async x => { LOG.push('off ' + worn.kind + ' ' + x.place.key); worn = null; return true; };`);
    const run = code => runInCtx(c, `(async () => { ${code} })().then(() => { const l = LOG.join(', '); LOG.length = 0; return l; })`);
    const trip = n => `for (const l of [false, true]) await gloveInStore({}, [{ mode: 'asrs-take', itemName: '${n}' }], {}, l);`;
    for (const n of ['Tempered glass glazing panels 24 × 48 in.', '14 aluminium sheet panels', 'Corrugated metal roof panels, 8 ft', 'Galvalume roof sheet 29-ga × 8.5 m']) assert.equal(runInCtx(c, `gloveJob(['Roofing screws', ${JSON.stringify(n)}])`), 'cut', n);
    assert.equal(await run('await gloveJobOn();'), 'on cut storeCut'); assert.equal(await run('await gloveJobOn();'), '');
    assert.equal(await run(trip('A cordless drill') + trip('A steel shovel')), '', 'on through every other trip of the job');
    assert.equal(await run("gloveJobDone(); await goIndoors('storehouse', [{ mode: 'gloves' }]);"), 'off cut storeCut');
    assert.equal(runInCtx(c, "gloveJob(['Cedar boards', 'A box of nails'])"), null); assert.equal(await run('await gloveJobOn();'), '');
    assert.equal(await run("owned = false; gloveJob('8 tempered glass panels'); await gloveJobOn(); gloveJobDone();"), 'asks cutGloves');
    for (const [f, n] of [['assembly', 1], ['projects', 1], ['farm', 1]]) { const src = fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8'); assert.equal(src.split('await gloveJobOn()').length - 1, n, f); assert.ok(src.includes('gloveJobDone()'), f); }
  });
  it('on the way to lay them back he is not free, and free again however it ends: no whim takes him from the job that waits', async () => {
    const { run } = require('./bundle-sandbox').loadBundle();
    const r = JSON.parse(await run(`(async () => { const seen = []; Object.assign(state, { isBusy: false, isBuilding: false, isPracticing: false, isCollectingMail: false, isSleeping: false, riding: null }); seen.push(keloIsFree());
      gloveHomeGo = async () => { seen.push(keloIsFree()); }; await gloveHomeFirst(); seen.push(keloIsFree());
      gloveHomeGo = async () => { throw new Error('shut'); }; await gloveHomeFirst().catch(() => {}); seen.push(keloIsFree()); return JSON.stringify(seen); })()`));
    assert.deepEqual(r, [true, false, true, true]);
  });
  it('the hooks are where he passes: the Storehouse trip, the snow shovel, the quarry shift; off before a machine job or LA', () => {
    const b = src('js/basements.js'); assert.match(b, /gloveInStore\(site, walked, cur, false\)[\s\S]*asrsTakeJob\(site, job, cur\)[\s\S]*gloveInStore\(site, walked, cur, true\)/);
    assert.match(src('js/snowwork.js'), /gloveAtPlace\('snow', true\)[\s\S]*snowShovelTake\(true\)[\s\S]*snowShovelTake\(false\)[\s\S]*gloveAtPlace\('snow', false\)/);
    assert.match(src('js/quarry.js'), /gloveAtPlace\('quarry', true\)[\s\S]*Drilling the blast holes[\s\S]*Starting the crusher[\s\S]*gloveAtPlace\('quarry', false\)/);
    assert.match(src('js/machines.js'), /async function runMachineJob[\s\S]{0,1500}gloveHomeFirst/); assert.match(src('js/latrip.js'), /async function laTripStart[\s\S]{0,1200}gloveHomeFirst/);
  });
});

describe('a worn glove goes along with his hand', () => {
  it('as it would be bent anew, to 1.5 mm, and it is bent again as soon as a finger or his wrist moves', () => {
    const r = run(`(() => { const out = []; for (const kind of ['leather', 'cut', 'heat']) { const g = workGloves[kind].left, h = keloLeftHand, e = h.parent; let n = 0; const shape = weldGloveShape; weldGloveShape = (a, b) => { n++; shape(a, b); };
      Object.assign(g, { at: 'on', grab: 'cuff', sl: 0, lie: 0, d: 0, by: null, hold: 0, key: '', rides: null }); setKeloGrip(h, 0.6); h.rotation.set(0, 0, 0);
      const pts = () => { scene.updateMatrixWorld(true); return ptsW(g); };
      e.updateMatrixWorld(true); weldGloveFollow(g, h, 1 / 60); const first = n; e.position.set(-0.9, 1.1, 0.4); e.rotation.set(-0.7, 0.9, 0.4); e.updateMatrixWorld(true); weldGloveFollow(g, h, 1 / 60); const rode = n - first, a = pts();
      g.rides = null; g.key = ''; weldGloveFollow(g, h, 1 / 60); const b = pts(); let worst = 0; a.forEach((v, i) => { worst = Math.max(worst, v.distanceTo(b[i])); });
      const was = n; h.rotation.x = 0.2; h.updateMatrixWorld(true); weldGloveFollow(g, h, 1 / 60); const wrist = n - was; setKeloGrip(h, 0.1); weldGloveFollow(g, h, 1 / 60); out.push({ kind, first, rode, worst: worst / 1.6 * 1000, wrist, grip: n - was - wrist }); weldGloveShape = shape; h.rotation.x = 0; e.rotation.set(-1.4, 0, 0); } return out; })()`);
    for (const q of r) { assert.deepEqual([q.first, q.rode, q.wrist, q.grip], [1, 0, 1, 1], JSON.stringify(q)); assert.ok(q.worst < 1.5, JSON.stringify(q)); }
  });
});
