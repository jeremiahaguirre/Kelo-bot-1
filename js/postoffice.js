// Kelo-bot-1 — js/postoffice.js
// Loaded after agent.js. The Okanagan Post Office: everything people send Kelo-1 (messages,
// gifts, photos) waits here as mail until HE decides to walk over and pick it up. His own
// requests and questions go out from here as letters to the people watching.

const MAX_MAILBOX = 20;
const MAX_PARCELS_PER_TRIP = 3;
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
      showToast(`📮 Your ${entry.kind === 'message' ? 'letter' : entry.kind} is at the post office. Kelo-1 will pick it up when he chooses.`);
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
function waitForArrival(timeoutMs = 15000) {
      const goal = { x: state.targetPos.x, z: state.targetPos.z };
      return new Promise(resolve => {
        const started = Date.now();
        const check = () => {
          const d = Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z);
          // A target inside a building's footprint is reached at its edge (arrivalRadius in scene.js)
          if (d < arrivalNear(state.targetPos) || Date.now() - started > timeoutMs) resolve(keloArrivedAt(goal, 0.3));
          else setTimeout(check, 250);
        };
        check();
      });
    }

async function openPhotoParcel(parcel) {
      const image = parcelImages.get(parcel.id) || null;
      parcelImages.delete(parcel.id);
      const caption = parcel.note;
      const time = parcel.time;
      const albumEntries = parcel.thumbs.map(thumb => ({ thumb, caption, from: parcel.from, palette: parcel.palette || [], time, reaction: '' }));
      state.photoAlbum.unshift(...albumEntries);
      const logEntry = { type: 'photo', name: parcel.name || 'A photo', category: 'photo', emoji: '📷', from: parcel.from, note: caption, time, reaction: '' };
      state.giftLog.unshift(logEntry);
      recordVisitorMemory(parcel.from, `Sent me ${logEntry.name.toLowerCase()}${caption ? ` ("${caption.slice(0, 60)}")` : ''}.`);
      const palette = parcel.palette && parcel.palette.length ? ` The main colors are ${parcel.palette.join(' and ')}.` : '';
      await decideNextAction(
        `At the post office you opened ${logEntry.name.toLowerCase()} from ${parcel.from}${caption ? ` captioned "${caption}"` : ''}.${palette} Look at it and decide for yourself what, if anything, it makes you want to do, build, ask, or think about.`,
        `Photo from ${parcel.from}`,
        { focus: caption || 'photo', image: image || (parcel.palette ? { primaryHex: parcel.palette[0], secondaryHex: parcel.palette[1] || parcel.palette[0] } : null) }
      );
      logEntry.reaction = state.speechBubble;
      albumEntries.forEach(e => { e.reaction = state.speechBubble; });
      if (typeof savePhotoAlbum === 'function') savePhotoAlbum();
    }

async function openParcel(parcel) {
      if (parcel.kind === 'message') {
        // (already read, say after a reload mid mail run: he doesn't read it twice)
        if (!queueVisitorNote({ id: parcel.id ? 'parcel:' + parcel.id : '', sender: parcel.from, text: String(parcel.note || ''), timestamp: parcel.time })) return;
        recordVisitorMemory(parcel.from, `Mailed me a letter: "${parcel.note.slice(0, 70)}"`);
        const logEntry = { type: 'letter', name: 'Letter', category: 'letter', emoji: '✉️', from: parcel.from, note: parcel.note.slice(0, 200), time: parcel.time, reaction: '' };
        state.giftLog.unshift(logEntry);
        await processNextUnopenedVisitorNote();
        logEntry.reaction = state.speechBubble;
      } else if (parcel.kind === 'photo') {
        await openPhotoParcel(parcel);
      } else if (parcel.kind === 'parts' && typeof openPartsParcel === 'function') {
        // A parts kit from one of his lists (js/assembly.js)
        await openPartsParcel(parcel);
      } else {
        await receiveItem(parcel.name, parcel.category, parcel.from, parcel.note, { type: parcel.kind === 'request' ? 'request' : 'gift', emoji: parcel.emoji });
      }
    }

// Kelo-1 walks to the post office and opens a few parcels. He only does this when he chooses to.
async function pickUpMail(originLabel = 'Checking the Mail') {
      if (state.mailbox.length === 0 || state.isCollectingMail || state.isBusy || state.isBuilding || state.isPracticing) return false;
      state.isCollectingMail = true;
      try {
        { const n = state.mailbox.length, first = state.mailbox[0], what = first ? (first.kind === 'message' ? `a letter from ${first.from}` : first.name ? String(first.name).slice(0, 40).toLowerCase() : `a parcel from ${first.from}`) : 'my mail';
        directKeloToActivity('post_office', pick([`Walked to the post office to see what people sent (${n} waiting).`, `Off to the post office: ${what}${n > 1 ? ` and ${n - 1} more` : ''} waiting for me.`, `The post office had ${n === 1 ? 'something' : `${n} things`} for me, starting with ${what}.`, `I went down for the mail. ${n === 1 ? 'Just one' : `${n} things`} waiting, ${what} first.`]), originLabel); }
        await waitForArrival();
        // Each parcel leaves the mailbox only as he opens it: a reload or an error mid-trip keeps the rest waiting
        const parcels = state.mailbox.slice(0, MAX_PARCELS_PER_TRIP);
        renderAllUI();
        showToast(`📬 Kelo-1 picked up ${parcels.length} item${parcels.length > 1 ? 's' : ''} from the post office`);
        for (const parcel of parcels) {
          // He picks up the actual item and carries it; food gets eaten, so he only holds it briefly
          if (typeof setCarriedObject === 'function') {
            const isFood = categorizeItem(parcel.name, parcel.category) === 'food';
            // A vehicle is too big to carry: it gets parked, and he walks home with the keys
            const carried = parcel.kind !== 'message' && typeof vehicleTypeFor === 'function' && vehicleTypeFor(parcel.name) ? 'keys' : parcel.name;
            const model = buildItemModel3D(parcel.kind === 'message' ? 'Letter' : carried, { kind: parcel.kind, thumb: parcel.thumbs && parcel.thumbs[0], label: false });
            if (parcel.kind === 'gift' && typeof unboxInHands === 'function') {
              // Gifts come wrapped: he opens the box and takes the real thing out
              state.moodEmoji = '🎁';
              state.moodTitle = `Unwrapping ${String(parcel.name).replace(/^(an?|the)\s+/i, '')}`.slice(0, 80);
              renderAllUI();
              lifeSize(model, 1.4);
              await unboxInHands(model);
              if (isFood) setTimeout(() => setCarriedObject(null), 4000);
            } else {
              setCarriedObject(model, parcel.kind === 'message' || isFood ? 4000 : 30000);
            }
          }
          const at = state.mailbox.indexOf(parcel);
          if (at < 0) continue;
          state.mailbox.splice(at, 1);
          state.lettersReceived = (state.lettersReceived || 0) + 1;
          savePersistentBrainState();
          try { await openParcel(parcel); } catch (e) { console.warn('Could not open a parcel', e); }
        }
        savePersistentBrainState();
        renderAllUI();
        // New things go to the Storehouse once he is free
        if (state.unstoredItems.length && typeof putAwayItems === 'function') doWhenFree(putAwayItems, { key: 'putaway' });
        return true;
      } finally {
        state.isCollectingMail = false;
      }
    }

// A visitor rings the post office bell. It's a nudge, not an order.
function ringPostOfficeBell() {
      if (state.mailbox.length === 0) {
        showToast('📭 No mail waiting for Kelo-1 right now.');
        return;
      }
      if (state.isBusy || state.isCollectingMail || Math.random() < 0.3) {
        state.speechBubble = `I heard the post office bell! I'll pick up the mail after I finish "${state.moodTitle}".`;
        renderAllUI();
        showToast('🔔 Kelo-1 heard the bell. He will go when he is ready.');
        return;
      }
      pickUpMail('Heard the Post Office Bell');
    }

// How likely he is to go check the mail on an autonomous tick
function mailPickupChance() {
      if (state.mailbox.length === 0) return 0;
      return Math.min(0.8, 0.3 + state.mailbox.length * 0.1);
    }
