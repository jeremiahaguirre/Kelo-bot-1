// Kelo-bot-1 — js/facegear.js
// Loaded after js/workgloves.js. What he wears before his face at a machine is really on him: it hangs by its crown strap on a post beside the
// machine, his hands take it, turn it and put it on, and hang it up again. The movement, the fit to each skin and the shell on its knobs are the
// welding hood's own (js/weldhood.js: the same node names in each file). hood: his welding hood for the robot cell and the garage hall's welder; shield: a clear face shield
// for the lathe (assets/models/workshop/face-shield.glb, tools/blender/workshop/face_shield.py). Nothing of it is saved: after a reload it hangs there.
const FACE_GEAR = {
  hood: { supply: 'weldHelmet', file: 'weld-hood', node: 'weld_hood', go: 'Going for my welding helmet', on: 'Putting my welding helmet on', back: 'Taking the welding helmet back', off: 'Hanging the welding helmet up' },
  shield: { supply: 'faceShield', file: 'face-shield', node: 'face_shield', go: 'Going for my face shield', on: 'Putting my face shield on', back: 'Taking the face shield back', off: 'Hanging the face shield up' }
};
// (the post: its hook as high as the Studio's, its foot plate; units. hook: where the hook's own plate is, from the post's middle; stand: he before it)
const GEAR_POST = { w: 0.62, d: 0.80, h: 2.72, hook: { y: 2.38, z: -0.28 }, stand: 1.11 };
const faceGear = { kind: null, st: null, own: null, move: {}, worn: {}, moving: false, dark: false };
const _fgR = new THREE.Vector3(), _fgM = new THREE.Vector3(), _fgE = new THREE.Euler();

const faceGearFit = () => { const k = (typeof SKIN_WELD_HOOD !== 'undefined' && typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt && SKIN_WELD_HOOD[keloSkinBuilt.skin]) || [1, 1, 1]; return k.slice(0, 3); };
function gearPostModel(kind) {
      const g = new THREE.Group(), z = GEAR_POST.hook.z;
      mmBox(g, GEAR_POST.w * 0.9, 0.03, 0.56, 'dark', 0, 0, z);
      mmBox(g, 0.10, GEAR_POST.h, 0.10, 'steel', 0, 0.03, z - 0.05);
      const hook = new THREE.Group(); hook.position.set(0, GEAR_POST.hook.y, z); g.add(hook); weldHoodWhen('hood_hook', c => hook.add(c));
      const hang = buildWeldHoodModel(kind); g.add(hang); g.userData.hang = hang; g.userData.gearHook = hook; g.userData.gearKind = kind; g.userData.gloveNode = () => hook;   // (js/nitrilegloves.js gloveAt walks up to it)
      gearPostHang(g);
      return g;
    }
// By its strap on the hook, a little nose down, its inside to the post
function gearPostHang(g) {
      const h = g.userData.hang; if (!h) return; weldHoodFit(h, faceGearFit()); weldHoodTip(h, 0);
      h.quaternion.setFromEuler(_fgE.set(WELD_HOOD.tilt, 0, 0));
      h.position.set(0, GEAR_POST.hook.y, GEAR_POST.hook.z + 0.335 * WELD_U).sub(weldHoodMark(h, 'strap', 0, _fgM).applyQuaternion(h.quaternion));
      h.visible = Boolean(supplyOwned(FACE_GEAR[g.userData.gearKind].supply)) && !(faceGear.kind && faceGear.st && workshopModel(faceGear.st.key) === g);   // (there when he owns one, as the gloves on their stands)
    }
[
  { key: 'gearDed', floor: 1, at: { x: 1.5, z: -1.25, ry: -Math.PI / 2 }, gear: 'hood', name: 'Welding helmet on its hook', short: 'welding helmet', learnAs: 'ded' },   // (across the aisle from the cell: at (0.1, -1.2) it stood in the aisle, past the cell's end in the pallet truck's and the tug's way)
  { key: 'gearHall', floor: 1, building: 'hall', at: { x: 8.0, z: -9.3, ry: -Math.PI / 2 }, gear: 'hood', name: 'Welding helmet on its hook', short: 'welding helmet', learnAs: 'garage' },   // (between bays 3 and 4 by the MIG welder; at the back wall it stood in the parts shelf)
  { key: 'gearLathe', floor: 3, building: 'north', side: 'east', at: { x: 12.0, z: -1.5, ry: -Math.PI / 2 }, gear: 'shield', name: 'Face shield on its hook', short: 'face shield', learnAs: 'woodlathe', noPD: true }
].forEach(d => {
      const def = registerWorkshopMachine({ kind: 'post', size: { w: GEAR_POST.w, h: GEAR_POST.h, d: GEAR_POST.d }, color: 0x6b7280, model: () => gearPostModel(d.gear), ...d }) || WORKSHOP_MACHINES[d.key];
      // (further back with a snout or a big head, as at the Studio's hook)
      const far = () => GEAR_POST.stand + (typeof weldRig !== 'undefined' && weldRig.parts ? weldHoodBack() : 0);
      def.stand = Object.defineProperties({}, { x: { enumerable: true, get: () => def.at.x + Math.sin(def.at.ry) * far() }, z: { enumerable: true, get: () => def.at.z + Math.cos(def.at.ry) * far() } });
    });

const faceGearWorn = () => faceGear.kind;
// Off him at once (his visit cut short, a reload of the rig): it hangs on its post again
function faceGearSettle() {
      const F = faceGear, W = F.kind && F.worn[F.kind], M = F.kind && F.move[F.kind], st = F.st; if (!F.kind) return;
      if (W) W.visible = false; if (M) M.visible = false; if (weldRig.hood === W) weldRig.hood = F.own; weldRig.hoodDown = false;
      Object.assign(F, { kind: null, st: null, own: null, moving: false, dark: false });
      const g = st && workshopModel(st.key); if (g) gearPostHang(g);
      if (weldRig.built) syncWeldRig();
    }
if (typeof perfEvery === 'function' && typeof document !== 'undefined') perfEvery(2000, () => {
      if (faceGear.kind && !faceGear.moving && !faceGearVisit()) faceGearSettle();
      if (!faceGear.moving && faceGearVisit()) Object.values(WORKSHOP_MACHINES).forEach(d => { const g = d.gear && workshopModel(d.key); if (g && g.userData.hang) gearPostHang(g); });
    });
async function faceGearCarry(ctx, st, kind, dir) {
      const F = faceGear, P = weldRig.parts;
      if (!F.move[kind]) { const m = F.move[kind] = buildWeldHoodModel(kind); m.visible = false; (P.hoodOnHook.parent || scene).add(m); }
      if (!F.worn[kind]) { const w = F.worn[kind] = buildWeldHoodModel(kind); w.position.set(0, WELD_HOOD.ear, 0); w.visible = false; }
      const W = F.worn[kind]; if (W.parent !== keloHead) keloHead.add(W);
      let done = false;
      await gloveAt(ctx, st, 0, async (at, node, model) => {
        const say = FACE_GEAR[kind]; if (state.moodTitle === (dir > 0 ? say.go : say.back)) ctx.say(dir > 0 ? say.on : say.off, state.speechBubble);   // (said as he stands before the hook, not on the way)
        const keep = { away: weldRig.away, hook: P.hoodOnHook }; ensureWeldHood();
        model.updateWorldMatrix(true, true);
        if (dir > 0) F.own = weldRig.hood;
        Object.assign(F, { kind, st, moving: true });
        P.hoodOnHook = F.move[kind]; weldRig.hood = W; [P.hoodOnHook, W].forEach(g => weldHoodFit(g, faceGearFit()));
        weldRig.away = { hook: model.localToWorld(_fgR.set(0, GEAR_POST.hook.y, GEAR_POST.hook.z + 0.335 * WELD_U)).clone(), face: st.at.ry + Math.PI };
        try {
          if (dir > 0) { const T = weldHoodKey(F.move[kind], 0, _whOut); F.move[kind].position.copy(T.p); F.move[kind].quaternion.copy(T.q); F.move[kind].visible = true; model.userData.hang.visible = false; }
          done = await weldHoodCarry(dir);
        } finally {
          F.move[kind].visible = false; weldRig.away = keep.away; P.hoodOnHook = keep.hook; F.moving = false;
          if (done && dir > 0) { W.visible = true; } else faceGearSettle();
        }
      }, 1.6);
      return dir > 0 ? F.kind === kind : !F.kind;
    }
// The post with it in the building he is in
const faceGearStation = (kind, ctx) => { const here = ctx && ctx.def && ctx.def.building || ''; return Object.values(WORKSHOP_MACHINES).find(d => d.gear === kind && (d.building || '') === here) || null; };
const faceGearVisit = () => typeof indoorTrip === 'undefined' || indoorTrip.active || (typeof wnTrip !== 'undefined' && wnTrip.active);
// On him, shell up, and back to the machine; true when he has it on
async function faceGearOn(ctx, kind, key, why = '') {
      if (faceGear.kind === kind) return true;
      const st = faceGearStation(kind, ctx); if (!st || !ctx.walk || !weldRig.built || !workshopModel(st.key) || wshHolding()) return false;
      ctx.say(FACE_GEAR[kind].go, why); const ok = await faceGearCarry(ctx, st, kind, 1);
      if (key) await wshToStand(ctx, key);
      return ok;
    }
// The shell down before his face, or up: said only when it is on him
async function faceGearDown(down, ctx = null, title = '', speech = '') { if (!faceGear.kind) return; weldRig.hoodDown = down; if (ctx && title) ctx.say(title, speech); await weldWait(500); }
async function faceGearOff(ctx, key = null) {
      if (!faceGear.kind) return;
      const F = faceGear, st = F.st, was = String(state.moodTitle || ''); weldRig.hoodDown = false; F.dark = false;
      if (!ctx.walk || wshHolding()) { faceGearSettle(); return; }
      ctx.say(FACE_GEAR[F.kind].back, 'Back on its hook, where I will find it next time.'); await faceGearCarry(ctx, st, F.kind, -1); if (F.kind) faceGearSettle();
      if (/^Left /.test(was)) ctx.say(was);
      if (key) await wshToStand(ctx, key);
    }
