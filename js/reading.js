// Kelo-bot-1 — js/reading.js
// Loaded after chores.js. He reads a book at home (Jeremiah, 2026-12-21: "All of them"): takes it off his
// bookshelf, sits down on the couch, opens it, turns the pages with his right hand, shuts it, gets up and puts
// it back. The book is a real-size Blender model (tools/blender/buildings/chore_handtools.py; CC0).
// The seat is one small branch in js/scene.js (readingSeat); the seated pose is the `read` act in js/kelo-clips.js.
//
// state.chores.reading: { book: index in READ_BOOKS, page, finished, at } — he goes on where he stopped. `at` is
// where the book lies if he had to put it down on his way ({ x, z }, null = on its shelf); he picks it up there.

const READ_BOOKS = ['a book of lake stories', 'a book about mountain birds', 'a book of old machines', 'a book about the stars'];
const READ_PAGES = 200;                     // in each of them
const READ_TURNS = 10;                      // leaves he turns in one sitting
const READ_LEAF_MS = 10500;                 // over one leaf: ten of them are about 4 game minutes
// House-local (js/house.js): the gap in the third shelf where his book stands, the couch's right-hand seat
const READ_SHELF = { x: 0.28, y: 1.325, z: -2.48, stand: { x: 0.56, z: -1.91 } };
// (he stands with one shoulder in front of the book: his arm is 0.68 long)
const READ_COUCH = { x: 2.54, z: 1.06, h: 0.67, stand: { x: 2.54, z: 1.95 } };
const READ_ROUND = [{ x: -0.35, z: 0.2 }, { x: 0.3, z: 1.95 }];   // round the side table, between the couch and the bed
const READ_HALF_H = 0.112 * CHORE_U;        // half the height of its boards

const readBook = { g: null, parts: null, mode: 'shelf', open: 0, openTo: 0, turn: 0, k: 1, t0: 0, ms: 0, lastT: 0, fromP: new THREE.Vector3(), fromQ: new THREE.Quaternion() };
const readP = new THREE.Vector3(), readQ = new THREE.Quaternion(), readQ2 = new THREE.Quaternion(), readE = new THREE.Euler();
const readHands = { l: new THREE.Vector3(), r: new THREE.Vector3() };

// Where he sits, or null (js/scene.js asks every frame)
function readingSeat() { return readingSeat.at || null; }

function readingState() {
      const C = choreState();
      const R = C.reading && typeof C.reading === 'object' && !Array.isArray(C.reading) ? C.reading : (C.reading = {});
      R.book = Number.isInteger(R.book) && R.book >= 0 ? R.book % READ_BOOKS.length : 0;
      R.page = Number.isFinite(R.page) && R.page > 0 && R.page < READ_PAGES ? Math.floor(R.page) : 1;
      R.finished = Number.isFinite(R.finished) && R.finished > 0 ? Math.floor(R.finished) : 0;
      if (!R.at || !Number.isFinite(R.at.x) || !Number.isFinite(R.at.z)) R.at = null;
      return R;
    }

// The book's place and turn for a mode. Its own axes: x to the reader's right, y up the page, z toward the reader.
function readBookPose(mode, P, Q) {
      if (mode === 'shelf') {
        P.set(HOUSE.x + READ_SHELF.x, HOUSE.floorY + READ_SHELF.y + READ_HALF_H, HOUSE.z + READ_SHELF.z);
        return Q.setFromEuler(readE.set(0, Math.PI, 0));
      }
      const D = mode === 'down' && readingState().at;
      if (D) {                                // lying shut on its back on the ground or the floor
        P.set(D.x, choreFloor(D.x, D.z) + 0.0135 * CHORE_U, D.z);
        return Q.setFromEuler(readE.set(Math.PI / 2, 0, 0)).multiply(readQ2.setFromEuler(readE.set(0, Math.PI / 2, 0)));
      }
      const y = keloGroup.rotation.y, k = keloGroup.scale.x || 1, sit = mode === 'read';
      // carried shut in front of his chest, or held open over his lap, tipped back 40 degrees
      const side = sit ? 0 : 0.11, up = (sit ? KELO_SHOULDER.y - 0.38 : KELO_SHOULDER.y - 0.50) * k, out = (sit ? 0.45 : 0.46) * k;
      P.set(keloGroup.position.x + Math.cos(y) * side + Math.sin(y) * out, keloGroup.position.y + up, keloGroup.position.z - Math.sin(y) * side + Math.cos(y) * out);
      readQ2.setFromEuler(readE.set(sit ? 0.7 : 0.15, 0, 0));
      Q.setFromEuler(readE.set(0, y, 0)).multiply(readQ2);
      return Q.multiply(readQ2.setFromEuler(readE.set(0, sit ? -Math.PI : -Math.PI / 2, 0)));
    }
function readBookFrame() {
      const B = readBook, now = performance.now(), dt = Math.min(0.1, (now - (B.lastT || now)) / 1000);
      B.lastT = now;
      if (!B.g || ((B.mode === 'shelf' || B.mode === 'down') && B.k >= 1)) return;
      readBookPose(B.mode, readP, readQ);
      if (B.k < 1) {
        B.k = Math.min(1, (now - B.t0) / B.ms);
        const e = B.k * B.k * (3 - 2 * B.k);
        readP.lerpVectors(B.fromP, readP.clone(), e);
        readQ2.copy(B.fromQ).slerp(readQ, e);
        readQ.copy(readQ2);
      }
      B.g.position.copy(readP);
      B.g.quaternion.copy(readQ);
      B.open += Math.max(-dt / 0.9, Math.min(dt / 0.9, B.openTo - B.open));
      readBookShape();
    }
// How far open it is: the two halves on their hinge (never quite flat in his hands), the spine behind them
function readBookShape() {
      const B = readBook, H = B.parts;
      if (!H) return;
      const a = Math.PI / 2 + (0.16 - Math.PI / 2) * B.open;
      H.half_l.rotation.y = a;
      H.half_r.rotation.y = -a;
      H.spine.position.z = -0.0015 - 0.0135 * B.open;
      H.leaf.visible = B.open > 0.02;
      H.leaf.rotation.y = -a + (2 * a - Math.PI) * B.turn;
    }
function readBookTo(mode, ms = 1100) {
      const B = readBook;
      B.fromP.copy(B.g.position); B.fromQ.copy(B.g.quaternion);
      B.mode = mode; B.t0 = performance.now(); B.ms = ms; B.k = 0;
      return new Promise(r => { const iv = setInterval(() => { if (B.k >= 1) { clearInterval(iv); r(); } }, 40); });
    }
// Both hands on it: at the spine and the fore-edge when shut, at the lower corners when open; his right hand
// takes the leaf by its edge and goes over with it. (The arm named "left" hangs at his -x side, js/kelo-body.js,
// which is the reader's right: `l` below is the hand on the right-hand page.)
function readBookHands() {
      const B = readBook, H = B.parts;
      B.g.updateMatrixWorld(true);
      const spine = (v, y) => B.g.localToWorld(v.set(0, y, -0.004));
      // (off the shelf by its spine in one hand; the other takes the fore-edge half way)
      if (B.mode === 'shelf' || (B.k < 0.5 && B.mode === 'carry' && !readingSeat())) return { l: null, r: spine(readHands.r, -0.03) };
      if (B.open < 0.5) {
        spine(readHands.r, -0.03);
        B.g.localToWorld(readHands.l.set(0, -0.03, 0.146));
        return readHands;
      }
      H.half_l.localToWorld(readHands.r.set(-0.140, -0.06, -0.012));
      if (B.turn > 0.001 && B.turn < 0.62) H.leaf.localToWorld(readHands.l.set(0.136, -0.05, 0.004));
      else H.half_r.localToWorld(readHands.l.set(0.140, -0.06, -0.012));
      return readHands;
    }
async function readTurnLeaf() {
      const B = readBook, t0 = performance.now(), ms = 1500;
      for (let k = 0; k < 1;) {
        k = Math.min(1, (performance.now() - t0) / ms);
        B.turn = k * k * (3 - 2 * k);
        await sleep(16);
      }
      B.turn = 0;          // (the same type on both sides: see chore_handtools.py)
    }

// Read for a while. Returns { ok, reason }: ok only when he really sat and read, and the book is back on its shelf.
async function readABook(originLabel = 'Reading at Home', opts = {}) {
      if (choreRunning || !keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return { ok: false, reason: 'busy' };
      const B = readBook, L = p => [HOUSE.x + p.x, HOUSE.z + p.z];
      if (!B.parts) { choreSay('I can\'t get at my book right now.'); return { ok: false, reason: 'not ready' }; }
      const R = readingState(), title = READ_BOOKS[R.book], from = R.page;
      let turned = 0, taken = false, called = false, finished = false;
      const focus = () => B.g.position;
      choreRunning = 'read';
      state.isBusy = true;
      state.currentLocKey = 'custom';
      state.customPlaceName = 'his living room';
      state.microPose = 'normal';
      try {
        choreSay(from > 1 ? `I want to know how it goes on. Back to ${title}, page ${from}.` : `Time to start on ${title}.`, 'Off to read a book', '📖');
        if (R.at) {
          const a = Math.atan2(R.at.x - state.botPos.x, R.at.z - state.botPos.z);
          if (!(await choreStand(R.at.x - Math.sin(a) * 0.6, R.at.z - Math.cos(a) * 0.6, a, 0.2))) return { ok: false, reason: 'cannot reach the book' };
          keloDoing('inspect');
          await sleep(900);
        } else if (!(await choreStand(...L(READ_SHELF.stand), Math.PI, 0.08))) return { ok: false, reason: 'cannot reach the bookshelf' };
        choreReach(readBookHands);
        await sleep(800);
        taken = true;
        await readBookTo('carry');
        if (R.at) { R.at = null; keloDoing(null); await sleep(800); }
        for (const p of READ_ROUND) if (!(await choreGo(...L(p), 0.35))) return { ok: false, reason: 'way blocked' };
        if (!(await choreStand(...L(READ_COUCH.stand), 0, 0.2))) return { ok: false, reason: 'cannot reach the couch' };
        readingSeat.at = { x: HOUSE.x + READ_COUCH.x, y: HOUSE.floorY + READ_COUCH.h - (KELO_LEG_Y - KELO_THIGH_R), z: HOUSE.z + READ_COUCH.z, rotY: 0 };
        await sleep(1500);
        await readBookTo('read', 900);
        B.openTo = 1;
        setKeloFocus(focus, 30 * 60000);
        const at = { x: state.botPos.x, z: state.botPos.z };
        choreSay(`Reading ${title}, page ${R.page}.`, 'Reading on the couch', '📖');
        await sleep(1500);
        while (turned < (opts.turns || READ_TURNS)) {
          const end = Date.now() + READ_LEAF_MS * (0.85 + Math.random() * 0.3);
          while (Date.now() < end && !called) {
            await sleep(150);
            called = !state.isBusy || Boolean(state.targetPos) && Math.hypot(state.targetPos.x - at.x, state.targetPos.z - at.z) > 0.4;
          }
          if (called) break;
          await readTurnLeaf();
          turned++;
          R.page += 2;
          if (R.page >= READ_PAGES) { finished = true; break; }
        }
        clearKeloFocus(focus);
        B.openTo = 0;
        state.targetPos = at;
        await sleep(1100);
        await readBookTo('carry', 700);
        readingSeat.at = null;
        await sleep(1500);
        if (!(await readPutBack())) return { ok: false, reason: 'could not put the book back' };
        taken = false;
        if (!turned) return { ok: false, reason: 'called away' };
        const C = choreState();
        C.last.read = Date.now();
        C.counts.read = (C.counts.read || 0) + 1;
        if (finished) { R.finished++; R.book = (R.book + 1) % READ_BOOKS.length; R.page = 1; }
        const hobby = opts.hobby;
        if (hobby) {
          hobby.practiced = (hobby.practiced || 0) + 1;
          hobby.skill = Math.min(100, (hobby.skill || 0) + 6);
          hobby.lastPracticed = Date.now();
        }
        state.calmLevel = Math.min(100, state.calmLevel + 8);
        state.happiness = Math.min(100, state.happiness + 3);
        choreSay(finished ? `Finished ${title}! I'll start another one next time.` : `That was good. I stopped at page ${R.page}.`, 'Read a book', '📖');
        wishDiary(originLabel, '📖 Read a book', `Dear Diary, I sat on my couch and read ${title}, ${finished ? `from page ${from} right to the end` : `from page ${from} to page ${R.page}`}. Then I put it back on its shelf.`, 'his living room');
        savePersistentBrainState();
        return { ok: true, reason: '' };
      } finally {
        clearKeloFocus(focus);
        readingSeat.at = null;
        B.openTo = 0; B.turn = 0;
        // (stopped half way: he still takes it back, or lays it down where he is and fetches it there next time)
        if (taken && !(await readPutBack())) {
          const y = keloGroup.rotation.y;
          readingState().at = { x: state.botPos.x + Math.sin(y) * 0.6, z: state.botPos.z + Math.cos(y) * 0.6 };
          keloDoing('inspect');
          await sleep(900);
          await readBookTo('down');
          keloDoing(null);
        }
        choreLetGo();
        choreRunning = null;
        state.isBusy = false;
        renderAllUI();
      }
    }
async function readPutBack() {
      const L = p => [HOUSE.x + p.x, HOUSE.z + p.z];
      if (Math.hypot(state.botPos.x - HOUSE.x - READ_COUCH.stand.x, state.botPos.z - HOUSE.z - READ_COUCH.stand.z) < 1.2)
        for (const p of READ_ROUND.slice().reverse()) if (!(await choreGo(...L(p), 0.35))) return false;
      if (!(await choreStand(...L(READ_SHELF.stand), Math.PI, 0.08))) return false;
      await readBookTo('shelf');
      await sleep(250);
      choreLetGo();
      return true;
    }

function buildReadingBook() {
      if (readBook.g || typeof scene === 'undefined' || !scene || typeof HOUSE === 'undefined') return;
      const g = readBook.g = new THREE.Group();
      g.name = 'readingBook';
      g.scale.setScalar(CHORE_U);
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(g);
      scene.add(g);
      buildingModelFile('chore-book.glb').then(tmpl => {
        if (!tmpl) return;
        const copy = tmpl.clone(), H = {};
        ['half_l', 'half_r', 'leaf', 'spine'].forEach(n => { H[n] = copy.getObjectByName(n); });
        g.add(copy);
        readBook.parts = H;
        readBook.mode = readingState().at ? 'down' : 'shelf';
        readBookPose(readBook.mode, g.position, g.quaternion);
        readBookShape();
      });
      keloEveryFrame(readBookFrame);
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { buildReadingBook(); } catch (e) { console.warn('reading init', e); }
  }, 960));
}
