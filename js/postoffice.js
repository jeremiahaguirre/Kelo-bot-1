// Kelo-bot-1 — js/postoffice.js
// Loaded after agent.js. The Okanagan Post Office: everything people send Kelo-1 (messages,
// gifts, photos) waits here as mail until HE decides to walk over and pick it up. His own
// requests and questions go out from here as letters to the people watching.

const MAX_MAILBOX = 20;
// Full-size photo data for the AI brain is kept in memory only (localStorage keeps thumbnails)
const parcelImages = new Map();

function postMail(parcel) {
      const entry = {
        id: 'mail-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        kind: parcel.kind,
        from: String(parcel.from || 'a visitor').slice(0, 40),
        name: String(parcel.name || '').slice(0, 80),
        category: parcel.category || '',
        emoji: parcel.emoji || (parcel.kind === 'photo' ? '📷' : parcel.kind === 'message' ? '✉️' : '📦'),
        note: String(parcel.note || '').slice(0, 500),
        ...(parcel.bought ? { bought: true } : {}),   // (what he bought himself: nobody gave it to him)
        ...(parcel.full ? { full: true } : {}),   // (stands there at its real size, however long: a surfboard was 0.9 m)
        thumbs: Array.isArray(parcel.thumbs) ? parcel.thumbs.slice(0, 4) : [],
        palette: parcel.palette || null,
        time: new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      };
      if (state.mailbox.length >= MAX_MAILBOX) {
        showToast('📮 The post office is full. Kelo-1 needs to pick up his mail first.');
        return null;
      }
      // (only once it is accepted: a turned-away photo's full image would otherwise stay in memory)
      if (parcel.image) parcelImages.set(entry.id, parcel.image);
      state.mailbox.push(entry);
      // Let the AI brain (if any) design a model of the exact item while it waits at the post office
      // and look up anything that has no model yet, so it never turns up as a plain box
      if ((entry.kind === 'gift' || entry.kind === 'request') && typeof lookUpItemModel === 'function') {
        (splitItemList(entry.name) || [entry.name]).forEach(n => lookUpItemModel(n));
      }
      savePersistentBrainState();
      renderAllUI();
      showToast(entry.bought ? `📮 ${entry.name}, bought at ${entry.from}, is at the post office. Kelo-1 will pick it up when he chooses.` : `📮 Your ${entry.kind === 'message' ? 'letter' : entry.kind} is at the post office. Kelo-1 will pick it up when he chooses.`);
      if (typeof onCompanionParcelArrival === 'function') onCompanionParcelArrival(entry);
      return entry;
    }

// Resolves true once he is really there (within the arrival tolerance of where he was sent), false when the
// time ran out or the walk gave up on the way (walkGiveUp in js/scene.js stops him where he stands, which
// ends the wait at once): a caller that then puts him somewhere must check this, never jump the gap.
function arrivalNear(p) {
      return Math.max(0.6, typeof arrivalRadius === 'function' ? arrivalRadius(p) + 0.15 : 0);
    }
function keloArrivedAt(p, slack = 0) {
      return Boolean(p && state.botPos) && Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z) < arrivalNear(p) + slack;
    }

// The indoor walk takes Kelo away from the exterior map pin.
function mailOfficeVisit() {
      return typeof interiorVisitNow !== 'undefined' && interiorVisitNow?.key === 'post_office'
        ? interiorVisitNow : null;
    }

// How long a walk to p may take before he gives up: never less than the way there needs, wherever he sets out from (some 6 u a
// second, round things and all three times that). A caller's 60 s was too short from town to the asphalt plant: 46 s of walking
// when nothing was in the way, and the job was dropped on its doorstep (BUG-341)
function keloWalkTime(p, ms) {
      const far = state.riding ? 0 : Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z);
      return far > 20 ? Math.max(ms, 15000 + far * 500) : ms;
    }
function waitForArrival(timeoutMs = 15000) {
      const goal = { x: state.targetPos.x, z: state.targetPos.z };
      timeoutMs = keloWalkTime(goal, timeoutMs);
      return new Promise(resolve => {
        let last = Date.now(), spent = 0, shut = 0; waitForArrival.need = false;
        // (a walk something waits for is not turned back in the snow: js/seasons.js)
        const awaited = n => { if (typeof snowWalkAwaited === 'function') snowWalkAwaited(n); };
        const done = there => { awaited(-1); resolve(there); };
        awaited(1);
        const check = () => {
          const now = Date.now();
          // (through deep snow he is slower, and so is the clock: js/seasons.js)
          // (seeing to his snowshoes or the farm's gate, he walks to and fro on his own account: js/holds.js)
          // (a shut way: a minute of it at the most when he is thirsty, hungry or due in bed, js/needs.js. The job is tried again like any that could not be done)
          if (typeof wayWaiting === 'function' && wayWaiting()) {
            shut += now - last;
            if (shut > NEED_WAIT_MS && needOverWaiting(now)) { waitForArrival.need = true; state.targetPos = { x: state.botPos.x, z: state.botPos.z }; done(false); return; }
          }
          if (typeof keloSeeingTo === 'function' && keloSeeingTo()) { last = now; setTimeout(check, 250); return; }
          spent += (now - last) * (typeof snowWalkClock === 'function' ? snowWalkClock() : 1);
          last = now;
          const d = Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z);
          // A target inside a building's footprint is reached at its edge (arrivalRadius in scene.js)
          // Hand off to the interior wait as soon as he enters the building (there: true).
          const entered = state.isCollectingMail && mailOfficeVisit() &&
            state.targetPos.x === TOWN_LOCATIONS.post_office.x && state.targetPos.z === TOWN_LOCATIONS.post_office.z;
          if (entered) done(true);
          else if (d < arrivalNear(state.targetPos) || spent > timeoutMs) done(keloArrivedAt(goal, 0.3));
          else setTimeout(check, 250);
        };
        check();
      });
    }

// Commit alongside the inventory, album or note change, before waiting for a
// reaction. The mailbox entry itself is the receipt guard across saves.
function finishMailDelivery(parcel) {
      const index = state.mailbox.indexOf(parcel);
      if (index < 0) return;
      state.mailbox.splice(index, 1);
      state.lettersReceived = (state.lettersReceived || 0) + 1;
      parcelImages.delete(parcel.id);
      savePersistentBrainState();
    }

async function openPhotoParcel(parcel) {
      const image = parcelImages.get(parcel.id) || null;
      const caption = parcel.note;
      const time = parcel.time;
      const albumEntries = parcel.thumbs.map(thumb => ({ parcelId: parcel.id, thumb, caption, from: parcel.from, palette: parcel.palette || [], time, reaction: '' }));
      // Album storage is separate from the mailbox. A reload between writes
      // can replay the same parcel, so replace its entries by ID.
      const previous = state.photoAlbum;
      state.photoAlbum = albumEntries.concat(previous.filter(p => !parcel.id || p.parcelId !== parcel.id));
      if (!albumEntries.length || !savePhotoAlbum(albumEntries.length)) {
        state.photoAlbum = previous;
        return false;
      }
      const logEntry = { type: 'photo', name: parcel.name || 'A photo', category: 'photo', emoji: '📷', from: parcel.from, note: caption, time, reaction: '' };
      state.giftLog.unshift(logEntry);
      finishMailDelivery(parcel);
      recordVisitorMemory(parcel.from, `Sent me ${logEntry.name.toLowerCase()}${caption ? ` ("${caption.slice(0, 60)}")` : ''}.`);
      const palette = parcel.palette && parcel.palette.length ? ` The main colors are ${parcel.palette.join(' and ')}.` : '';
      await decideNextAction(
        `At the post office you opened ${logEntry.name.toLowerCase()} from ${parcel.from}${caption ? ` captioned "${caption}"` : ''}.${palette} Look at it and decide for yourself what, if anything, it makes you want to do, build, ask, or think about.`,
        `Photo from ${parcel.from}`,
        { focus: caption || 'photo', image: image || (parcel.palette ? { primaryHex: parcel.palette[0], secondaryHex: parcel.palette[1] || parcel.palette[0] } : null) }
      );
      logEntry.reaction = state.speechBubble;
      albumEntries.forEach(e => { e.reaction = state.speechBubble; });
      savePhotoAlbum(state.photoAlbum.length);
    }

// Check every line before any shop or roadwork handler changes inventory.
function mailKitReady(parcel) {
      let lines, expected;
      if (parcel.kind === 'jobkit') {
        const kit = parcel.jobKit;
        const req = kit && state.requestsToUser.find(r => r.id === kit.reqId);
        if (!req || !Array.isArray(req.lines)) return false;
        lines = kit.lines;
        // (a farm list's lines and the garage's have a kind of their own, l.fk, and are no roadwork gear: measured by that, no farm parcel was ever opened,
        // the fence posts, the tractor and the seed lay at the Post Office for good)
        expected = req.lines.filter(l => l.fk === 'supply' ? typeof FARM_SUPPLIES !== 'undefined' && FARM_SUPPLIES[l.key] : l.fk && l.fk !== 'rw' ? true : l.supply ? RW_SUPPLIES[l.key] : RW_GEAR[l.key]);
      } else if (parcel.kind === 'parts') {
        const kit = parcel.parts;
        if (!kit || typeof openPartsParcel !== 'function') return false;
        const project = buildProjectById(kit.project);
        if (!project) return true; // assembly.js keeps orphaned kits as materials
        lines = kit.lines;
        expected = bomListLines(project.bom, kit.sub);
      } else return true;
      if (!Array.isArray(lines) || !lines.length) return false;
      const allowed = new Map(expected.map(l => [l.id, l.qty]));
      return lines.every(line => {
        if (!Array.isArray(line)) return false;
        const [id, qty] = line;
        if (!Number.isFinite(qty) || qty <= 0 || !(qty <= allowed.get(id))) return false;
        return allowed.delete(id);
      });
    }

// What of his mail he can take now. Papers of a machine while something else stands on the pad, a kit that does not fit its list, a letter while he has
// twenty unread: they wait, and he does not go for them. (Such papers were taken up first, could not be opened and ended the trip: on seed 7 he went 17
// times from 20:02 on, 2586 u, for a full box out of which he took nothing.) What would not open though it looked right rests for an hour of his day.
const mailRests = new Map(), MAIL_REST_MS = 1800000;
function mailCanTake(m, now = Date.now()) {
      if (now - (mailRests.get(m.id) || -Infinity) < MAIL_REST_MS) return false;
      if (m.kind === 'message') return state.unopenedNotesQueue.length < NOTES_QUEUE_MAX;
      if (m.kind === 'linecrate') return !(typeof linePapersWait === 'function' && linePapersWait(m));
      return mailKitReady(m);
    }
function mailToTake() { const now = Date.now(); return (state.mailbox || []).filter(m => mailCanTake(m, now)); }

async function openParcel(parcel) {
      if (parcel.kind === 'message') {
        // Leave new mail at the office rather than evicting an unread note.
        if (state.unopenedNotesQueue.length >= NOTES_QUEUE_MAX) return false;
        // An already queued or read letter needs no second copy after a reload.
        if (!queueVisitorNote({ id: parcel.id ? 'parcel:' + parcel.id : '', sender: parcel.from, text: String(parcel.note || ''), timestamp: parcel.time })) return;
        finishMailDelivery(parcel);
        recordVisitorMemory(parcel.from, `Mailed me a letter: "${parcel.note.slice(0, 70)}"`);
        const logEntry = { type: 'letter', name: 'Letter', category: 'letter', emoji: '✉️', from: parcel.from, note: parcel.note.slice(0, 200), time: parcel.time, reaction: '' };
        state.giftLog.unshift(logEntry);
        await processNextUnopenedVisitorNote();
        logEntry.reaction = state.speechBubble;
      } else if (parcel.kind === 'photo') {
        return openPhotoParcel(parcel);
      } else if (parcel.kind === 'parts' && typeof openPartsParcel === 'function') {
        // A parts kit from one of his lists (js/assembly.js)
        return openPartsParcel(parcel);
      } else {
        return receiveItem(parcel.name, parcel.category, parcel.from, parcel.note, {
          type: parcel.kind === 'request' ? 'request' : 'gift', emoji: parcel.emoji, bought: parcel.bought === true,
          onReceived: () => finishMailDelivery(parcel)
        });
      }
    }

// Kelo-1 walks to the post office and opens all there is for him. He only does this when he chooses to.
// What he takes in his hands for a piece of mail: { model, thing (as it stands on the pick-up table: a gift in its box), box, table }. One and
// the same from the table (js/items3d.js renderPostOfficeParcels3D) to his hands: the little parcel out of his box was a big one at once.
const mailThings = new Map();
function mailThing(parcel) {
      const had = mailThings.get(parcel.id); if (had) return had;
      // A vehicle is too big to carry: it gets parked, and he walks home with the keys
      const keys = parcel.kind !== 'message' && typeof vehicleTypeFor === 'function' && vehicleTypeFor(parcel.name);
      // (heavy goods wait in a crate on the pad outside: he takes the delivery slip, js/cratepad.js)
      const slip = !keys && parcel.kind === 'request' && typeof poCrateTakes === 'function' && poCrateTakes(parcel.name);
      const model = buildItemModel3D(parcel.kind === 'message' ? 'Letter' : keys ? 'keys' : slip ? 'A delivery slip' : parcel.name, { kind: parcel.kind, thumb: parcel.thumbs && parcel.thumbs[0], label: false });
      const gift = parcel.kind === 'gift' && !keys && typeof unboxInHands === 'function', table = parcel.kind !== 'message';
      if (gift && !keys || (table && !keys && !slip && model.scale.x === 1 && !model.userData.ownSize)) lifeSize(model, parcel.full && !gift ? Infinity : 1.4);
      const box = gift ? giftBoxAround(model) : null, T = { model, box, thing: box || model, table };
      mailThings.set(parcel.id, T);
      return T;
    }
// Out to the pick-up table with the slip from his box, his parcel up in both hands, and a step back with it. False: it does not stand there.
async function mailTakeAtTable(T) {
      const thing = T.thing, by = thing.parent;
      if (!T.table || !by || by !== parcelDisplayGroup || typeof keloHandoffSettled !== 'function') return false;
      // (its name tag off: counted with it, he held a small thing 27 cm beside where it is)
      thing.children.filter(o => o.userData.isLabel).forEach(o => { thing.remove(o); o.traverse(q => { if (q.geometry) q.geometry.dispose(); }); });
      const p = thing.getWorldPosition(new THREE.Vector3()), size = new THREE.Box3().setFromObject(thing), mid = (size.min.x + size.max.x) / 2, spot = { x: mid, z: PICKUP_TABLE.z + 1.5 };
      if (keloHand.placeholder) keloHand.placeholderAt = Date.now() + 120000;
      if (!(await walkThere(spot, 'the pick-up table')) || thing.parent !== by) return false;
      const face = async a => { state.botRotY = a; for (let i = 0; i < 30 && Math.abs(Math.atan2(Math.sin(keloGroup.rotation.y - a), Math.cos(keloGroup.rotation.y - a))) > 0.1; i++) await sleep(60); };
      await face(Math.atan2(mid - state.botPos.x, (size.min.z + size.max.z) / 2 - state.botPos.z));
      // (the slip laid down first, where his parcel stood on it)
      const slip = keloHand.placeholder;
      if (slip) {
        keloHand.placeholder = null; slip.userData.popOk = 'the slip, out of his hand'; scene.attach(slip);
        const from = slip.position.clone(), q0 = slip.quaternion.clone(), at = new THREE.Vector3(size.min.x > PICKUP_TABLE.x - 1.7 ? size.min.x - 0.16 : size.max.x + 0.16, by.position.y + 0.012, PICKUP_TABLE.z + 0.55), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), h = new THREE.Vector3(), hand = () => ({ l: h.copy(slip.position), r: null });
        setKeloReach(hand);
        await keloTween(900, k => { const e = smoothstep(k); slip.position.lerpVectors(from, at, e); slip.position.y += 0.1 * Math.sin(Math.PI * e); slip.quaternion.slerpQuaternions(q0, q1, e); });
        clearKeloReach(hand);
        // (tidied away once he is well off)
        const iv = setInterval(() => { if (Math.hypot(keloGroup.position.x - at.x, keloGroup.position.z - at.z) < 14 || typeof farmHaulBoxUnseen === 'function' && !farmHaulBoxUnseen([at], 1, 2, true)) return; clearInterval(iv); scene.remove(slip); if (slip.geometry) slip.geometry.dispose(); }, 2000);
      }
      scene.attach(thing);
      setCarriedObject(thing, 0, { from: { x: p.x, y: p.y, z: p.z }, lies: true });
      await keloHandoffSettled();
      await walkThere({ x: mid, z: PICKUP_TABLE.z + 2.9 }, 'the pick-up table');
      await face(0);
      return carriedObject === thing;
    }

// The next parcel wants both his hands: a letter, the keys or a slip into his pocket, food is eaten, anything else he sets down in a row beside the
// table and takes it to the Storehouse from there (js/storehouse.js putAwayItems). It shrank away as he took the next one (BUG-708)
async function mailPutBy() {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null;
      if (!o) return;
      const name = o.userData.itemName;
      if (typeof jobOwed !== 'function' || !jobOwed(name)) { setCarriedObject(null, 0, { stow: true }); return; }
      carriedUntil = 0;
      const z = PICKUP_TABLE.z + 1.5, near = x => jobLaid.some(l => l.obj.parent && Math.hypot(l.obj.position.x - x, l.obj.position.z - z) < 1.1);
      const x = [2.6, 3.7, -2.6, -3.7, 4.8, -4.8].map(d => PICKUP_TABLE.x + d).find(q => !near(q) && !(typeof pointBlocked === 'function' && (pointBlocked(q, z, { x: 999, z: 999 }) || pointBlocked(q, z + 0.8, { x: 999, z: 999 }))));
      if (x !== undefined) await walkThere({ x, z: z + 0.8 }, 'the pick-up table');
      if (carriedObject !== o) return;
      state.botRotY = Math.PI;
      for (let i = 0; i < 30 && Math.cos(keloGroup.rotation.y - Math.PI) < 0.99; i++) await sleep(60);
      await jobToolDown();
    }

async function pickUpMail(originLabel = 'Checking the Mail') {
      if (state.isCollectingMail || state.isBusy || state.isBuilding || state.isPracticing || !mailToTake().length) return false;
      state.isCollectingMail = true;
      if (typeof preloadRealModel === 'function') mailToTake().forEach(m => { if (m.kind !== 'message' && m.name) Promise.resolve(preloadRealModel(m.name)).catch(() => {}); });
      try {
        { const list = mailToTake(), n = list.length, first = list[0], what = first ? (first.kind === 'message' ? `a letter from ${first.from}` : first.name ? String(first.name).slice(0, 40).toLowerCase() : `a parcel from ${first.from}`) : 'my mail';
        directKeloToActivity('post_office', pick([`Walked to the post office to see what people sent (${n} waiting).`, `Off to the post office: ${what}${n > 1 ? ` and ${n - 1} more` : ''} waiting for me.`, `The post office had ${n === 1 ? 'something' : `${n} things`} for me, starting with ${what}.`, `I went down for the mail. ${n === 1 ? 'Just one' : `${n} things`} waiting, ${what} first.`]), originLabel); }
        const office = TOWN_LOCATIONS.post_office;
        const distanceToOffice = () => Math.hypot(state.botPos.x - office.x, state.botPos.z - office.z);
        // Slow frames can stretch the walk. Allow one more wait only for a trip
        // still headed to the office that has made measurable progress.
        const startDistance = distanceToOffice();
        await waitForArrival(90000);
        if (!mailOfficeVisit() && distanceToOffice() >= 0.6 && distanceToOffice() < startDistance - 0.5 &&
            state.targetPos?.x === office.x && state.targetPos.z === office.z) {
          await waitForArrival(90000);
        }
        const radius = typeof arrivalRadius === 'function' ? arrivalRadius(office) + 0.15 : 0.6;
        const visit = mailOfficeVisit();
        if (visit) {
          if (!visit.readyAt || visit.leaving || state.targetPos?.x !== office.x || state.targetPos.z !== office.z) return false;
        } else if (!(distanceToOffice() < Math.max(0.6, radius))) return false;
        // Each parcel leaves the mailbox only as he opens it: a reload or an error mid-trip keeps the rest waiting
        // (what a machine of the board line waits for first)
        const parcels = state.mailbox.slice().sort((p, q) => (q.kind === 'linecrate') - (p.kind === 'linecrate'));
        // (a new printer last: it goes straight from his arms to its bench, BUG-699)
        if (typeof isPrinterName === 'function') { const trip = parcels.splice(0), big = m => m.kind !== 'message' && isPrinterName(m.name); parcels.unshift(...trip.filter(m => !big(m)), ...trip.filter(big)); }
        let skipped = false;
        renderAllUI();
        let delivered = 0;
        for (const parcel of parcels) {
          try {
            if (!mailCanTake(parcel)) { skipped = true; continue; }
            // He picks up the actual item and carries it; food gets eaten, so he only holds it briefly
            if (typeof setCarriedObject === 'function') {
              const isFood = categorizeItem(parcel.name, parcel.category) === 'food';
              await mailPutBy();
              const T = mailThing(parcel), taken = await mailTakeAtTable(T);
              mailThings.delete(parcel.id);
              if (T.box) {
                // Gifts come wrapped: he opens the box and takes the real thing out
                state.moodEmoji = '🎁';
                state.moodTitle = `Unwrapping ${String(parcel.name).replace(/^(an?|the)\s+/i, '')}`.slice(0, 80);
                renderAllUI();
                await unboxInHands(T.model, T.box);
                if (isFood) setTimeout(() => setCarriedObject(null), 4000);
              } else if (taken) {
                carriedUntil = Date.now() + (isFood ? 4000 : 30000);
              } else {
                setCarriedObject(T.model, parcel.kind === 'message' || isFood ? 4000 : 30000);
              }
            }
            if (!state.mailbox.includes(parcel)) continue;
            const result = await openParcel(parcel);
            // (his own now, with a shelf to go to: in his hands until he sets it down, not until the clock runs out)
            if (typeof jobOwed === 'function' && typeof carriedObject !== 'undefined' && carriedObject && jobOwed(carriedObject.userData.itemName)) carriedUntil = 0;
            if (result === false || result === null) { mailRests.set(parcel.id, Date.now()); skipped = true; continue; }   // (the others behind it all the same)
            finishMailDelivery(parcel);
          } catch (error) {
            if (state.mailbox.includes(parcel)) {
              console.warn('Parcel still waiting at the Post Office', error);
              mailRests.set(parcel.id, Date.now()); skipped = true;
              continue;
            }
            console.warn('Parcel received but follow-up failed', error);
          }
          delivered++;
        }
        if (skipped) {
          showToast('Mail is still waiting. Kelo-1 will try again on his next visit.');
        } else if (delivered) {
          showToast(`📬 Kelo-1 picked up ${delivered} item${delivered === 1 ? '' : 's'} from the post office`);
        }
        savePersistentBrainState();
        renderAllUI();
        // New things go to the Storehouse once he is free
        if (state.unstoredItems.length && typeof putAwayItems === 'function') doWhenFree(putAwayItems, { key: 'putaway', first: true, delayMs: 500 });   // (what is in his hands before anything else)
        return delivered > 0;
      } finally {
        state.isCollectingMail = false;
        if (typeof jobKeptGo === 'function') jobKeptGo();   // (in the same moment: nothing else begins with it in his arms)
      }
    }

// A visitor rings the post office bell. It's a nudge, not an order.
function ringPostOfficeBell() {
      if (state.mailbox.length === 0) {
        showToast('📭 No mail waiting for Kelo-1 right now.');
        return;
      }
      if (!mailToTake().length) {
        showToast('📮 What lies there for Kelo-1 has to wait: he cannot take it yet.');
        return;
      }
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isCollectingMail || Math.random() < 0.3) {
        state.speechBubble = `I heard the post office bell! I'll pick up the mail after I finish "${state.moodTitle}".`;
        renderAllUI();
        showToast('🔔 Kelo-1 heard the bell. He will go when he is ready.');
        return;
      }
      pickUpMail('Heard the Post Office Bell');
    }

// How likely he is to go check the mail on an autonomous tick
function mailPickupChance() {
      const n = mailToTake().length;
      return n ? Math.min(0.8, 0.3 + n * 0.1) : 0;
    }
