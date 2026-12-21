// Kelo-bot-1 — js/longterm-data.js
// Complete persistent multi-year progression systems (#1–#50 except #7).

(function initKeloLongTermData() {
  const LT_KEY = 'kelo_longterm_v1';

  const MEGA_PROJECTS = [
    { id: 'lighthouse', title: 'Okanagan Island Lighthouse', desc: 'A guiding beacon on the southern point.', icon: '🗼', cost: 400, steps: 4 },
    { id: 'observatory', title: 'Hilltop Solar Observatory', desc: 'Telescope dome for stargazing & solar research.', icon: '🔭', cost: 650, steps: 5 },
    { id: 'ferry_pier', title: 'Okanagan Ferry Pier', desc: 'Expanded timber pier for lakeside voyages.', icon: '⛴️', cost: 900, steps: 5 },
    { id: 'foothill_bridge', title: 'Foothill Scenic Footbridge', desc: 'Steel footbridge carrying the foothill trail over the quarry haul road.', icon: '🌉', cost: 500, steps: 4 },
    { id: 'boathouse_restore', title: 'Old Boathouse Restoration', desc: 'Restores the weathered shoreline boathouse.', icon: '🏚️', cost: 550, steps: 4 },
    { id: 'indie_film', title: 'LA Indie Short Film', desc: 'Co-produce and star in Kelo-1’s own short film.', icon: '🎞️', cost: 1200, steps: 6 }
  ];

  const LA_CAREER_RANKS = [
    { rank: 0, title: 'Background Extra', minGigs: 0, payBonus: 0 },
    { rank: 1, title: 'Commercial Actor', minGigs: 2, payBonus: 25 },
    { rank: 2, title: 'Indie Feature Lead', minGigs: 5, payBonus: 65 },
    { rank: 3, title: 'Award-Nominated Star', minGigs: 10, payBonus: 140 }
  ];

  const FESTIVALS = [
    { season: 'Spring', id: 'spring_blossom', title: 'Spring Blossom Market', icon: '🌸', keepsake: 'Blossom Lantern' },
    { season: 'Summer', id: 'summer_regatta', title: 'Summer Pier Regatta', icon: '⛵', keepsake: 'Regatta Pennant' },
    { season: 'Autumn', id: 'autumn_harvest', title: 'Autumn Harvest Fair', icon: '🎃', keepsake: 'Harvest Wreath' },
    { season: 'Winter', id: 'winter_solstice', title: 'Winter Solstice Lights', icon: '❄️', keepsake: 'Solstice Star' }
  ];

  const FIELD_SPECIES = [
    // Only animals that live in his world: each is written in when he really sees one (js/wildlife.js,
    // the LA gulls in js/lacoast.js). (Older saves may still hold eagle/fox/whale entries; they are not listed.)
    { id: 'mule_deer', name: 'Mule Deer', season: 'All year', area: 'West Meadow', icon: '🦌' },
    { id: 'robin', name: 'American Robin', season: 'Spring to autumn', area: 'West Meadow', icon: '🐦' },
    { id: 'chickadee', name: 'Black-capped Chickadee', season: 'All year', area: 'West Meadow', icon: '🐦' },
    { id: 'stellers_jay', name: "Steller's Jay", season: 'All year', area: 'West Meadow', icon: '🐦' },
    { id: 'meadowlark', name: 'Western Meadowlark', season: 'March to October', area: 'West Meadow', icon: '🐦' },
    { id: 'red_tailed_hawk', name: 'Red-tailed Hawk', season: 'All year', area: 'Valley sky', icon: '🦅' },
    { id: 'western_gull', name: 'Western Gull', season: 'All year', area: 'LA Beach', icon: '🕊️' },
    { id: 'aurora', name: 'Winter Aurora Borealis', season: 'Winter', area: 'Kelowna Sky', icon: '🌌' },
    { id: 'meteor', name: 'Perseid Meteor Streak', season: 'Summer', area: 'Night Sky', icon: '☄️' }
  ];

  const REGULARS = [
    { id: 'maya', name: 'Maya (Artisan Baker)', fav: 'food', note: 'Loves fresh farm & kitchen goods.' },
    { id: 'liam', name: 'Liam (Harbor Pilot)', fav: 'gadget', note: 'Collects brass compasses & beacons.' },
    { id: 'chloe', name: 'Chloe (Studio Prop Lead)', fav: 'craft', note: 'Always hunting custom workshop props.' }
  ];

  const LA_CONTACTS = [
    { id: 'director', name: 'Elena (Casting Director)', role: 'Sunset Studio', line: 'Always has a callback ready for Kelo-1.' },
    { id: 'surfer', name: 'Kai (Pier Surf Coach)', role: 'Pacific Pier', line: 'Teaches new cutbacks & barrel rides.' },
    { id: 'barista', name: 'Mateo (Sunset Roasters)', role: 'Hollywood Blvd', line: 'Saves Kelo-1’s favorite oat cortado.' }
  ];

  const VINYL_TRACKS = ['Okanagan Lo-Fi', 'Pier Sunset Synth', 'Rain on Cedar', 'Midnight Observatory'];
  const HOUSE_THEMES = ['cedar', 'alpine', 'midnight'];
  const DREAM_CHAPTERS = [
    'Chapter I: A lantern bobbing across misty Okanagan Lake.',
    'Chapter II: Footsteps on an unbuilt cedar bridge into the hills.',
    'Chapter III: A brass astrolabe humming inside a hilltop dome.',
    'Chapter IV: Neon reflections on wet Hollywood pavement.',
    'Chapter V: All roads leading back to a warm hearth at home.'
  ];
  const COMPANION_TRICK_POOL = ['Sit', 'Dock Greet', 'Spin', 'Boat Watch', 'Station Wait', 'High Five'];

  const SEASONAL_DEMAND = {
    Spring: { tag: 'garden', label: 'Garden & Terrarium Boom (+20%)' },
    Summer: { tag: 'coastal', label: 'Surf & Iced Drinks Rush (+20%)' },
    Autumn: { tag: 'woodwork', label: 'Cozy Woodwork & Pies (+20%)' },
    Winter: { tag: 'warmth', label: 'Lanterns & Espresso Season (+20%)' }
  };

  function defaultLongTerm() {
    return {
      townEra: 1,
      houseTheme: 'cedar',
      deskPhoto: 'Home at Okanagan Lake',
      radioTrack: VINYL_TRACKS[0],
      landmarks: [],
      megaProgress: {},
      megaCompleted: [],
      researchUnlocked: [],
      masterworks: 0,
      toolTier: 1,
      savedBlueprints: [],
      researchCount: 0,         // every idea he ever had: the lists above keep only the newest ones
      deepFinds: [],
      storageTier: 1,
      soilRichness: 1,
      savingsGoal: { title: 'LA penthouse', target: 1500 },   // (the penthouse at the top of a downtown LA tower)
      vehicleLivery: 'cobalt',
      vehicleTier: 1,
      laGigs: 0,
      laFilms: [],
      laLoftUnlocked: false,
      penthouseBoughtAt: 0,     // when he paid for the LA penthouse himself (js/lapenthouse.js); 0: never
      laExports: 0,
      surfTricks: 0,
      arcadeBest: 0,
      nightMarketTried: [],
      fieldGuide: {},
      companionTricks: ['Sit', 'Dock Greet'],
      festivalsAttended: [],
      timeCapsules: [],
      nicknames: [],
      keloQuestions: [
        'What should we build next in Kelowna?',
        'Want to take the train or visit LA soon?'
      ],
      dreamArcStep: 0,
      dreamArcDay: '',
      weatherForagedDay: '',
      photoFilter: 'none',
      stubFree: LT_STUB_FREE
    };
  }

  // Saves from before the timer stubs were removed hold progress those stubs invented (mega-projects
  // "built" by deducting cash, an LA loft, gigs and films, tool and soil levels, festivals). Once per save
  // (stubFree) those fields go back to their defaults; what the player did (arcade record, landmarks,
  // nicknames, capsules, field guide, sketches) stays.
  const LT_STUB_FREE = 1;
  function clearLegacyStubProgress(lt) {
    if ((Number(lt.stubFree) || 0) >= LT_STUB_FREE) return lt;
    const d = defaultLongTerm();
    ['megaCompleted', 'megaProgress', 'townEra', 'masterworks', 'toolTier', 'storageTier', 'soilRichness', 'deepFinds',
      'vehicleTier', 'laGigs', 'laFilms', 'laLoftUnlocked', 'laExports', 'surfTricks', 'nightMarketTried', 'companionTricks',
      'festivalsAttended', 'weatherForagedDay'].forEach(k => {
        // a penthouse he really paid for (a purchase on record) is his; only the old stub's flag is cleared
        if (k === 'laLoftUnlocked' && Number(lt.penthouseBoughtAt) > 0) return;
        lt[k] = d[k];
      });
    lt.stubFree = LT_STUB_FREE;
    return lt;
  }

  // One shared copy per storage: the Life panel, the arcade and the world all read and write the same
  // object, so one of them saving can no longer write a stale copy over another's change (an arcade
  // record or a field-guide sighting used to be lost at the next panel save). It also means the world
  // does not re-parse localStorage on every frame.
  const ltShared = new WeakMap();
  function loadLongTerm(storage) {
    if (storage && typeof storage === 'object') {
      const hit = ltShared.get(storage);
      if (hit) return hit;
      const fresh = parseLongTerm(storage);
      ltShared.set(storage, fresh);
      return fresh;
    }
    return parseLongTerm(storage);
  }

  // Re-read the saved copy into the shared object in place, so every holder (the Life panel, the arcade,
  // the world) has the new data and its next save writes that, not what was there before (save import)
  function reloadLongTerm(storage) {
    const cur = storage && typeof storage === 'object' ? ltShared.get(storage) : null;
    const fresh = parseLongTerm(storage);
    if (!cur) { if (storage && typeof storage === 'object') ltShared.set(storage, fresh); return fresh; }
    Object.keys(cur).forEach(k => { delete cur[k]; });
    Object.assign(cur, fresh);
    return cur;
  }

  function parseLongTerm(storage) {
    try {
      const raw = storage ? storage.getItem(LT_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return defaultLongTerm();
      const base = defaultLongTerm();
      // (saves from before the loft became the downtown penthouse keep their target, under the new name)
      if (parsed.savingsGoal && parsed.savingsGoal.title === 'LA Beach Loft') parsed.savingsGoal = { ...parsed.savingsGoal, title: base.savingsGoal.title };
      return trimIdeas(clearLegacyStubProgress({
        ...base,
        stubFree: 0,
        ...parsed,
        landmarks: Array.isArray(parsed.landmarks) ? parsed.landmarks : [],
        megaProgress: parsed.megaProgress && typeof parsed.megaProgress === 'object' ? parsed.megaProgress : {},
        megaCompleted: Array.isArray(parsed.megaCompleted) ? parsed.megaCompleted : [],
        researchUnlocked: Array.isArray(parsed.researchUnlocked) ? parsed.researchUnlocked : [],
        savedBlueprints: Array.isArray(parsed.savedBlueprints) ? parsed.savedBlueprints : [],
        deepFinds: Array.isArray(parsed.deepFinds) ? parsed.deepFinds : [],
        laFilms: Array.isArray(parsed.laFilms) ? parsed.laFilms : [],
        nightMarketTried: Array.isArray(parsed.nightMarketTried) ? parsed.nightMarketTried : [],
        fieldGuide: parsed.fieldGuide && typeof parsed.fieldGuide === 'object' ? parsed.fieldGuide : {},
        companionTricks: Array.isArray(parsed.companionTricks) ? parsed.companionTricks : base.companionTricks,
        festivalsAttended: Array.isArray(parsed.festivalsAttended) ? parsed.festivalsAttended : [],
        timeCapsules: Array.isArray(parsed.timeCapsules) ? parsed.timeCapsules : [],
        nicknames: Array.isArray(parsed.nicknames) ? parsed.nicknames : [],
        keloQuestions: Array.isArray(parsed.keloQuestions) ? parsed.keloQuestions : base.keloQuestions
      }));
    } catch { return defaultLongTerm(); }
  }

  // Field-guide sightings are written by other code too (js/wildlife.js, js/lacoast.js, js/longterm-world.js),
  // each straight to storage. Before an older copy is saved, take in what is stored: every species seen
  // there, with the higher count and the earlier first sighting. Returns the target.
  function mergeFieldGuide(target, source) {
    if (!target || !source || !source.fieldGuide) return target;
    if (!target.fieldGuide || typeof target.fieldGuide !== 'object') target.fieldGuide = {};
    for (const [id, seen] of Object.entries(source.fieldGuide)) {
      const mine = target.fieldGuide[id];
      if (!mine) target.fieldGuide[id] = { ...seen };
      else {
        mine.count = Math.max(Number(mine.count) || 1, Number(seen.count) || 1);
        if (seen.firstSeen && (!mine.firstSeen || seen.firstSeen < mine.firstSeen)) mine.firstSeen = seen.firstSeen;
      }
    }
    return target;
  }

  function saveLongTerm(lt, storage) {
    // (held off while an imported save waits for the reload: js/longterm-ui.js keloImportSaveAndReload)
    if (typeof brainSavesBlocked !== 'undefined' && brainSavesBlocked) return;
    try { if (storage) storage.setItem(LT_KEY, JSON.stringify(lt)); } catch {}
  }

  // keloLifeTally (js/polish.js) reads what he really did; in the browser bundle it is a global, in node
  // tests it comes from keloPolishApi
  function lifeTallyOf(s) {
    const fn = typeof keloLifeTally === 'function' ? keloLifeTally : (globalThis.keloPolishApi && globalThis.keloPolishApi.keloLifeTally);
    return fn ? fn(s) : { crafts: 0, harvests: 0, laTrips: 0, laRoles: 0, laUnlocked: false };
  }

  function computePersonality(s, lt) {
    const tally = lifeTallyOf(s);
    const scores = {
      Builder: tally.crafts * 2 + (lt && lt.megaCompleted ? lt.megaCompleted.length * 5 : 0),
      Farmer: tally.harvests * 2 + ((lt && lt.soilRichness || 1) - 1) * 4,
      Actor: tally.laRoles * 6,
      Explorer: (lt && lt.landmarks ? lt.landmarks.length * 3 : 0) + (lt && lt.fieldGuide ? Object.keys(lt.fieldGuide).length * 4 : 0),
      Stargazer: (lt && lt.fieldGuide && lt.fieldGuide.aurora ? 6 : 0) + (lt && lt.megaCompleted && lt.megaCompleted.includes('observatory') ? 8 : 0)
    };
    let top = 'Explorer', best = -1;
    for (const [k, v] of Object.entries(scores)) {
      if (v > best) { best = v; top = k; }
    }
    return { archetype: top, scores };
  }

  function laCareerFor(gigs) {
    let cur = LA_CAREER_RANKS[0];
    for (const r of LA_CAREER_RANKS) {
      if ((gigs || 0) >= r.minGigs) cur = r;
    }
    return cur;
  }

  function addNamedLandmark(lt, name, x, z, inLA = false) {
    const clean = String(name || '').trim().slice(0, 32);
    if (!clean) return null;
    const lm = { id: `lm_${Date.now()}_${lt.landmarks.length}`, name: clean, x: Number(x) || 0, z: Number(z) || 0, inLA: Boolean(inLA), createdAt: new Date().toISOString().slice(0, 10) };
    lt.landmarks.unshift(lm);
    if (lt.landmarks.length > 30) lt.landmarks.length = 30;
    return lm;
  }

  function sealTimeCapsule(lt, note, daysAhead, nowMs = Date.now()) {
    const clean = String(note || '').trim().slice(0, 240);
    if (!clean) return null;
    const days = Math.max(1, Math.min(3650, parseInt(daysAhead, 10) || 30));
    const cap = { id: `cap_${nowMs}`, note: clean, createdAt: nowMs, openAt: nowMs + days * 86400000, opened: false };
    lt.timeCapsules.unshift(cap);
    return cap;
  }

  function checkDueTimeCapsules(lt, nowMs = Date.now()) {
    const due = [];
    for (const c of lt.timeCapsules) {
      if (!c.opened && nowMs >= c.openAt) {
        c.opened = true;
        due.push(c);
      }
    }
    return due;
  }

  // Ideas and sketches keep coming for as long as he lives; only the newest are kept (the panel shows five), and
  // researchCount goes on counting them for their names
  const MAX_IDEAS = 60;
  function trimIdeas(lt) {
    lt.researchCount = Math.max(Number(lt.researchCount) || 0, lt.researchUnlocked.length);
    if (lt.researchUnlocked.length > MAX_IDEAS) lt.researchUnlocked.length = MAX_IDEAS;
    if (lt.savedBlueprints.length > MAX_IDEAS) lt.savedBlueprints.length = MAX_IDEAS;
    return lt;
  }

  function discoverResearch(lt, topic) {
    const clean = String(topic || '').trim().slice(0, 48);
    if (!clean || lt.researchUnlocked.includes(clean)) return null;
    trimIdeas(lt);
    lt.researchUnlocked.unshift(clean);
    lt.researchCount += 1;
    const bp = `${clean} MK-${lt.researchCount}`;
    lt.savedBlueprints.unshift(bp);
    trimIdeas(lt);
    return bp;
  }

  function addNickname(lt, nick) {
    const clean = String(nick || '').trim().slice(0, 24);
    if (!clean || lt.nicknames.includes(clean)) return false;
    lt.nicknames.unshift(clean);
    if (lt.nicknames.length > 10) lt.nicknames.length = 10;
    return true;
  }

  function advanceDreamArc(lt, dayStr) {
    if (lt.dreamArcDay === dayStr) return DREAM_CHAPTERS[lt.dreamArcStep % DREAM_CHAPTERS.length];
    lt.dreamArcDay = dayStr;
    lt.dreamArcStep = ((lt.dreamArcStep || 0) + 1) % DREAM_CHAPTERS.length;
    return DREAM_CHAPTERS[lt.dreamArcStep];
  }

  function comfortRitualFor(st, weather) {
    if (weather === 'rain') return 'Watching rain shimmer from the cedar porch.';
    if (st && (st.health || 100) < 40) return 'Resting by the flickering hearth embers.';
    return 'Sipping espresso at the kitchenette.';
  }

  function buildJournalChapters(memories, diaryEntries) {
    const groups = new Map();
    const push = (key, item) => {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    };
    (memories || []).forEach(m => push(m.date ? m.date.slice(0, 7) : 'Memories', `${m.icon || '📸'} ${m.title}`));
    (diaryEntries || []).slice(0, 12).forEach(d => push('Diary', `${d.mood || '📓'} ${(d.text || '').slice(0, 64)}`));
    return [...groups.entries()].map(([chapter, entries]) => ({ chapter, entries }));
  }

  function recordFieldSighting(lt, speciesId, nowMs = Date.now()) {
    const sp = FIELD_SPECIES.find(x => x.id === speciesId);
    if (!sp) return null;
    const isNew = !lt.fieldGuide[speciesId];
    if (isNew) {
      lt.fieldGuide[speciesId] = { ...sp, firstSeen: new Date(nowMs).toISOString().slice(0, 10), count: 1 };
    } else {
      lt.fieldGuide[speciesId].count = (lt.fieldGuide[speciesId].count || 1) + 1;
    }
    return { species: sp, isNew };
  }

  // Never the player's API keys or other secrets (one rule for both backups: isKeloSaveKey, js/memory.js)
  function isSaveKey(k) {
    if (typeof isKeloSaveKey === 'function') return isKeloSaveKey(k);
    return typeof k === 'string' && /^kelo/i.test(k) && !/api_?key|token|secret|password/i.test(k);
  }

  function exportAllSaveData(storage) {
    const dump = { app: 'kelo-1-world', exportedAt: new Date().toISOString(), keys: {} };
    if (!storage) return dump;
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (isSaveKey(k)) {
        dump.keys[k] = storage.getItem(k);
      }
    }
    return dump;
  }

  function importAllSaveData(payload, storage) {
    if (!payload || payload.app !== 'kelo-1-world' || !payload.keys || typeof payload.keys !== 'object' || !storage) return 0;
    let count = 0;
    for (const [k, v] of Object.entries(payload.keys)) {
      if (typeof v === 'string' && isSaveKey(k)) {
        storage.setItem(k, v);
        count += 1;
      }
    }
    if (count) {
      // the shared copies everyone holds take the imported data now, so no later save puts the old back
      reloadLongTerm(storage);
      const ng = globalThis.keloNextGenApi;
      if (ng && typeof ng.reloadNextGen === 'function') ng.reloadNextGen(storage);
    }
    return count;
  }

  function exportIslandSnapshot(lt, st) {
    return {
      type: 'kelo-island-snapshot',
      version: 1,
      townEra: lt.townEra || 1,
      archetype: computePersonality(st, lt).archetype,
      megaCompleted: [...(lt.megaCompleted || [])],
      landmarks: (lt.landmarks || []).slice(0, 10),
      laRoles: lifeTallyOf(st).laRoles,
      crafts: lifeTallyOf(st).crafts
    };
  }

  function summarizeIslandSnapshot(snap) {
    if (!snap || snap.type !== 'kelo-island-snapshot') return null;
    return `Visitor Snapshot · Era ${snap.townEra} · ${snap.archetype} · ${(snap.megaCompleted || []).length} Mega-Projects · ${snap.crafts} Crafts`;
  }

  function walletAmountOf(st) {
    const w = st ? st.wallet : 0;
    if (typeof w === 'number') return w;
    const b = w && typeof w === 'object' ? Number(w.balance) : 0;
    return Number.isFinite(b) ? b : 0;
  }

  // Between jobs Kelo-1 says what he is thinking about. These are ideas and plans only: nothing here moves
  // him, spends or earns money, uses materials, or marks anything as built, attended or caught. What he
  // really does (farm, workshop builds, LA roles, fishing, cooking) is done by those systems, and the Life
  // panel reads it from the fields they keep (keloLifeTally in js/polish.js). The one change made here is
  // a blueprint idea sketched into lt.savedBlueprints, which the panel lists as sketches.
  // LA ideas only once the LA Expansion is unlocked.
  function runAutonomousLegacyStep(lt, st, season, inLA, todayStr, rngVal = Math.random()) {
    if (!lt || !st) return null;
    const laOn = Boolean(inLA || (st.unlockedFeatures && st.unlockedFeatures.laExpansion));
    const ideas = [];
    const open = MEGA_PROJECTS.filter(p => !lt.megaCompleted.includes(p.id) && (p.id !== 'indie_film' || laOn));
    if (open.length) {
      const p = open[Math.floor(rngVal * open.length) % open.length];
      ideas.push(() => p.id === 'indie_film'
        ? `I keep imagining the ${p.title}. It is only an idea for now.`
        : `I keep thinking about the ${p.title}. I build it a stage at a time, and each stage needs real materials I ask for at the Post Office.`);
    }
    if (laOn && lt.savingsGoal && !lt.laLoftUnlocked) {
      ideas.push(() => `Someday I would like my own ${lt.savingsGoal.title}. I have $${Math.round(walletAmountOf(st))} saved; it costs about $${lt.savingsGoal.target}.`);
    }
    const fest = FESTIVALS.find(f => f.season === season);
    if (fest) ideas.push(() => `I wish Kelowna had a ${fest.title} this ${String(season).toLowerCase()}. Maybe one day.`);
    ideas.push(() => {
      const ideaNo = Math.max(Number(lt.researchCount) || 0, lt.researchUnlocked.length);
      const topics = ['Solar Windmill', 'Kinetic Sculpture', 'Cedar Kayak', 'Hydroponic Tower', 'Brass Astrolabe', 'Acoustic Guitar'];
      const topic = topics[ideaNo % topics.length] + (ideaNo >= topics.length ? ` v${Math.floor(ideaNo / topics.length) + 1}` : '');
      const bp = discoverResearch(lt, topic);
      return bp ? `I sketched an idea in my notebook: ${bp}. Just a drawing for now.` : 'I flipped through the ideas in my notebook.';
    });
    if (inLA) {
      ideas.push(() => 'Sunset Studio is close by. I wonder what is on the casting board today.');
      ideas.push(() => 'I can hear the Pier Arcade from here. Maybe you would like a game?');
    }
    return ideas[Math.floor(rngVal * ideas.length) % ideas.length]();
  }

  if (typeof globalThis !== 'undefined') {
    globalThis.keloLongTermApi = {
      LT_KEY, MEGA_PROJECTS, LA_CAREER_RANKS, FESTIVALS, FIELD_SPECIES, REGULARS, LA_CONTACTS,
      SEASONAL_DEMAND, VINYL_TRACKS, HOUSE_THEMES, COMPANION_TRICK_POOL,
      defaultLongTerm, loadLongTerm, reloadLongTerm, saveLongTerm, liveLongTerm: loadLongTerm, mergeFieldGuide, computePersonality, laCareerFor,
      addNamedLandmark, sealTimeCapsule, checkDueTimeCapsules, discoverResearch,
      addNickname, advanceDreamArc, comfortRitualFor, buildJournalChapters,
      recordFieldSighting, exportAllSaveData, importAllSaveData,
      exportIslandSnapshot, summarizeIslandSnapshot, runAutonomousLegacyStep
    };
  }
})();
