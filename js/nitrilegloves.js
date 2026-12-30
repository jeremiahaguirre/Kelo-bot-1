// Kelo-bot-1 — js/nitrilegloves.js
// Loaded after js/additive.js. The thin nitrile gloves he wears while he handles resin and powder: pulled out of the box
// by the cuff, one after the other, stretched over his fingers to past the wrist, worn at the work, peeled off inside
// out from the cuff and dropped in the bin. The gloves and how they bend are js/weldgloves.js (NITRILE_GLOVE, the same
// code as his leather ones); here are the stations (box and bin, tools/blender/workshop/glove_station.py), where they
// are and what he does there. A pair is used once. Nothing of it is saved: loaded again in the middle, his hands are bare.
const WORK_GLOVE_STAND = 0.62;   // (js/workgloves.js: he stands this far in front of a stand's middle)
const GLOVE_STATION = { w: 0.88, d: 0.42, h: 1.29, stand: 0.62, box: -0.216, bin: 0.232 };   // box, bin: how far their middles are from the station's, along it
function gloveStationModel() {
      const g = new THREE.Group(), rec = wshGlb('glove-station');
      const plain = new THREE.Group(); g.add(plain);
      mmBox(plain, 0.384, 0.12, 0.2, 'blue', -0.216, 1.157, 0); mmBox(plain, 0.416, 0.88, 0.416, 'white', 0.232, 0, 0);
      const put = scene => {
        if (!scene) return;
        const c = scene.clone(true); c.scale.setScalar(WSH_U);
        c.traverse(o => { delete o.userData.name; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        g.remove(plain); g.add(c);
        g.userData.gloveNode = n => c.getObjectByName(n);
        const used = c.getObjectByName('used');
        // (joined per material; the used pair and the box's parts by themselves, they show and hide)
        const box = c.getObjectByName('glove_box');
        [c, used, box].forEach(o => { if (o) { o.userData.wholeParts = true; mmJoin(o, o === c ? [used, box].filter(Boolean) : []); } });
        if (used) used.visible = false;
      };
      if (rec.scene) put(rec.scene); else rec.promise.then(put);
      return g;
    }
// (x, z, ry: beside the printers they are for)
[
  { key: 'gloves1', floor: 1, at: { x: -0.8, z: 1.28, ry: Math.PI / 2 }, learnAs: 'sla' },
  { key: 'gloves2', floor: 2, at: { x: 3.3, z: -4.3, ry: 0 }, learnAs: 'pcbline' },
  { key: 'glovesN', floor: 2, building: 'north', at: { x: 11.6, z: 6.1, ry: -Math.PI / 2 }, learnAs: 'sls', noPD: true },
  { key: 'glovesN2', floor: 2, building: 'north', side: 'east', at: { x: 10.2, z: -6.5, ry: -Math.PI / 2 }, learnAs: 'polyjet', noPD: true },
  { key: 'glovesN3', floor: 2, building: 'north', side: 'west', at: { x: -0.88, z: 11.57, ry: Math.PI / 2 }, learnAs: 'edm', noPD: true },
  { key: 'glovesG', floor: 1, building: 'hall', at: { x: 15.35, z: 2.2, ry: -Math.PI / 2 }, learnAs: 'garage' },
  { key: 'glovesG2', floor: 1, building: 'hall', at: { x: 0, z: 12.45, ry: Math.PI }, learnAs: 'garage' }   // (between the doors of bays 2 and 3, on the near side of the column lifts: no way round the machine there to the other one)
].forEach(d => registerWorkshopMachine({ gloves: 'nitrile', name: 'Glove box and bin', short: 'glove box', kind: 'post', size: { w: GLOVE_STATION.w, h: GLOVE_STATION.h, d: GLOVE_STATION.d }, color: 0x2257b8, model: gloveStationModel,
  stand: { x: d.at.x + Math.sin(d.at.ry) * GLOVE_STATION.stand, z: d.at.z + Math.cos(d.at.ry) * GLOVE_STATION.stand }, ...d }));

function nitrileWorn() { return Boolean(typeof nitrileGloves !== 'undefined' && nitrileGloves.left && (nitrileGloves.left.at === 'on' || nitrileGloves.right.at === 'on')); }
function nitrileStation(ctx) { return gloveStation(ctx, 'nitrile'); }
async function nitrileLoad() {
      if (typeof nitrileGloves === 'undefined') return false;
      if (nitrileGloves.left) return true;
      if (typeof weldRig === 'undefined' || !weldRig.built || typeof scene === 'undefined') return false;
      const rec = wshGlb('../items/nitrile-gloves'), root = rec.scene || await rec.promise;
      if (!root) return false;
      if (!nitrileGloves.left) { weldGlovesFrom(root, nitrileGloves, NITRILE_GLOVE, scene); ['left', 'right'].forEach(k => { nitrileGloves[k].at = 'box'; nitrileGloves[k].box = null; nitrileGloves[k].group.visible = false; }); }
      return true;
    }
// Off his hands at once (his visit cut short, a job stopped): never left on him
function nitrileSettle() { ['left', 'right'].forEach(k => { const g = nitrileGloves[k]; if (g) { Object.assign(g, { at: 'box', by: null, sl: 0, d: 0, hold: 0, key: '' }); g.group.visible = false; } }); }

// One of them, every frame (js/weldgloves.js weldGlovesFrame): true when it was bent again
function nitrileGloveFrame(g, dt) {
      const hand = weldGloveHand(g.side); if (!hand) return false;
      // (out of the building, a job cut short: off. Not while he carries a sticky part over to the other building in them)
      if (typeof indoorTrip !== 'undefined' && !indoorTrip.active && !(typeof wnTrip !== 'undefined' && wnTrip.active) && !(wshHolding() && typeof workshopJobRunning !== 'undefined' && workshopJobRunning)) { nitrileSettle(); return false; }
      g.group.visible = true;
      if (g.at === 'thrown') { // (let go of over the bin: it falls in and lies there crumpled)
        g.fall.v += 9.8 * 1.6 * dt; g.group.position.y -= g.fall.v * dt;
        const left = g.group.position.y - g.fall.y; g.group.position.x += (g.fall.x - g.group.position.x) * Math.min(1, 10 * dt); g.group.position.z += (g.fall.z - g.group.position.z) * Math.min(1, 10 * dt);
        g.group.scale.y = Math.max(0.3, Math.min(1, 0.3 + left / 0.35));
        if (left <= 0) { g.at = 'box'; g.group.visible = false; g.group.scale.y = 1; if (g.fall.done) g.fall.done(); }
        return false;
      }
      if (g.at === 'on') hand.userData.fingers.forEach((f, i) => { f.base.rotation.x = -(1 - i) * 0.1; });
      if (wgRides(g, hand)) return false;
      hand.updateWorldMatrix(true, true);
      const e = hand.matrixWorld.elements, u = hand.userData; let key = g.at;
      for (const i of [0, 1, 2, 4, 5, 6, 12, 13, 14]) key += (e[i] * 5000 | 0) + ',';
      key += (u.fingers[1].base.rotation.z * 500 | 0) + ',' + (u.thumb.rotation.z * 500 | 0) + ',' + (hand.parent.rotation.x * 500 | 0);
      if (g.by) key += performance.now();
      if (key === g.key) return false;
      g.key = key; weldGloveShape(g, dt); return true;
    }
// Still in the box below his fist: straight from the opening to where he holds it, the rest inside
function wgFromBox(g, y, palm, out) {
      const slot = g.box, P = palm || slot, dir = _wglA.copy(slot).sub(P), D = Math.max(1e-4, dir.length()), u = (wgFrom(g) - y) * g.W.size; dir.divideScalar(D);
      const Y = _wglB.copy(dir).negate(), f = g.s, ry = keloGroup.rotation.y, X = _wglC.set(Math.sin(ry) * f, 0, Math.cos(ry) * f);
      X.addScaledVector(Y, -X.dot(Y)).normalize(); _wglM.makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y)); out.q.setFromRotationMatrix(_wglM);
      if (u <= D) out.p.copy(P).addScaledVector(dir, u); else { out.p.copy(slot); out.p.y -= Math.min(0.025, u - D); }
      return out;
    }

// At the station: his arms by the welding rig's hands (js/welding.js), as for the leather gloves
async function gloveAt(ctx, st, spot, fn, most = 1.2) {
      const model = ctx.place === st ? st.model : workshopModel(st.key), node = model && model.userData.gloveNode;
      if (!node || weldRig.active) return false;
      model.updateWorldMatrix(true, true);
      const lx = typeof spot === 'number' ? spot : model.worldToLocal(node(spot).getWorldPosition(new THREE.Vector3())).x;
      const s = ctx.place === st ? st.stand : machineStand(st), ry = st.at.ry, ox = Math.cos(ry) * lx, oz = -Math.sin(ry) * lx;   // (in front of the box, or of the bin)
      await ctx.walk(s.x + ox, s.z + oz); ctx.face(st.at.x + ox, st.at.z + oz); await ctx.wait(100);
      // (he never got there, no clear way: no gloves out of a box metres away)
      const there = model.localToWorld(new THREE.Vector3(lx, 0, 0)), off = Math.hypot(there.x - keloGroup.position.x, there.z - keloGroup.position.z);
      if (off > most) { console.warn('gloves: no way to', st.key, off.toFixed(1)); return false; }
      for (let i = 0; i < 90 && Math.cos(keloGroup.rotation.y - ry - Math.PI) < 0.9998; i++) await keloNextFrame();   // (turned all the way to it)
      if (typeof indoorTrip !== 'undefined') { indoorTrip.pose = null; indoorTrip.crouchTarget = 0; }
      const at = n => { const o = node(n); o.updateWorldMatrix(true, false); return o.getWorldPosition(new THREE.Vector3()); };
      Object.assign(weldRig, { active: true, at: null, face: keloGroup.rotation.y, pose: null, lean: 0.05 });
      weldRig.hand.left = weldRig.hand.right = null; weldRig.ik.left = weldRig.ik.right = null;
      // (his arms go on from where they are drawn now)
      weldArmsAsDrawn(); ['left', 'right'].forEach(k => { weldRig.ik[k] = weldRig.drawnPalm.bent[k].slice(); });
      // (and his first reach from where his palms are now: it began at the hanging arm's, 46 cm off, in one frame)
      const palms = () => { keloGroup.updateMatrixWorld(true); [['left', keloLeftHand, keloLeftArm, keloLeftElbow], ['right', keloRightHand, keloRightArm, keloRightElbow]].forEach(([k, h, a, e]) => { const p = weldPalmWorld(new THREE.Vector3(), h); p.userData = 'palm'; weldRig.hand[k] = p; weldRig.ik[k] = [a.rotation.x, a.rotation.z, e.rotation.x, a.rotation.y]; }); };
      try { await weldTurnTo(ry + Math.PI); palms(); await fn(at, node, model); await weldWait(250); } finally { weldRig.pose = null; weldRig.active = false; weldRig.face = null; }
      return true;
    }
// Both on. True when he has them on
async function nitrileOn(ctx, why = '') {
      if (nitrileWorn()) return true;
      if (workGloveWorn() && !(await workGloveOff(ctx))) return false;
      const st = nitrileStation(ctx);
      if (!st || !ctx.walk || wshHolding() || !(await nitrileLoad())) return false;
      ctx.say('Pulling on nitrile gloves', why || 'A fresh pair out of the box, one finger at a time.');
      const ok = await gloveAt(ctx, st, GLOVE_STATION.box, async (at, node) => {
        const box = node('glove_box'); if (box) box.visible = true;
        const slot = at('slot');
        for (const side of ['left', 'right']) {
          const g = nitrileGloves[side], h = side === 'left' ? 'right' : 'left';
          Object.assign(g, { seq: (g.seq || 0) + 1, grab: 'cuff', by: null, sl: 0, lie: 1, d: g.W.over, hold: 0, box: slot, tail: null, key: '' });
          const pick = await weldReach(v => v.copy(slot).setY(slot.y + 0.012), 220, { side: h, grip: 0.12, keep: true });
          g.at = 'held'; g.by = h;
          await weldGloveTween(200, k => { pick.grip = 0.12 + 0.75 * k; g.hold = wgStep(k); });
          // out of the box: up until it is free, then it hangs from his fingers
          await weldReach(v => v.copy(slot).setY(slot.y + 0.3), 120, { side: h, grip: 0.87, keep: true });
          await weldGloveTween(200, k => { g.lie = 1 - wgStep(k); }); g.lie = 0;
          await weldGloveOver(g, h, side === 'right');
        }
      });
      if (!ok || nitrileGloves.left.at !== 'on' || nitrileGloves.right.at !== 'on') { nitrileSettle(); return false; }
      return true;
    }
// Off again, each peeled inside out from its cuff, and into the bin
async function nitrileOff(ctx) {
      if (!nitrileWorn()) return true;
      const st = nitrileStation(ctx);
      if (!st || !ctx.walk || wshHolding()) return false;
      ctx.say('Peeling the gloves off', 'Off inside out, so nothing on them touches my hands. Into the bin.');
      try {
        return await gloveAt(ctx, st, GLOVE_STATION.bin, async (at, node) => {
          const rim = at('rim'), used = node('used');
          for (const side of ['right', 'left']) {
            const g = nitrileGloves[side], h = side === 'left' ? 'right' : 'left', W = g.W;
            if (g.at !== 'on') continue;
            Object.assign(g, { seq: (g.seq || 0) + 1, grab: 'peel', fold: W.mouth, by: null, sl: 1, lie: 0, d: 0, hold: 0, box: null });
            const pose = weldRig.pose = { kind: 'glove', worn: side, hold: h, arm: 'peel', target: v => weldGloveHoldAt(g, 0, v), gripWorn: 0.05, gripHold: 0.15, there: false };
            await weldWait(200); await weldGloveWait(pose, 4000);
            g.by = h; g.at = 'held'; g.tail = null;
            await weldGloveTween(220, k => { g.hold = wgStep(k); pose.gripHold = 0.15 + 0.72 * k; });
            await weldGloveTween(1300, k => { g.fold = wgLerp(W.mouth, W.tip, wgStep(k)); });
            await weldGloveWait(pose, 1500);
            await weldGloveTween(450, k => { g.sl = 1 - wgStep(k); });
            const over = await weldReach(v => v.copy(rim).setY(rim.y + 0.4), 200, { side: h, grip: 0.87, keep: true, turn: g.s * 0.6 });
            await weldWait(250);   // (it stops swinging)
            g.fall = { x: rim.x, z: rim.z, y: rim.y - 0.7, v: 0, done: () => { if (used) { used.visible = true; used.userData.popOk = 'the glove that fell into the bin'; } } };
            g.at = 'thrown'; g.by = null;
            await weldGloveTween(220, k => { over.grip = 0.87 - 0.7 * k; });
          }
          for (let i = 0; i < 90 && ['left', 'right'].some(k => nitrileGloves[k].at === 'thrown'); i++) await keloNextFrame();
        });
      } finally { if (nitrileWorn() || ['left', 'right'].some(k => nitrileGloves[k].at !== 'box')) nitrileSettle(); }
    }
// Gloves on for a step of a job (used up as one pair a job, js/machines.js WORKSHOP_SUPPLIES), and back to the machine
async function nitrileFor(ctx, key, why = '') {
      if (nitrileWorn()) return;
      if (await nitrileOn(ctx, why)) await wshToStand(ctx, key);
    }
async function nitrileDone(ctx, key = null) {
      if (!nitrileWorn()) return;
      const was = String(state.moodTitle || ''), off = await nitrileOff(ctx);
      if (off && (key || /^Left /.test(was))) ctx.say(was);   // (a machine left running: that is what he goes out from, not from the bin)
      if (off && key) await wshToStand(ctx, key);
    }
