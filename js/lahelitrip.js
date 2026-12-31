// Kelo-bot-1 — js/lahelitrip.js
// He goes for a flight in the penthouse's helicopter (js/laheli.js, its tours js/lahelitour.js): over the pad to the door that swings up, up
// the three treads, into his chair, the belt on; the door shuts, the rotor turns up, and it flies a round over LA by itself while he looks
// out, leans back and has a drink from the marble table. He stays belted until the rotor stands. Nobody sits in the cockpit.

const LA_HELI_TIMES = { straps: 2600, door: 3400, start: 11000, stop: 12000, belt: 1300 };
const laHeliRide = { on: false, look: 0, back: 0, sip: null, glass: 0, hands: null, nod: 0, tour: null, asked: null, turned: false };
const _lhV = new THREE.Vector3(), _lhW = new THREE.Vector3(), _lhQ = new THREE.Quaternion(), _lhE = new THREE.Euler(0, 0, 0, 'YZX'), _lhM = new THREE.Vector3(), _lhL = new THREE.Vector3(), _lhR = new THREE.Vector3();

// A place of the machine (its own metres) in the world, as it stands now
function laHeliWorld(H, x, y, z, out = _lhV) { return out.set(laM(x), laM(y), laM(z)).applyEuler(_lhE.set(H.at.roll, H.at.yaw, H.at.pitch, 'YZX')).add(_lhW.set(H.at.x + LA_ORIGIN.x, H.at.y, H.at.z)); }
function laHeliLocal(H, q) { const p = laHeliWorld(H, q[0], q[1], q[2]); return { x: p.x - LA_ORIGIN.x, y: p.y, z: p.z }; }
const laHeliFacing = H => H.at.yaw + Math.PI / 2;
// His place is his chair's, in the very frame that moves it (as in the train, js/latrip.js laSeatFollow)
function laHeliSeat(H) {
      const S = LA_HELI.seat, p = laHeliWorld(H, S.x, LA_HELI.floor + S.y, S.z);
      indoorTrip.pos.x = p.x; indoorTrip.pos.y = p.y - (KELO_LEG_Y - KELO_THIGH_R); indoorTrip.pos.z = p.z; indoorTrip.rotY = laHeliFacing(H);
    }
// He leans with the machine, about his seat, and back with his chair (js/animations.js, before his hands and feet are put where they belong)
function laHeliBody() {
      const R = laHeliRide, H = laWorld && laWorld.heli;
      if (!R.on || !H) { if (R.turned) { R.turned = false; keloGroup.rotation.order = 'XYZ'; } return; }
      R.turned = true;
      const S = LA_HELI.seat, p = laHeliWorld(H, S.x, LA_HELI.floor + S.y, S.z, _lhM);
      // (heading first, then nose and side: his heading stays a number the views can read)
      keloGroup.rotation.set(-H.at.pitch, laHeliFacing(H), H.at.roll, 'YXZ'); _lhQ.copy(keloGroup.quaternion);
      keloGroup.position.copy(p).add(_lhV.set(0, -(KELO_LEG_Y - KELO_THIGH_R), 0).applyQuaternion(_lhQ));
      if (R.back) keloBody.rotation.x -= R.back;
      if (R.look) keloHead.rotation.y += R.look;
      if (R.nod) keloHead.rotation.x += R.nod;
      keloGroup.updateMatrixWorld(true);
    }
// The glass he holds stands upright in his hand, wherever that is now (after his arms are posed)
function laHeliGlass() {
      const R = laHeliRide, H = laWorld && laWorld.heli;
      if (!H || !R.glass) return;
      const f = H.C.flute, home = H.fluteHome, k = laHeliEase(R.glass);
      keloLeftHand.updateWorldMatrix(true, false); keloLeftHand.localToWorld(_lhV.set(0, -KELO_PALM, 0)); f.parent.worldToLocal(_lhV); _lhV.y -= 0.075;
      f.position.lerpVectors(home, _lhV, k); f.rotation.z = 0.75 * (R.tip || 0);
    }

// --- The view: from beside the door while he gets in, then the whole machine from behind; the player may turn it, it comes back ------------------
const LA_HELI_VIEW = { board: { side: 1.18, pitch: 0.2, dist: 17, up: 2.6, ahead: 0.8 }, fly: { side: 0.16, pitch: 0.24, dist: 33, up: 3.4, ahead: -1.6 } };
function laHeliCamFrame(dt) {
      const H = laTrip.heli, C = H.cam || (H.cam = { k: 0, yaw: H.at.yaw, turn: 0, tip: 0, zoom: 1, seen: null, p: null, t: null, in: 0 }), A = LA_HELI_VIEW.board, B = LA_HELI_VIEW.fly;
      C.k = Math.max(0, Math.min(1, C.k + (H.view === 'fly' ? dt : -dt) / 5)); C.in = Math.min(1, C.in + dt / 2.2);
      const k = laHeliSmooth(C.k), m = f => A[f] + (B[f] - A[f]) * k, goal = exploreCam.goal, drag = goal && exploreCam.drag && exploreCam.drag.moved, held = goal && (drag || Date.now() - fcamState.lastUserOrbitAt < 3000);
      const d = Math.atan2(Math.sin(H.at.yaw - C.yaw), Math.cos(H.at.yaw - C.yaw)); C.yaw += d * (1 - Math.exp(-1.6 * dt));
      if (held && C.seen) { C.turn += goal.yaw - C.seen.yaw; C.tip = Math.max(-0.5, Math.min(0.9, C.tip + goal.pitch - C.seen.pitch)); C.zoom = Math.max(0.6, Math.min(2, C.zoom * goal.dist / C.seen.dist)); }
      else if (!held) { C.turn = Math.atan2(Math.sin(C.turn), Math.cos(C.turn)) * Math.exp(-1.5 * dt); C.tip *= Math.exp(-1.5 * dt); }
      if (goal) { C.seen = C.seen || {}; C.seen.yaw = goal.yaw; C.seen.pitch = goal.pitch; C.seen.dist = goal.dist; }
      const y = C.yaw, a = y + Math.PI - m('side') + C.turn, p = Math.max(-0.3, m('pitch') + C.tip), r = laM(m('dist') / LA_U) * C.zoom;   // (behind it is -x of its own; a little round to its left, where his window is)
      const T = laCamTmp.t.set(H.at.x + LA_ORIGIN.x + Math.cos(y) * m('ahead'), H.at.y + m('up'), H.at.z - Math.sin(y) * m('ahead')), P = laCamTmp.p.set(T.x + Math.cos(a) * Math.cos(p) * r, T.y + Math.sin(p) * r, T.z - Math.sin(a) * Math.cos(p) * r);
      // (from where the follow view stood by him, softly)
      if (!C.p) { C.p = camera.position.clone(); C.t = controls.target.clone(); if (C.p.distanceTo(T) > 60) C.in = 1; }
      const e = laHeliSmooth(C.in); if (e < 1) { P.lerpVectors(C.p, P, e); T.lerpVectors(C.t, T, e); }
      camera.position.copy(P); controls.target.copy(T);
      return true;
    }

// --- The flight ------------------------------------------------------------------------------------------------------------------------------------
async function laHeliTween(H, what, to, ms) { const from = H[what]; await laTween(ms * LA_TIME_SCALE, k => { H[what] = from + (to - from) * k; laHeliPose(H); }); }
function laHeliParked(H) {
      Object.assign(H.at, H.home, { pitch: 0, roll: 0 }); Object.assign(H, { door: 0, gear: 1, rpm: 0, lean: 0, belted: false, tied: 1, flying: false, aboard: false, view: 'board', cam: null });
      Object.assign(laHeliRide, { on: false, look: 0, back: 0, nod: 0, glass: 0, tip: 0, tour: null }); if (H.fluteHome) { H.C.flute.position.copy(H.fluteHome); H.C.flute.rotation.z = 0; } laHeliBook(H, 0, 0);
      laHeliPose(H);
    }
// Both hands to a point of the cabin (metres), or one of them; and down again
function laHeliHands(H, l, r) { const w = (q, o) => (q ? laHeliWorld(H, q[0], q[1], q[2], o) : null); const fn = () => ({ l: w(typeof l === 'function' ? l() : l, _lhL), r: w(typeof r === 'function' ? r() : r, _lhR) }); laHeliRide.hands = fn; setKeloReach(fn); keloReach.walk = true; }   // (walk: eased in his own frame, js/kelo-ik.js; in the world's his hands were left behind the machine)
function laHeliHandsOff() { if (laHeliRide.hands) { clearKeloReach(laHeliRide.hands); laHeliRide.hands = null; keloReach.walk = false; } }
async function laHeliBelt(H, on) {
      const S = LA_HELI.seat, y = LA_HELI.floor + S.y; state.moodTitle = on ? 'Putting his belt on' : 'Undoing his belt';
      let k = on ? 0 : 1; laHeliHands(H, () => [S.x + 0.10 + 0.07 * k, y + 0.03 + 0.17 * k, S.z - 0.2 + 0.16 * k], () => [S.x + 0.10 + 0.07 * k, y + 0.03 + 0.17 * k, S.z + 0.2 - 0.16 * k]);
      try { await laWait(500); await laTween(LA_HELI_TIMES.belt * LA_TIME_SCALE, q => { k = laHeliEase(on ? q : 1 - q); }); H.belted = on; laHeliPose(H); await laWait(350); } finally { laHeliHandsOff(); }
    }
// What he does up there, until it comes in to land: out of the window, back in his chair, the drink, and out again
async function laHeliCabinLife(H, Q, clock) {
      const R = laHeliRide, tour = LA_HELI_TOURS[Q.name], turn = (to, ms = 1100) => { const a = R.look; return laTween(ms * LA_TIME_SCALE, k => { R.look = a + (to - a) * laHeliEase(k); }); }, left = () => Q.T - clock.t, until = async s => { while (clock.t < s && !laTrip.abort) await laWait(200); };
      state.speechBubble = 'Up we go, and nobody has to steer.';
      await until(Q.T0); await turn(0.62); state.moodTitle = 'Looking out of his helicopter'; await until(Q.T0 + 9); state.speechBubble = tour.say;
      await until(Q.T * 0.3); await turn(0);
      if (left() > 34) {
        state.moodTitle = 'Leaning back in his helicopter'; const a = H.lean; await laTween(1500 * LA_TIME_SCALE, k => { H.lean = a + 0.2 * laHeliEase(k); R.back = H.lean * 0.9; });
        await until(Math.min(Q.T * 0.45, clock.t + 9));
        await laTween(1200 * LA_TIME_SCALE, k => { H.lean = 0.2 * (1 - laHeliEase(k)); R.back = H.lean * 0.9; });
        if (left() > 72) await laHeliRead(H, () => left() > 58);
        if (left() > 24) await laHeliDrink(H, () => left() > 26);
      }
      await turn(0.62); state.moodTitle = 'Flying home over LA';
      await until(Q.T1 - 5); await turn(0); state.moodTitle = 'Coming in to land on his own roof'; state.speechBubble = 'And there is my pad again.';
    }
// His book: shut on the ledge at his left (k 0), open before him (k 1, open 1). It leads and his hands follow it, so they never part
function laHeliBook(H, k, open, leaf = 0) {
      const b = H.C.book; if (!b) return; const h = H.bookHome || (H.bookHome = b.position.clone()), S = LA_HELI.seat;
      b.position.set(h.x + (S.x + 0.34 - h.x) * k, h.y + (LA_HELI.floor + 0.79 - h.y) * k + 0.24 * Math.sin(Math.PI * k), h.z + (S.z - h.z) * k); b.rotation.z = 0.8 * k;
      H.C.book_cover.rotation.x = -Math.PI * 0.95 * open; H.C.book_leaf.rotation.x = -Math.PI * 0.95 * leaf;
    }
async function laHeliRead(H, more) {
      const R = laHeliRide, C = H.C, S = LA_HELI.seat; if (!C.book) return;
      const at = (n, p) => { const v = new THREE.Vector3(...p); C.book.updateMatrix(); if (n !== C.book) { n.updateMatrix(); v.applyMatrix4(n.matrix); } v.applyMatrix4(C.book.matrix); return [v.x, v.y, v.z]; }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
      const back = () => at(C.book, [0.01, 0.012, -0.03]), lid = () => at(C.book_cover, [-0.03, 0.02, 0.150]), side = () => at(C.book, [-0.03, -0.01, 0.155]), page = () => at(C.book_leaf, [-0.03, 0.012, 0.150]), rest = z => [S.x + 0.2, LA_HELI.floor + 0.62, S.z + z];
      let l = null, r = () => rest(-0.24); laHeliHands(H, () => (l ? l() : null), () => r());
      const go = (which, to, ms) => { const a = (which === 'l' ? l || (() => rest(0.24)) : r)(); let k = 0; const f = () => mix(a, to(), k); if (which === 'l') l = f; else r = f; return laTween(ms * LA_TIME_SCALE, e => { k = laHeliEase(e); }).then(() => { if (which === 'l') l = to; else r = to; }); };
      const nod = (to, ms) => { const a = R.nod; return laTween(ms * LA_TIME_SCALE, e => { R.nod = a + (to - a) * laHeliEase(e); }); };
      try {
        state.moodTitle = 'Taking his book from the ledge'; const a = R.look; await Promise.all([go('r', back, 1000), laTween(900 * LA_TIME_SCALE, e => { R.look = a + (0.7 - a) * laHeliEase(e); })]);
        await Promise.all([laTween(1500 * LA_TIME_SCALE, e => { laHeliBook(H, laHeliEase(e), 0); R.look = 0.7 * (1 - laHeliEase(e)); }), nod(0.32, 1500)]);
        await go('l', side, 700); await go('r', lid, 500); await laTween(900 * LA_TIME_SCALE, e => { laHeliBook(H, 1, laHeliEase(e)); });
        state.moodTitle = 'Reading in his helicopter'; state.speechBubble = 'A chapter up here, and nobody rings.';
        for (let i = 0; i < 4 && (i < 1 || more()) && !laTrip.abort; i++) {
          await laWait(3600); await go('l', page, 350); await laTween(800 * LA_TIME_SCALE, e => { laHeliBook(H, 1, 1, laHeliEase(e)); }); await go('l', side, 450); laHeliBook(H, 1, 1, 0);
        }
        await laWait(1200); await laTween(800 * LA_TIME_SCALE, e => { laHeliBook(H, 1, 1 - laHeliEase(e)); });
        state.moodTitle = 'Putting his book back'; await go('r', back, 500); go('l', () => rest(0.24), 600).then(() => { l = null; });
        await Promise.all([laTween(1500 * LA_TIME_SCALE, e => { laHeliBook(H, 1 - laHeliEase(e), 0); }), nod(0, 1200)]); await go('r', () => rest(-0.24), 700);
      } finally { R.nod = 0; laHeliBook(H, 0, 0); laHeliHandsOff(); }
    }
async function laHeliDrink(H, more) {
      const R = laHeliRide, h = H.fluteHome, at = [h.x, h.y + 0.08, h.z], mouth = () => { const M = keloMouth.getWorldPosition(new THREE.Vector3()); H.cabin.worldToLocal(M); return [M.x + 0.10, M.y - 0.10, M.z + 0.015]; }, lap = [LA_HELI.seat.x + 0.30, LA_HELI.floor + 0.80, LA_HELI.seat.z + 0.20], wine = H.C.flute.children.filter(o => o.material === laHeliMat('wine'));
      let q = [LA_HELI.seat.x + 0.2, LA_HELI.floor + 0.62, LA_HELI.seat.z + 0.24], to = null; const move = (goal, ms) => { const a = q.slice(); return laTween(ms * LA_TIME_SCALE, k => { const e = laHeliEase(k), g = typeof goal === 'function' ? goal() : goal; q = a.map((v, i) => v + (g[i] - v) * e); if (to) to(e); }); };
      state.moodTitle = 'Taking his glass from the table'; laHeliHands(H, () => q, null);   // (keloLeftHand is the one on his own right: js/kelo-ik.js)
      try {
        await move(at, 1100); await laTween(250 * LA_TIME_SCALE, k => { R.glass = k; });
        await move(lap, 1100); state.moodTitle = 'Having a sparkling apple juice in his helicopter'; state.speechBubble = 'Cheers, LA.';
        for (let i = 0; i < 4 && (i < 1 || more()); i++) {
          await laWait(900); to = e => { R.tip = Math.max(0, e - 0.7) / 0.3; }; await move(mouth, 1000); to = null; await laWait(800); wine.forEach(o => { o.scale.y = 1 - 0.13 * (i + 1); o.position.y = 0.106 * 0.13 * (i + 1); });
          to = e => { R.tip = Math.max(0, 1 - e * 3); }; await move(lap, 900); to = null; await laWait(2600);
        }
        state.moodTitle = 'Putting his glass back'; await move(at, 1200); await laTween(250 * LA_TIME_SCALE, k => { R.glass = 1 - k; }); R.glass = 0; H.C.flute.position.copy(h); await move([LA_HELI.seat.x + 0.2, LA_HELI.floor + 0.62, LA_HELI.seat.z + 0.24], 900);
      } finally { R.tip = 0; laHeliHandsOff(); }
    }
// From the pad (he stands by its stair) and back to it. wish: a tour he was asked for
async function laHeliFlight(W, wish = null) {
      const H = W && W.heli, L = laState(), R = laHeliRide;
      if (!H || !laPenthouseOwned() || H.busy) return false;
      const name = laHeliNext(L, wish), tour = LA_HELI_TOURS[name], way = LA_HELI.way, T = LA_HELI_TIMES, inside = way.length - 2; H.busy = true;
      H.fluteHome = H.fluteHome || H.C.flute.position.clone(); H.C.flute.traverse(o => { if (o.isMesh) { o.scale.y = 1; o.position.y = 0; } });
      try {
        state.moodEmoji = '🚁'; state.moodTitle = 'Walking over to his helicopter'; state.speechBubble = `A round over ${tour.name}, please!`;
        H.view = 'board'; H.cam = null; laTrip.heli = H; R.tour = name;
        const open = laHeliTween(H, 'door', 1, T.door), loose = laHeliTween(H, 'tied', 0, T.straps);
        await laWalkLocal([laHeliLocal(H, way[0])], 1.7); await Promise.all([open, loose]);
        indoorTrip.into = H.g; H.aboard = true; state.moodTitle = 'Getting into his helicopter';
        await laWalkLocal(way.slice(1, inside + 1).map(q => laHeliLocal(H, q)), 1.25); await laWalkLocal([laHeliLocal(H, way[inside + 1])], 1.2);
        laFace(laHeliFacing(H)); await laWait(500);
        const S = LA_HELI.seat, p = laHeliWorld(H, S.x, LA_HELI.floor + S.y, S.z); await laTakeSeat({ x: p.x, y: p.y - (KELO_LEG_Y - KELO_THIGH_R), z: p.z });
        R.on = true; laHeliSeat(H); await laHeliBelt(H, true);
        state.moodTitle = 'Belted in, in his helicopter'; await laHeliTween(H, 'door', 0, T.door);
        H.view = 'fly'; H.moved = true; await laHeliTween(H, 'rpm', 1, T.start);
        // it flies itself: where it is comes from the clock of this ride, and he with it in the same frame
        const Q = laHeliPlan(name, H.home), clock = { t: 0 }; H.flying = true;
        const life = laHeliCabinLife(H, Q, clock); life.catch(() => {});
        await tripRide(Q.T * 1000 * LA_TIME_SCALE, (e, t) => { clock.t = t * Q.T; laHeliAt(Q, clock.t, H.at); H.gear = H.at.gear; laHeliPose(H); laHeliSeat(H); });
        if (laTrip.abort) throw new Error('aborted');
        H.flying = false; Object.assign(H.at, H.home, { pitch: 0, roll: 0 }); H.gear = 1; laHeliSeat(H); await life;
        L.heliSeen = [...(Array.isArray(L.heliSeen) ? L.heliSeen : []).filter(k => k !== name), name].slice(-(Object.keys(LA_HELI_TOURS).length - 1)); L.heliAt = Date.now(); L.heliFlights = (L.heliFlights || 0) + 1;
        // (he waits for the rotor to stand, belted)
        state.moodTitle = 'Waiting for the rotor to stop'; H.view = 'board'; await laHeliTween(H, 'rpm', 0, T.stop);
        await laHeliBelt(H, false); state.moodTitle = 'Getting out of his helicopter'; await laHeliTween(H, 'door', 1, T.door);
        const f = laHeliLocal(H, way[inside + 1]); R.on = false; await laLeaveSeat({ x: f.x + LA_ORIGIN.x, y: f.y, z: f.z });
        await laWalkLocal(way.slice(0, inside + 1).reverse().map(q => laHeliLocal(H, q)), 1.2);
        indoorTrip.into = null; H.aboard = false; state.speechBubble = 'The best seat in LA.';
        const shut = laHeliTween(H, 'door', 0, T.door), tie = laHeliTween(H, 'tied', 1, T.straps); await laWalkLocal([laHeliLocal(H, [way[0][0], 0, way[0][2] - 2.4])], 1.6); await Promise.all([shut, tie]);
        state.happiness = Math.min(100, (state.happiness || 0) + 9); state.calmLevel = Math.min(100, (state.calmLevel || 0) + 8);
        if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({ time: 'In LA', location: 'over Los Angeles', mood: '🚁 In his helicopter', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, my helicopter took me for a round over ${tour.name}, all by itself. I sat in the cabin with a drink and looked out, and it set me down on my own roof again.` });
        return true;
      } finally {
        laHeliHandsOff(); H.busy = false; indoorTrip.pose = null; indoorTrip.into = null; laTrip.heli = null; laHeliParked(H);
      }
    }

// --- His own wish, and asked for in the chat ------------------------------------------------------------------------------------------------------------
// ph.padWay(): the way from before the penthouse's lift up to the pad's edge, points with their heights (js/lapenthouserooms.js); without it he
// cannot get up there, and does not want to
function laHeliCan(W) { return Boolean(W && W.heli && W.penthouse && !W.heli.busy && laPenthouseOwned() && typeof W.penthouse.padWay === 'function'); }
// (no flying in the rain, nor in the small hours)
function laHeliWeather() { const h = typeof worldNow === 'function' ? worldNow().hour : 12; return h >= 1 && h < 6 ? 'night' : typeof rainShown !== 'undefined' && rainShown > 0.12 ? 'rain' : null; }
function laHeliWeight(W) { if (!laHeliCan(W) || laHeliWeather()) return 0; if (laHeliRide.asked) return 20; return state.health < 35 ? 0 : (laState().heliFlights || 0) < 1 ? 2.2 : 0.7; }
async function laVisitHelicopter(W) {
      const ph = W && W.penthouse, wish = laHeliRide.asked; laHeliRide.asked = null;
      if (!laHeliCan(W) || !(await laGoTo('penthouse', W))) return false;
      const L = ph.lift;
      try {
        state.moodEmoji = '🚁'; state.moodTitle = 'Going up to his helicopter'; state.speechBubble = 'Up to the roof, my helicopter is waiting.';
        await laPenthouseUp(ph);
        const way = ph.padWay(), end = way[way.length - 1]; state.moodTitle = 'Climbing up to his helipad'; laShowRoomOf(ph, true);
        await laWalkLocal(way, 1.3); if (laTrip.room) laShowRoomOf(ph, false);
        const why = laHeliWeather(), flown = why ? false : await laHeliFlight(W, wish && LA_HELI_TOURS[wish] ? wish : null);
        if (why) { state.speechBubble = why === 'rain' ? 'It started to rain. Another time.' : 'Too late to fly now.'; await laWait(2500); }
        state.moodTitle = 'Going down from his helipad'; await laWalkLocal([end, ...way.slice(0, -1).reverse()], 1.3);
        await laPenthouseDown(ph);
        return flown;
      } finally { indoorTrip.pose = null; L.lamp.intensity = 0; if (laTrip.room) laShowRoomOf(laTrip.room, false); }
    }
LA_BUILDERS.push(function laHeliWish() { laAddActivity('downtown:helicopter', 'penthouse', laHeliWeight, laVisitHelicopter); });
// "Fly over the beach in your helicopter": in LA only (at home it is the other helicopter: null, js/conversation.js goes on)
function laHeliTourIn(text) { const s = String(text || '').toLowerCase(); return /\b(beach|pier|ocean|sea|coast)\b/.test(s) ? 'beach' : /\b(hills?|sign|hollywood)\b/.test(s) ? 'hills' : /\b(studios?|stages?|film)\b/.test(s) ? 'studio' : /\b(downtown|towers?|city|plaza)\b/.test(s) ? 'downtown' : null; }
function laHeliAsk(text) {
      const W = laWorld, where = laErrandWhere('penthouse'), no = reply => ({ reply, run: () => false });
      if (where === 'away') return null;
      if (!laPenthouseOwned()) return no("The helicopter comes with the penthouse, and that isn't mine yet.");
      if (laTrip.heli) return no(`I'm in it right now, over ${LA_HELI_TOURS[laHeliRide.tour || 'downtown'].name}!`);
      if (where === 'leaving') return no("I'm on my way back to the station for the train home. Next time I'm in LA!");
      if (where === 'arrival') return no("I'm still coming in on the train. Ask me again when I'm out in LA.");
      if (!laHeliCan(W)) return no("I can't get up to my helipad right now.");
      const why = laHeliWeather(); if (why) return no(why === 'rain' ? "Not in the rain. I'll fly when it's dry again." : "It's the middle of the night. Ask me again in the morning.");
      const tour = laHeliTourIn(text), over = tour ? ` over ${LA_HELI_TOURS[tour].name}` : '';
      return { reply: where === 'after' ? `${laDoingNow()} Right after, I'll take my helicopter up${over}.` : `Good idea! I'll take my helicopter up${over}.`, run: () => { laHeliRide.asked = tour || 'any'; return laErrand('penthouse', false, false, null, 'downtown:helicopter'); } };
    }
