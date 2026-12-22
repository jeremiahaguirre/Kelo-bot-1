// Kelo-bot-1 — js/takeout.js
// Loaded after viewer.js. Things don't have to stay put away: Kelo-1 can take a sculpture or a
// painting back out of his Museum, either to stand it out in the valley again or to throw it in the
// Disposal Pit, and take anything off his Storehouse shelves to use it or throw it out (the
// Storehouse side uses fetchFromStorehouse and disposeItem, which already go down to the basements).
// The visitor can suggest either from the shelf viewer; he does it when he's free.

// A sculpture or painting in the Museum, matched by its title or painted words
function findMuseumPiece(name) {
      const want = String(name || '').trim().toLowerCase().replace(/^["']|["']$/g, '');
      if (!want) return null;
      const sculpture = allMuseumSculptures().find(c => String(c.title || '').toLowerCase() === want);
      if (sculpture) return { kind: 'sculpture', piece: sculpture, label: sculpture.title };
      const painting = allMuseumPaintings().find(m => String(m.text || '').toLowerCase() === want);
      if (painting) return { kind: 'painting', piece: painting, label: `"${painting.text}" painting` };
      return null;
    }

// purpose: 'display' (stand it out in the valley again) or 'dispose' (throw it in the pit)
async function takeOutOfMuseum(name, purpose = 'display', why = '', originLabel = 'Rearranging the Museum') {
      const found = findMuseumPiece(name);
      if (!found || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (purpose === 'display' && found.kind === 'painting') purpose = 'dispose'; // paintings only hang indoors
      state.isPracticing = true;
      try {
        state.currentLocKey = 'museum';
        state.customPlaceName = null;
        state.targetPos = { ...MUSEUM_DOOR };
        state.moodEmoji = '🏛️';
        state.moodTitle = `Fetching ${found.label} from the Museum`.slice(0, 80);
        renderAllUI();
        if (!(await walkThere(MUSEUM_DOOR, 'the Museum'))) return false;
        // In to its plinth or wall (down the stairs if it's on a lower floor) and into his arms
        const carried = found.kind === 'sculpture' ? buildCreationGroup(found.piece) : null;
        if (typeof takeFromMuseum === 'function') {
          await takeFromMuseum(found, () => {
            if (found.kind === 'sculpture') return lifeSize(buildCreationGroup(found.piece), 1.4);
            const frame = buildMuseumFrame(found.piece);
            frame.scale.setScalar(0.55);
            return frame;
          });
        }
        if (found.kind === 'sculpture') {
          state.inventedCreations = state.inventedCreations.filter(c => c !== found.piece);
        } else {
          state.murals = state.murals.filter(m => m !== found.piece);
        }
        renderMuseum3D();
        // Nowhere to put it: it goes back where it was, he never leaves it lying or loses it
        const putBack = async () => {
          await walkThere(MUSEUM_DOOR, 'the Museum');
          if (found.kind === 'sculpture') state.inventedCreations.unshift(found.piece); else state.murals.unshift(found.piece);
          renderMuseum3D();
          savePersistentBrainState();
          state.speechBubble = `I couldn't get there with ${found.label}, so it goes back in the Museum.`;
          renderAllUI();
          return false;
        };
        if (carried && typeof setCarriedObject === 'function') setCarriedObject(lifeSize(carried, 1.4));
        if (purpose === 'dispose') {
          state.moodTitle = `Taking ${found.label} to the Disposal Pit`.slice(0, 80);
          renderAllUI();
          await travelTo(PIT_EDGE, 'Taking it out to the Disposal Pit');
          if (Math.hypot(state.botPos.x - PIT_EDGE.x, state.botPos.z - PIT_EDGE.z) > 2 && !(await walkThere(PIT_EDGE, 'the Disposal Pit'))) return await putBack();
          // Thrown out for good: its saved pictures go too (as when a painting sells, js/shopkeeping.js)
          if (found.kind === 'painting' && found.piece.id && typeof forgetPaintingImages === 'function') forgetPaintingImages(found.piece.id);
          if (typeof setCarriedObject === 'function') setCarriedObject(null);
          const thrown = found.kind === 'sculpture' ? lifeSize(buildCreationGroup(found.piece), 1.4) : new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 0.06), new THREE.MeshStandardMaterial({ color: 0xb8860b }));
          await dropIntoPit(thrown, { x: state.botPos.x, y: getIslandGroundHeight(state.botPos.x, state.botPos.z) + 1.1, z: state.botPos.z });
          state.disposedItems.unshift({ name: found.label, at: Date.now(), why: String(why).slice(0, 160) });
          state.speechBubble = `I let ${found.label} go. Making it was the important part.`;
        } else {
          // Out past the edge of town, where it can stand in the open again
          const spot = typeof buildSpot === 'function' ? buildSpot() : { x: TOWN.minX - 6, z: 0 };
          state.targetPos = { x: spot.x - 1.6, z: spot.z };
          state.moodTitle = `Carrying ${found.label} out into the valley`.slice(0, 80);
          renderAllUI();
          if (!(await walkThere({ x: spot.x - 1.6, z: spot.z }, 'a spot in the valley'))) return await putBack();
          if (typeof setCarriedObject === 'function') setCarriedObject(null);
          Object.assign(found.piece, { inMuseum: false, x: spot.x, z: spot.z, createdTime: 'Back out in the valley' });
          state.inventedCreations.unshift(found.piece);
          spawnEmergent3DObjectInWorld(found.piece, false);
          state.speechBubble = `${found.label} gets some fresh air out here. It looks different in the open.`;
        }
        state.diaryEntries.unshift({
          time: originLabel, location: purpose === 'dispose' ? 'the Disposal Pit' : 'the valley', mood: purpose === 'dispose' ? `🗑️ Let go of ${found.label}` : `🏛️ Took ${found.label} out`,
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I took ${found.label} out of my Museum ${purpose === 'dispose' ? 'and threw it in the Disposal Pit' : 'and stood it out in the valley again'}. ${why}`.trim()
        });
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.isPracticing = false;
      }
    }

// Take something off the Storehouse shelves to use it: he fetches it and uses it for what it's for
// (`purpose` is what he means to do with it; something it can't do, and he says so: js/itemuse.js)
async function takeOutToUse(name, why = '', purpose = '') {
      const item = findOwnedName(name);
      if (!item) return false;
      if (typeof useItemFor === 'function') return useItemFor(item, purpose, why, 'Took It Out to Use');
      const hobby = state.hobbies.find(h => h.tool === item) || (typeof hobbyForItem === 'function' && hobbyForItem(item) ? findHobby(hobbyForItem(item).name) : null);
      if (hobby && typeof practiceHobby === 'function') return practiceHobby(hobby, 'Took It Out to Use');
      const telescope = /telescope/i.test(item) && typeof stargaze === 'function';
      if (telescope) return stargaze('Took It Out to Use');
      // Otherwise he fetches it and decides for himself what to do with it
      if (state.isBusy || state.isBuilding || state.isPracticing) return false;
      state.isPracticing = true;
      try { if (typeof fetchFromStorehouse === 'function') await fetchFromStorehouse(item); } finally { state.isPracticing = false; }
      return decideNextAction(`You just took the ${item} off your Storehouse shelf${why ? ` (${why})` : ''}. Use it however you like.`, 'Took Something Out', { focus: item });
    }
