// Kelo-bot-1 — js/longterm-data.js
// Persistent multi-year progression systems (#1–#50 except #7):
// Town eras, named landmarks, bulletin board, personality archetypes, journal chapters,
// mega-projects, procedural research, masterwork crafting, quarry deep veins, seasonal economy,
// LA career ladder & beach loft, field guide, festivals, time capsules, and full save export/import.

(function initKeloLongTermData() {
  const LT_KEY = 'kelo_longterm_v1';

  const MEGA_PROJECTS = [
    { id: 'lighthouse', title: 'Okanagan Island Lighthouse', desc: 'A guiding beacon on the southern point.', icon: '🗼', cost: 400, steps: 4 },
    { id: 'observatory', title: 'Hilltop Solar Observatory', desc: 'Telescope dome for stargazing & solar research.', icon: '🔭', cost: 650, steps: 5 },
    { id: 'ferry_pier', title: 'Okanagan Ferry Pier', desc: 'Expanded timber pier for lakeside voyages.', icon: '⛴️', cost: 900, steps: 5 },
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
    { id: 'eagle', name: 'Okanagan Bald Eagle', season: 'Spring', area: 'Kelowna', icon: '🦅' },
    { id: 'fox', name: 'Foothill Red Fox', season: 'Autumn', area: 'Kelowna', icon: '🦊' },
    { id: 'whale', name: 'Pacific Gray Whale', season: 'Summer', area: 'LA Pier', icon: '🐋' },
    { id: 'aurora', name: 'Winter Aurora Borealis', season: 'Winter', area: 'Kelowna Sky', icon: '🌌' },
    { id: 'meteor', name: 'Perseid Meteor Streak', season: 'Summer', area: 'Night Sky', icon: '☄️' }
  ];

  const REGULARS = [
    { id: 'maya', name: 'Maya (Artisan Baker)', fav: 'food', note: 'Loves fresh farm & kitchen goods.' },
    { id: 'liam', name: 'Liam (Harbor Pilot)', fav: 'gadget', note: 'Collects brass compasses & beacons.' },
    { id: 'chloe', name: 'Chloe (Studio Prop Lead)', fav: 'craft', note: 'Always hunting custom workshop props.' }
  ];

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
      radioTrack: 'Okanagan Lo-Fi',
      landmarks: [],
      megaProgress: {},
      megaCompleted: [],
      researchUnlocked: [],
      masterworks: 0,
      toolTier: 1,
      savedBlueprints: [],
      deepFinds: [],
      storageTier: 1,
      soilRichness: 1,
      savingsGoal: { title: 'LA Beach Loft', target: 1500 },
      vehicleLivery: 'cobalt',
      vehicleTier: 1,
      laGigs: 0,
      laFilms: [],
      laLoftUnlocked: false,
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
      photoFilter: 'none'
    };
  }

  function loadLongTerm(storage) {
    try {
      const raw = storage ? storage.getItem(LT_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return defaultLongTerm();
      const base = defaultLongTerm();
      return {
        ...base,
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
      };
    } catch { return defaultLongTerm(); }
  }

  function saveLongTerm(lt, storage) {
    try { if (storage) storage.setItem(LT_KEY, JSON.stringify(lt)); } catch {}
  }

  function computePersonality(s, lt) {
    const scores = {
      Builder: (s && s.workshopDone || 0) * 2 + (lt && lt.megaCompleted ? lt.megaCompleted.length * 5 : 0),
      Farmer: (s && s.cropsHarvested || 0) * 2 + ((lt && lt.soilRichness || 1) - 1) * 4,
      Actor: (lt && lt.laGigs || 0) * 4 + (lt && lt.laFilms ? lt.laFilms.length * 6 : 0),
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

  function contributeMegaProject(lt, id, st) {
    const proj = MEGA_PROJECTS.find(p => p.id === id);
    if (!proj || lt.megaCompleted.includes(id)) return { ok: false, reason: 'done' };
    const stepCost = Math.round(proj.cost / proj.steps);
    if (st && (Number(st.wallet) || 0) < stepCost) return { ok: false, reason: 'funds', need: stepCost };
    if (st) st.wallet = Math.round((Number(st.wallet) || 0) - stepCost);
    const next = (lt.megaProgress[id] || 0) + 1;
    lt.megaProgress[id] = next;
    let completedNow = false;
    if (next >= proj.steps) {
      lt.megaCompleted.push(id);
      lt.townEra = Math.max(lt.townEra || 1, 1 + lt.megaCompleted.length);
      completedNow = true;
    }
    return { ok: true, step: next, steps: proj.steps, cost: stepCost, completedNow, project: proj };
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

  function discoverResearch(lt, topic) {
    const clean = String(topic || '').trim().slice(0, 48);
    if (!clean || lt.researchUnlocked.includes(clean)) return null;
    lt.researchUnlocked.unshift(clean);
    const bp = `${clean} MK-${lt.researchUnlocked.length}`;
    lt.savedBlueprints.unshift(bp);
    return bp;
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

  function exportAllSaveData(storage) {
    const dump = { app: 'kelo-1-world', exportedAt: new Date().toISOString(), keys: {} };
    if (!storage) return dump;
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && (k.startsWith('kelo') || k.includes('Kelo'))) {
        dump.keys[k] = storage.getItem(k);
      }
    }
    return dump;
  }

  function importAllSaveData(payload, storage) {
    if (!payload || payload.app !== 'kelo-1-world' || !payload.keys || typeof payload.keys !== 'object' || !storage) return 0;
    let count = 0;
    for (const [k, v] of Object.entries(payload.keys)) {
      if (typeof k === 'string' && typeof v === 'string' && (k.startsWith('kelo') || k.includes('Kelo'))) {
        storage.setItem(k, v);
        count += 1;
      }
    }
    return count;
  }

  if (typeof globalThis !== 'undefined') {
    globalThis.keloLongTermApi = {
      LT_KEY, MEGA_PROJECTS, LA_CAREER_RANKS, FESTIVALS, FIELD_SPECIES, REGULARS, SEASONAL_DEMAND,
      defaultLongTerm, loadLongTerm, saveLongTerm, computePersonality, laCareerFor,
      contributeMegaProject, addNamedLandmark, sealTimeCapsule, checkDueTimeCapsules,
      discoverResearch, recordFieldSighting, exportAllSaveData, importAllSaveData
    };
  }
})();
