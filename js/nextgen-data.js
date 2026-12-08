// Kelo-bot-1 — js/nextgen-data.js
// Next-Gen gameplay, mini-games, autonomous Kelo-1 routines, micro-grid, nature,
// STL export, island snapshots, localization, and changelog data (#1-#50).

(function initKeloNextGenData() {
  const NG_KEY = 'kelo_nextgen_v1';

  const FISH_SPECIES = [
    { id: 'kokanee', name: 'Okanagan Kokanee Salmon', season: 'Autumn', kg: 1.4, value: 28 },
    { id: 'trout', name: 'Rainbow Trout', season: 'Spring', kg: 2.1, value: 34 },
    { id: 'whitefish', name: 'Mountain Whitefish', season: 'Winter', kg: 1.1, value: 24 },
    { id: 'perch', name: 'Pacific Pier Perch', season: 'Summer', kg: 0.9, value: 22 }
  ];

  const CONSTELLATIONS = [
    'Okanagan Swan', 'Orion', 'Cassiopeia', 'Ursa Major', 'Pacific Crown', 'Cedar Lyre'
  ];

  const KITCHEN_RECIPES = [
    { id: 'cedar_salmon', name: 'Cedar-Planked Salmon', energy: 28, fullness: 36, value: 32 },
    { id: 'iced_matcha', name: 'Iced Matcha Latte', energy: 22, fullness: 14, value: 18 },
    { id: 'apple_galette', name: 'Okanagan Apple Galette', energy: 24, fullness: 32, value: 26 }
  ];

  const DETECTOR_RELICS = [
    { name: 'Vintage Brass Compass', value: 42 },
    { name: 'Silver Harbor Coin', value: 30 },
    { name: 'Okanagan Gold Nugget', value: 75 },
    { name: 'Historic Pier Token', value: 25 }
  ];

  const PHOTO_PROMPTS = [
    { id: 'ph_lighthouse', title: 'Lighthouse at Dusk', reward: 35 },
    { id: 'ph_pier', title: 'Pacific Pier Golden Hour', reward: 40 },
    { id: 'ph_aurora', title: 'Winter Aurora Reflection', reward: 55 },
    { id: 'ph_orchard', title: 'Spring Orchard Blossoms', reward: 30 }
  ];

  const LANG_PACKS = {
    en: { code: 'en-US', label: 'English', wave: 'Hey! Good to see you!', tourDone: 'Welcome to Kelowna & LA!' },
    es: { code: 'es-ES', label: 'Español', wave: '¡Hola! ¡Qué gusto verte!', tourDone: '¡Bienvenido a Kelowna y LA!' },
    fr: { code: 'fr-FR', label: 'Français', wave: 'Salut ! Content de te voir !', tourDone: 'Bienvenue à Kelowna et LA !' },
    ja: { code: 'ja-JP', label: '日本語', wave: 'やあ！会えてうれしいよ！', tourDone: 'ケロウナとLAへようこそ！' }
  };

  const CHANGELOG_V114 = [
    'Added 3D Home Keepsakes, Bond Level & Streak Freezes, Daily Porch Surprise & Life Feed.',
    'Uncapped Kelo-1 skills past level 10 with multi-year scaling milestones & era titles.',
    'Added Mega-Projects (Lighthouse, Observatory, Ferry Pier, Footbridge, Boathouse).',
    'Added Playable Pier Arcade, Surf Timing, Okanagan Fishing, Orchard, Beehives, STL Export & Photo Postcards.'
  ];

  function defaultNextGen() {
    return {
      lang: 'en',
      eyeMood: 'happy',
      secondPet: null,
      solarKw: 3.4,
      batteryPct: 88,
      sprinklersOn: false,
      customDecal: 'sunrise',
      fishCaught: [],
      constellations: [],
      cookedCount: 0,
      relicsFound: [],
      photoPromptsDone: [],
      honeyJars: 0,
      orchardYield: 0,
      cavernFinds: 0,
      isletsVisited: 0,
      seasonalSculptures: 0,
      droneFlights: 0,
      premiereAttended: false,
      convertibleUnlocked: false,
      rehearsalsDone: 0,
      remindersOn: false,
      tourDone: false,
      seenChangelog: '',
      lastAutoAt: 0,
      lastAutoNote: 'Ready for an adventure.'
    };
  }

  function loadNextGen(storage) {
    try {
      const raw = storage ? storage.getItem(NG_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return defaultNextGen();
      const base = defaultNextGen();
      return {
        ...base,
        ...parsed,
        fishCaught: Array.isArray(parsed.fishCaught) ? parsed.fishCaught : [],
        constellations: Array.isArray(parsed.constellations) ? parsed.constellations : [],
        relicsFound: Array.isArray(parsed.relicsFound) ? parsed.relicsFound : [],
        photoPromptsDone: Array.isArray(parsed.photoPromptsDone) ? parsed.photoPromptsDone : []
      };
    } catch { return defaultNextGen(); }
  }

  function saveNextGen(ng, storage) {
    try { if (storage) storage.setItem(NG_KEY, JSON.stringify(ng)); } catch {}
  }

  function ngWalletBal(st) {
    if (!st) return 0;
    if (typeof st.wallet === 'object' && st.wallet !== null) return Number(st.wallet.balance) || 0;
    return Number(st.wallet) || 0;
  }

  function ngWalletAdd(st, delta, note = 'Kelo activity') {
    if (!st || !Number.isFinite(delta) || delta === 0) return ngWalletBal(st);
    if (globalThis.keloLongTermApi && typeof globalThis.keloLongTermApi.walletAdd === 'function') {
      return globalThis.keloLongTermApi.walletAdd(st, delta, note);
    }
    if (typeof st.wallet === 'object' && st.wallet !== null) {
      if (delta > 0 && typeof walletEarn === 'function') walletEarn(delta, 'life', note);
      else st.wallet.balance = Math.max(0, Math.round(((Number(st.wallet.balance) || 0) + delta) * 100) / 100);
      return Number(st.wallet.balance) || 0;
    }
    st.wallet = Math.max(0, Math.round(((Number(st.wallet) || 0) + delta) * 100) / 100);
    return st.wallet;
  }

  function castFishingLine(ng, st, season = 'Spring', rngVal = Math.random()) {
    const seasonal = FISH_SPECIES.filter(f => f.season === season);
    const pool = seasonal.length && rngVal < 0.7 ? seasonal : FISH_SPECIES;
    const pick = pool[Math.floor(rngVal * pool.length) % pool.length];
    if (!ng.fishCaught.includes(pick.name)) ng.fishCaught.unshift(pick.name);
    if (st) ngWalletAdd(st, pick.value, `Caught ${pick.name}`);
    return pick;
  }

  function discoverConstellation(ng) {
    const next = CONSTELLATIONS.find(c => !ng.constellations.includes(c));
    if (!next) return null;
    ng.constellations.push(next);
    return next;
  }

  function cookKitchenRecipe(ng, st, recipeId) {
    const rec = KITCHEN_RECIPES.find(r => r.id === recipeId) || KITCHEN_RECIPES[0];
    ng.cookedCount = (ng.cookedCount || 0) + 1;
    if (st) {
      st.health = Math.min(100, (Number(st.health) || 60) + rec.energy);
      st.fullness = Math.min(100, (Number(st.fullness) || 60) + rec.fullness);
    }
    return rec;
  }

  function sweepMetalDetector(ng, st, rngVal = Math.random()) {
    const pick = DETECTOR_RELICS[Math.floor(rngVal * DETECTOR_RELICS.length) % DETECTOR_RELICS.length];
    if (!ng.relicsFound.includes(pick.name)) ng.relicsFound.unshift(pick.name);
    if (st) ngWalletAdd(st, pick.value, `Found ${pick.name}`);
    return pick;
  }

  function harvestHoney(ng, st) {
    ng.honeyJars = (ng.honeyJars || 0) + 1;
    if (st) ngWalletAdd(st, 22, 'Apiary honey harvest');
    return ng.honeyJars;
  }

  function tendOrchard(ng, st) {
    ng.orchardYield = (ng.orchardYield || 0) + 1;
    if (st) ngWalletAdd(st, 26, 'Orchard fruit harvest');
    return ng.orchardYield;
  }

  function exploreQuarryCavern(ng, st) {
    ng.cavernFinds = (ng.cavernFinds || 0) + 1;
    const bonus = 35 + (ng.cavernFinds % 3) * 15;
    if (st) ngWalletAdd(st, bonus, 'Quarry cavern find');
    return { count: ng.cavernFinds, bonus };
  }

  function paddleKayak(ng) {
    ng.isletsVisited = (ng.isletsVisited || 0) + 1;
    return ng.isletsVisited;
  }

  function tideLevelFor(hour) {
    return Math.sin(((Number(hour) || 12) / 12) * Math.PI * 2) * 0.28;
  }

  function updateSolarGrid(ng, hour, weather) {
    const h = Number(hour) || 12;
    const sun = h >= 6 && h <= 19 ? Math.sin(((h - 6) / 13) * Math.PI) : 0;
    const wxMul = weather === 'rain' ? 0.35 : 1.0;
    ng.solarKw = Math.round(sun * 5.2 * wxMul * 10) / 10;
    ng.batteryPct = Math.max(15, Math.min(100, Math.round(70 + sun * 30 * wxMul)));
    return { solarKw: ng.solarKw, batteryPct: ng.batteryPct };
  }

  function buildCraftStlText(name = 'KeloTrophy') {
    const clean = String(name).replace(/[^a-zA-Z0-9_-]/g, '_');
    const tris = [
      [[0,0,0],[1,0,0],[1,1,0]], [[0,0,0],[1,1,0],[0,1,0]],
      [[0,0,1],[1,1,1],[1,0,1]], [[0,0,1],[0,1,1],[1,1,1]],
      [[0,0,0],[0,1,0],[0,1,1]], [[0,0,0],[0,1,1],[0,0,1]],
      [[1,0,0],[1,1,1],[1,1,0]], [[1,0,0],[1,0,1],[1,1,1]],
      [[0,1,0],[1,1,0],[1,1,1]], [[0,1,0],[1,1,1],[0,1,1]],
      [[0,0,0],[1,0,1],[1,0,0]], [[0,0,0],[0,0,1],[1,0,1]]
    ];
    const body = tris.map(([a, b, c]) =>
      `  facet normal 0 0 1\n    outer loop\n      vertex ${a.join(' ')}\n      vertex ${b.join(' ')}\n      vertex ${c.join(' ')}\n    endloop\n  endfacet`
    ).join('\n');
    return `solid ${clean}\n${body}\nendsolid ${clean}\n`;
  }

  function runAutonomousNextGenStep(ng, st, season, inLA) {
    if (!ng.secondPet && st && ngWalletBal(st) >= 200) {
      ng.secondPet = 'Coastal Barn Owl';
      ng.lastAutoNote = 'Befriended a Coastal Barn Owl perched by the house!';
      return ng.lastAutoNote;
    }
    const actions = inLA
      ? [
          () => { ng.rehearsalsDone += 1; return 'Rehearsed a sci-fi scene on Stage 1!'; },
          () => { const r = sweepMetalDetector(ng, st); return `Swept the Santa Monica shore & found ${r.name} (+$${r.value})!`; },
          () => { ng.seasonalSculptures += 1; return 'Built a coastal sandcastle near Pacific Pier!'; }
        ]
      : [
          () => { const f = castFishingLine(ng, st, season); return `Caught a ${f.name} (${f.kg} kg, +$${f.value}) off the dock!`; },
          () => { const r = cookKitchenRecipe(ng, st); return `Cooked ${r.name} at the kitchenette (+${r.energy} Energy)!`; },
          () => { const c = discoverConstellation(ng); return c ? `Stargazed at the observatory and mapped ${c}!` : 'Watched the night sky from the hilltop dome.'; },
          () => { const r = sweepMetalDetector(ng, st); return `Swept the shoreline and found ${r.name} (+$${r.value})!`; },
          () => { const j = harvestHoney(ng, st); return `Harvested Okanagan wildflower honey jar #${j} (+$22)!`; },
          () => { const y = tendOrchard(ng, st); return `Picked fresh Okanagan orchard fruit #${y} (+$26)!`; },
          () => { const c = exploreQuarryCavern(ng, st); return `Explored the quarry cavern & mined minerals (+$${c.bonus})!`; },
          () => { const k = paddleKayak(ng); return `Paddled the kayak out to islet #${k}!`; },
          () => { ng.droneFlights += 1; return `Flew the RC drone around Kelowna Valley (flight #${ng.droneFlights})!`; },
          () => 'Played an acoustic guitar jam on the cedar porch!'
        ];
    const pick = actions[Math.floor(Math.random() * actions.length)];
    const note = pick();
    ng.lastAutoNote = note;
    return note;
  }

  if (typeof globalThis !== 'undefined') {
    globalThis.keloNextGenApi = {
      NG_KEY, FISH_SPECIES, CONSTELLATIONS, KITCHEN_RECIPES, DETECTOR_RELICS,
      PHOTO_PROMPTS, LANG_PACKS, CHANGELOG_V114,
      defaultNextGen, loadNextGen, saveNextGen,
      castFishingLine, discoverConstellation, cookKitchenRecipe, sweepMetalDetector,
      harvestHoney, tendOrchard, exploreQuarryCavern, paddleKayak,
      tideLevelFor, updateSolarGrid, buildCraftStlText, runAutonomousNextGenStep
    };
  }
})();
