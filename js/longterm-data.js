// Kelo-bot-1 — js/longterm-data.js
// Complete persistent multi-year progression systems (#1–#50 except #7).

(function initKeloLongTermData() {
  const LT_KEY = 'kelo_longterm_v1';

  const MEGA_PROJECTS = [
    { id: 'lighthouse', title: 'Okanagan Island Lighthouse', desc: 'A guiding beacon on the southern point.', icon: '🗼', cost: 400, steps: 4 },
    { id: 'observatory', title: 'Hilltop Solar Observatory', desc: 'Telescope dome for stargazing & solar research.', icon: '🔭', cost: 650, steps: 5 },
    { id: 'ferry_pier', title: 'Okanagan Ferry Pier', desc: 'Expanded timber pier for lakeside voyages.', icon: '⛴️', cost: 900, steps: 5 },
    { id: 'foothill_bridge', title: 'Foothill Scenic Footbridge', desc: 'Timber arch bridge linking foothill trails.', icon: '🌉', cost: 500, steps: 4 },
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
  const DEEP_VEIN_FINDS = [
    { id: 'quartz', name: 'Okanagan Quartz Crystal', value: 45 },
    { id: 'fossil', name: 'Trilobite Slate Fossil', value: 65 },
    { id: 'meteorite', name: 'Iron Meteorite Fragment', value: 95 }
  ];
  const DREAM_CHAPTERS = [
    'Chapter I: A lantern bobbing across misty Okanagan Lake.',
    'Chapter II: Footsteps on an unbuilt cedar bridge into the hills.',
    'Chapter III: A brass astrolabe humming inside a hilltop dome.',
    'Chapter IV: Neon reflections on wet Hollywood pavement.',
    'Chapter V: All roads leading back to a warm hearth at home.'
  ];
  const NIGHT_MARKET_SPECIALS = ['Truffle Street Tacos', 'Matcha Taiyaki', 'Grilled Elote', 'Yuzu Pier Lemonade'];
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
      dreamArcDay: '',
      weatherForagedDay: '',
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

  function rollMasterwork(lt, st, rngVal = Math.random()) {
    const chance = Math.min(0.75, 0.2 + (lt.toolTier - 1) * 0.12);
    const isMasterwork = rngVal < chance;
    if (isMasterwork) {
      lt.masterworks = (lt.masterworks || 0) + 1;
      if (st) st.wallet = (Number(st.wallet) || 0) + 45;
    } else if (st) {
      st.wallet = (Number(st.wallet) || 0) + 20;
    }
    return { isMasterwork, masterworks: lt.masterworks };
  }

  function digDeepVein(lt, st, rngVal = Math.random()) {
    if (st && (Number(st.wallet) || 0) < 25) return { ok: false, need: 25 };
    if (st) st.wallet = (Number(st.wallet) || 0) - 25;
    const pick = DEEP_VEIN_FINDS[Math.max(0, Math.min(DEEP_VEIN_FINDS.length - 1, Math.floor(rngVal * DEEP_VEIN_FINDS.length)))];
    if (!lt.deepFinds.includes(pick.name)) lt.deepFinds.unshift(pick.name);
    if (st) st.wallet = (Number(st.wallet) || 0) + pick.value;
    return { ok: true, find: pick };
  }

  function rotateCrops(lt) {
    lt.soilRichness = Math.min(10, (lt.soilRichness || 1) + 1);
    return lt.soilRichness;
  }

  function doActingGig(lt, st) {
    lt.laGigs = (lt.laGigs || 0) + 1;
    const career = laCareerFor(lt.laGigs);
    const pay = 55 + career.payBonus;
    if (st) st.wallet = (Number(st.wallet) || 0) + pay;
    if (lt.laGigs % 2 === 0) {
      const filmTitles = ['Okanagan Sunset', 'Pacific Pier', 'Neon Boulevard', 'Starlight Drive', 'Cedar & Sand'];
      const title = filmTitles[(lt.laFilms.length) % filmTitles.length];
      if (!lt.laFilms.includes(title)) lt.laFilms.unshift(title);
    }
    return { gigs: lt.laGigs, pay, career };
  }

  function practiceSurfTrick(lt) {
    lt.surfTricks = (lt.surfTricks || 0) + 1;
    return lt.surfTricks;
  }

  function playArcadeRun(lt, rngVal = Math.random()) {
    const score = 120 + Math.floor(rngVal * 480);
    const isBest = score > (lt.arcadeBest || 0);
    if (isBest) lt.arcadeBest = score;
    return { score, isBest, best: lt.arcadeBest };
  }

  function tryNightMarket(lt, st) {
    const idx = lt.nightMarketTried.length % NIGHT_MARKET_SPECIALS.length;
    const item = NIGHT_MARKET_SPECIALS[idx];
    if (!lt.nightMarketTried.includes(item)) lt.nightMarketTried.push(item);
    if (st) st.wallet = Math.max(0, (Number(st.wallet) || 0) - 12);
    return item;
  }

  function teachCompanionTrick(lt, trick) {
    const clean = String(trick || '').trim().slice(0, 28);
    if (!clean || lt.companionTricks.includes(clean)) return false;
    lt.companionTricks.push(clean);
    return true;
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

  function forageWeatherEvent(lt, st, inLA, todayStr) {
    if (lt.weatherForagedDay === todayStr) return null;
    lt.weatherForagedDay = todayStr;
    const reward = inLA ? { label: 'Storm Driftwood Keepsake', cash: 35 } : { label: 'Spring Wildflower Bouquet', cash: 25 };
    if (st) st.wallet = (Number(st.wallet) || 0) + reward.cash;
    return reward;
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

  function exportAllSaveData(storage) {
    const dump = { app: 'kelo-1-world', exportedAt: new Date().toISOString(), keys: {} };
    if (!storage) return dump;
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      // Never export the player's API keys into a downloadable file
      if (k && (k.startsWith('kelo') || k.includes('Kelo')) && !/api_?key/i.test(k)) {
        dump.keys[k] = storage.getItem(k);
      }
    }
    return dump;
  }

  function importAllSaveData(payload, storage) {
    if (!payload || payload.app !== 'kelo-1-world' || !payload.keys || typeof payload.keys !== 'object' || !storage) return 0;
    let count = 0;
    for (const [k, v] of Object.entries(payload.keys)) {
      if (typeof k === 'string' && typeof v === 'string' && (k.startsWith('kelo') || k.includes('Kelo')) && !/api_?key/i.test(k)) {
        storage.setItem(k, v);
        count += 1;
      }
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
      laLoftUnlocked: Boolean(lt.laLoftUnlocked),
      laGigs: lt.laGigs || 0,
      crafts: (st && st.workshopDone) || 0
    };
  }

  function summarizeIslandSnapshot(snap) {
    if (!snap || snap.type !== 'kelo-island-snapshot') return null;
    return `Visitor Snapshot · Era ${snap.townEra} · ${snap.archetype} · ${(snap.megaCompleted || []).length} Mega-Projects · ${snap.crafts} Crafts`;
  }

  function runAutonomousLegacyStep(lt, st, season, inLA, todayStr, rngVal = Math.random()) {
    if (!lt || !st) return null;
    const wallet = Number(st.wallet) || 0;

    // 1. Unlock LA Beach Loft when Kelo has saved comfortably
    if (!lt.laLoftUnlocked && wallet >= 950) {
      st.wallet = wallet - 800;
      lt.laLoftUnlocked = true;
      return 'Unlocked my own LA Beach Loft near the coast!';
    }

    // 2. Advance an unfinished Mega-Project when Kelo has spare funds
    const nextProj = MEGA_PROJECTS.find(p => !lt.megaCompleted.includes(p.id) && (p.id !== 'indie_film' || inLA || lt.laGigs >= 1));
    if (nextProj) {
      const stepCost = Math.round(nextProj.cost / nextProj.steps);
      if (wallet >= stepCost + 80) {
        const res = contributeMegaProject(lt, nextProj.id, st);
        if (res.ok) {
          return res.completedNow
            ? `Finished building ${res.project.title}! Kelowna reached Town Era ${lt.townEra}.`
            : `Worked on ${res.project.title} (${res.step}/${res.steps}).`;
        }
      }
    }

    // 3. Upgrade workshop tools & storage when affordable
    const toolCost = 120 * (lt.toolTier || 1);
    if (wallet >= toolCost + 150 && (lt.toolTier || 1) < 6) {
      st.wallet = wallet - toolCost;
      lt.toolTier += 1;
      lt.storageTier += 1;
      return `Upgraded workshop tools & storage to Lv.${lt.toolTier}!`;
    }

    // 4. Seasonal festival & weather foraging
    const fest = FESTIVALS.find(f => f.season === season);
    if (fest && !lt.festivalsAttended.includes(fest.id)) {
      lt.festivalsAttended.push(fest.id);
      return `Attended the ${fest.title} and brought home a ${fest.keepsake}!`;
    }
    const fw = forageWeatherEvent(lt, st, inLA, todayStr);
    if (fw) return `Found ${fw.label} (+$${fw.cash})!`;

    // 5. Ongoing autonomous life activities (LA vs Homeworld)
    const pool = inLA
      ? [
          () => { const r = doActingGig(lt, st); return `Filmed an LA acting gig as ${r.career.title} (+$${r.pay})!`; },
          () => `Landed pier surf trick #${practiceSurfTrick(lt)}!`,
          () => { const r = playArcadeRun(lt, rngVal); return r.isBest ? `Set a new Pier Arcade record: ${r.score}!` : `Played Pier Arcade (${r.score} pts).`; },
          () => `Tried ${tryNightMarket(lt, st)} at the LA Night Market!`
        ]
      : [
          () => { const r = rollMasterwork(lt, st, rngVal); return r.isMasterwork ? 'Crafted a Masterwork in the workshop (+$45)!' : 'Finished a custom workshop piece (+$20)!'; },
          () => { const v = digDeepVein(lt, st, rngVal); return v.ok ? `Prospected a deep quarry vein and found ${v.find.name}!` : 'Checked the quarry rock strata.'; },
          () => `Rotated farm beds—soil richness is now Lv.${rotateCrops(lt)}!`,
          () => { st.wallet = wallet + 65; lt.laExports += 1; return 'Shipped Kelowna crafts to LA boutiques (+$65)!'; },
          () => {
            const topics = ['Solar Windmill', 'Kinetic Sculpture', 'Cedar Kayak', 'Hydroponic Tower', 'Brass Astrolabe', 'Acoustic Guitar'];
            const topic = topics[lt.researchUnlocked.length % topics.length] + (lt.researchUnlocked.length >= topics.length ? ` v${Math.floor(lt.researchUnlocked.length / topics.length) + 1}` : '');
            const bp = discoverResearch(lt, topic);
            return bp ? `Researched new blueprint: ${bp}!` : 'Reviewed my workshop blueprints.';
          },
          () => {
            const nextTrick = COMPANION_TRICK_POOL.find(t => !lt.companionTricks.includes(t));
            return nextTrick && teachCompanionTrick(lt, nextTrick) ? `Taught my companion a new trick: ${nextTrick}!` : 'Practiced tricks with my companion.';
          }
        ];
    return pool[Math.floor(rngVal * pool.length) % pool.length]();
  }

  if (typeof globalThis !== 'undefined') {
    globalThis.keloLongTermApi = {
      LT_KEY, MEGA_PROJECTS, LA_CAREER_RANKS, FESTIVALS, FIELD_SPECIES, REGULARS, LA_CONTACTS,
      SEASONAL_DEMAND, VINYL_TRACKS, HOUSE_THEMES, COMPANION_TRICK_POOL,
      defaultLongTerm, loadLongTerm, saveLongTerm, mergeFieldGuide, computePersonality, laCareerFor,
      contributeMegaProject, addNamedLandmark, sealTimeCapsule, checkDueTimeCapsules,
      discoverResearch, rollMasterwork, digDeepVein, rotateCrops, doActingGig,
      practiceSurfTrick, playArcadeRun, tryNightMarket, teachCompanionTrick,
      addNickname, advanceDreamArc, forageWeatherEvent, comfortRitualFor, buildJournalChapters,
      recordFieldSighting, exportAllSaveData, importAllSaveData,
      exportIslandSnapshot, summarizeIslandSnapshot, runAutonomousLegacyStep
    };
  }
})();
