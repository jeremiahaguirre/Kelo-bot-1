// Kelo-bot-1 — js/workshop.js
// Loaded after postoffice.js. Kelo-1 can decide to build anything, but everything is made at
// the welding table: he walks to the bench, welds the piece (you can watch it take shape),
// carries the finished piece to the spot he chose, and sets it down there.

const buildQueue = [];
// The welding table top's centre (js/weldstudio.js builds the table around it)
const WELD_TABLE_TOP = { x: MAP_LAYOUT.weld.x, z: MAP_LAYOUT.weld.z, y: 0.92 };   // y: the top above the studio's floor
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

function showBenchWorkpiece(creation) {
      clearBenchWorkpiece();
      if (typeof buildCreationGroup !== 'function' || !scene) return;
      benchWorkpiece = buildCreationGroup(creation);
      const useIndoor = typeof wsGroup !== 'undefined' && wsGroup && typeof WORKSHOP_STATIONS !== 'undefined' && WORKSHOP_STATIONS.weld;
      if (useIndoor) {
        const st = WORKSHOP_STATIONS.weld;
        // (on the table's top: the studio's floor is floor 1, WS_F1 above the Workshop's own origin)
        benchWorkpiece.position.set(st.local.x, WS_F1 + WELD_TABLE_TOP.y, st.local.z - 0.15);
        wsGroup.add(benchWorkpiece);
      } else {
        const bx = WELD_TABLE_TOP.x, bz = WELD_TABLE_TOP.z - 0.3;
        benchWorkpiece.position.set(bx, getAnalyticalGroundHeight(bx, bz) + WELD_TABLE_TOP.y, bz);
        scene.add(benchWorkpiece);
      }
      benchWorkpiece.scale.setScalar(0.35);
      // Sort child meshes bottom-to-top so parts appear and get welded one by one instead of scaling from 0
      const parts = [];
      benchWorkpiece.traverse(o => {
        if (o.isMesh) {
          o.visible = false;
          if (o.material) {
            o.material = o.material.clone();
            o.userData._origEmissive = o.material.emissive ? o.material.emissive.getHex() : 0x000000;
            o.userData._origEmissiveInt = o.material.emissiveIntensity || 0;
          }
          parts.push(o);
        }
      });
      parts.sort((a, b) => (a.position ? a.position.y : 0) - (b.position ? b.position.y : 0));
      // Glowing 3D weld bead along the active seam that cools from white-orange -> cherry red -> steel grey
      const beadMat = new THREE.MeshStandardMaterial({ color: 0x475569, emissive: 0xfff3c4, emissiveIntensity: 0, roughness: 0.4, metalness: 0.7 });
      const bead = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8).rotateZ(Math.PI / 2), beadMat);
      bead.visible = false;
      benchWorkpiece.add(bead);
      benchWorkpiece.userData.weldBead = { mesh: bead, mat: beadMat };
      benchWorkpiece.userData.weldParts = parts;
    }

function clearBenchWorkpiece() {
      if (benchWorkpiece) {
        if (benchWorkpiece.parent) benchWorkpiece.parent.remove(benchWorkpiece);
        benchWorkpiece.traverse(o => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach(m => m && m.dispose());
            else o.material.dispose();
          }
        });
      }
      benchWorkpiece = null;
    }

// Returns false (without starting) if he is still busy with another job after waiting a while
async function runWeldJob(creation, destLabel) {
      // Let him finish a hobby, errand, sleep or mail run before heading to the bench. (isBusy alone
      // is fine: a build is queued from inside his own decision, which ends straight after.)
      const occupied = () => state.isPracticing || state.isSleeping || state.isCollectingMail || state.isBrowsing;
      for (let i = 0; i < 360 && occupied(); i++) await sleep(250);
      if (occupied()) return false;
      // Welding takes the know-how, the right gas, wire and safety gear (js/welding.js): until he has them,
      // he researches and asks, and the build waits
      if (!creation.welded && typeof weldingReady === 'function' && !weldingReady(creation)) return 'waiting';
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

        const doWeldAtBench = async () => {
          if (designing) {
            const parts = await designing;
            if (parts) creation.parts = parts;
          }
          state.moodEmoji = '👨‍🏭';
          state.moodTitle = `Welding: ${title}`.slice(0, 80);
          state.speechBubble = `Welding "${title}" together, piece by piece.`;
          renderAllUI();
          showBenchWorkpiece(creation);
          let weldReachTarget = null;
          const weldReachFn = () => weldReachTarget;
          if (typeof setKeloReach === 'function') setKeloReach(weldReachFn, 30000);
          const _wpWorld = new THREE.Vector3();
          const assemblePartByPart = k => {
            if (!benchWorkpiece || !benchWorkpiece.userData.weldParts) return;
            const parts = benchWorkpiece.userData.weldParts;
            const n = parts.length;
            if (!n) return;
            const p = Math.max(0, Math.min(1, k));
            const activeIdx = Math.min(n - 1, Math.floor(p * n));
            for (let i = 0; i < n; i++) {
              const m = parts[i];
              const shown = i <= activeIdx;
              m.visible = shown;
              if (shown && m.material && m.material.emissive) {
                if (i === activeIdx && p < 0.98) {
                  m.material.emissive.setHex(0xff6b1a);
                  m.material.emissiveIntensity = 1.25;
                  m.getWorldPosition(_wpWorld);
                  weldReachTarget = { x: _wpWorld.x, y: _wpWorld.y + 0.04, z: _wpWorld.z + 0.06 };
                  if (benchWorkpiece.userData.weldBead) {
                    const wb = benchWorkpiece.userData.weldBead;
                    wb.mesh.visible = true;
                    wb.mesh.position.set(m.position.x, m.position.y, m.position.z);
                    wb.mat.emissive.setHex(0xfff3c4);
                    wb.mat.emissiveIntensity = 2.0;
                  }
                } else {
                  m.material.emissive.setHex(m.userData._origEmissive || 0x000000);
                  m.material.emissiveIntensity = m.userData._origEmissiveInt || 0;
                }
              }
            }
            if (p >= 0.98 && benchWorkpiece.userData.weldBead) {
              benchWorkpiece.userData.weldBead.mat.emissive.setHex(0xdc2626);
              benchWorkpiece.userData.weldBead.mat.emissiveIntensity = 0.25;
            }
          };
          let welded = false;
          try {
            welded = (await weldTheJob(creation, assemblePartByPart)) === true;
          } finally {
            if (typeof clearKeloReach === 'function') clearKeloReach(weldReachFn);
          }
          // Welded: he lifts the finished piece off the table into his arms there and carries it out (not
          // gone from the table and back in his hands at the door)
          if (welded && benchWorkpiece && typeof setCarriedObject === 'function' && typeof buildCreationGroup === 'function') {
            benchWorkpiece.traverse(o => { if (o.isMesh) o.visible = true; });
            if (benchWorkpiece.userData.weldBead) benchWorkpiece.userData.weldBead.mesh.visible = false;
            const carried = buildCreationGroup(creation);
            carried.scale.setScalar(benchWorkpiece.scale.x);
            setCarriedObject(carried, 0, { from: benchWorkpiece });
            if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
          }
          clearBenchWorkpiece();
          return welded;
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
          const welded = geared && await weldGoToTable(doWeldAtBench);
          if (!welded) {
            clearBenchWorkpiece();
            creation.weldTries = (creation.weldTries || 0) + 1;
            const giveUp = creation.weldTries >= 3;
            state.moodTitle = (giveUp ? `Gave up welding ${title}` : `Couldn't weld ${title} yet`).slice(0, 80);
            state.speechBubble = giveUp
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
          savePersistentBrainState();
        }
        if (typeof weldRigFree === 'function') weldRigFree(rigWho);

        // 3. Carry it to the spot he chose (already in his arms when he has just welded it; picked up
        // where he is when a piece welded before a reload is carried on)
        if (typeof setCarriedObject === 'function' && !(typeof carriedObject !== 'undefined' && carriedObject)) {
          const carried = buildCreationGroup(creation);
          carried.scale.setScalar(0.32);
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
        creation.x = Math.round(clampNumber(state.botPos.x + Math.sin(state.botRotY) * 1.7, WORLD_MIN_X, WORLD_MAX_X, dest.x) * 10) / 10;
        creation.z = Math.round(clampNumber(state.botPos.z + Math.cos(state.botRotY) * 1.7, WORLD_VALLEY_MIN_Z, WORLD_MAX_Z + 1, dest.z) * 10) / 10;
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
