// Kelo-bot-1 — js/workshop.js
// Loaded after postoffice.js. Kelo-1 can decide to build anything, but everything is made at
// the welding table: he walks to the bench, welds the piece (you can watch it take shape),
// carries the finished piece to the spot he chose, and sets it down there.

const buildQueue = [];
// The welding table top's centre (js/weldstudio.js builds the table around it)
const WELD_TABLE_TOP = { x: MAP_LAYOUT.weld.x, z: MAP_LAYOUT.weld.z, y: 1.44 };   // y: the top above the studio's floor (0.9 m, a real fabrication table)
let workshopRunning = false;
let benchWorkpiece = null;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Queue a creation; he works through builds one at a time
function weldAndPlace(creation, placeLabel = state.customPlaceName, resuming = false) {
      const job = { creation, placeLabel: placeLabel || `(${creation.x}, ${creation.z})` };
      buildQueue.push(job);
      // Remember unfinished builds so a page refresh doesn't lose them
      if (!resuming) state.pendingBuilds.push(job);
      if (!workshopRunning) runWorkshop();
    }

// The piece of his that is not welded yet: planned and waiting for wire, gas or gear, or under way. While there is one he thinks up no new one by himself
// (he planned 14 to 19 of them a day and welded none, BUG-706); what a visitor asks for is taken on all the same
function weldPlanOpen() { const j = (state.pendingBuilds || []).find(j => j && j.creation && !j.creation.welded); return j ? j.creation : null; }

// A finished piece of art (a print, a glass ornament, a maker piece) goes to the Museum in his hands: the
// same queue as a welded sculpture, already made, so it survives a reload and he carries it in himself
function museumCarryLater(creation) {
      weldAndPlace({ ...creation, welded: true, placedVerb: 'carried to his Museum' }, 'his Museum');
    }

async function runWorkshop() {
      workshopRunning = true;
      try {
        while (buildQueue.length > 0) {
          const job = buildQueue.shift();
          // Still busy with something else after a long wait: try this one again later
          // Busy, or waiting for welding supplies he has asked for: try this one again later
          const done = await runWeldJob(job.creation, job.placeLabel);
          if (done !== true) {
            buildQueue.push(job);
            await sleep(done === 'waiting' ? 30000 : 15000);
          }
        }
      } finally {
        workshopRunning = false;
      }
    }

// The piece he welds: built up on the welding table where he can reach it (WELD_PIECE_AT, js/welding.js),
// at 0.35 of its world size. Its parts (the group's children, bottom to top) start cut and stacked on his steel
// stock at the table's right end, laid flat; userData.home is where each belongs in the piece. Nothing appears
// in its place: he takes each part off the stock and welds it on (weldPieceParts, js/welding.js).
const WELD_PIECE_SCALE = 0.35;
// Over this a piece is not lifted by hand (standing rule: about 25 kg and up goes by forklift or jib)
const WELD_HAND_KG = 25;
function weldPieceKg(piece) {
      return piece && Array.isArray(piece.userData.kgEach) ? piece.userData.kgEach.reduce((a, k) => a + (Number(k) || 0), 0) : 0;
    }
// The model of what he welds: a sculpture, or a shop job's product (creation.item, js/shopmaker.js makerWeldRun)
function weldCreationGroup(creation) {
      return creation.item && typeof buildItemModel3D === 'function' ? lifeSize(buildItemModel3D(creation.item, { label: false }), 1.4) : buildCreationGroup(creation);
    }
// Pieces welded since the page loaded (one welded before a reload is not in it: it waits on the table)
const weldedHere = new WeakSet();
// A piece welded before a reload, standing finished on the table
function showBenchWorkpieceDone(creation) {
      clearBenchWorkpiece();
      if (typeof buildCreationGroup !== 'function' || typeof scene === 'undefined' || !scene) return;
      // (one welded on the floor pallet before a reload stands finished there)
      const s = creation.item ? null : weldPieceScale(creation);
      benchWorkpiece = weldPieceOnTable(weldCreationGroup(creation), s, true, Boolean(creation.onPallet && weldPalletFree()));
    }
function showBenchWorkpiece(creation) {
      clearBenchWorkpiece();
      if (typeof buildCreationGroup !== 'function' || typeof scene === 'undefined' || !scene) return;
      benchWorkpiece = weldPieceOnTable(buildCreationGroup(creation), weldPieceScale(creation));
      // Over WELD_HAND_KG welded up: built on the floor pallet instead, for the forklift to take out (its parts are
      // still cut and laid on the stock on the table; laid out again before anything is shown)
      if (weldPieceKg(benchWorkpiece) > WELD_HAND_KG && weldPalletFree()) {
        clearBenchWorkpiece();
        benchWorkpiece = weldPieceOnTable(buildCreationGroup(creation), weldPieceScale(creation), false, true);
      }
    }
// The studio's build pallet, when it stands empty at its spot (js/welding.js WELD_PALLET)
function weldPalletFree() {
      const pl = typeof weldRig !== 'undefined' ? weldRig.pallet : null;
      return Boolean(pl && pl.parent && pl.parent === weldRig.group && !pl.children.some(o => o.userData && o.userData.weldPiece !== undefined));
    }
// The piece's size on the table: 0.35 of its world size, but never taller than he can reach the top of from in
// front of the table (0.62 units, 39 cm, over the top: his shoulder is 1.66 units up, his arm 0.68 long, the
// piece 0.6 in front of him; live, the top parts of a 0.88 unit piece were set 20-36 cm beyond his hand)
const WELD_PIECE_MAX_H = 0.62, WELD_PIECE_MAX_W = 1.5, WELD_PIECE_MAX_D = 1.4;
function weldPieceScale(creation) {
      if (typeof buildCreationGroup !== 'function') return WELD_PIECE_SCALE;
      const s = new THREE.Box3().setFromObject(buildCreationGroup(creation)).getSize(new THREE.Vector3()), fit = (max, v) => (v > 0 ? max / v : Infinity);
      // (and never wider or deeper than the build pallet's deck: an AI design may be 5 units across)
      return Math.min(WELD_PIECE_SCALE, fit(WELD_PIECE_MAX_H, s.y), fit(WELD_PIECE_MAX_W, s.x), fit(WELD_PIECE_MAX_D, s.z));
    }

// Any piece to be welded (a sculpture, a shop job's product: js/shopmaker.js makerWeldRun) set up on the welding
// table: placed at WELD_PIECE_AT (scale: its size there; null keeps the size it has), its parts cut and laid on the
// stock (layWeldKit), or standing finished (assembled). Returns the group, with userData.weldParts (bottom to top) and userData.kgEach.
function weldPieceOnTable(piece, scale = null, assembled = false, onPallet = false) {
      const useIndoor = typeof wsGroup !== 'undefined' && wsGroup && typeof WORKSHOP_STATIONS !== 'undefined' && WORKSHOP_STATIONS.weld;
      const at = typeof WELD_PIECE_AT !== 'undefined' ? WELD_PIECE_AT : { x: 0, z: -0.15 };
      if (onPallet) {
        // (on the floor pallet's deck, a child of the pallet: it goes where the pallet goes)
        const pl = weldRig.pallet;
        pl.updateWorldMatrix(true, false);
        pl.add(piece);
        piece.position.copy(pl.worldToLocal(weldLocal(WELD_PALLET_PIECE.x, weldPalletTop(), WELD_PALLET_PIECE.z)));
        piece.userData.onPallet = true;
        piece.userData.weldPiece = '';
      } else if (useIndoor) {
        const st = WORKSHOP_STATIONS.weld;
        // (on the table's top: the studio's floor is floor 1, WS_F1 above the Workshop's own origin)
        piece.position.set(st.local.x + at.x, WS_F1 + WELD_TABLE_TOP.y, st.local.z + at.z);
        wsGroup.add(piece);
      } else {
        const bx = WELD_TABLE_TOP.x + at.x, bz = WELD_TABLE_TOP.z + at.z;
        piece.position.set(bx, getAnalyticalGroundHeight(bx, bz) + WELD_TABLE_TOP.y, bz);
        scene.add(piece);
      }
      // (null: the size it has in the world, also as a child of the pallet, which is drawn at the forklift's scale)
      piece.scale.setScalar((scale !== null ? scale : piece.scale.x) / (onPallet ? piece.parent.scale.x : 1));
      // (turned the way he faces when he lifts it off, WELD_SPOTS.fit, so it is lifted without turning)
      const parentYaw = piece.parent ? new THREE.Euler().setFromQuaternion(piece.parent.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y : 0;
      piece.rotation.y = (typeof WELD_SPOTS !== 'undefined' ? WELD_SPOTS.fit.face : Math.PI) - parentYaw;
      if (onPallet) {
        // (its front 0.1 in from the deck's front edge, the side he works at, so all of it stands on the deck)
        piece.updateWorldMatrix(true, true);
        const b = new THREE.Box3().setFromObject(piece), half = WELD_PALLET_HALF.z - 0.03, edge = weldLocal(0, 0, WELD_PALLET.z + half).z - 0.1;
        const w = piece.getWorldPosition(new THREE.Vector3());
        w.z += Math.max(weldLocal(0, 0, WELD_PALLET.z - half).z + 0.1 - b.min.z, edge - b.max.z);
        piece.position.copy(piece.parent.worldToLocal(w));
      }
      piece.traverse(o => {
        if (o.isMesh && o.material) {
          o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
          if (typeof weldHotPlate === 'function') [].concat(o.material).forEach(weldHotPlate);   // (the steel beside a weld glows)
          o.userData.isLabel = false;
        }
      });
      // (the lumps of weld a finished model has at its joints, js/materials.js, are no parts to cut and weld on: he took one off the stock and
      // welded it on, a glowing ball. His own bead is laid ripple by ripple, js/weldlook.js)
      piece.children.filter(o => o.userData && o.userData.weldBead).forEach(o => piece.remove(o));
      if (scale === null) weldCutParts(piece);
      const parts = piece.children.filter(o => !(o.userData && o.userData.isLabel));
      parts.forEach(o => { o.userData.home = { p: o.position.clone(), q: o.quaternion.clone() }; });
      parts.sort((a, b) => a.position.y - b.position.y);
      piece.userData.weldParts = parts;
      if (!assembled && typeof weldStockLook === 'function') weldStockLook(piece);
      // (assembled: a piece welded before a reload, standing finished where he left it)
      if (assembled) { piece.userData.kgEach = weldKitKg(piece, parts); return piece; }
      piece.userData.kgEach = layWeldKit(piece, parts);
      return piece;
    }

// A shop product's model may be drawn from many small pieces (a bracket: 32, its bolt heads and edges among them). Only
// its real sections are welded on, at most WELD_CUT_MAX and each a twentieth of the whole or more; a smaller piece
// comes already on the section nearest to it.
const WELD_CUT_MAX = 8;
function weldCutParts(piece) {
      const all = piece.children.filter(o => !(o.userData && o.userData.isLabel));
      if (all.length < 3) return;
      const kg = weldKitKg(piece, all), total = kg.reduce((a, k) => a + k, 0);
      const order = all.map((o, i) => i).sort((a, b) => kg[b] - kg[a]);
      const keep = order.filter((i, n) => n === 0 || (n < WELD_CUT_MAX && kg[i] >= total / 20));
      const boxOf = o => new THREE.Box3().setFromObject(o), boxes = new Map(keep.map(i => [i, boxOf(all[i])])), c = new THREE.Vector3();
      order.filter(i => !keep.includes(i)).forEach(i => {
        boxOf(all[i]).getCenter(c);
        const host = keep.reduce((a, k) => (boxes.get(k).distanceToPoint(c) < boxes.get(a).distanceToPoint(c) - 1e-9 ? k : a), keep[0]);
        all[host].attach(all[i]);
      });
    }

// The cut parts laid flat in two stacks on the stock (studio-local x 0.5 / 0.78, z 0.3), the first part to
// be used on top. Returns each part's weight (kg) as sheet steel 3 mm thick, from its size at the table scale.
// Each part's weight (kg) as sheet steel 3 mm thick, from its size where it stands (world units, 1.6 a metre)
function weldPartKg(o) {
      const sz = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).divideScalar(1.6);
      return +(2 * (sz.x * sz.y + sz.y * sz.z + sz.x * sz.z) * 0.003 * 7850).toFixed(1);
    }
function weldKitKg(piece, parts) {
      piece.updateWorldMatrix(true, true);
      return parts.map(o => { const q = o.quaternion.clone(); o.quaternion.identity(); o.updateWorldMatrix(true, true); const kg = weldPartKg(o); o.quaternion.copy(q); o.updateWorldMatrix(true, true); return kg; });
    }
function layWeldKit(piece, parts) {
      const box = new THREE.Box3(), sz = new THREE.Vector3(), w = new THREE.Vector3();
      const base = (typeof WELD_TOP !== 'undefined' ? WELD_TOP : WELD_TABLE_TOP.y) + 0.036 + 0.016;   // the stock pile and the test plates on it
      const stacks = [{ x: 0.5, h: 0 }, { x: 0.78, h: 0 }];
      const kg = [], staged = typeof weldRig !== 'undefined' ? (weldRig.staged = []) : [];
      let stagedH = 0;
      piece.updateWorldMatrix(true, true);
      const studio = typeof weldStudio !== 'undefined' && weldStudio ? weldStudio.group.position : piece.parent.localToWorld(new THREE.Vector3());
      const sy = typeof weldStudio !== 'undefined' && weldStudio ? weldStudio.gy : studio.y;
      for (let i = parts.length - 1; i >= 0; i--) {
        const o = parts[i], homeQ = o.quaternion.clone();
        o.quaternion.identity();
        o.position.set(0, 0, 0);
        o.updateWorldMatrix(true, true);
        box.setFromObject(o); box.getSize(sz);
        const c = box.getCenter(new THREE.Vector3()).sub(piece.getWorldPosition(w));   // origin to box centre (world sizes)
        kg.unshift(weldPartKg(o));
        // Too heavy for his arms (a piece on the floor pallet): it stands on the floor for the crane (js/weldcrane.js
        // WELD_STAGE), turned as it will be in the piece; the first one to be used on top
        if (piece.userData.onPallet && kg[0] > WELD_HAND_KG && typeof WELD_STAGE !== 'undefined') {
          o.quaternion.copy(homeQ);
          o.updateWorldMatrix(true, true);
          box.setFromObject(o); box.getSize(sz); box.getCenter(c).sub(piece.getWorldPosition(w));
          const G = weldStageAt(sz.x, sz.z, stagedH + sz.y);
          o.position.copy(piece.worldToLocal(new THREE.Vector3(studio.x + G.x - c.x, sy + stagedH + sz.y / 2 - c.y, studio.z + G.front - sz.z / 2 - c.z)));
          stagedH += sz.y + 0.004;
          staged.push(o);
          continue;
        }
        const st = stacks.reduce((lo, s) => (s.h < lo.h ? s : lo), stacks[0]);
        const wp = new THREE.Vector3(studio.x + st.x - c.x, sy + base + st.h + sz.y / 2 - c.y, studio.z + 0.3 - c.z);
        st.h += sz.y + 0.004;
        o.position.copy(piece.worldToLocal(wp));
      }
      return kg;
    }

function clearBenchWorkpiece() {
      if (benchWorkpiece) {
        if (benchWorkpiece.parent) benchWorkpiece.parent.remove(benchWorkpiece);
        benchWorkpiece.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.userData.paint) o.userData.paint.dispose();
          if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach(m => m && m.dispose());
            else o.material.dispose();
          }
        });
      }
      benchWorkpiece = null;
    }

// A heavy piece has to wait: he says why once (creation.saidWait, saved with the pending build), not at every try
function sayHeavyWaits(creation, why) {
      if (creation.saidWait === why) return;
      creation.saidWait = why;
      const title = creation.title || 'It';
      state.moodTitle = `${title} waits for a pallet`.slice(0, 80);
      state.speechBubble = `"${title}" is too heavy to lift by hand${creation.heavyKg ? ` (about ${Math.round(creation.heavyKg)} kg)` : ''}, so I build it on a pallet, and ${why}. It waits until then.`;
      savePersistentBrainState();
      renderAllUI();
    }
// Returns false (without starting) if he is still busy with another job after waiting a while
// Which way he sets a finished piece down, 1.7 u from him: straight ahead, or up to 60 degrees to a side if ahead
// would leave no way past it (it stands 1 u wide all round: put down near a wall it shut him in, BUG-71)
function setDownHeading(p, yaw) {
      if (typeof obstacleClearAt !== 'function') return yaw;
      const pass = 1 + 2 * KELO_RADIUS + 0.2;
      for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
        if (obstacleClearAt(p.x + Math.sin(yaw + turn) * 1.7, p.z + Math.cos(yaw + turn) * 1.7, pass)) return yaw + turn;
      }
      return yaw;
    }

async function runWeldJob(creation, destLabel) {
      // Let him finish a hobby, errand, sleep or mail run before heading to the bench. (isBusy alone
      // is fine: a build is queued from inside his own decision, which ends straight after.)
      // (nor while he is still inside a building on another visit, or a drive is still running: the Storehouse and the
      // forklift turn him away then, and it was counted as a failed try, live)
      const elsewhere = () => (typeof indoorTrip !== 'undefined' && indoorTrip.active) || (typeof vehDriveRunning !== 'undefined' && Boolean(vehDriveRunning));
      const occupied = () => state.isPracticing || state.isSleeping || state.isCollectingMail || state.isBrowsing || elsewhere();
      for (let i = 0; i < 360 && occupied(); i++) await sleep(250);
      if (occupied()) return false;
      // Welding takes the know-how, the right gas, wire and safety gear (js/welding.js): until he has them,
      // he researches and asks, and the build waits
      if (!creation.welded && typeof weldingReady === 'function' && !weldingReady(creation)) return 'waiting';
      // Too heavy to lift, and no pallet to build it on or stand it on now: it waits (in his pending builds, so also
      // through a reload) without starting anything, and he says why once
      if (creation.heavyKg > WELD_HAND_KG && !creation.onPallet && typeof weldPalletBlocked === 'function') {
        const why = weldPalletBlocked();
        if (why) {
          if (why === 'I have no empty pallet left') weldPalletReady();   // (asks for more, once)
          sayHeavyWaits(creation, why);
          return 'waiting';
        }
      }
      // One job at the welding rig at a time (the Welding Studio's shop jobs use it too)
      const rigWho = 'build:' + (creation.title || '');
      if (!creation.welded && typeof weldRigTake === 'function' && !weldRigTake(rigWho)) return 'waiting';
      state.isBuilding = true;
      const title = creation.title || 'something new';
      let dest = { x: clampNumber(creation.x, WORLD_MIN_X, WORLD_MAX_X, 0), z: clampNumber(creation.z, WORLD_VALLEY_MIN_Z, WORLD_MAX_Z, 0) };
      // His welded pieces and abstract ideas are art: they go on display in his Museum, not out on the
      // mountain or in town where they'd just be in the way (things he builds to use come from js/projects.js)
      if (typeof MUSEUM_DOOR !== 'undefined') {
        creation.inMuseum = true;
        dest = { ...MUSEUM_DOOR };
        destLabel = 'his Museum';
      }
      state.lastWeldAt = Date.now();
      const bench = TOWN_LOCATIONS.weld;
      try {
        // Sketch the design while walking: with an AI brain, design exactly what he means
        const designing = (!creation.parts && typeof designCreationWithAI === 'function') ? designCreationWithAI(title) : null;
        // The parts are cut and laid on the stock at the table before he goes in (never in front of him): the
        // design comes first, so a late one is waited for out here (weldKitBeforeTable)
        const kitLaid = () => Boolean(benchWorkpiece && benchWorkpiece.userData.title === title);
        const kitReady = () => {
          if (creation.welded || kitLaid()) return;
          try { showBenchWorkpiece(creation); if (benchWorkpiece) benchWorkpiece.userData.title = title; } catch (e) { console.warn('weld kit', e); }
        };
        let designDone = !designing;
        if (designing) designing.then(parts => { if (parts && !kitLaid()) creation.parts = parts; designDone = true; }, () => { designDone = true; });
        // (he finishes the sketch where he is, up to 20 s; still not back, he welds the shape he first thought of)
        const weldKitBeforeTable = async () => {
          if (!designDone) {
            state.speechBubble = `Finishing the sketch of "${title}" before I cut the steel.`;
            renderAllUI();
            for (let i = 0; i < 80 && !designDone; i++) await sleep(250);
          }
          kitReady();
        };

        let partTooHeavy = 0;
        const doWeldAtBench = async () => {
          state.moodEmoji = '👨‍🏭';
          state.moodTitle = `Welding: ${title}`.slice(0, 80);
          state.speechBubble = `Welding "${title}" together, piece by piece.`;
          renderAllUI();
          // (no kit on the stock: nothing to weld; it is never made up in front of him)
          if (!kitLaid()) return false;
          // (each part goes from the stock to the piece in his hands, one over WELD_HAND_KG by the studio's crane, which
          // needs the piece on the floor pallet. A safety net: no design he can make is over the crane's 500 kg)
          const heaviest = Math.max(0, ...(benchWorkpiece.userData.kgEach || []).map(Number).filter(Number.isFinite));
          if (heaviest > WELD_HAND_KG && !(benchWorkpiece.userData.onPallet && typeof weldCrane !== 'undefined' && weldCrane && heaviest <= WELD_CRANE.ratedKg)) {
            partTooHeavy = heaviest;
            state.speechBubble = `One part of "${title}" weighs about ${Math.round(heaviest)} kg, too heavy to lift by hand, and the crane can't take it. I can't build that one as drawn.`;
            renderAllUI();
            return false;
          }
          const work = { piece: benchWorkpiece, parts: benchWorkpiece.userData.weldParts, title, pallet: Boolean(benchWorkpiece.userData.onPallet) };
          const welded = (await weldTheJob(creation, () => {}, work)) === true;
          // (built on the floor pallet: it stays there for the forklift, and the table is free again)
          if (welded && work.pallet) { creation.onPallet = true; benchWorkpiece = null; return true; }
          if (welded) await liftPieceOffTable();
          return welded;
        };
        // (a piece over WELD_HAND_KG is built on the floor pallet; one welded on the table before there was one stays there)
        const tooHeavy = () => weldPieceKg(benchWorkpiece) > WELD_HAND_KG;
        const sayTooHeavy = () => {
          if (creation.saidWait === 'table') return;
          creation.saidWait = 'table';
          state.moodTitle = `${title} waits on the welding table`.slice(0, 80);
          state.speechBubble = `"${title}" weighs about ${Math.round(weldPieceKg(benchWorkpiece))} kg welded up, too heavy to lift by hand. It stays on the welding table until the forklift can fetch it.`;
          savePersistentBrainState();
          renderAllUI();
        };
        // He lifts the finished piece off the table himself (it is what he carries out: js/kelo-handoff.js)
        const liftPieceOffTable = async () => {
          if (!benchWorkpiece || typeof setCarriedObject !== 'function' || tooHeavy()) return;
          // (back in front of the piece, facing it as it stands: it is lifted the way it stands)
          if (typeof weldWalkTo === 'function') await weldWalkTo('fit');
          const carried = benchWorkpiece.clone();
          carried.position.set(0, 0, 0);
          carried.userData.weldPiece = title;
          const onTable = benchWorkpiece;
          setCarriedObject(carried, 0, { from: onTable });
          if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
          // (the one on the table was hidden as his hands closed on it; the clone shares its meshes, so they stay)
          benchWorkpiece = null;
          if (onTable.parent) onTable.parent.remove(onTable);
        };

        // 1 & 2. Walk to the welding table (inside Workshop if built) and weld piece by piece
        state.currentLocKey = 'custom';
        state.customPlaceName = bench.building;
        state.microPose = 'normal';
        state.speechBubble = `Heading to the welding table to make "${title}".`;
        state.changedLatelySummary = `Going to the welding table to build "${title}"`;
        renderAllUI();
        // (a piece welded before a reload or a failed carry is not welded again: creation.welded is saved
        // with the pending build)
        if (!creation.welded) {
          // Gear still on a Storehouse shelf goes to the table first, before the visit (js/welding.js)
          const geared = await weldBringGearAhead(creation);
          if (geared) await weldKitBeforeTable();
          // Over WELD_HAND_KG and no empty pallet at the studio: the forklift brings one first, or the piece waits
          if (geared && !creation.welded && tooHeavy() && !benchWorkpiece.userData.onPallet) {
            creation.heavyKg = Math.round(weldPieceKg(benchWorkpiece));
            clearBenchWorkpiece();
            const got = typeof weldPalletReady === 'function' ? await weldPalletReady() : 'there is no pallet';
            if (got !== true) { sayHeavyWaits(creation, got); return 'waiting'; }
            kitReady();
          }
          const welded = geared && await weldGoToTable(doWeldAtBench);
          if (!welded) {
            clearBenchWorkpiece();
            creation.weldTries = (creation.weldTries || 0) + 1;
            const giveUp = creation.weldTries >= 3;
            state.moodTitle = (giveUp ? `Gave up welding ${title}` : `Couldn't weld ${title} yet`).slice(0, 80);
            state.speechBubble = partTooHeavy
              ? `One part of "${title}" weighs about ${Math.round(partTooHeavy)} kg, too heavy to lift by hand, and the crane can't take it. ${giveUp ? "I'm letting that one go." : "I can't build that one as drawn."}`
              : giveUp
              ? `Three tries and "${title}" still isn't welded. I'm letting that one go.`
              : `I couldn't finish welding "${title}" this time. I'll try again later.`;
            if (giveUp) {
              state.pendingBuilds = (state.pendingBuilds || []).filter(j => j.creation !== creation);
              state.diaryEntries.unshift({ time: 'At the welding table', location: bench.building, mood: `🔥 Gave up on ${title}`.slice(0, 80),
                vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
                text: `Dear Diary, I tried three times to weld "${title}" and it never came together, so I let it go.` });
            }
            savePersistentBrainState();
            renderAllUI();
            return giveUp ? true : 'waiting';
          }
          creation.welded = true;
          weldedHere.add(creation);
          savePersistentBrainState();
          if (kitLaid() && tooHeavy()) { sayTooHeavy(); return 'waiting'; }
        } else if (creation.onPallet || (await weldHeavyToPallet(creation)) === true) {
          if (creation.item && typeof weldModelReady === 'function') await weldModelReady(creation.item);
          // Welded on the floor pallet (before a reload, or the forklift could not take it last time): it stands there
          weldedHere.add(creation);
          if (!weldPalletPiece(title)) try { showBenchWorkpieceDone(creation); if (benchWorkpiece && benchWorkpiece.userData.onPallet) { benchWorkpiece.userData.title = title; benchWorkpiece = null; } else clearBenchWorkpiece(); } catch (e) { console.warn('weld pallet piece', e); }
        } else if (!creation.placedVerb && (!weldedHere.has(creation) || kitLaid()) && typeof weldGoToTable === 'function') {
          // Welded before a reload: it stands finished on the welding table, where he left it, and he goes back
          // for it and lifts it off (a piece made elsewhere for the Museum, placedVerb, is already his to carry)
          weldedHere.add(creation);
          if (!kitLaid()) try {
            showBenchWorkpieceDone(creation);
            if (benchWorkpiece) benchWorkpiece.userData.title = title;
          } catch (e) { console.warn('weld piece', e); }
          if (kitLaid() && tooHeavy()) { sayTooHeavy(); return 'waiting'; }
          if (benchWorkpiece && !(await weldGoToTable(async () => { await liftPieceOffTable(); return true; }))) return 'waiting';
        }
        if (typeof weldRigFree === 'function') weldRigFree(rigWho);

        // 3. On the floor pallet: the forklift takes it out (he drives), and it stands on its pallet outside
        if (creation.onPallet) {
          const placed = await weldPalletOut(creation, title);
          if (placed !== true) {
            state.moodTitle = `${title} waits on its pallet`.slice(0, 80);
            state.speechBubble = `"${title}" weighs about ${Math.round(creation.palletKg || 0) || 'over ' + WELD_HAND_KG} kg. It waits on its pallet in the Welding Studio until the forklift can take it out${placed ? ` (${placed})` : ''}.`;
            savePersistentBrainState();
            renderAllUI();
            return 'waiting';
          }
          state.pendingBuilds = state.pendingBuilds.filter(j => j.creation !== creation && j.creation.title !== creation.title);
          state.inventedCreations.unshift(creation);
          if (typeof bumpLifeStat === 'function') bumpLifeStat('builds');
          spawnEmergent3DObjectInWorld(creation, false);
          state.diaryEntries.unshift({ time: 'With the forklift', location: 'his Workshop', mood: `🏗️ Forklifted "${title}" out`.slice(0, 80),
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: `Dear Diary, "${title}" came out at about ${Math.round(creation.palletKg || 0)} kg, too heavy for my arms, so I welded it up on a pallet on the floor of the Welding Studio. Then I drove the forklift in, slid the forks under the pallet, took it out of the hangar door and set it down outside, where it stands now.` });
          state.moodTitle = `Placed ${title}`.slice(0, 80);
          state.speechBubble = `There. "${title}" stands on its pallet outside the hangar.`;
          savePersistentBrainState();
          renderAllUI();
          showToast(`🏗️ Kelo-1 welded "${title}" and forklifted it out`);
          return true;
        }

        // 3. Carry it to the spot he chose (in his hands since he lifted it off the table; a piece welded before
        // a reload is picked up again)
        const inHands = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.weldPiece === title;
        if (!inHands && typeof setCarriedObject === 'function') {
          const carried = buildCreationGroup(creation);
          carried.scale.setScalar(creation.placedVerb ? WELD_PIECE_SCALE : weldPieceScale(creation));
          setCarriedObject(carried);
        }
        state.currentLocKey = 'custom';
        state.customPlaceName = destLabel;
        state.targetPos = dest;
        state.microPose = 'normal';
        state.moodEmoji = creation.emoji || '✨';
        state.moodTitle = `Carrying ${title}`.slice(0, 80);
        state.speechBubble = `Done! Now carrying "${title}" to ${destLabel}.`;
        renderAllUI();
        // He has to get there with it: only then is it set down (a walk that times out is tried again)
        const nearDest = () => Math.hypot(state.botPos.x - dest.x, state.botPos.z - dest.z)
          <= Math.max(0.8, (typeof arrivalRadius === 'function' ? arrivalRadius(dest) : 0) + 0.4);
        for (let i = 0; i < 3 && !nearDest(); i++) { state.targetPos = dest; await waitForArrival(60000); }
        if (!nearDest()) {
          if (typeof setCarriedObject === 'function') setCarriedObject(null);
          state.speechBubble = `I couldn't get "${title}" to ${destLabel} just now. It's welded; I'll carry it over later.`;
          savePersistentBrainState();
          renderAllUI();
          return 'waiting';
        }

        // Into the Museum and onto its plinth (down to a lower gallery if the floors above are full)
        if (creation.inMuseum && typeof carryIntoMuseum === 'function') await carryIntoMuseum('sculpture', creation, `"${title}"`);

        // 4. Set it down just in front of him so he isn't standing inside it
        const aim = creation.inMuseum ? state.botRotY : setDownHeading(state.botPos, state.botRotY);
        creation.x = Math.round(clampNumber(state.botPos.x + Math.sin(aim) * 1.7, WORLD_MIN_X, WORLD_MAX_X, dest.x) * 10) / 10;
        creation.z = Math.round(clampNumber(state.botPos.z + Math.cos(aim) * 1.7, WORLD_VALLEY_MIN_Z, WORLD_MAX_Z + 1, dest.z) * 10) / 10;
        // (he lowers it onto its spot and lets go; the placed sculpture takes over there: js/kelo-handoff.js)
        if (typeof setCarriedObject === 'function') setCarriedObject(null, 0, { to: { x: creation.x, y: getIslandGroundHeight(creation.x, creation.z), z: creation.z }, real: true });
        if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
        creation.createdTime = creation.inMuseum ? 'On display in the Museum' : 'Welded & placed';
        state.pendingBuilds = state.pendingBuilds.filter(j => j.creation !== creation && j.creation.title !== creation.title);
        state.inventedCreations.unshift(creation);
        if (typeof bumpLifeStat === 'function') bumpLifeStat('builds');
        spawnEmergent3DObjectInWorld(creation, false);
        if (creation.inMuseum && typeof renderMuseum3D === 'function') renderMuseum3D();
        state.microPose = 'procedural_custom';
        state.moodTitle = `Placed ${title}`.slice(0, 80);
        state.speechBubble = `There. "${title}" is standing at ${destLabel} now.`;
        savePersistentBrainState();
        renderAllUI();
        showToast(`🏗️ Kelo-1 ${creation.placedVerb || 'welded and placed'} "${title}"`);
        return true;
      } catch (err) {
        console.warn('Workshop job failed:', err);
        clearBenchWorkpiece();
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        // Dropped for good: off the pending list too, or every reload would run it (and fail) again
        state.pendingBuilds = (state.pendingBuilds || []).filter(j => j.creation !== creation);
        savePersistentBrainState();
        return true; // a failed job is dropped, not retried
      } finally {
        if (typeof weldRigFree === 'function') weldRigFree(rigWho);
        state.isBuilding = false;
      }
    }

window.addEventListener('DOMContentLoaded', () => {
  // After his state loads: pick up any builds he hadn't finished before the page closed
  setTimeout(() => {
    state.pendingBuilds = (state.pendingBuilds || []).filter(j => j && j.creation && j.creation.title).slice(0, 5);
    state.pendingBuilds.forEach(j => weldAndPlace(j.creation, j.placeLabel, true));
  }, 1500);
});

// A piece over WELD_HAND_KG welded on the table in an older save, from before such pieces were built on the floor
// pallet: it stands on the pallet when the game is loaded again (before he is at the studio), so the forklift can
// take it out. true when this one does.
async function weldHeavyToPallet(creation) {
      if (creation.placedVerb || weldedHere.has(creation) || typeof weldPalletReady !== 'function' || typeof weldPieceOnTable !== 'function') return false;
      let kg = 0;
      try { showBenchWorkpieceDone(creation); kg = weldPieceKg(benchWorkpiece); } catch (e) { console.warn('weld piece', e); }
      if (!(kg > WELD_HAND_KG)) return false;   // (it stands on the table: lifted off by hand)
      creation.heavyKg = Math.round(kg);
      if (weldPalletBlocked()) return false;    // (on the table until then)
      clearBenchWorkpiece();
      if ((await weldPalletReady()) !== true) return false;
      creation.onPallet = true;
      return true;
    }

// The finished piece standing on the studio's floor pallet (its title), or null
function weldPalletPiece(title) {
      const pl = typeof weldRig !== 'undefined' ? weldRig.pallet : null;
      return pl ? pl.children.find(o => o.userData && o.userData.onPallet && (!title || o.userData.title === title)) || null : null;
    }
// A piece welded on the floor pallet taken out by the forklift, Kelo driving: into the Workshop to the truck, the
// forks under the pallet along its runners and out of the hangar door (js/forklift.js forkliftPalletPickPlan), on to
// open ground near the door and set down there (js/projects.js projectForkliftCarryTo at projectForkliftSpot), and
// the truck back on its charger. The pallet and the piece go as they stand (nothing is swapped or snapped). true
// when it stands outside (creation.x/z, creation.pallet: how it stands, for spawnEmergent3DObjectInWorld); otherwise
// a short reason, the piece still on its pallet (in the studio, or on the forks outside: tried again from there).
async function weldPalletOut(creation, title) {
      const pl = typeof weldRig !== 'undefined' ? weldRig.pallet : null, piece = weldPalletPiece(title);
      const v = typeof theForklift === 'function' ? theForklift() : null;
      if (!pl || !piece) return 'it is not on the pallet';
      if (!v || typeof forkliftCarryBuildParts !== 'function' || typeof forkliftPalletPickPlan !== 'function' || typeof projectForkliftCarryTo !== 'function') return 'there is no forklift';
      creation.palletKg = Math.round(weldPieceKg(piece));
      // (an errand he is on, research at NetNode say, is finished first, up to 2 min: started in the middle of one the
      // forklift job was refused at once, live)
      const onErrand = () => Boolean(state.isBusy || (typeof indoorTrip !== 'undefined' && indoorTrip.active) || (typeof vehDriveRunning !== 'undefined' && vehDriveRunning));
      for (let i = 0; i < 480 && onErrand(); i++) await sleep(250);
      const S = WORKSHOP_SITE, onForks = () => { const m = vehicleMeshes[v.id]; return Boolean(m && m.userData.load && pl.parent === m.userData.load); };
      if (!onForks()) {
        pl.updateWorldMatrix(true, false);
        const w = pl.getWorldPosition(new THREE.Vector3()), spot = { x: w.x - S.x, z: w.z - S.z };
        const ok = await forkliftCarryBuildParts(null, { name: title }, (site, vv) => forkliftPalletPickPlan(site, vv, spot, { pallet: pl, ry: [Math.PI / 2], obstacles: weldForkTight }),
          { what: `pallet with "${title}"`, title: `Taking "${title}" out on the forklift`, failSay: 'It waits on its pallet.' });
        if (!ok || !onForks()) return 'the forklift could not take it';
      }
      if (typeof forkliftBusy !== 'undefined' && forkliftBusy) return 'the forklift is busy';
      forkliftBusy = true;
      try {
        const door = typeof workshopAssemblyBay === 'function' && workshopAssemblyBay(1) ? workshopAssemblyBay(1).outside : { x: v.x, z: v.z };
        const sp = projectForkliftSpot({ r: 1.2 }, door);
        if (!(await projectForkliftCarryTo(v, pl, { x: sp.x, z: sp.z, via: sp.via || null }, `pallet with "${title}"`))) return 'the forklift could not get there';
        pl.updateWorldMatrix(true, true);
        const pw = pl.getWorldPosition(new THREE.Vector3()), qw = piece.getWorldPosition(new THREE.Vector3());
        const yaw = o => new THREE.Euler().setFromQuaternion(o.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y;
        const r2 = n => Math.round(n * 1000) / 1000;
        creation.x = r2(pw.x); creation.z = r2(pw.z);
        creation.inMuseum = false;
        creation.createdTime = 'Welded & forklifted out';
        creation.placedVerb = 'welded and forklifted out';
        creation.pallet = { along: true, ry: r2(yaw(pl)), dx: r2(qw.x - pw.x), dy: r2(qw.y - pw.y), dz: r2(qw.z - pw.z), pieceRy: r2(yaw(piece)), scale: r2(piece.getWorldScale(new THREE.Vector3()).x) };
        delete creation.onPallet;
        // (the one set down is drawn as the placed piece from here on, at the same place, size and turn)
        if (pl.parent) pl.parent.remove(pl);
        if (weldRig.pallet === pl) weldRig.pallet = null;
        // (that pallet is out there with it: the next heavy piece needs another, js/weldcrane.js weldPalletReady)
        weldSetupState().palletGone = true;
      } finally {
        forkliftBusy = false;
      }
      if (typeof forkliftToCharger === 'function') await forkliftToCharger(v, 'Putting the forklift back on charge');
      return true;
    }
// A sculpture forklifted out on its pallet (creation.pallet) is drawn on that pallet, at the size it was welded and
// turned as it was set down (the same as the one that was carried out: nothing changes size in front of him)
if (typeof spawnEmergent3DObjectInWorld === 'function') {
  const baseSpawnEmergent = spawnEmergent3DObjectInWorld;
  spawnEmergent3DObjectInWorld = function (creation, skipPin = false) {
    const grp = typeof emergentCreationsGroup !== 'undefined' ? emergentCreationsGroup : null, n0 = grp ? grp.children.length : 0;
    baseSpawnEmergent(creation, skipPin);
    const pl = creation && creation.pallet;
    if (!pl || !grp || grp.children.length <= n0) return;
    const g = grp.children[grp.children.length - 1], inner = new THREE.Group();
    g.children.slice().forEach(o => { if (!creation.item) { inner.add(o); return; } g.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); });
    if (creation.item && typeof buildItemModel3D === 'function') inner.add(buildItemModel3D(creation.item, { label: false }));
    inner.position.set(pl.dx || 0, pl.dy || 0, pl.dz || 0);
    inner.rotation.y = pl.pieceRy || 0;
    inner.scale.setScalar(pl.scale || 1);
    g.add(inner);
    const pal = typeof weldPalletModel === 'function' ? weldPalletModel(undefined, !pl.along) : null;
    if (pal) { pal.position.set(0, 0, 0); pal.rotation.y = pl.ry || 0; g.add(pal); }
  };
}
