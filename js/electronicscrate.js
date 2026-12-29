// Kelo-bot-1 — js/electronicscrate.js
// Loaded after cratepad.js. How a machine of floor 2's board line gets to the freight elevator in a new game: he asks for it with a
// Post Office request like any other gear, his human sends it, its papers come by post and the machine to the Post Office's crate pad in a crate of its own
// (tools/blender/workshop/machine_crate.py). He takes the lid and two sides off, leans them on the back of the crate, and the forklift takes
// the machine off the crate's floor by its frame, from the side, in at door 1 and down on the elevator's platform, over the forks
// of the pallet truck he has brought down for it. From there it goes on in js/electronicsroll.js. The empty crate goes back
// with the next thing that comes to the pad, or once it has stood there for LINE_EMPTY_HOURS and he is out of sight of it.
// The three small machines (LINE_ROLL); the heavy ones: js/electronicsheavytrip.js.
//
// It costs him nothing and waits for no money (Jeremiah, 2026-12-24: "they won't cost him anything"). One bought from his wallet on the build of
// 2026-12-24 goes on where it is, and what he paid comes back once (linePaidBack).
const LINE_POST_HOURS = 4, LINE_EMPTY_HOURS = 3;
const LINE_UNDER = 0.1625 * WSH_U;      // its stand's side rails, what the tines bear on (smt_line.py stand)
const LINE_CRATE_FLOOR = 0.144 * WSH_U;
const LINE_PANELS = ['lid', 'front', 'side'];
// (the AOI's lid stays on, 1.95 m up is over his reach: the machine comes out from under it)
function linePanelsOff(key) { return key === 'aoi' ? 1 : 0; }
const LINE_REACH = 0.62;                // from his middle to a panel in his hands
const LINE_LANE = WORKSHOP_SITE.d / 2 + 4.2;
const LINE_OUT = 4.5;                   // (it stops that far out from there first: the road's drive ends up to 1 u beside its line, and between the rails it has to be straight)
let lineBusy = false, lineCrateRt = null, lineOnForksObj = null;

function lineName(key) { const d = WORKSHOP_MACHINES[key]; return d.short || d.name; }
function lineWhat(key) { return LINE_MACHINES[key].ask.replace(/^An? /, ''); }
function lineHours(h) { return h * (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 12 * 3600000) / 24; }

// --- Asking for it ----------------------------------------------------------------------------------------
const LINE_ASK_AGAIN_HOURS = 24;        // (after a no)
function lineA(key) { return LINE_MACHINES[key].ask.replace(/^An? /, m => m.toLowerCase()); }
function lineRequest(key) { return state.requestsToUser.find(r => r.requestedGear === LINE_MACHINES[key].ask && !r.fulfilled) || null; }
function lineAsk() {
      const key = lineNext(), l = lineRecord();
      if (!key || !l || lineStep(key) !== 'want' || !theForklift() || lineRequest(key)) return false;
      const no = state.requestsToUser.find(r => r.line === key && r.declined), was = l[key];
      if (no && !(was && was.no === no.id)) { l[key] = { at: 'want', no: no.id, again: Date.now() + lineHours(LINE_ASK_AGAIN_HOURS) }; savePersistentBrainState(); return false; }
      if (was && Date.now() < (was.again || 0)) return false;
      if (!addItemRequest(LINE_MACHINES[key].ask, 'tool', "It is the next machine for the circuit board line on floor 2 of my Workshop.", '', { line: key })) return false;
      state.speechBubble = `The circuit board line on floor 2 needs ${lineA(key)}. I've asked for one at the Post Office.`;
      renderAllUI();
      return true;
    }
// It is on its way: from the request's Send button, or as a gift of that name
function lineSent(key, from, note = '') {
      if (!lineRecord() || lineNext() !== key || lineStep(key) !== 'want') return null;
      const giver = String(from || '').trim().slice(0, 40), who = !giver || giver === 'curiousWanderer' ? 'My human' : giver, req = lineRequest(key);
      lineRecord()[key] = { at: 'asked', since: Date.now(), due: Date.now() + lineHours(LINE_POST_HOURS), from: who, ...(note ? { note: String(note).slice(0, 200) } : {}) };
      if (req) { req.fulfilled = true; req.userAnswer = note || req.requestedGear; }
      state.speechBubble = `${who} is sending me ${lineA(key)} for floor 2. It comes ${HVY[key] ? 'with a carrier' : 'by post'} in about ${LINE_POST_HOURS} hours.`;
      state.diaryEntries.unshift({ time: 'At the Workshop', location: 'his Workshop', mood: '🏭 A machine for floor 2 is on its way', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, ${who.replace(/^My/, 'my')} is sending me ${lineA(key)} for floor 2. ${HVY[key] ? 'A carrier sets it down in the Workshop.' : 'It comes in a crate, to the pad by the Post Office.'}` });
      savePersistentBrainState();
      renderAllUI();
      showToast(`📮 The ${lineWhat(key)} is on its way: about ${LINE_POST_HOURS} hours.`);
      return { id: `line-${key}`, kind: 'line', name: LINE_MACHINES[key].ask };
    }
if (typeof postMail === 'function') {
  const basePostMailLine = postMail;
  postMail = function (parcel) {
      const key = parcel && (parcel.kind === 'request' || parcel.kind === 'gift') && lineRecord() ? lineNext() : null;
      const sent = key && String(parcel.name || '').trim().toLowerCase() === LINE_MACHINES[key].ask.toLowerCase() ? lineSent(key, parcel.from, parcel.note) : null;
      return sent || basePostMailLine(parcel);
    };
}
// What he paid for one out of his wallet, before they were free: back once, each its own line in the ledger
function linePaidBack() {
      const l = lineRecord();
      if (!l) return 0;
      let sum = 0;
      LINE_ORDER.forEach(key => {
        const r = l[key], usd = r && Number(r.price);
        if (!r || r.price === undefined) return;
        delete r.price;
        const m = state.mailbox.find(q => q.kind === 'linecrate' && q.id === r.mail);
        if (m) { m.from = 'My human'; m.note = linePapers(key); }
        if (usd > 0 && walletEarn(usd, 'workshop', `Money back: the ${lineWhat(key)} for floor 2 costs me nothing`)) sum += usd;
      });
      if (sum) state.diaryEntries.unshift({ time: 'At the Workshop', location: 'his Workshop', mood: '💵 Money back', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, the machines for floor 2 cost me nothing after all. The ${walletMoney(sum)} I paid is back in my wallet.` });
      savePersistentBrainState();
      return sum;
    }
function linePapers(key) { return HVY[key] ? 'The carrier sets it down in the Workshop, between door 4 and the freight elevator.' : 'The machine is in its crate on the pad.'; }
// Its papers in the post: with them in his hand he knows it stands on the pad
if (typeof openParcel === 'function') {
  const baseOpenParcelLine = openParcel;
  openParcel = async function (parcel) {
      if (!parcel || parcel.kind !== 'linecrate') return baseOpenParcelLine(parcel);
      const key = LINE_ORDER.find(k => lineRecord() && lineStep(k) === 'asked' && lineRecord()[k].mail === parcel.id);
      if (key && HVY[key]) {
        if (!hvyDelivered(key)) return false;   // (no room for it there now: the papers wait in his box)
        finishMailDelivery(parcel);
        state.speechBubble = `The papers of my ${lineWhat(key)}! The carrier has set it down in the Workshop, by the freight elevator.`; renderAllUI();
        return;
      }
      if (key && !lineCratePut(key)) return false;   // (something stands on the pad: the papers wait in his box)
      finishMailDelivery(parcel);
      if (key) { state.speechBubble = `The papers of my ${lineWhat(key)}! It stands on the pad outside, in its crate.`; renderAllUI(); }
    };
}
// Its papers cannot be taken yet: something else stands on the pad, or another heavy one is on its way in
function linePapersWait(m) {
      const key = lineRecord() && LINE_ORDER.find(k => lineStep(k) === 'asked' && lineRecord()[k].mail === m.id);
      return Boolean(key && (HVY[key] ? typeof hvyKey === 'function' && hvyKey() : state.poCrate));
    }
function lineCratePut(key) {
      if (state.poCrate) return false;
      state.poCrate = { what: lineWhat(key).slice(0, 80), at: Date.now(), name: null, line: key, open: 0 };
      delete lineRecord().empty;
      lineAdvance(key, 'post');
      savePersistentBrainState();
      poCrateShow();
      return true;
    }

// Its papers lie at the Post Office and he can take them now (not while something else stands on the pad, or right after a walk there that came to nothing)
function lineMailCome() {
      const m = state.mailbox.find(q => q.kind === 'linecrate'), key = m && lineRecord() && LINE_ORDER.find(k => lineStep(k) === 'asked' && lineRecord()[k].mail === m.id);
      return Boolean(key && (HVY[key] || !state.poCrate) && canTry('mail'));
    }
function lineFree() { return !(lineBusy || forkliftBusy || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.riding || state.isCollectingMail); }
// Something of it is under way: on the pad, on the forks, on the platform or upstairs, or the pallet truck is out
function linePending() {
      const l = lineRecord();
      if (!l) return null;
      const heavy = hvyPending();
      if (heavy) return heavy;
      const key = LINE_ORDER.find(k => LINE_ROLL[k] && ['post', 'lift', 'up'].includes(lineStep(k)));
      return key ? { key } : lineTruckAt().at !== 'park' ? { key: null } : null;
    }
// The whole line stands: a board off it is the next thing he makes there. He left it standing for hours, whatever machine he fell on by chance came first (BUG-537)
function lineFirstBoard(next) {
      const l = lineRecord(), w = state.workshop;
      if (next || l.first || linePending()) return false;
      l.first = Date.now();
      if ((w.log || []).some(q => q.key === 'pcbline' && q.ok) || w.queue.some(q => q.machine === 'pcbline')) return false;
      state.speechBubble = 'All six machines stand on floor 2. Now for the first circuit board!';
      return Boolean(workshopQueueJob('pcbline', {}, { priority: 'high' }));
    }
// He sees to it before whatever else he would do by himself (js/agent.js runAutonomousLifeTick): reads up on it, asks for what it needs, and makes it as soon
// as that is there. Queued alone it never had its turn in 1.9 clock hours: his other plans always came first (BUG-539). false: nothing to do about it now
function lineBoardStep() {
      const w = state.workshop, q = lineRecord() && w.line.first && !lineNext() && (w.queue || []).find(e => e.machine === 'pcbline' && e.status === 'queued' && e.priority === 'high');
      if (!q || (typeof workshopJobRunning !== 'undefined' && workshopJobRunning) || wsMachineTaken('pcbline')) return false;
      if (!machineKnown('pcbline')) return () => netAtOnce(() => researchMachine('pcbline', 'The first circuit board'));
      const miss = missingSupplies(WORKSHOP_MACHINES.pcbline, q.job || {});
      if (miss.length) return miss.every(supplyAwaited) ? false : () => { requestSupplies(WORKSHOP_MACHINES.pcbline, miss, 'The first circuit board'); return 'needs-materials'; };
      return () => workshopOnMyOwn({ key: 'pcbline', job: q.job || {}, queueId: q.id });
    }
function lineTick() {
      const l = lineRecord();
      if (!l) return;
      if (LINE_ORDER.some(k => l[k] && l[k].price !== undefined)) linePaidBack();
      const key = lineNext(), r = key && l[key];
      if (r && r.at === 'asked' && !r.mail && Date.now() >= r.due) {
        const e = state.mailbox.length < MAX_MAILBOX && postMail({ kind: 'linecrate', from: r.from || 'My human', name: `Papers: ${lineWhat(key)}`, note: `${r.note ? r.note + ' ' : ''}${linePapers(key)}` });   // (a full box: at the next look)
        if (e) { r.mail = e.id; savePersistentBrainState(); }
      }
      if (l.empty && Date.now() - l.empty.at > lineHours(LINE_EMPTY_HOURS)) {
        const S = poCratePadSpot();
        if (Math.hypot(state.botPos.x - S.x, state.botPos.z - S.z) > 45) { delete l.empty; poCrateShow(); savePersistentBrainState(); }
      }
      if (!lineFree()) return;
      lineFirstBoard(key);
      if (linePending()) doWhenFree(() => lineBringIn(), { key: 'line-bring-in' });
      else if (key && lineStep(key) === 'want') lineAsk();
    }
if (typeof perfEvery === 'function') perfEvery(5000, lineTick);

// --- The crate on the pad ----------------------------------------------------------------------------------
// Where things stand. The machine's front looks south (+z), the truck comes from the east
// (8 cm clear of its side, the edge of the crate's floor is before the shanks; under a narrow one the tines end at its far side, short of the crate's wall)
function lineForkLoad(key) { const s = smtSize(key), half = { x: s.w / 2, z: s.d / 2 }; return { load: Math.max(FL_SIZE_BACK + 0.13, FL_SIZE.forkTip - 0.02 - s.w) + half.x, half }; }
const FL_SIZE_BACK = FL_SIZE.load - FL_SIZE.loadHalf.x;
const LINE_PAD_LOAD = FL_SIZE.load;
// (its west side always in one line: a path lamp stands at the pad's north-west corner, and he leans the panels there)
const LINE_CRATE_WEST = -0.38, LINE_CRATE_WALL = 0.137;
function lineCrateSpot(key) { const S = poCratePadSpot(); return { x: SITE.poCratePad.x + LINE_CRATE_WEST + smtSize(key).w / 2 + LINE_CRATE_WALL, y: S.y, z: S.z }; }
function lineForkLoadOn(key) {
      const old = { load: FL_SIZE.load, half: { ...FL_SIZE.loadHalf } }, L = lineForkLoad(key);
      FL_SIZE.load = L.load; FL_SIZE.loadHalf = { ...L.half };
      return () => { FL_SIZE.load = old.load; FL_SIZE.loadHalf = old.half; };
    }
// The machine as the forks take it: its own x runs along them, its front to the driver's left
function lineLoad(key) {
      const g = new THREE.Group(), m = smtBareModel(key);
      g.name = 'line-load-' + key; g.scale.setScalar(FORKLIFT_SCALE);
      m.scale.multiplyScalar(1 / FORKLIFT_SCALE); m.rotation.y = Math.PI;
      Object.assign(g.userData, { lineKey: key, flPallet: true, isPallet: true, skid: true, forkUnder: LINE_UNDER / FORKLIFT_SCALE });
      g.add(m);
      return g;
    }
function lineForkLoadBack(key) { const g = lineLoad(key); lineOnForksObj = g; setTimeout(() => { g.position.x = (lineForkLoad(key).load - LINE_PAD_LOAD) / FORKLIFT_SCALE; }, 0); return g; }   // (after a reload, js/cratepad.js poCrateModel)

// The crate with what is off it leaning on its back wall; rt: { key, group, load, base, lid, front, side, obs }
function lineCrateDrop() {
      if (!lineCrateRt) return;
      scene.remove(lineCrateRt.group);
      if (lineCrateRt.load && lineCrateRt.load.parent === scene) scene.remove(lineCrateRt.load);
      worldObstacles = worldObstacles.filter(o => !lineCrateRt.obs.includes(o)); obstacleVersion++;
      lineCrateRt = null;
    }
function lineCrateShow() {
      const c = state.poCrate, l = lineRecord(), key = c ? (c.line || null) : l && l.empty ? l.empty.key : null, want = key ? `${key}:${c ? 'full' : 'empty'}` : null;
      if (lineCrateRt && lineCrateRt.is !== want && !(lineCrateRt.key === key && lineBusy)) lineCrateDrop();
      if (!want) return false;
      if (lineCrateRt) return true;
      const P = lineCrateSpot(key), g = new THREE.Group(), rt = lineCrateRt = { key, is: want, group: g, load: null, parts: {}, ready: false, obs: [] };
      g.name = 'line-crate'; g.position.set(P.x, P.y, P.z);
      scene.add(g);
      if (c) { const q = rt.load = lineLoad(key); q.position.set(P.x, P.y + LINE_CRATE_FLOOR, P.z); q.rotation.y = Math.PI; scene.add(q); }
      const rec = wshGlb('machine-crate'), open = c ? c.open || 0 : 3;
      rt.promise = Promise.resolve(rec.scene || rec.promise).then(sc => {
        const src = sc && sc.getObjectByName('crate_' + key);
        if (!src || lineCrateRt !== rt) return;
        const o = src.clone(true); o.position.set(0, 0, 0); o.scale.setScalar(WSH_U); smtDress(o); g.add(o); g.updateMatrixWorld(true);
        rt.box = new THREE.Box3().setFromObject(o);
        ['base', ...LINE_PANELS].forEach(n => { rt.parts[n] = o.getObjectByName(`${n}_${key}`); });
        LINE_PANELS.forEach(n => { const p = rt.parts[n]; p.userData.high = linePanelHigh(rt, n); scene.attach(p); g.attach(p); });
        LINE_PANELS.slice(0, open).forEach((n, i) => { if (i < linePanelsOff(key)) return; const p = rt.parts[n], at = lineLeanAt(rt, n, i); scene.attach(p); p.position.copy(at.pos); p.quaternion.copy(at.quat); g.attach(p); });
        const b = rt.box, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2 - 0.2;
        rt.obs = [obstacleBox(cx, cz, (b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2 + 0.2, { footprint: true, placeR: -Infinity, poCrate: true })];
        addObstacle(rt.obs);
        rt.ready = true;
      });
      return true;
    }
const LINE_AXES = { lid: { out: [0, 1, 0], up: [0, 0, -1] }, front: { out: [0, 0, 1], up: [0, 1, 0] }, side: { out: [1, 0, 0], up: [0, 1, 0] } };
// A panel turned so that its outside looks along n and its top along u (world)
function linePanelQuat(name, n, u) {
      const A = LINE_AXES[name], m = (a, b) => new THREE.Matrix4().makeBasis(a, b, new THREE.Vector3().crossVectors(a, b));
      const to = m(n.clone().normalize(), u.clone().normalize()), from = m(new THREE.Vector3(...A.out), new THREE.Vector3(...A.up));
      return new THREE.Quaternion().setFromRotationMatrix(to.multiply(from.transpose()));
    }
function linePanelHigh(rt, name) { const b = new THREE.Box3().setFromObject(rt.parts[name]); return name === 'lid' ? b.max.z - b.min.z : b.max.y - b.min.y; }
// Leaning on the crate's back wall, 12 degrees, the i-th before the others; its foot on the ground there
const LINE_LEAN = 0.21;
function lineLeanAt(rt, name, i) {
      const high = rt.parts[name].userData.high, P = lineCrateSpot(rt.key), n = new THREE.Vector3(0, Math.sin(LINE_LEAN), -Math.cos(LINE_LEAN)), u = new THREE.Vector3(0, Math.cos(LINE_LEAN), Math.sin(LINE_LEAN));
      const gap = 0.065 * WSH_U * (i + 1), wall = rt.box.min.z, H = rt.parts.base ? rt.box.max.y - P.y : high, top = Math.min(high * Math.cos(LINE_LEAN), H);
      const footZ = wall - top * Math.tan(LINE_LEAN) - gap, gy = terrainMeshHeightAt(P.x, footZ), y0 = Math.max(Number.isFinite(gy) ? gy : P.y, P.y - 0.2);
      const pos = new THREE.Vector3(P.x, y0, footZ).addScaledVector(u, high / 2 + 0.01);
      return { pos, quat: linePanelQuat(name, n, u), foot: { x: P.x, z: footZ } };
    }

// --- Taking it out of its crate ------------------------------------------------------------------------------
async function lineWalk(x, z, near = 0.8) {
      state.targetPos = { x, z };
      renderAllUI();
      const r = await waitForArrival(60000);
      return r !== false && Math.hypot(state.botPos.x - x, state.botPos.z - z) < near;
    }
async function lineTurn(to) {
      const from = state.botRotY, d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
      await keloTween(Math.abs(d) * 350 + 60, k => { state.botRotY = from + d * k; });
    }
function lineSay(title, line) { state.moodEmoji = '🏭'; state.moodTitle = title.slice(0, 80); if (line) state.speechBubble = line; renderAllUI(); }
// Hands on points of a panel: one for each hand, in its own space
function linePanelHands(p, l, r) {
      const a = new THREE.Vector3(), b = new THREE.Vector3();
      return () => { p.updateWorldMatrix(true, false); return wshPair(p.localToWorld(a.copy(l)), p.localToWorld(b.copy(r))); };
    }
async function lineUncrate(key) {
      const S = poCratePadSpot(), c = state.poCrate, name = lineName(key);
      state.currentLocKey = 'custom'; state.customPlaceName = "the Post Office's crate pad";
      if (Math.hypot(state.botPos.x - S.x, state.botPos.z - S.z) > 14) { lineSay(`Going to the crate with the ${name}`, `The ${name} stands on the Post Office's pad. I'll take it out of its crate.`); await travelTo({ x: S.x + 1, z: S.z + 3.4 }, 'Heading to the crate pad'); }
      lineCrateShow();
      const rt = lineCrateRt;
      if (rt) await rt.promise;
      if (!rt || !rt.ready || lineCrateRt !== rt) return false;
      const b = rt.box, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      const spot = { lid: { x: cx, z: b.max.z + 0.65, r: Math.PI }, front: { x: cx, z: b.max.z + 0.8, r: Math.PI }, side: { x: b.max.x + 0.8, z: cz, r: -Math.PI / 2 } };
      const word = { lid: 'lid', front: 'front', side: 'side' };
      for (let i = Math.max(c.open || 0, linePanelsOff(key)); i < 3; i++) {
        const n = LINE_PANELS[i], p = rt.parts[n], at = spot[n];
        lineSay(`Taking the ${word[n]} off the ${name}'s crate`, i > linePanelsOff(key) ? null : linePanelsOff(key) ? 'Latches first, then the front and the side. The lid stays on.' : 'Latches first, then the lid, the front and the side.');
        if (!(await lineWalk(at.x, at.z))) return false;
        await lineTurn(at.r);
        // the latches, then his hands to where he holds it
        const f = new THREE.Vector3(Math.sin(at.r), 0, Math.cos(at.r)), sd = new THREE.Vector3(f.z, 0, -f.x), hold = rt.parts[n === 'lid' ? 'front' : n], hw = (n === 'side' ? b.max.z - b.min.z : b.max.x - b.min.x) / 2;
        const ly = n === 'lid' ? b.max.y - 0.09 * WSH_U : S.y + 1.0 * WSH_U, lw = Math.min(hw - 0.1, n === 'lid' ? hw - 0.2 : hw, 0.42 * WSH_U), face = hold.getWorldPosition(new THREE.Vector3());
        const L = side => new THREE.Vector3(face.x, ly, face.z).addScaledVector(sd, side * lw);
        let free = wshHands(() => wshPair(L(1), L(-1)));
        await keloTween(1300, () => {});
        free();
        const mk = s => { const o = p.getObjectByName(`mark_${n}_${key}_${s}`); return o.position.clone(); }, ml = mk('l'), mr = mk('r'), hl = ml.clone(), hr = mr.clone();
        free = wshHands(linePanelHands(p, hl, hr));
        try {
          await keloTween(600, () => {});
          // off: up a little, then as he carries it, upright before him. (the lid tips up on the edge he holds)
          const high = p.userData.high, mid = 1.02 * WSH_U, UP = new THREE.Vector3(0, 1, 0), back = f.clone().negate();
          const q0 = p.getWorldQuaternion(new THREE.Quaternion()), p0 = p.getWorldPosition(new THREE.Vector3()), gy = keloGroup.position.y;
          scene.attach(p);
          const q1 = linePanelQuat(n, back, UP), bot = n === 'lid' ? high / 2 + 0.12 * WSH_U : Math.max(high / 2 + 0.12 * WSH_U, mid - 0.2 * WSH_U), p1 = new THREE.Vector3(state.botPos.x, gy + bot, state.botPos.z).addScaledVector(f, LINE_REACH);
          if (n === 'lid') {
            // its near edge in his hands: up on it, then down before him; his hands go up to where he carries it
            const near = ml.clone().add(mr).multiplyScalar(0.5), e0 = p.localToWorld(near.clone()), e1 = near.clone().multiplyScalar(p.scale.x).applyQuaternion(q1).add(p1), v = new THREE.Vector3();
            const e = new THREE.Vector3(), off = new THREE.Vector3(e1.x, e0.y + 0.06, e1.z), m0 = ml.clone(), m1 = mr.clone(), up = -Math.min(high / 2 - 0.15, Math.max(0, mid - bot)) / p.scale.x, c0 = ml.clone().setY(0).setZ(up), c1 = mr.clone().setY(0).setZ(up);
            await keloTween(2200, k => { const u = k * k * (3 - 2 * k); e.lerpVectors(e0, off, u); p.quaternion.slerpQuaternions(q0, q1, u); p.position.copy(e).sub(v.copy(near).multiply(p.scale).applyQuaternion(p.quaternion)); });
            await keloTween(1300, k => { const u = k * k * (3 - 2 * k); e.lerpVectors(off, e1, u); p.position.copy(e).sub(v.copy(near).multiply(p.scale).applyQuaternion(p.quaternion)); hl.lerpVectors(m0, c0, u); hr.lerpVectors(m1, c1, u); });
          } else {
            await keloTween(1500, k => { const u = k * k * (3 - 2 * k); p.position.lerpVectors(p0, p1, u); p.quaternion.slerpQuaternions(q0, q1, u); });
          }
          keloGroup.attach(p);
          c.open = i + 1;
          savePersistentBrainState();
          lineSay(`Leaning the ${word[n]} on the back of the crate`);
          const lean = lineLeanAt(rt, n, i), z = lean.foot.z - LINE_REACH - 0.05;
          // (round by the east, where there is room)
          const ex = b.max.x + 1.5, by = n === 'side' ? [] : [[ex, b.max.z + 0.8]];
          for (const [x, zz] of [...by, [ex, z]]) if (!(await lineWalk(x, zz, 1.5))) break;
          await lineWalk(cx, z, 1.2);
          await lineTurn(0);
          scene.attach(p);
          const a0 = p.position.clone(), b0 = p.quaternion.clone();
          await keloTween(1300, k => { const u = k * k * (3 - 2 * k); p.position.lerpVectors(a0, lean.pos, u); p.quaternion.slerpQuaternions(b0, lean.quat, u); });
        } finally { free(); if (p.parent !== rt.group) { const q = lineLeanAt(rt, n, i); scene.attach(p); p.position.copy(q.pos); p.quaternion.copy(q.quat); rt.group.attach(p); } }
        // (back round to the front for the next one)
        await lineWalk(b.max.x + 1.5, lineLeanAt(rt, n, i).foot.z - LINE_REACH, 1.5);
      }
      return true;
    }

// --- The forklift: off the pad, in at door 1, down on the platform ---------------------------------------------
// The tines a hand's breadth under it, over the pallet truck's forks (85 mm), as they come out from under it on the platform
const LINE_TINE_GAP = 0.03;
function lineTinesAt(v, load) {
      const y = load.getWorldPosition(new THREE.Vector3()).y, t = flLevelTilt(v);
      return { h: flMastForPoint(v, vehicleMeshes[v.id].userData.load, FL_ORIGIN, y + LINE_UNDER - LINE_TINE_GAP, t), t };
    }
async function lineTake(v, load, onTouch) {
      const u = vehicleMeshes[v.id].userData, face = load.getWorldPosition(new THREE.Vector3()).y + flUnder(load, v);
      await flMastTo(v, () => { const t = flLevelTilt(v); return { h: Math.max(0, flMastForPoint(v, u.load, FL_ORIGIN, face, t)), t }; }, 400);
      onTouch();
      u.load.attach(load);
      const h = u.carriage.position.y;
      await flMastTo(v, () => ({ h: h + 0.05, t: flLevelTilt(v) }), 700);
    }
async function lineForkHome(v) { return (await forkliftToCharger(v)) !== false; }
async function lineForkTrip(key) {
      const v = theForklift();
      if (!v || forkliftBusy || forkliftCharge(v) < 15) { if (v && !forkliftBusy) await forkliftToCharger(v, 'The forklift needs charging first'); return false; }
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return false;
      const name = lineName(key), back = lineForkLoadOn(key), C = SITE.poCratePad, S = WORKSHOP_SITE, mesh = vehicleMeshes[v.id];
      forkliftBusy = true;
      const mast = (h, t) => flMastTo(v, () => ({ h, t }), 300);
      try {
        v.plugged = false; forkliftChargerShow(v);
        if (!v.flLine) {
          lineSay(`Forklift: to the ${name} on the crate pad`, 'Out of its crate. Now the forklift, in under its frame from the side.');
          const spot = lineCrateSpot(key), f = flFwd(C.ry), pick = { x: spot.x - f.x * FL_SIZE.load, z: spot.z };
          const line = { x: pick.x - f.x * FL_PAD_LINE_UP, z: pick.z };
          if ((await driveVehicle(v, line, `Driving the forklift round to the ${name}`, { rotY: C.ry, via: { x: C.turn.x, z: C.z }, stayIn: true })) === false) { await forkliftGetOff(v); return false; }
          const rt = lineCrateRt, load = rt && rt.load;
          if (!load) { await forkliftGetOff(v); return false; }
          lineSay(`Forks in under the ${name}, off the crate's floor`);
          const own = [rt.group, load];
          await flMastTo(v, () => ({ h: flEntryH(v, load), t: flLevelTilt(v) }), 300);
          const level = flFollow(v, load);
          try { await forkliftCreepTo(v, { ...pick, ry: C.ry }, 1.1, own); } finally { level(); }
          if (Math.hypot(v.x - pick.x, v.z - pick.z) > 0.15 || Math.abs(Math.atan2(Math.sin(v.rotY - C.ry), Math.cos(v.rotY - C.ry))) > 0.05) { lineSay(`The ${name} waits on the pad`, `I couldn't line the forklift up with the ${name}. I'll try again later.`); await forkliftGetOff(v); return false; }
          lineSay(`Lifting the ${name} off the crate's floor`);
          // (3 cm up and level, not more: the AOI's crate keeps its lid)
          await lineTake(v, load, () => {
            state.poCrate = null; v.flCrate = lineWhat(key); v.flLine = key; v.flCrateBox = true; lineOnForksObj = load;
            rt.load = null; rt.is = `${key}:empty`; lineRecord().empty = { key, at: Date.now() };
            savePersistentBrainState();
          });
          state.ridingSpeed = 0.5;
          lineSay(`Backing out from the pad with the ${name}`);
          await tripReverse(v, { x: Math.min(C.aisle.maxX + 1, C.turn.x), z: v.z }, 1.2, own);
        } else if (state.riding !== v.id) lineSay(`On with the ${name} on the forks`);
        const L = mesh.userData.load.children[mesh.userData.load.children.length - 1];
        if (!L) { await forkliftGetOff(v); return false; }
        await mast(FL_CARRY_H, 0.08);
        // to door 1, in line with where it goes down
        const p0 = lineRollAt(key, lineRollWay(key)[0]).machine, drop = { x: S.x + p0.x, z: S.z + p0.z + FL_SIZE.load, ry: Math.PI / 2 }, lane = { x: drop.x, z: S.z + LINE_LANE };
        const seat = state.riding === v.id;
        if ((await driveVehicle(v, { x: lane.x, z: lane.z + LINE_OUT }, `Carrying the ${name} to the Workshop's door 1`, { rotY: Math.PI / 2, stayIn: true, seated: seat })) === false || !(await forkliftCreepTo(v, { ...lane, ry: Math.PI / 2 }, 1.1, [L]))) { await forkliftGetOff(v); return false; }
        while (Math.abs(workshopTrip.liftY || 0) > 0.01) await keloNextFrame();   // (the platform comes down first)
        lineSay(`In at door 1 with the ${name}, onto the elevator`, 'Slowly. The pallet truck stands ready for it.');
        const truck = lineTruckObj;
        await forkliftCreepTo(v, drop, 0.9, [L, truck]);
        if (Math.hypot(v.x - drop.x, v.z - drop.z) > 0.12) { await forkliftGetOff(v); return false; }
        lineSay(`Setting the ${name} down over the pallet truck's forks`);
        const y = wsGroup.position.y + WS_F1;
        await flMastTo(v, () => { const t = flLevelTilt(v); return { h: flMastForPoint(v, L, FL_ORIGIN, y + 0.05, t), t }; }, 500);
        await flMastTo(v, () => { const t = flLevelTilt(v); return { h: flMastForPoint(v, L, FL_ORIGIN, y, t), t, level: true }; }, 900);
        // (it stands: from now on the one on the platform is this one)
        v.flCrate = null; v.flLine = null; v.flCrateBox = false; lineOnForksObj = null;
        lineAdvance(key, 'lift');
        scene.attach(L); L.position.y += y - L.getWorldPosition(new THREE.Vector3()).y; L.rotation.set(0, Math.PI / 2, 0); L.updateMatrixWorld(true);
        lineStandUse(key, L);
        await flMastTo(v, () => lineTinesAt(v, L), 300);
        let on = true;
        (async () => { while (on) { const g = lineTinesAt(v, L); forkliftMast(v, g.h, g.t); await keloNextFrame(); } })();
        lineSay('Backing out of door 1, the forks empty');
        state.ridingSpeed = 0.5;
        try { await tripReverse(v, lane, 1.1, [L, truck]); } finally { on = false; }
        v.charge = Math.max(0, forkliftCharge(v) - 12);
        await mast(FL_EMPTY_H, 0.03);
        back();
        await lineForkHome(v);
        savePersistentBrainState();
        return true;
      } finally { back(); state.ridingSpeed = 1; forkliftBusy = false; }
    }

// --- All of it, from where it has got to --------------------------------------------------------------------------
async function lineBringIn() {
      if (!lineFree() || !linePending()) return false;
      lineBusy = true; state.isPracticing = true;
      try {
        for (let n = 0; n < 6; n++) {
          const J = linePending();
          if (!J) return true;
          const key = J.key, at = key && lineStep(key), T = lineTruckAt();
          let ok;
          if (J.heavy) ok = await hvyBringIn(key);
          else if (!key || ((T.at === 'home' || T.at === 'back') && at !== 'up')) ok = await lineTruckHome();
          else if (at === 'post' && !theForklift().flLine && !(state.poCrate && state.poCrate.line === key)) ok = lineCratePut(key);
          else if (at === 'post' && state.poCrate && (state.poCrate.open || 0) < 3) ok = await lineUncrate(key);
          else if (at === 'post' && T.at !== 'lift') ok = await lineTruckDown(key);
          else if (at === 'post') ok = await lineForkTrip(key);
          else ok = await lineTakeUp(key);
          if (!ok) return false;
        }
        return true;
      } finally {
        lineBusy = false; state.isPracticing = false;
        if (typeof lineCrateShow === 'function') poCrateShow();
        renderAllUI();
      }
    }
