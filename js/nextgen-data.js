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

  const LANG_PACKS = {
    en: { code: 'en-US', label: 'English', wave: 'Hey! Good to see you!', tourDone: 'Welcome to Kelowna & LA!' },
    es: { code: 'es-ES', label: 'Español', wave: '¡Hola! ¡Qué gusto verte!', tourDone: '¡Bienvenido a Kelowna y LA!' },
    fr: { code: 'fr-FR', label: 'Français', wave: 'Salut ! Content de te voir !', tourDone: 'Bienvenue à Kelowna et LA !' },
    ja: { code: 'ja-JP', label: '日本語', wave: 'やあ！会えてうれしいよ！', tourDone: 'ケロウナとLAへようこそ！' }
  };

  const CHANGELOG_V114 = [
    'Added 3D Home Keepsakes, Bond Level & Streak Freezes, Daily Porch Surprise & Life Feed.',
    'Uncapped Kelo-1 skills past level 10 with multi-year scaling milestones & era titles.',
    'Added Kelo-1’s idea list (Lighthouse, Observatory, Ferry Pier, Footbridge, Boathouse): plans, not builds.',
    'Added the playable Pier Arcade, STL export of Kelo-1’s latest creation & Photo Postcards.'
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
      lastAutoNote: 'Ready for an adventure.',
      stubFree: NG_STUB_FREE
    };
  }

  // Saves from before the timer stubs were removed hold catches, finds and counts those stubs invented and
  // a last note claiming one ("Caught a ... (+$28)"). Once per save (stubFree) they go back to defaults.
  const NG_STUB_FREE = 1;
  function clearNextGenStubProgress(ng) {
    if ((Number(ng.stubFree) || 0) >= NG_STUB_FREE) return ng;
    const d = defaultNextGen();
    ['fishCaught', 'constellations', 'cookedCount', 'relicsFound', 'photoPromptsDone', 'honeyJars', 'orchardYield', 'cavernFinds',
      'isletsVisited', 'seasonalSculptures', 'droneFlights', 'premiereAttended', 'convertibleUnlocked', 'rehearsalsDone',
      'lastAutoNote'].forEach(k => { ng[k] = d[k]; });
    ng.stubFree = NG_STUB_FREE;
    return ng;
  }

  // One shared copy per storage (as loadLongTerm in js/longterm-data.js): the panel and the world read
  // the same object, so a save from one never writes a stale copy over the other.
  const ngShared = new WeakMap();
  function loadNextGen(storage) {
    if (storage && typeof storage === 'object') {
      const hit = ngShared.get(storage);
      if (hit) return hit;
      const fresh = parseNextGen(storage);
      ngShared.set(storage, fresh);
      return fresh;
    }
    return parseNextGen(storage);
  }

  // Re-read the saved copy into the shared object in place (save import: js/longterm-data.js)
  function reloadNextGen(storage) {
    const cur = storage && typeof storage === 'object' ? ngShared.get(storage) : null;
    const fresh = parseNextGen(storage);
    if (!cur) { if (storage && typeof storage === 'object') ngShared.set(storage, fresh); return fresh; }
    Object.keys(cur).forEach(k => { delete cur[k]; });
    Object.assign(cur, fresh);
    return cur;
  }

  function parseNextGen(storage) {
    try {
      const raw = storage ? storage.getItem(NG_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return defaultNextGen();
      const base = defaultNextGen();
      return clearNextGenStubProgress({
        ...base,
        stubFree: 0,
        ...parsed,
        fishCaught: Array.isArray(parsed.fishCaught) ? parsed.fishCaught : [],
        constellations: Array.isArray(parsed.constellations) ? parsed.constellations : [],
        relicsFound: Array.isArray(parsed.relicsFound) ? parsed.relicsFound : [],
        photoPromptsDone: Array.isArray(parsed.photoPromptsDone) ? parsed.photoPromptsDone : []
      });
    } catch { return defaultNextGen(); }
  }

  function saveNextGen(ng, storage) {
    if (typeof brainSavesBlocked !== 'undefined' && brainSavesBlocked) return; // (an import waits for the reload)
    try { if (storage) storage.setItem(NG_KEY, JSON.stringify(ng)); } catch {}
  }

  function tideLevelFor(hour) {
    return Math.sin(((Number(hour) || 12) / 12) * Math.PI * 2) * 0.28;
  }

  // The solar array on the Workshop roof: 3 panels of 2.4 x 1.4 m (js/nextgen-world.js), about the size of a
  // 650 W utility-scale module. (When the roof array's panel count changes, keep WORKSHOP_ROOF_ARRAY in step.)
  // Output = panels x rating x sun (0 at night, rising to 1 at midday between 6:00 and 19:00) x weather
  // (overcast rain lets through about a third). There is no battery, so none is shown.
  const WORKSHOP_ROOF_ARRAY = { panels: 3, kwEach: 0.65 };
  function updateSolarGrid(ng, hour, weather) {
    const h = Number.isFinite(Number(hour)) ? Number(hour) : 12;
    const sun = h >= 6 && h <= 19 ? Math.sin(((h - 6) / 13) * Math.PI) : 0;
    const wxMul = weather === 'rain' ? 0.35 : 1.0;
    const peakKw = Math.round(WORKSHOP_ROOF_ARRAY.panels * WORKSHOP_ROOF_ARRAY.kwEach * 100) / 100;
    ng.solarKw = Math.round(peakKw * sun * wxMul * 100) / 100;
    return { solarKw: ng.solarKw, panels: WORKSHOP_ROOF_ARRAY.panels, peakKw };
  }

  // ASCII STL from a flat list of triangle corners [x0,y0,z0, x1,y1,z1, x2,y2,z2, ...] in metres (the
  // world's units), written in millimetres, the unit slicers assume. Each facet's normal is computed from
  // its corners (right-hand rule); degenerate facets are skipped.
  function buildStlFromTriangles(name, coords) {
    const clean = String(name || 'Kelo_Creation').replace(/[^a-zA-Z0-9_-]/g, '_');
    const out = [`solid ${clean}`];
    const f = (v) => (Math.round(v * 1000 * 1000) / 1000).toString();
    const n = coords ? Math.floor(coords.length / 9) : 0;
    for (let i = 0; i < n; i++) {
      const o = i * 9;
      const ax = coords[o], ay = coords[o + 1], az = coords[o + 2];
      const ux = coords[o + 3] - ax, uy = coords[o + 4] - ay, uz = coords[o + 5] - az;
      const vx = coords[o + 6] - ax, vy = coords[o + 7] - ay, vz = coords[o + 8] - az;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (!(len > 1e-12)) continue;
      nx /= len; ny /= len; nz /= len;
      out.push(`  facet normal ${nx.toFixed(6)} ${ny.toFixed(6)} ${nz.toFixed(6)}`, '    outer loop');
      for (let k = 0; k < 3; k++) out.push(`      vertex ${f(coords[o + k * 3])} ${f(coords[o + k * 3 + 1])} ${f(coords[o + k * 3 + 2])}`);
      out.push('    endloop', '  endfacet');
    }
    out.push(`endsolid ${clean}`);
    return out.join('\n') + '\n';
  }

  // Between activities Kelo-1 says what he would like to do. These are wishes only: nothing here moves him,
  // earns or spends money, feeds him or counts a catch. The things he really does (fishing off the dock,
  // cooking at his stove, naming constellations, music) are the pastimes in js/pastimes.js, and the
  // Life panel shows their real records. The one world change: a barn owl starts roosting by his house
  // (js/nextgen-world.js shows it), which he notices the first time.
  function runAutonomousNextGenStep(ng, st, season, inLA, rngVal = Math.random()) {
    if (!ng.secondPet) {
      ng.secondPet = 'Coastal Barn Owl';
      ng.lastAutoNote = 'A Coastal Barn Owl has started roosting by my house. I like watching it at dusk.';
      return ng.lastAutoNote;
    }
    const fish = FISH_SPECIES.find(f => f.season === season && !/Pacific/.test(f.name)) || FISH_SPECIES[0];
    const wishes = inLA
      ? [
          'Sunset Studio is right here. I would love to rehearse a scene there someday.',
          'The sand by the pier looks perfect for a sandcastle.',
          'I wonder what people have dropped along this shore over the years.'
        ]
      : [
          `I wonder if the ${fish.name} are biting off the dock this ${String(season).toLowerCase()}.`,
          'I am thinking about what I could cook with whatever is ripe in the garden.',
          'I wonder which constellations I could find tonight.',
          'One day I would like to paddle a kayak out to the islets.',
          'A tune has been stuck in my head all day.',
          'I wonder what the valley looks like from up high, like a drone would see it.'
        ];
    const note = wishes[Math.floor(rngVal * wishes.length) % wishes.length];
    ng.lastAutoNote = note;
    return note;
  }

  if (typeof globalThis !== 'undefined') {
    globalThis.keloNextGenApi = {
      NG_KEY, FISH_SPECIES, LANG_PACKS, CHANGELOG_V114, WORKSHOP_ROOF_ARRAY,
      defaultNextGen, loadNextGen, reloadNextGen, saveNextGen, liveNextGen: loadNextGen,
      tideLevelFor, updateSolarGrid, buildStlFromTriangles, runAutonomousNextGenStep
    };
  }
})();
