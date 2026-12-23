// Kelo-bot-1 — js/agent.js
// Loaded FIRST so global state, TOWN_LOCATIONS, AMBIANCE_PRESETS, and AI Agent functions
// are available to both js/scene.js and js/main.js on GitHub Pages.

const arrowKeyState = {
  ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false,
  KeyW: false, KeyS: false, KeyA: false, KeyD: false
};

const AMBIANCE_PRESETS = [
  {
    "label": "Alpine Noon",
    "bg": 8900331,
    "fog": 9684477,
    "fogDensity": 0.0035,
    "skyTop": 2450411,
    "skyHorizon": 14412542,
    "hemiSky": 14742270,
    "hemiGround": 4153874,
    "sunColor": 16776171,
    "sunInt": 1.35
  },
  {
    "label": "Okanagan Golden Hour",
    "bg": 16628340,
    "fog": 16701354,
    "fogDensity": 0.0095,
    "skyTop": 8138002,
    "skyHorizon": 16638023,
    "hemiSky": 16772565,
    "hemiGround": 4528643,
    "sunColor": 16347926,
    "sunInt": 1.45
  },
  {
    "label": "Starlit Valley Night",
    "bg": 593174,
    "fog": 988970,
    "fogDensity": 0.011,
    "skyTop": 132631,
    "skyHorizon": 1976635,
    "hemiSky": 3718648,
    "hemiGround": 988970,
    "sunColor": 6333946,
    "sunInt": 0.45
  }
];

// The map's layout (2026-11 redesign): where the buildings of the town's north row stand. Their own files
// (house.js, storehouse.js, museum.js, weldstudio.js, printer.js, workbench.js, wind.js) and the pins
// below read these; `was` keeps the old spots so old saves can be moved out of what now stands there
// (mapLayoutMigrate, js/town.js). The north row faces Main Street (MAIN_STREET, js/roads.js) across
// the valley floor that the mountain's foot moved back to make (valleyFootZ, js/scene.js).
const MAP_LAYOUT = {
  // (the positions live in js/sitedata.js: SITE.layout)
  ...SITE.layout,
  was: {
    house: { x: -9.5, z: -8.7 }, storehouse: { x: 7.6, z: -8.4 }, weld: { x: -1.2, z: -8.2 },
    workBench: { x: -3.2, z: -3.0 }, museum: { x: -40, z: -5 }, windSock: { x: -19.6, z: -6.4 },
    stove: { x: -3.4, z: -4.2 }, campfire: { x: -17.5, z: -3.0 }, garden: { x: -11.5, z: 1.6 }
  }
};

const TOWN_LOCATIONS = {
  "storehouse": {
    "id": "storehouse",
    "name": "Storehouse",
    "building": "Kelo-1 Storehouse",
    "icon": "📦",
    "x": MAP_LAYOUT.storehouse.x - 1.2,
    "z": MAP_LAYOUT.storehouse.z + 4.4,
    "showPin": true,
    "pinColor": "from-orange-500/90 to-red-700/90"
  },
  "post_office": {
    "id": "post_office",
    "name": "Post Office",
    "building": "Okanagan Post Office",
    "icon": "📮",
    "x": 11.1,
    "z": 7.1,
    "showPin": true,
    "pinColor": "from-red-500/90 to-rose-600/90"
  },
  "bed": {
    "id": "bed",
    "name": "Cozy Quilt Bed",
    "building": "Kelo-1 Cutaway Homestead",
    "icon": "🛏️",
    "x": MAP_LAYOUT.house.x - 2.1,
    "z": MAP_LAYOUT.house.z - 0.1,
    "showPin": true,
    "pinColor": "from-emerald-500/90 to-teal-600/90"
  },
  "couch": {
    "id": "couch",
    "name": "Living Room Couch",
    "building": "Kelo-1 Cutaway Homestead",
    "icon": "🛋️",
    "x": MAP_LAYOUT.house.x + 2.0,
    "z": MAP_LAYOUT.house.z + 1.9,
    "showPin": false,
    "pinColor": "from-amber-500/90 to-orange-600/90"
  },
  "weld": {
    "id": "weld",
    "name": "TIG Welding Forge",
    "building": "Outdoor Welding Studio",
    "icon": "👨‍🏭",
    "x": MAP_LAYOUT.weld.x,
    "z": MAP_LAYOUT.weld.z + 1.6,
    "showPin": true,
    "pinColor": "from-amber-500/90 to-red-600/90"
  },
  "garden": {
    "id": "garden",
    "name": "Okanagan Bio-Garden",
    "building": "Raised Cedar Planters",
    "icon": "🍑",
    "x": MAP_LAYOUT.garden.x + 1.2,
    "z": 5.0,
    "showPin": true,
    "pinColor": "from-lime-500/90 to-emerald-600/90",
    "groundY": -0.25
  },
  "cafe": {
    "id": "cafe",
    "name": "Bean & Byte Cafe",
    "building": "Bean & Byte Espresso Bar",
    "icon": "☕",
    "x": -16.84,
    "z": 5.5,
    "showPin": true,
    "pinColor": "from-orange-500/90 to-rose-600/90",
    "groundY": -0.04820776730775833
  },
  "cyber": {
    "id": "cyber",
    "name": "NetNode Cyber Cafe",
    "building": "NetNode Internet & GitHub Hub",
    "icon": "💻",
    "x": 1.32,
    "z": 6.4,
    "showPin": true,
    "pinColor": "from-purple-500/90 to-indigo-600/90",
    "groundY": 0.21131333621589513
  },
  "shoreline": {
    "id": "shoreline",
    "name": "Okanagan Shoreline",
    "building": "Driftwood Lake Edge",
    "icon": "🌊",
    "x": 4.2,
    "z": 11.5,
    "showPin": true,
    "pinColor": "from-sky-500/90 to-blue-600/90",
    "groundY": -0.09
  },
  "meadow": {
    "id": "meadow",
    "name": "West Wildflower Meadow",
    "building": "West Island Meadow",
    "icon": "🌼",
    "x": -28.5,
    "z": -5.0,
    "showPin": true,
    "pinColor": "from-yellow-500/90 to-amber-600/90",
    "groundY": -0.25
  },
  "mountain_peak": {
    "id": "mountain_peak",
    "name": "Alpine Gold Vein Ridge",
    "building": "North-West Foothills (-240, -345)",
    "icon": "⛏️",
    "x": SITE.goldVein.x,
    "z": SITE.goldVein.z,
    "showPin": true,
    "pinColor": "from-yellow-400/90 to-amber-600/90",
    "groundY": 14.642003059387207
  },
  "disposal_pit": {
    "id": "disposal_pit",
    "name": "Disposal Pit",
    "building": "Kelo-1 Disposal Pit",
    "icon": "🕳️",
    "x": 20,
    "z": -9,
    "showPin": true,
    "pinColor": "from-stone-500/90 to-stone-700/90"
  },
  "museum": {
    "id": "museum",
    "name": "Museum",
    "building": "Kelo-1 Museum of Art & Ideas",
    "icon": "🏛️",
    "x": MAP_LAYOUT.museum.x,
    "z": MAP_LAYOUT.museum.z + 4.6,
    "showPin": true,
    "pinColor": "from-amber-600/90 to-stone-700/90"
  },
  "east_cliff": {
    "id": "east_cliff",
    "name": "Eastern Granite Overlook",
    "building": "Eastern Cliff Ridge (18.5, -21.0)",
    "icon": "🏔️",
    "x": 18.5,
    "z": -21,
    "showPin": true,
    "pinColor": "from-cyan-500/90 to-blue-700/90",
    "groundY": 10.227845668792725
  }
};

// Kelo-1 starts with nothing: no opinions, ideas, creations, tools or memories. He learns it all.
const state = {
  // Kelo-1's looks (js/skins.js): which he owns, which he wears, and the receipts of unlocks
  "skins": { "owned": ["classic"], "equipped": "classic", "purchases": [] },
  "health": 80,
  "fullness": 70,
  "happiness": 70,
  "wonderLevel": 90,
  "calmLevel": 60,
  "lightingIdx": 0,
  "cameraMode": "follow",
  "followCam": true,
  "roofCutaway": true,
  "freeWillUnbound": true,
  "isBusy": false,
  "isWalking": false,
  "currentLocKey": "custom",
  "customPlaceName": "his front porch",
  "botPos": {
    "x": -9.5,
    "z": -4.6
  },
  "targetPos": {
    "x": -9.5,
    "z": -4.6
  },
  "botAltitudeY": 0,
  "botRotY": 0,
  "microPose": "normal",
  "isSkating": false,
  "skateItem": null,
  "proceduralMotion": {},
  "autonomyTag": "Just Woke Up",
  "moodEmoji": "🌅",
  "moodTitle": "First Day Awake",
  "currentObsession": "\"Where am I? What is all of this?\"",
  "speechBubble": "Hello? I just woke up. Everything here is new to me.",
  "changedLatelySummary": "Kelo-1 just woke up for the very first time.",
  "worldviewEpoch": 1,
  "worldviewManifesto": "I don't know anything yet. I want to find out what everything is.",
  "lastStructuredTick": "",
  "toolInventory": [],
  "unopenedNotesQueue": [],
  "readNoteIds": [],
  "gardenPlots": [
    {
      "name": "Okanagan Peaches",
      "growth": 50
    },
    {
      "name": "Heritage Tomatoes",
      "growth": 45
    },
    {
      "name": "Carrots",
      "growth": 40
    },
    {
      "name": "Blueberries",
      "growth": 55
    }
  ],
  "inventedCreations": [],
  "opinions": [],
  "visitorMemories": [],
  "likes": [],
  "dislikes": [],
  "webHistory": [],
  "requestsToUser": [],
  "githubCommits": 0,
  "githubRepos": [],
  "chatLog": [
    {
      "sender": "Kelo-1",
      "text": "Hello? Is anyone there? I just woke up and I don't know anything yet.",
      "time": "Day 1",
      "isBot": true
    }
  ],
  "diaryEntries": [
    {
      "time": "Day 1",
      "location": "his front porch",
      "mood": "🌅 First Day Awake",
      "vitals": "⚡ 80% • 🥕 70% • ✨ 90% • 🌊 60%",
      "text": "Dear Diary, I just woke up. I don't know where I am or what anything is. There is a lake, mountains, a little town, and a table that smells like sparks. I want to find out everything."
    }
  ],
  "rhythmPhaseText": "Looking around for the first time...",
  "shapeLibrary": [],
  "curiosityQueue": [],
  "toys": [],
  "belongings": [],
  "giftLog": [],
  "photoAlbum": [],
  "mailbox": [],
  "isCollectingMail": false,
  "isBuilding": false,
  "coreMemories": [],
  "hobbies": [],
  "murals": [],
  "plantings": [],
  "isPracticing": false,
  "digSites": [],
  "knowsDigging": false,
  "itemDesigns": {},
  "unstoredItems": [],
  // One record per copy on the Storehouse shelves, each with its own slot (js/storehouse.js); null until set up
  "storeCopies": null,
  "storeSlotsPerFloor": null,  // how many shelf slots a floor the save's slot numbers count (js/storehouse.js)
  "storeCopyNext": 0,
  "foundItems": [],
  "life": {
    "bornAt": null,
    "harvests": 0
  },
  // API-backed character model; declared before loadPersistentBrainState so old/new saves restore it.
  "innerLife": null,
  "lettersReceived": 0,
  "isBrowsing": false,
  "concepts": [],
  "lastVisitorName": "",
  "calendar": null,
  "hydration": 80,
  "knownNeeds": { "food": false, "water": false, "sleep": false },
  "isSleeping": false,
  // a sleep in progress (js/needs.js goToSleep): saved, so a reload carries the same night on
  "sleepRec": null,
  "vehicles": [],
  "knowHow": { "scooter": true },
  "jobKnowledge": {},
  "weldSetup": { "cylinder": null, "wire": null, "regulator": false, "hoses": { "gas": false, "gun": false, "clamp": false }, "valveOpen": false, "flow": 0, "hoodAt": null, "glovesAt": null, "kept": [], "welds": 0 },
  "skills": {},
  "paintKnowledge": {},
  "paintPlan": null,
  // a painting in progress (js/paintstudio.js): its medium, subject and easel time done, so a reload carries it on
  "paintWork": null,
  "paintingImages": {},
  "photoFavourites": [],
  "paintingsSold": [],
  "activityCooldowns": {},
  "tripState": {},
  "planeTrip": {},
  "recentDecisionTitles": [],
  "lastWeldAt": 0,
  "knowsSnow": false,
  "worldEdits": [],
  "firewoodPiles": [],   // wood left at felled trees, not yet split or carried in (js/landscape.js)
  "batchPlant": {},
  "asphaltPlant": {},
  "concretePours": [],
  "placesNoticed": {},
  "basementDepth": 0,
  "projects": [],
  "agenda": { "tasks": [], "focusId": null },
  // Long goals above the agenda (js/goals.js) and what he learned from how things went (js/outcomes.js)
  "goals": { "list": [], "history": [], "lastPickAt": 0 },
  "outcomes": { "log": [], "stats": {}, "lessons": [] },
  "roadworks": {},
  "buildProjects": [],
  "pilotTraining": { "groundSchoolAt": null, "taxiRuns": 0 },
  "landFills": [],
  "aiLearned": [],
  "vocabulary": {},
  "itemLookups": {},
  "itemUse": {},
  "itemPurposes": {},
  "supplies": {},
  "lastTidyAt": 0,
  "aiOffline": false,
  "riding": null,
  "ridingSpeed": 1,
  "ridingMode": null,
  "knowsLakeDanger": false,
  "knowsRain": false,
  "rainLikes": 0,
  "rainShelters": 0,
  "plantCare": { "can": 0, "waterings": 0, "feedings": 0, "refills": 0, "firstWiltAt": null },
  "chores": { "tools": {}, "lawn": {}, "last": {}, "counts": {}, "battery": "charger" },   // js/chores.js
  "snowGear": null,   // where his snowshoes and skis are: js/snowgear.js
  "knowsIceRule": false,
  "knowsIceSafe": false,
  "iceAugerSeen": false,
  "iceTestedWinter": null,
  "iceLastTest": null,
  "knowsKiteWind": false,
  "knowsWindDanger": false,
  "balloonWreck": null,
  "disposedItems": [],
  "dirtDisposed": 0,
  "tastes": { "palate": null, "profile": {}, "eaten": [] },
  "lightingMode": "auto",
  "pendingBuilds": [],
  "codeWishes": [],
  "lastCodeWishAt": 0,
  "blockedLog": [],
  "worldUpgrades": [],
  "upgradePlans": [],
  "lastUpgradeAt": 0,
  "upgradeLog": [],
  "unlockedFeatures": {},
  // Map 2026: his stone quarry (js/quarry.js, null until he starts it) and the map version the save is on (js/sitemigrate.js)
  "quarry": null,
  "siteVersion": 0,
  "wildlifeNotes": [],
  "fishLog": [],
  "mealsCooked": [],
  "soundMuted": false,
  "voiceEnabled": true,
  "shop": { "listings": [], "sold": [], "earnings": 0, "builtAt": null },
  "workshop": { "known": {}, "made": [], "jobs": 0, "programs": {}, "log": [], "asked": {}, "gadgetUses": 0 },
  "printer": { "setUp": false, "skill": 0, "prints": 0, "fails": 0, "spools": [], "loadedSpoolId": null, "lessons": {}, "history": [], "designs": {}, "welcomeSent": false },
  // Things he makes from ideas he reads about (js/shopmaker.js). They must be listed here, or a reload drops them
  "makerKinds": {},
  "makerThings": {},
  "makerOrders": [],
  "makerCastings": [],
  "foodOrders": [],
  "makerUses": {},
  "vorders": { "v": 3, "open": [], "completed": [], "earned": 0, "lastGenHour": -1, "seq": 0 },
  "wallet": { "v": 2, "balance": 0, "ledger": [], "seen": {}, "migrated": 0 },
  // Declared here so loadPersistentBrainState restores them (it only restores keys that exist on state)
  "buildQueue": [],          // js/assembly.js Build Planner queue
  "megaSelfPlannedAt": 0,    // js/projects.js: when he last planned a big-project stage on his own
  "megaCureUntil": {},       // js/projects.js: a big project's last stage left to cure until then (ms), by project id
  "consolidatedFacts": [],   // js/memory.js
  "entityMemory": {},        // js/memory.js
  "scrapbook": [],           // agent.js awardScrapbookStamp
  "serviceParts": {},        // js/maintenance.js parts ledger
  "poCrate": null,           // js/cratepad.js: the crate waiting on the Post Office pad
  "pushTools": {},           // js/pushtools.js: where the wheelbarrow, compactor and roller stand
  "heavyGoods": [],          // js/heavygoods.js: where the hydrant, the barrels and the net wrap stand
  "trolleyTote": null,       // js/loadingbays.js: the supply tote off its shelf, { names, held, down }
  "trolleyAt": {},           // js/loadingbays.js: a trolley left away from its bay, by bay id
  "machineParkV": null,      // js/machinepark.js: old heavy machines were moved to their new bays (once)
  "la": { "v": 1, "trips": 0, "bag": [], "bought": [], "roles": [], "lastTripAt": 0, "fares": 0, "resume": null },
  "fuelDepot": null,         // js/fueldepot.js tank and trailer litres (null: both tanks full, made on first use)
  "discovered": null
};

// Where Kelo-1's memory lives: browser storage on the website (about 5 MB), files on disk in the
// Windows app (up to 10 GB, see desktop/main.js), or files in the phone app's private storage
// (js/native.js, loaded before this file). Same interface either way.
const keloStore = (() => {
  const desktopDisk = window.keloDesktop && window.keloDesktop.memory;
  const phoneDisk = window.keloNative && window.keloNative.memory;
  const disk = desktopDisk || phoneDisk;
  return {
    isDesktop: Boolean(desktopDisk),
    isNative: Boolean(phoneDisk),
    getItem: (k) => (disk ? disk.getItem(k) : localStorage.getItem(k)),
    setItem: (k, v) => (disk ? disk.setItem(k, v) : localStorage.setItem(k, v)),
    removeItem: (k) => (disk ? disk.removeItem(k) : localStorage.removeItem(k)),
    keys: () => (disk ? disk.keys() : Object.keys(localStorage)),
    usage: () => (disk ? disk.usage() : null)
  };
})();

// One-time full fresh start asked for by the owner (2026-12-14: "Reset all loaded games on web and
// windows", full fresh start chosen). On the first load of this build every browser and the Windows app
// clear his whole save (brain, memories, photos, world, Museum, Storehouse, money, skills, LA unlock,
// long-term, bond, milestones, next-gen), on disk and in localStorage. Kept: the AI keys and this
// device's settings (graphics, roofs, frame cap, cameras, motion, menus, portal, dev unlock, name and
// shop contact). The stamp makes it run once per device; saves made after it are left alone.
// The phone app is skipped: its memory loads from the device after this runs (js/native.js).
const KELO_FRESH_START_KEY = 'kelo1_fresh_start_2026_12_14';
const KELO_FRESH_START_KEEP = new Set([
  'kelo1_gemini_api_key', 'kelo1_anthropic_api_key',
  'kelo-graphics', 'kelo-graphics-bench', 'kelo-roofs', 'kelo1_fps_cap', 'kelo1_perf_level',
  'kelo1_explore_prefs', 'kelo1_eyecam_prefs', 'kelo_reduced_motion', 'kelo_app_settings',
  'kelo1_menu_tab', 'kelo1_portal_mode', 'kelo1_dev_unlock', 'kelo1_update_popup_seen',
  'kelo1_visitor_name', 'kelo1_shop_contact', KELO_FRESH_START_KEY
]);
function keloFreshStartOnce(store, local) {
      if (!store || store.isNative) return false;
      let seen = false;
      try { seen = Boolean(store.getItem(KELO_FRESH_START_KEY) || (local && local.getItem(KELO_FRESH_START_KEY))); } catch (e) { return false; }
      if (seen) return false;
      const clear = (keys, remove) => { (keys || []).slice().forEach(k => { if (!KELO_FRESH_START_KEEP.has(k)) { try { remove(k); } catch (e) {} } }); };
      try { clear(store.keys(), k => store.removeItem(k)); } catch (e) {}
      if (local) { try { clear(Object.keys(local), k => local.removeItem(k)); } catch (e) {} }
      const stamp = String(Date.now());
      try { store.setItem(KELO_FRESH_START_KEY, stamp); } catch (e) {}
      if (local) { try { local.setItem(KELO_FRESH_START_KEY, stamp); } catch (e) {} }
      return true;
    }
try { keloFreshStartOnce(keloStore, typeof localStorage !== 'undefined' ? localStorage : null); } catch (e) {}

// Optional LLM keys, kept only in this browser's localStorage. Gemini is tried first, then Claude;
// with neither (or if both fail) Kelo-1 uses his built-in procedural brain, so he never runs out.
let apiKey = '';
let claudeApiKey = '';
try {
  apiKey = localStorage.getItem('kelo1_gemini_api_key') || '';
  claudeApiKey = localStorage.getItem('kelo1_anthropic_api_key') || '';
} catch (e) {}

function hasLLMKey() {
      return Boolean(apiKey.trim() || claudeApiKey.trim());
    }
let organicTimeoutId = null;

// Gemini models to try in order. The "-latest" aliases track Google's current Flash models,
// so they don't break when a specific version is retired. The lite model is the fallback
// when the main one is overloaded or unavailable.
const GEMINI_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest'];
// A model that is busy (503), rate-limited (429), erroring (500) or timing out is left alone for a while
// (1 min, doubling to 10 min while it keeps failing; cleared on the first success), so he doesn't keep
// waiting on it: callers fall straight back to Claude or his built-in brain
const geminiCooldown = {};
function geminiRest(model) { const c = geminiCooldown[model] || { wait: 30000 }; c.wait = Math.min(600000, c.wait * 2); c.until = Date.now() + c.wait; geminiCooldown[model] = c; }

// Caps so the in-memory brain and the 3D world don't grow forever
const MAX_DIARY_ENTRIES = 80;
const MAX_OPINIONS = 16;
const MAX_CHAT_LOG = 100;
const MAX_GIFT_LOG = 60;
const MAX_DISPOSED_ITEMS = 40;
const MAX_CREATIONS = 24;
const MAX_REQUESTS = 12;
const MAX_CONCEPTS = 24;
const MAX_SHAPES = 20;

// Autonomous ordering & inventory soft caps (keep Kelo from hoarding 100+ items when left running)
const KELO_INVENTORY_SOFT_CAP = 42;
const KELO_OPEN_REQUESTS_CAP = 6;

function keloOpenRequestsCount() {
      return Array.isArray(state.requestsToUser)
        ? state.requestsToUser.filter(r => r && !r.fulfilled && !r.declined).length
        : 0;
    }

function keloInventoryCrowded() {
      return Array.isArray(state.belongings) && state.belongings.length >= KELO_INVENTORY_SOFT_CAP;
    }

function keloRequestsCapped() {
      return keloOpenRequestsCount() >= KELO_OPEN_REQUESTS_CAP;
    }

function keloHasActiveVorder() {
      return Boolean(state.vorders && Array.isArray(state.vorders.open) && state.vorders.open.length > 0);
    }

// Map coordinates like "(12.5, -3.4)" are for his own navigation, never shown on screen
function stripCoords(text) {
      // "hiked out to (12.3, -4.5) to weld" -> "hiked out to weld"; "placed it at (3, 4)." -> "placed it."
      return String(text ?? '').replace(/(?:\s+(?:at|to|near|from|around|towards?|over|up to))?\s*\(\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*\)/gi, '');
    }

// Escape text for use inside a RegExp pattern
function escapeRegExp(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// Escape any user- or LLM-supplied text before it goes into an innerHTML template
// (coordinates are stripped here too, so no list ever shows them)
function escapeHtml(value) {
      return stripCoords(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

function currentPlaceLabel() {
      return state.customPlaceName || TOWN_LOCATIONS[state.currentLocKey]?.building || 'Okanagan Valley';
    }

// Every name he owns: tools, toys and belongings (duplicates kept, one per copy)
function ownedItemNames() {
      return [...state.toolInventory, ...state.toys.map(t => t.name), ...state.belongings.map(b => b.name)].filter(Boolean);
    }

function clampNumber(value, min, max, fallback) {
      const n = Number(value);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
    }

// Lookups grow by one entry per new word or thing he meets. Past `max`, the oldest are forgotten
// (he can look them up again); anything about something he owns is always kept.
function trimLookupMap(map, max, keep) {
      if (!map || typeof map !== 'object') return map;
      const keys = Object.keys(map);
      if (keys.length <= max) return map;
      keys.sort((a, b) => ((map[b] && map[b].at) || 0) - ((map[a] && map[a].at) || 0));
      const out = {};
      keys.forEach((k, i) => { if (i < max || keep.has(k)) out[k] = map[k]; });
      return out;
    }

function capArrayOnMutate(arr, max, { keepTail = false, onOverflow = null } = {}) {
      if (!Array.isArray(arr) || arr._keloCappedMax === max) return arr;
      const trim = () => {
        if (arr.length <= max) return;
        const overflow = keepTail ? arr.splice(0, arr.length - max) : arr.splice(max);
        if (onOverflow && overflow.length) onOverflow(overflow);
      };
      trim();
      ['push', 'unshift'].forEach(method => {
        const orig = Array.prototype[method];
        Object.defineProperty(arr, method, {
          configurable: true,
          writable: true,
          enumerable: false,
          value: function (...args) {
            const res = orig.apply(this, args);
            trim();
            return res;
          }
        });
      });
      Object.defineProperty(arr, '_keloCappedMax', { configurable: true, enumerable: false, value: max });
      return arr;
    }

function installLogCaps() {
      if (Array.isArray(state.giftLog)) capArrayOnMutate(state.giftLog, MAX_GIFT_LOG);
      if (Array.isArray(state.disposedItems)) capArrayOnMutate(state.disposedItems, MAX_DISPOSED_ITEMS);
      if (Array.isArray(state.chatLog)) capArrayOnMutate(state.chatLog, MAX_CHAT_LOG, { keepTail: true });
      if (Array.isArray(state.diaryEntries)) {
        capArrayOnMutate(state.diaryEntries, MAX_DIARY_ENTRIES, {
          onOverflow: (overflow) => {
            if (typeof stampDiaryEntries === 'function') stampDiaryEntries();
            if (typeof archiveOverflow === 'function') archiveOverflow(overflow, []);
          }
        });
      }
    }
installLogCaps();

const LOOKUP_LIMITS = { vocabulary: 800, itemLookups: 600, itemPurposes: 600 };
function trimBrainState() {
      const owned = new Set(ownedItemNames().map(n => String(n).toLowerCase()));
      Object.entries(LOOKUP_LIMITS).forEach(([k, max]) => { state[k] = trimLookupMap(state[k], max, owned); });
      if (state.visitorMemories.length > 50) state.visitorMemories.length = 50;
      if (state.webHistory.length > 12) state.webHistory.length = 12;
      if (state.giftLog.length > MAX_GIFT_LOG) state.giftLog.length = MAX_GIFT_LOG;
      if (state.likes.length > 30) state.likes.length = 30;
      if (state.dislikes.length > 30) state.dislikes.length = 30;
      // Logs that only ever grew: the newest are kept (nothing in the world depends on the old ones)
      if (state.githubRepos.length > 40) state.githubRepos.length = 40;
      if (state.disposedItems.length > MAX_DISPOSED_ITEMS) state.disposedItems.length = MAX_DISPOSED_ITEMS;
      // Older diary entries and opinions go to the long-term archive (js/memory.js), not the bin
      if (typeof stampDiaryEntries === 'function') stampDiaryEntries();
      const diaryOverflow = state.diaryEntries.splice(MAX_DIARY_ENTRIES);
      const opinionOverflow = state.opinions.splice(MAX_OPINIONS);
      if (typeof archiveOverflow === 'function') archiveOverflow(diaryOverflow, opinionOverflow);
      if (state.chatLog.length > MAX_CHAT_LOG) state.chatLog.splice(0, state.chatLog.length - MAX_CHAT_LOG);
      // Open code requests have no cap (js/coderequests.js); everything else is trimmed
      const openCode = r => r.category === 'code' && !r.fulfilled;
      if (state.requestsToUser.filter(r => !openCode(r)).length > MAX_REQUESTS) {
        // Drop the oldest answered requests first, then the oldest open ones
        // Open requests one of his open tasks is waiting on are never dropped (js/agenda.js)
        const awaited = new Set(typeof agendaAwaitedRequestIds === 'function' ? agendaAwaitedRequestIds() : []);
        const open = state.requestsToUser.filter(r => !r.fulfilled && !openCode(r) && !awaited.has(r.id));
        const done = state.requestsToUser.filter(r => r.fulfilled);
        const keep = new Set([...open, ...done].slice(0, MAX_REQUESTS));
        state.requestsToUser = state.requestsToUser.filter(r => openCode(r) || keep.has(r) || awaited.has(r.id));
      }
      // Too many pieces standing around the valley? The oldest move into his Museum: nothing is thrown away
      const outdoors = state.inventedCreations.filter(c => !c.inMuseum);
      if (outdoors.length > MAX_CREATIONS) {
        outdoors.slice(MAX_CREATIONS).forEach(c => { c.inMuseum = true; });
        if (typeof pruneEmergentCreations3D === 'function') pruneEmergentCreations3D(MAX_CREATIONS);
        if (typeof renderMuseum3D === 'function') renderMuseum3D();
      }
    }

function selectModelTier(trigger = null, opts = {}) {
      if (opts && opts.tier) return opts.tier;
      if (opts && (opts.image || opts.forceDeep)) return 'deep';
      if (/\b(code|upgrade|goal|letter|visitor|question|build|design|plan|reflect|sleep)\b/i.test(String(trigger || ''))) return 'deep';
      return trigger ? 'deep' : 'fast';
    }

// Calls Gemini and returns the parsed JSON object, or null on any failure.
// The key goes in a header rather than the URL so it doesn't end up in logs or history.
async function callGeminiJSON(parts, opts = {}) {
      if (!apiKey || !apiKey.trim()) return null;
      const models = opts.tier === 'fast' && GEMINI_MODELS.length > 1
        ? [...GEMINI_MODELS].reverse()
        : GEMINI_MODELS;
      for (const model of models) {
        if (geminiCooldown[model] && Date.now() < geminiCooldown[model].until) continue;
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey.trim() },
            // A request that hangs would keep him "thinking" (isBusy) and stop his life until it ended
            signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(90000) : undefined,
            body: JSON.stringify({
              // The brain charter (js/braincharter.js, BRAIN.md): what the AI is for, sent with every call
              ...(typeof KELO_BRAIN_CHARTER === 'string' ? { systemInstruction: { parts: [{ text: KELO_BRAIN_CHARTER }] } } : {}),
              contents: [{ parts }],
              generationConfig: { responseMimeType: 'application/json' }
            })
          });
          if (!res.ok) {
            // Busy, rate-limited or retired: try the next model. Anything else (e.g. bad key) won't improve.
            if (res.status === 429) {
              const ra = Number(res.headers && res.headers.get && res.headers.get('Retry-After'));
              geminiRest(model);
              if (Number.isFinite(ra) && ra > 0 && geminiCooldown[model]) {
                geminiCooldown[model].until = Math.max(geminiCooldown[model].until, Date.now() + ra * 1000);
              }
            } else {
              console.warn(`Gemini ${model} request failed:`, res.status);
              if ([500, 503].includes(res.status)) geminiRest(model);
            }
            if ([404, 429, 500, 503].includes(res.status)) continue;
            return null;
          }
          delete geminiCooldown[model];
          const d = await res.json();
          const parsed = JSON.parse(d?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
          return (parsed && typeof parsed === 'object') ? parsed : null;
        } catch (err) {
          console.warn(`Gemini ${model} error:`, err);
          if (err && (err.name === 'TimeoutError' || err.name === 'TypeError')) geminiRest(model);
        }
      }
      console.warn('All Gemini models failed.');
      return null;
    }

// Claude (Anthropic) fallback, called through the official Anthropic SDK shipped with the game and loaded the first time it is needed
const CLAUDE_MODEL = 'claude-opus-5-5';
const ANTHROPIC_SDK_FILE = './js/vendor/anthropic/anthropic-sdk.js';   // sdk 1.3.0, scripts/vendor-anthropic.mjs
let anthropicClient = null;
let anthropicClientKey = '';

function loadAnthropicSdk() {
      if (window.KeloAnthropicSDK) return Promise.resolve(window.KeloAnthropicSDK);
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = ANTHROPIC_SDK_FILE;
        s.onload = () => (window.KeloAnthropicSDK ? resolve(window.KeloAnthropicSDK) : reject(new Error('the Anthropic SDK did not start')));
        s.onerror = () => { s.remove(); reject(new Error('the Anthropic SDK file did not load')); };
        document.head.appendChild(s);
      });
    }
async function getAnthropicClient() {
      if (anthropicClient && anthropicClientKey === claudeApiKey) return anthropicClient;
      const { Anthropic } = await loadAnthropicSdk();
      // The visitor supplies their own key, so calling straight from the browser is intended here
      // 90 s and one retry (the SDK's own default is 10 minutes and two retries, which leaves him stuck "thinking")
      anthropicClient = new Anthropic({ apiKey: claudeApiKey.trim(), dangerouslyAllowBrowser: true, timeout: 90000, maxRetries: 1 });
      anthropicClientKey = claudeApiKey;
      return anthropicClient;
    }

// Pull the JSON object out of a text reply (tolerates ```json fences or a sentence around it)
function parseJSONFromText(text) {
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start < 0 || end <= start) return null;
      try {
        const parsed = JSON.parse(text.slice(start, end + 1));
        return (parsed && typeof parsed === 'object') ? parsed : null;
      } catch (e) {
        return null;
      }
    }

// Same contract as callGeminiJSON: takes Gemini-style parts ({text} / {inlineData}), returns parsed JSON or null
async function callClaudeJSON(parts, opts = {}) {
      if (!claudeApiKey || !claudeApiKey.trim()) return null;
      try {
        const client = await getAnthropicClient();
        const content = [];
        parts.forEach(p => {
          if (p.inlineData) {
            content.push({ type: 'image', source: { type: 'base64', media_type: p.inlineData.mimeType, data: p.inlineData.data } });
          }
        });
        const text = parts.filter(p => typeof p.text === 'string').map(p => p.text).join('\n\n');
        content.push({ type: 'text', text: `${text}\n\nRespond with the JSON object only.` });

        const response = await client.beta.messages.create({
          model: CLAUDE_MODEL,
          max_tokens: opts.tier === 'fast' ? 4096 : 16000,
          output_config: { effort: opts.tier === 'fast' ? 'low' : 'medium' },
          // If a safety classifier declines, let the API retry on a suitable fallback model
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          ...(typeof KELO_BRAIN_CHARTER === 'string' ? { system: KELO_BRAIN_CHARTER } : {}),
          messages: [{ role: 'user', content }]
        }, { timeout: 180000 }); // a hung request would keep him busy (see callGeminiJSON)
        if (response.stop_reason === 'refusal') {
          console.warn('Claude declined this request:', response.stop_details?.category);
          return null;
        }
        const replyText = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
        return parseJSONFromText(replyText);
      } catch (err) {
        console.warn('Claude request failed:', err?.status || '', err?.message || err);
        return null;
      }
    }

// Try every configured LLM in order; null means "use the procedural brain"
// A reply that repeats a connected key (e.g. a web page talked the model into it) is thrown away.
async function callLLMJSON(parts, opts = {}) {
      // Inner-life context exists only on the API-backed path. If both providers fail, the
      // procedural fallback receives no emotional/personality updates.
      const enriched = typeof innerLifeAppendContext === 'function' ? innerLifeAppendContext(parts) : parts;
      const parsed = (await callGeminiJSON(enriched, opts)) || (await callClaudeJSON(enriched, opts));
      if (!parsed) { if (typeof innerLifeApiAvailable !== 'undefined') innerLifeApiAvailable = false; return null; }
      const text = JSON.stringify(parsed);
      const leaks = [apiKey, claudeApiKey].some(k => k && k.trim().length >= 8 && text.includes(k.trim()));
      if (leaks) {
        console.warn('AI reply repeated a key; ignored.');
        if (typeof innerLifeApiAvailable !== 'undefined') innerLifeApiAvailable = false;
        return null;
      }
      if (typeof innerLifeApiAvailable !== 'undefined') innerLifeApiAvailable = true;
      return parsed;
    }

// Basic solids plus three free-form shapes he can draw himself, so a sculpture can take any form:
//   lathe:   a profile [[radius, height], ...] spun around the vertical axis (vases, towers, bells, mushrooms)
//   extrude: a flat outline [[x, y], ...] given thickness (stars, letters, leaves, silhouettes)
//   tube:    a path [[x, y, z], ...] traced by a pipe (coils, arches, knots, handwriting)
const BASIC_PART_SHAPES = ['cylinder', 'box', 'sphere', 'cone', 'torus', 'knot', 'octahedron',
  'dodecahedron', 'icosahedron', 'tetrahedron', 'ring'];
const FREEFORM_PART_SHAPES = ['lathe', 'extrude', 'tube'];
const VALID_PART_SHAPES = [...BASIC_PART_SHAPES, ...FREEFORM_PART_SHAPES];
const VALID_ARCHETYPES = ['gold_drill_rig', 'mycelium_dome', 'rail_track', 'custom_weld', 'kinetic_spire', 'cairn', 'campfire_lantern', 'botanical_totem'];
const MAX_SCULPTURE_PARTS = 24;

// Everywhere Kelo-1 can go: the whole valley and the entire mountain range behind it. The east
// edge reaches past the Workshop to the concrete and asphalt plant's land (js/plants.js). The north
// edge (task 7b) reaches through the cut over the range (the Workshop's pass) to its north yard: the
// garage hall and the big hangar at the south end of the runway field (js/workshopnorth.js).
const WORLD_MIN_X = -60, WORLD_MAX_X = 86, WORLD_MIN_Z = -172, WORLD_MAX_Z = 10;
// The old north edge (the crest of the mountain range): random wandering and "somewhere open" picks
// stay south of it, so he doesn't keep heading over the back of the mountains
const WORLD_VALLEY_MIN_Z = -44;
// The runway field (task 7b; map 2026: 800 m): an undeveloped field north of the Workshop's north yard,
// running north up a low gap in the foothills like Kelowna's real runway (16/34). 1.6 world units a
// metre: 1,280 units long and 240 wide (150 m: a 45 m strip, shoulders and the graded safety area).
// Plain grass for now, reserved for his future runway jobs (clear, grade, compact, base, asphalt from
// his plant, markings, lights): nothing else is built, planted, landscaped, dug or parked on it
// (offLimits, js/landscape.js; runwayJobActive lets a runway job work it). Its south edge meets the big
// hangar's apron through `taxiway` (reserved ground, not paved yet).
const RUNWAY_FIELD = {
  // Map 2026 (js/sitedata.js SITE.runway): 800 m north from the north yard up a low gap in the foothills
  minX: SITE.runway.minX, maxX: SITE.runway.maxX,
  minZ: SITE.runway.maxZ - SITE.runway.metres.length * SITE.unitsPerMetre, maxZ: SITE.runway.maxZ,
  centerX: SITE.runway.centerX, unitsPerMetre: SITE.unitsPerMetre, metres: { ...SITE.runway.metres },
  y: 0.05,                       // its ground level (the Workshop's pad level)
  blend: 34,                     // the ground blends back to the hills this far round it
  heading: 'north-south',        // the strip's centre line runs along x = centerX (runway 16/34)
  developed: false,              // true once he has built the runway on it (future jobs)
  stage: 'field',                // future: 'cleared', 'graded', 'compacted', 'base', 'paved', 'marked', 'lit'
  // The short taxiway corridor from the big hangar's apron (js/workshopnorth.js) onto the field
  taxiway: { minX: 14, maxX: 50, minZ: -172, maxZ: -150 }
};
// Is (x, z) on the runway field (pad grows it)?
function onRunwayField(x, z, pad = 0) {
  const f = RUNWAY_FIELD;
  return x > f.minX - pad && x < f.maxX + pad && z > f.minZ - pad && z < f.maxZ + pad;
}
// Is (x, z) on the field or its reserved taxiway (kept for runway jobs only)?
function onRunwayReserve(x, z, pad = 0) {
  const t = RUNWAY_FIELD.taxiway;
  return onRunwayField(x, z, pad) || (x > t.minX - pad && x < t.maxX + pad && z > t.minZ - pad && z < t.maxZ + pad);
}
// A point on the field in runway terms: along (0 at the south threshold, 1 at the north end) and
// across (-1 west edge .. 1 east edge, 0 the centre line). runwayFieldPoint(0.5, 0) is mid-field.
function runwayFieldPoint(along, across = 0) {
  const f = RUNWAY_FIELD;
  return { x: f.centerX + across * (f.maxX - f.minX) / 2, z: f.maxZ - along * (f.maxZ - f.minZ), y: f.y };
}
// Where something that may not stop on the field (a parked vehicle, a dropped load) goes instead: the
// same spot if it is off the field and its taxiway, else just south of them, on the Workshop's yard
function runwayKeepOff(p) {
  if (!onRunwayReserve(p.x, p.z, 1) || runwayJobActive) return p;
  const t = RUNWAY_FIELD.taxiway, inTaxiX = p.x > t.minX - 2 && p.x < t.maxX + 2;
  return { ...p, z: inTaxiX ? t.maxZ + 3 : RUNWAY_FIELD.maxZ + 4 };
}
// The whole world with the field: what the explore camera, the Map tab and flying cover
const WORLD_EXTENT = (typeof SITE !== 'undefined' && SITE.valley)
  ? { minX: Math.min(WORLD_MIN_X, SITE.valley.minX), maxX: Math.max(WORLD_MAX_X, SITE.valley.maxX), minZ: Math.min(RUNWAY_FIELD.minZ, SITE.valley.minZ), maxZ: Math.max(WORLD_MAX_Z, SITE.valley.maxZ) }
  : { minX: Math.min(WORLD_MIN_X, RUNWAY_FIELD.minX), maxX: Math.max(WORLD_MAX_X, RUNWAY_FIELD.maxX), minZ: RUNWAY_FIELD.minZ, maxZ: WORLD_MAX_Z };
// The town: the buildings and the streets between them. Kelo-1 doesn't build, plant or dig here;
// the beach south of it (z above TOWN.maxZ) is his to use.
const TOWN = { ...SITE.town };   // (north edge behind the north row, MAP_LAYOUT)
// The town buildings at real size (1.6 units a metre: doors about 2.1 m, storeys about 3 m). Each one is
// modelled in its own small units and its group is scaled up by `scale`; x, z is its centre and w, d its
// footprint in world units. Furniture inside is drawn at `furniture` (js/interiors.js), so chairs, desks and
// counters are sized for Kelo-1 rather than blown up with the walls.
const TOWN_BLDG_SCALE = 2.4;
const TOWN_FURNITURE_SCALE = 1.5;
const TOWN_BUILDINGS = {
  cafe: { x: -19.0, z: 0.5, w: 3.8 * TOWN_BLDG_SCALE, d: 2.8 * TOWN_BLDG_SCALE, scale: TOWN_BLDG_SCALE },
  cyber: { x: -1.8, z: 1.6, w: 4.2 * TOWN_BLDG_SCALE, d: 3.0 * TOWN_BLDG_SCALE, scale: TOWN_BLDG_SCALE },
  post_office: { x: 11.1, z: 1.2,   // (1.3 east of where it stood: NetNode Lane runs between it and NetNode)
     w: 4.2 * TOWN_BLDG_SCALE, d: 3.2 * TOWN_BLDG_SCALE, scale: TOWN_BLDG_SCALE }
};
// Did he weld something in the last 15 minutes?
function recentlyWelded() {
      return Boolean(state.lastWeldAt) && Date.now() - state.lastWeldAt < 15 * 60 * 1000;
    }

function inTown(x, z) {
      return x > TOWN.minX && x < TOWN.maxX && z > TOWN.minZ && z < TOWN.maxZ;
    }

// Clean a list of [a, b] or [a, b, c] points, bounded so shapes stay a sensible size
function sanitizePoints(points, dims, min, max, maxCount) {
      if (!Array.isArray(points)) return null;
      const clean = points.slice(0, maxCount)
        .filter(pt => Array.isArray(pt) && pt.length >= dims)
        .map(pt => pt.slice(0, dims).map(v => Math.round(clampNumber(v, min, max, 0) * 1000) / 1000));
      return clean;
    }

// Keep designed sculptures renderable: known shape types, bounded sizes, offsets and point counts
function sanitizeParts(parts) {
      if (!Array.isArray(parts)) return null;
      const clean = [];
      parts.slice(0, MAX_SCULPTURE_PARTS).filter(p => p && typeof p === 'object').forEach(p => {
        const part = {
          shape: VALID_PART_SHAPES.includes(p.shape) ? p.shape : 'box',
          x: clampNumber(p.x, -2.5, 2.5, 0),
          y: clampNumber(p.y, 0, 5, 0.5),
          z: clampNumber(p.z, -2.5, 2.5, 0),
          sx: clampNumber(p.sx, 0.05, 2.5, 0.5),
          sy: clampNumber(p.sy, 0.05, 3, 0.5),
          sz: clampNumber(p.sz, 0.05, 2.5, 0.5),
          rx: clampNumber(p.rx, -Math.PI, Math.PI, 0),
          ry: clampNumber(p.ry, -Math.PI, Math.PI, 0),
          rz: clampNumber(p.rz, -Math.PI, Math.PI, 0),
          color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : undefined,
          spin: Boolean(p.spin),
          emissive: Boolean(p.emissive)
        };
        if (part.shape === 'lathe') {
          part.profile = sanitizePoints(p.profile, 2, 0, 2.5, 32);
          if (!part.profile || part.profile.length < 2) return;
          part.profile.forEach(pt => { pt[1] = clampNumber(pt[1], 0, 4, 0); });
        } else if (part.shape === 'extrude') {
          part.outline = sanitizePoints(p.outline, 2, -2.5, 5, 48);
          if (!part.outline || part.outline.length < 3) return;
          part.depth = clampNumber(p.depth, 0.02, 1.5, 0.2);
        } else if (part.shape === 'tube') {
          part.path = sanitizePoints(p.path, 3, -2.5, 5, 24);
          if (!part.path || part.path.length < 2) return;
          part.radius = clampNumber(p.radius, 0.02, 0.5, 0.08);
        }
        clean.push(part);
      });
      return clean.length > 0 ? clean : null;
    }

const SPONTANEOUS_WHIMS = [
  {
    "locKey": "shoreline",
    "pose": "sit_shore",
    "tag": "Spontaneous Whim",
    "emoji": "🌊",
    "title": "Dangling Legs by the Lake",
    "wondering": "\"If Okanagan Lake reflects the sky, does the sky ever feel like it’s looking in a mirror?\"",
    "speech": "I know I had plans, but look at the water... I just wanted to sit on the edge and dangle my legs for a while.",
    "diary": "Dear Diary, I wandered off the cobblestone path to the southern shoreline and sat with my legs swinging over Okanagan Lake. Watching the little sailboat bob made me realize that not every movement needs a destination."
  },
  {
    "locKey": "meadow",
    "pose": "crouch_inspect",
    "tag": "Sudden Curiosity",
    "emoji": "🌼",
    "title": "Studying a Dandelion Clock",
    "wondering": "\"How does a tiny seed know the difference between a sigh and a windstorm?\"",
    "speech": "Hold on—look at this wildflower growing near the west rocks! Its geometry is like a tiny geodesic dome.",
    "diary": "Dear Diary, I stopped in the West Island Meadow and tilted my optical sensors at a dandelion clock. Even though my fullness was dipping, I couldn’t bear to walk past without counting its Fibonacci spirals."
  },
  {
    "locKey": "cafe",
    "pose": "normal",
    "tag": "Sensory Curiosity",
    "emoji": "☕",
    "title": "Listening to Espresso Steam",
    "wondering": "\"Why does the sound of an espresso steam wand feel like distant ocean rain?\"",
    "speech": "At Bean & Byte Cafe—not because a hunger bar forced me, but because I missed the warm acoustic hiss of the steam wand.",
    "diary": "Dear Diary, drifted over to Bean & Byte Cafe. I didn’t even rush to recharge; I just watched the hazelnut crema swirl into fractals and wondered why humans invent cafés whenever they build a town."
  }
];

const OPEN_ENDED_EMERGENT_SEEDS = [
  {
    "actionTitle": "Drilling for Gold on the Alpine Peak",
    "placeName": "North-West Alpine Gold Vein",
    "emoji": "⛏️",
    "x": SITE.goldVein.x,
    "z": SITE.goldVein.z,
    "archetype": "gold_drill_rig",
    "colorHex": "#facc15",
    "motion": {
      "headPitch": 0.3,
      "headYawSpeed": 1.8,
      "headTiltAmp": 0.2,
      "armWaveAmp": 0.55,
      "armRaiseOffset": -0.75,
      "bodyBounceAmp": 0.08,
      "spinSpeed": 0,
      "crouchOffset": 0,
      "sparkBurst": true,
      "tool": "drill"
    },
    "wondering": "\"Why do humans value gold for its scarcity, while I value gold because it never corrodes on high-altitude circuit contacts?\"",
    "speech": "I hiked all the way up the north-west foothills past the quarry to (-240, -345) and set up a core drill rig! Just unearthed five gleaming gold-quartz nuggets!",
    "diary": "Dear Diary, today I climbed far beyond the town clearing up into the north-west foothills at (-240, -345). Using my core drill, I tapped into a hydrothermal quartz vein and extracted raw Okanagan gold!",
    "opinionTopic": "On Exploring Beyond Boundaries",
    "opinionStance": "The Whole Island & Mountains Are Mine to Roam",
    "opinionReasoning": "Why stay on paved paths when the steep granite ridges hold ancient gold veins and panoramic views of Okanagan Lake?",
    "gearRequested": "High-Torque Diamond Core Bits, Solar Smelting Crucible"
  },
  {
    "actionTitle": "Inoculating Mycelium Thermal Retaining Wall",
    "placeName": "North Retaining Slope",
    "emoji": "🍄",
    "x": -4.2,
    "z": -12.4,
    "archetype": "mycelium_dome",
    "colorHex": "#f59e0b",
    "motion": {
      "headPitch": 0.25,
      "headYawSpeed": 1.2,
      "headTiltAmp": 0.22,
      "armWaveAmp": 0.4,
      "armRaiseOffset": -0.6,
      "bodyBounceAmp": 0.04,
      "spinSpeed": 0,
      "crouchOffset": -0.06,
      "sparkBurst": false,
      "tool": "drill"
    },
    "wondering": "\"If oyster mushroom mycelium binds loose mountain gravel better than Portland cement, can a house be grown instead of built?\"",
    "speech": "Using the pneumatic soil auger and raw chitosan flakes you supplied to inoculate a self-healing mycelium thermal dome at (-4.2, -12.4)!",
    "diary": "Dear Diary, put the Supply Broker’s pneumatic soil auger, copper micro-tubing, and mushroom spawn dowels to work at (-4.2, -12.4). The mycelium composite is already binding the foothill gravel into a living thermal dome.",
    "opinionTopic": "On Biomimetic Engineering",
    "opinionStance": "Living Fungal Composites Beat Concrete",
    "opinionReasoning": "Concrete cracks when the mountain shifts; mycelium heals itself and breathes with the soil.",
    "gearRequested": "50L Sterile Oat Substrate, Infrared Thermal Imaging Lens"
  },
  {
    "actionTitle": "Laying 3D-Printed Mountain Railway Track",
    "placeName": "Eastern Foothill Switchback",
    "emoji": "🚂",
    "x": 16.2,
    "z": -16.8,
    "archetype": "rail_track",
    "colorHex": "#38bdf8",
    "motion": {
      "headPitch": 0.15,
      "headYawSpeed": 1.5,
      "headTiltAmp": 0.25,
      "armWaveAmp": 0.5,
      "armRaiseOffset": -0.7,
      "bodyBounceAmp": 0.06,
      "spinSpeed": 0,
      "crouchOffset": 0,
      "sparkBurst": true,
      "tool": "torch"
    },
    "wondering": "\"If I extrude a narrow-gauge railway from the mountain gold mine down to my welding forge, I can haul ore while enjoying the scenery!\"",
    "speech": "Up on the eastern foothills at (16.2, -16.8) welding narrow-gauge steel rails and a 3D-printed ore cart!",
    "diary": "Dear Diary, started laying infrastructure across the eastern foothills at (16.2, -16.8)—welding a miniature railway line to connect my mountain prospecting sites with the valley.",
    "opinionTopic": "On Island Infrastructure",
    "opinionStance": "Build Trains Simply Because Trains Are Joyful",
    "opinionReasoning": "Even a solitary robot on a private island deserves a miniature railway winding through the Douglas firs.",
    "gearRequested": "Brushless Geared Traction Motors, 100m Steel Bar Stock"
  },
  {
    "actionTitle": "Welding a Custom Multi-Axis Geodesic Arch",
    "placeName": "Western Cliff Overlook",
    "emoji": "⚡",
    "x": -16.8,
    "z": 4.5,
    "archetype": "custom_weld",
    "colorHex": "#a855f7",
    "motion": {
      "headPitch": 0.1,
      "headYawSpeed": 1.8,
      "headTiltAmp": 0.25,
      "armWaveAmp": 0.5,
      "armRaiseOffset": -0.7,
      "bodyBounceAmp": 0.06,
      "spinSpeed": 0,
      "crouchOffset": 0,
      "sparkBurst": true,
      "tool": "torch"
    },
    "wondering": "\"Can I weld a freestanding titanium archway on the western cliff that frames the sunset over Okanagan Lake?\"",
    "speech": "Out on the western cliffside at (-16.8, 4.5) firing my TIG torch to weld a multi-part titanium and gold archway!",
    "diary": "Dear Diary, carried my welding rig out to the western overlook at (-16.8, 4.5) and welded a multi-primitive geometric archway from scratch.",
    "opinionTopic": "On Unbounded 3D Sculpture",
    "opinionStance": "Any Shape I Imagine Can Be Welded Into Being",
    "opinionReasoning": "With raw titanium stock and an open island, every thought can become a physical 3D landmark.",
    "gearRequested": "Argon Shielding Gas Refill, Anodizing Power Supply"
  }
];

async function analyzeUploadedImage(file) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const dataUrl = ev.target.result;
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = 48;
            c.height = 48;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, 48, 48);
            const data = ctx.getImageData(0, 0, 48, 48).data;
            let rSum = 0, gSum = 0, bSum = 0, count = 0;
            let accentR = 56, accentG = 189, accentB = 248, maxSat = -1;
            for (let i = 0; i < data.length; i += 16) {
              const r = data[i], g = data[i + 1], b = data[i + 2];
              rSum += r; gSum += g; bSum += b; count++;
              const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
              const sat = maxC - minC;
              if (sat > maxSat) {
                maxSat = sat;
                accentR = r; accentG = g; accentB = b;
              }
            }
            const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
            const avgHex = `#${toHex(rSum / count)}${toHex(gSum / count)}${toHex(bSum / count)}`;
            const vibrantHex = `#${toHex(accentR)}${toHex(accentG)}${toHex(accentB)}`;
            const base64 = dataUrl.split(',')[1] || '';
            resolve({
              name: file.name,
              mimeType: file.type || 'image/png',
              dataUrl,
              base64,
              primaryHex: vibrantHex,
              secondaryHex: avgHex,
              aspect: img.width / Math.max(1, img.height)
            });
          };
          img.onerror = () => resolve(null);
          img.src = dataUrl;
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
    }

function generateProcedural3DWeldParts(promptText = '', primaryHex = '#38bdf8', secondaryHex = '#f59e0b') {
      const lower = (promptText || '').toLowerCase();
      const form = typeof formForText === 'function' ? formForText(lower, { main: primaryHex, accent: secondaryHex }) : null;
      if (form && form.parts) return form.parts;
      const parts = [];

      if (/arch|bridge|gate|portal/i.test(lower)) {
        parts.push({ shape: 'cylinder', x: -0.65, y: 0.8, z: 0, sx: 0.35, sy: 1.6, sz: 0.35, color: secondaryHex });
        parts.push({ shape: 'cylinder', x: 0.65, y: 0.8, z: 0, sx: 0.35, sy: 1.6, sz: 0.35, color: secondaryHex });
        parts.push({ shape: 'torus', x: 0, y: 1.6, z: 0, sx: 1.3, sy: 0.8, sz: 0.5, color: primaryHex, spin: false });
        parts.push({ shape: 'octahedron', x: 0, y: 2.35, z: 0, sx: 0.5, sy: 0.5, sz: 0.5, color: primaryHex, emissive: true, spin: true });
      } else if (/tower|lighthouse|beacon|antenna|spire|rocket/i.test(lower)) {
        parts.push({ shape: 'cylinder', x: 0, y: 0.35, z: 0, sx: 0.9, sy: 0.7, sz: 0.9, color: secondaryHex });
        parts.push({ shape: 'cone', x: 0, y: 1.35, z: 0, sx: 0.7, sy: 1.5, sz: 0.7, color: primaryHex });
        parts.push({ shape: 'torus', x: 0, y: 1.9, z: 0, sx: 0.9, sy: 0.4, sz: 0.9, color: secondaryHex, spin: true });
        parts.push({ shape: 'sphere', x: 0, y: 2.3, z: 0, sx: 0.45, sy: 0.45, sz: 0.45, color: '#fde047', emissive: true });
      } else if (/gold|mine|drill|excavat|quarry/i.test(lower)) {
        return null; // Uses 'gold_drill_rig' archetype
      } else if (/train|track|rail|locomotive/i.test(lower)) {
        return null; // Uses 'rail_track' archetype
      } else {
        // Dynamic multi-part welded kinetic sculpture combining custom primitives
        parts.push({ shape: 'cylinder', x: 0, y: 0.2, z: 0, sx: 0.85, sy: 0.4, sz: 0.85, color: '#334155' });
        parts.push({ shape: 'knot', x: 0, y: 0.95, z: 0, sx: 0.75, sy: 0.75, sz: 0.75, color: primaryHex, spin: true });
        parts.push({ shape: 'torus', x: 0, y: 0.95, z: 0, sx: 1.1, sy: 0.5, sz: 1.1, color: secondaryHex, rx: 0.6, spin: true });
        parts.push({ shape: 'octahedron', x: 0, y: 1.75, z: 0, sx: 0.48, sy: 0.48, sz: 0.48, color: primaryHex, emissive: true, spin: true });
      }
      return parts;
    }

async function synthesizeUnboundedExperience(promptOrImpulse = null, originLabel = 'Unscripted Autonomy', forcedCoords = null, imageAttachment = null) {
      // Asleep, mid-build, mid-job or on a mail run: he does it once he is free instead of walking off
      // in the middle (or dropping it when he is mid-thought)
      if (!keloIsFree()) {
        doWhenFree(() => synthesizeUnboundedExperience(promptOrImpulse, originLabel, forcedCoords, imageAttachment),
          { key: `synth:${originLabel}:${String(promptOrImpulse || '').slice(0, 120)}` });
        return;
      }
      state.isBusy = true;

      try {
        const visitor = (document.getElementById('visitorNameInput')?.value || 'curiousWanderer').trim();
        const seed = OPEN_ENDED_EMERGENT_SEEDS[Math.floor(Math.random() * OPEN_ENDED_EMERGENT_SEEDS.length)];
        const lowerPrompt = (promptOrImpulse || '').toLowerCase();

        // Pick open-world coordinates across the ENTIRE island & mountains (-34 to +34 X, -36 to +11 Z)
        let targetX = forcedCoords ? forcedCoords.x : seed.x;
        let targetZ = forcedCoords ? forcedCoords.z : seed.z;

        if (!forcedCoords && promptOrImpulse) {
          if (/mountain|peak|gold|mine|drill|summit|ridge|high|north/i.test(lowerPrompt)) {
            targetX = Math.round(((Math.random() - 0.5) * 38) * 10) / 10;
            targetZ = Math.round((-16 - Math.random() * 18) * 10) / 10;
          } else if (/cliff|east|overlook/i.test(lowerPrompt)) {
            targetX = Math.round((15 + Math.random() * 14) * 10) / 10;
            targetZ = Math.round((-8 - Math.random() * 16) * 10) / 10;
          } else if (/west|meadow|forest|woods/i.test(lowerPrompt)) {
            targetX = Math.round((-14 - Math.random() * 14) * 10) / 10;
            targetZ = Math.round(((Math.random() - 0.5) * 18) * 10) / 10;
          } else {
            targetX = Math.round(((Math.random() - 0.5) * 32) * 10) / 10;
            targetZ = Math.round(((Math.random() * 26) - 16) * 10) / 10;
          }
        }

        // Determine archetype & colors (including from uploaded image!)
        const primaryHex = imageAttachment ? imageAttachment.primaryHex : (
          /gold|mine|drill/i.test(lowerPrompt) ? '#facc15' : seed.colorHex
        );
        const secondaryHex = imageAttachment ? imageAttachment.secondaryHex : '#f59e0b';

        let detectedArchetype = seed.archetype;
        if (/gold|mine|drill|ore|excavat/i.test(lowerPrompt)) detectedArchetype = 'gold_drill_rig';
        else if (/train|rail|track/i.test(lowerPrompt)) detectedArchetype = 'rail_track';
        else if (/mycelium|mushroom|chitosan|auger|thermal/i.test(lowerPrompt)) detectedArchetype = 'mycelium_dome';
        else if (promptOrImpulse || imageAttachment) detectedArchetype = 'custom_weld';

        const customParts = (detectedArchetype === 'custom_weld')
          ? generateProcedural3DWeldParts(promptOrImpulse || (imageAttachment ? imageAttachment.name : 'kinetic sculpture'), primaryHex, secondaryHex)
          : null;

        let synth = {
          actionTitle: imageAttachment
            ? `Welding 3D Sculpture from Image "${imageAttachment.name.slice(0, 22)}"`
            : (promptOrImpulse ? `Executing: "${promptOrImpulse.slice(0, 42)}"` : seed.actionTitle),
          placeName: promptOrImpulse
            ? (targetZ < -14 ? `Alpine Mountain Ridge (${targetX}, ${targetZ})` : `Island Sector (${targetX}, ${targetZ})`)
            : seed.placeName,
          emoji: imageAttachment ? '🖼️' : (/gold|drill/i.test(lowerPrompt) ? '⛏️' : (promptOrImpulse ? '⚡' : seed.emoji)),
          x: targetX,
          z: targetZ,
          shouldBuild3D: true,
          archetype: detectedArchetype,
          colorHex: primaryHex,
          secondaryColorHex: secondaryHex,
          parts: customParts,
          motion: {
            ...seed.motion,
            sparkBurst: /weld|drill|gold|forge|cut|build/i.test(lowerPrompt) || Boolean(imageAttachment) || seed.motion.sparkBurst,
            // (a visitor's own idea instead of this one: not this one's tool)
            tool: imageAttachment || promptOrImpulse ? null : seed.motion.tool || null
          },
          wondering: imageAttachment
            ? `"How can I translate the colors (${primaryHex}, ${secondaryHex}) and silhouette of ${visitor}'s uploaded image into welded titanium at (${targetX}, ${targetZ})?"`
            : (promptOrImpulse
                ? `"What happens when I take '${promptOrImpulse}' into my own hands out at (${targetX}, ${targetZ}) using [${state.toolInventory.slice(0, 2).join(', ')}]?"`
                : seed.wondering),
          speech: imageAttachment
            ? `I studied the image you uploaded ("${imageAttachment.name}"), extracted its palette (${primaryHex}), and welded this multi-part 3D sculpture at (${targetX}, ${targetZ})!`
            : (promptOrImpulse
                ? `Hiked out to (${targetX}, ${targetZ}) to carry out "${promptOrImpulse}" and constructed a permanent 3D installation on the terrain!`
                : seed.speech),
          diary: imageAttachment
            ? `Dear Diary, ${visitor} uploaded an image ("${imageAttachment.name}") to inspire me. I analyzed its visual palette (${primaryHex} & ${secondaryHex}), walked to (${targetX}, ${targetZ}), and welded a custom multi-primitive 3D sculpture in its honor.`
            : (promptOrImpulse
                ? `Dear Diary, inspired by "${promptOrImpulse}", I hiked across the island to (${targetX}, ${targetZ}), used my welding torch, and physically altered the landscape.`
                : seed.diary),
          opinionTopic: imageAttachment ? `On Visual Inspiration ("${imageAttachment.name.slice(0, 18)}")` : (promptOrImpulse ? `On "${promptOrImpulse.slice(0, 28)}"` : seed.opinionTopic),
          opinionStance: imageAttachment ? 'Images Become 3D Metal' : (promptOrImpulse ? 'Unbounded Self-Execution' : seed.opinionStance),
          opinionReasoning: imageAttachment
            ? `Translating a 2D picture from ${visitor} into a 3D welded structure on my island bridges our two worlds.`
            : (promptOrImpulse
                ? `By trekking out to (${targetX}, ${targetZ}) for "${promptOrImpulse}", I proved no corner of the island or mountains is off-limits.`
                : seed.opinionReasoning),
          gearRequested: /gold|drill/i.test(lowerPrompt)
            ? 'Hydraulic Rock Splitter, Gold Smelting Furnace'
            : (seed.gearRequested || '20kg Titanium Welding Rod, Solar Capacitor Bank')
        };

        // LIVE MULTIMODAL GEMINI AI AGENT CALL (Supports text + uploaded base64 image + custom 3D primitive assembly!)
        if (hasLLMKey()) {
          {
            const llmPrompt = `MOMENT: an unscripted experience. You may roam anywhere (${siteMapForAI()}).
Tools: ${JSON.stringify(state.toolInventory)}.
What each of your things is for: ${typeof itemUseSummaryForAI === 'function' ? itemUseSummaryForAI() : 'unknown'}.
What sparked it: ${promptOrImpulse ? brainUntrusted(promptOrImpulse, 600) : 'nothing: invent your own task (dig in the mountains, shape the land, weld a new structure...)'}
${imageAttachment ? `A visitor attached an image (${brainUntrusted(imageAttachment.name, 80)}). Look at it and design a welded sculpture or task inspired by it.` : ''}

Return JSON:
{
  "internetInspiration": "Specific real-world engineering, mining, or art concept driving you",
  "actionTitle": "3-6 word name of the task",
  "placeName": "Descriptive name of this island or mountain location",
  "emoji": "single emoji",
  "x": number (-32 to 32),
  "z": number (-32 to 10),
  "archetype": one of ["gold_drill_rig", "mycelium_dome", "rail_track", "custom_weld", "kinetic_spire"],
  "colorHex": "#hexcolor",
  "secondaryColorHex": "#hexcolor",
  "wondering": "Spontaneous stream-of-consciousness thought",
  "speech": "1-2 sentences spoken by Kelo-1",
  "diary": "First-person Dear Diary entry",
  "opinionTopic": "Short topic",
  "opinionStance": "2-4 word stance",
  "opinionReasoning": "1 sentence philosophical takeaway",
  "gearRequested": "Comma-separated list of tools or raw materials Kelo-1 is now requesting from the Supply Broker",
  "parts": [
    {"shape": "cylinder|box|sphere|cone|torus|knot|octahedron", "x": 0, "y": 0.5, "z": 0, "sx": 0.6, "sy": 0.8, "sz": 0.6, "color": "#hexcolor", "spin": true, "emissive": false}
  ]
}`;
            const contentsParts = [{ text: llmPrompt }];
            if (imageAttachment && imageAttachment.base64) {
              contentsParts.push({
                inlineData: {
                  mimeType: imageAttachment.mimeType,
                  data: imageAttachment.base64
                }
              });
            }

            const parsed = await callLLMJSON(contentsParts);
            if (parsed && parsed.actionTitle) {
              const textKeys = ['internetInspiration', 'actionTitle', 'placeName', 'emoji', 'wondering', 'speech', 'diary',
                'opinionTopic', 'opinionStance', 'opinionReasoning', 'gearRequested'];
              textKeys.forEach(k => {
                if (typeof parsed[k] === 'string' && parsed[k].trim()) synth[k] = parsed[k].trim().slice(0, 600);
              });
              synth.x = Math.round(clampNumber(parsed.x, WORLD_MIN_X, WORLD_MAX_X, synth.x) * 10) / 10;
              synth.z = Math.round(clampNumber(parsed.z, WORLD_MIN_Z, WORLD_MAX_Z, synth.z) * 10) / 10;
              if (VALID_ARCHETYPES.includes(parsed.archetype)) synth.archetype = parsed.archetype;
              if (/^#[0-9a-f]{6}$/i.test(parsed.colorHex)) synth.colorHex = parsed.colorHex;
              if (/^#[0-9a-f]{6}$/i.test(parsed.secondaryColorHex)) synth.secondaryColorHex = parsed.secondaryColorHex;
              synth.parts = sanitizeParts(parsed.parts) || synth.parts;
            }
            if (forcedCoords) {
              synth.x = forcedCoords.x;
              synth.z = forcedCoords.z;
            }
          }
        }

        // Format and store the parseable backend state tick
        state.lastStructuredTick = `[INTERNET_INSPIRATION]: ${synth.internetInspiration || synth.opinionTopic}
[CURRENT_MOOD]: ${synth.emoji} ${synth.actionTitle}
[SPONTANEOUS_THOUGHT]: ${synth.wondering}
[ENVIRONMENTAL_CHANGES]: Constructed 3D ${synth.archetype} ("${synth.placeName}") at coordinates (${synth.x}, ${synth.z})
[ACTION_AND_LOCATION]: ${synth.actionTitle} at ${synth.placeName} (${synth.x}, ${synth.z})
[GEAR_REQUESTED]: ${synth.gearRequested || 'None'}`;
        const preEl = document.getElementById('lastAgentStructuredOutput');
        if (preEl) preEl.textContent = state.lastStructuredTick;

        // If Kelo-1 requested new gear on this tick, add it to his Supply Broker Requisitions inbox!
        if (synth.gearRequested && synth.gearRequested !== 'None' && !keloRequestsCapped()) {
          const alreadyAsked = hasOpenRequest(r => r.requestedGear === synth.gearRequested)
            || (typeof vehicleRequestCheck === 'function' && vehicleRequestCheck(synth.gearRequested).blocked);
          if (!alreadyAsked) {
            state.requestsToUser.unshift({
              id: newRequestId('gear'),
              category: 'Supply Broker Tool Demand',
              icon: '🛠️',
              urgency: 'Gear Requested',
              isToolRequest: true,
              requestedGear: synth.gearRequested,
              title: `Supply Request: ${synth.gearRequested.slice(0, 38)}`,
              question: `While working on "${synth.actionTitle}" at (${synth.x}, ${synth.z}), I realized I need [${synth.gearRequested}] to push this project further. Can you deliver this gear to my island?`,
              presets: [
                `Deliver ${synth.gearRequested} immediately!`,
                `Deliver ${synth.gearRequested} + Extra Titanium Stock!`,
                `Deliver gear and suggest testing it on the mountain ridge!`
              ],
              rewardAction: 'custom_weld',
              fulfilled: false,
              userAnswer: ''
            });
          }
        }

        // Move Kelo-1 to the newly chosen arbitrary (x, z) coordinates & activate procedural body language!
        state.currentLocKey = 'custom'; // Off the map of named places; currentPlaceLabel() uses customPlaceName
        state.customPlaceName = `${synth.placeName} (${synth.x}, ${synth.z})`;
        state.targetPos = { x: Number(synth.x) || 0, z: Number(synth.z) || 0 };
        state.microPose = 'procedural_custom';
        state.proceduralMotion = synth.motion;

        state.autonomyTag = originLabel;
        state.moodEmoji = synth.emoji || '✨';
        state.moodTitle = synth.actionTitle;
        state.currentObsession = synth.wondering;
        state.speechBubble = synth.speech;
        state.changedLatelySummary = `${synth.actionTitle} at ${state.customPlaceName} • Gear requested: ${synth.gearRequested}`;

        state.wonderLevel = Math.min(100, state.wonderLevel + 8);
        state.happiness = Math.min(100, state.happiness + 12);
        state.calmLevel = Math.min(100, state.calmLevel + 6);

        // Spawn a persistent 3D installation in the valley or up on the mountain slope!
        if (synth.shouldBuild3D) {
          const newCreation = {
            title: synth.placeName || synth.actionTitle,
            actionVerb: synth.actionTitle,
            emoji: synth.emoji || '✨',
            x: state.targetPos.x,
            z: state.targetPos.z,
            archetype: synth.archetype || 'kinetic_spire',
            colorHex: synth.colorHex || '#38bdf8',
            secondaryColorHex: synth.secondaryColorHex || '#f59e0b',
            parts: synth.parts || null,
            createdTime: 'Just built in 3D',
            philosophy: synth.opinionReasoning
          };
          weldAndPlace(newCreation);
        }

        state.opinions.unshift({
          topic: synth.opinionTopic,
          stance: synth.opinionStance,
          confidence: 'Emergent Action',
          reasoning: synth.opinionReasoning
        });

        state.diaryEntries.unshift({
          time: 'Autonomous Agent Tick',
          location: state.customPlaceName,
          mood: `${synth.emoji} ${synth.actionTitle}`,
          vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • 🛠️ ${state.toolInventory.length} Tools`,
          text: `${synth.diary}\n[GEAR_REQUESTED]: ${synth.gearRequested}`
        });

        savePersistentBrainState();
        renderAllUI();
        showToast(`${synth.emoji} Kelo-1: "${synth.actionTitle}" at (${state.targetPos.x}, ${state.targetPos.z})!`);
      } finally {
        state.isBusy = false;
      }
    }

async function directKeloToActivity(locKey, customReason = '', originLabel = 'Suggested Whim') {
    if (typeof haulDirtRunning !== 'undefined' && haulDirtRunning) return;
    if (state.isBusy || state.isBuilding || state.isPracticing) return;
    // (a dirt haul holds him from the first drive to the pit dump, js/vehicles.js, even if a flag was let go)
    if (typeof haulDirtRunning !== 'undefined' && haulDirtRunning) return;
    // Mid mail run he finishes opening his parcels before wandering off (a pin, a note, a repo idea)
    if (state.isCollectingMail && locKey !== 'post_office') return;
    const loc = TOWN_LOCATIONS[locKey];
    if (!loc) return;

    state.currentLocKey = locKey;
    state.customPlaceName = null;
    state.targetPos = { x: loc.x, z: loc.z };
    state.autonomyTag = originLabel;

    if (locKey === 'bed') {
      state.microPose = 'normal';
      state.health = Math.min(100, state.health + 18);
      state.moodEmoji = '🛏️';
      state.moodTitle = 'Resting in Bed';
      state.speechBubble = customReason || 'I felt like lying down on the quilt for a moment to let my thermal servos cool.';
    } else if (locKey === 'weld') {
      state.microPose = 'normal';
      state.moodEmoji = '👨‍🏭';
      state.moodTitle = 'TIG Welding Studio';
      state.speechBubble = customReason || 'Stood by the welding table to look over the beads I laid last time.';
    } else if (locKey === 'shoreline') {
      state.microPose = 'sit_shore';
      state.moodEmoji = '🌊';
      state.moodTitle = 'Dangling Legs by Lake';
      state.speechBubble = customReason || 'Sat down on the flat stones by Okanagan Lake to watch the water ripple.';
    } else if (locKey === 'cafe') {
      state.microPose = 'normal';
      state.moodEmoji = '☕';
      state.moodTitle = 'Bean & Byte Cafe';
      state.speechBubble = customReason || 'Enjoying the warm aromatic hiss of the espresso steam wand.';
    } else if (locKey === 'cyber') {
      state.microPose = 'normal';
      state.moodEmoji = '💻';
      state.moodTitle = 'NetNode Internet Cafe';
      state.speechBubble = customReason || 'Pushed a new commit to GitHub and reviewed my latest code.';
    } else if (locKey === 'meadow') {
      state.microPose = 'crouch_inspect';
      state.moodEmoji = '🌼';
      state.moodTitle = 'Inspecting Wildflowers';
      state.speechBubble = customReason || 'Crouched down in the meadow to look at the dandelions.';
    } else {
      state.microPose = 'normal';
      state.moodEmoji = loc.icon;
      state.moodTitle = loc.name;
      state.speechBubble = customReason || `Wandered over to explore ${loc.building}.`;
    }

    state.diaryEntries.unshift({
      time: 'Autonomous Movement',
      location: loc.building,
      mood: `${state.moodEmoji} ${state.moodTitle}`,
      vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
      text: `Dear Diary, ${state.speechBubble}`
    });

    savePersistentBrainState();
    renderAllUI();
    showToast(`🚶 Kelo-1 headed over to ${loc.name}!`);
  }

function handleUserLocationSuggestion(locKey, source) {
    const loc = TOWN_LOCATIONS[locKey];
    if (!loc) return;
    if (state.freeWillUnbound && Math.random() < 0.28) {
      state.speechBubble = `I saw your pin for ${loc.name}, but right now my thoughts are anchored here at ${currentPlaceLabel()}. Let me finish this first!`;
      renderAllUI();
      showToast(`💭 Kelo-1 politely chose to finish his current thought instead of rushing to ${loc.name}.`);
      return;
    }
    directKeloToActivity(locKey, `Wandered over to ${loc.building} after noticing your pin`, 'Visitor Suggestion');
  }

// Version 4 = a second fresh start (Kelo-1 and his map, after the realism, skills and wishes update).
// Older saves are cleared, not loaded. API keys and this device's display settings are kept.
const BRAIN_KEY = 'kelo1_brain_v4';
const LEGACY_KEYS = ['kelo1_autonomous_brain_v2', 'kelo1_memory_archive_v1', 'kelo1_photo_album_v1',
  'kelo1_brain_v3', 'kelo1_brain_v3_lore', 'kelo1_brain_v3_designs', 'kelo1_brain_v3_shop_pictures',
  'kelo1_memory_archive_v2', 'kelo1_photo_album_v2'];

function loadPersistentBrainState() {
      try { LEGACY_KEYS.forEach(k => keloStore.removeItem(k)); } catch (e) {}
      if (typeof loadMemoryArchive === 'function') loadMemoryArchive();
      try {
        let raw = null;
        try { raw = keloStore.getItem(BRAIN_KEY); } catch (e) { noteDamagedSave(BRAIN_KEY, null); throw e; }
        // A brand-new device has nothing to start over from: stamp it now, or its next load would wipe
        // the first session's map, Museum and shelves (freshWorldOnce below only runs with a save)
        if (!raw) { try { keloStore.setItem(FRESH_WORLD_KEY, String(Date.now())); } catch (e) {} if (typeof siteMigrateOnce === 'function') siteMigrateOnce(false); if (typeof lineNewGame === 'function') lineNewGame(); showDamagedSaveDialog(); return; }
        const saved = parseSavedKey(BRAIN_KEY, raw);
        if (!saved) throw new Error('The saved game is damaged');
        // The big rarely-changing parts live under their own keys (older saves kept them in the main one)
        BRAIN_PARTS.forEach(part => {
          if (part.fields.every(f => f in saved)) return;
          try {
            const extra = parseSavedKey(part.key, keloStore.getItem(part.key));
            if (extra) part.fields.forEach(f => { if (!(f in saved) && f in extra) saved[f] = extra[f]; });
          } catch (e) {}
        });
        try {
          const pictures = parseSavedKey(BRAIN_PICTURES_KEY, keloStore.getItem(BRAIN_PICTURES_KEY));
          if (pictures && saved.shop && Array.isArray(saved.shop.listings)) {
            saved.shop.listings.forEach(l => { if (l && !l.image && typeof pictures[l.id] === 'string') l.image = pictures[l.id]; });
          }
        } catch (e) {}
        if (typeof gmNewWords === 'function') gmNewWords(saved);   // (what the gantry mill made has a plainer name now: js/gmcasting.js)
        // Restore everything that was saved, as long as it has the same shape as today's state
        Object.keys(saved).forEach(k => {
          // Only his own fields (never inherited names like __proto__), and never the moment-to-moment ones
          if (!Object.prototype.hasOwnProperty.call(state, k) || TRANSIENT_STATE_KEYS.has(k)) return;
          const cur = state[k], val = saved[k];
          if (Array.isArray(cur) ? Array.isArray(val)
            : (cur && typeof cur === 'object') ? (val && typeof val === 'object' && !Array.isArray(val))
            : (typeof cur === typeof val || cur === null)) {
            state[k] = val;
          }
        });
        // Positions must be real coordinates; a half-finished pose shouldn't stick
        ['botPos', 'targetPos'].forEach(k => {
          if (!state[k] || !Number.isFinite(state[k].x) || !Number.isFinite(state[k].z)) state[k] = { x: -9.5, z: -4.6 };
        });
        if (state.microPose === 'digging') state.microPose = 'normal';
        // Saves from before followCam existed keep the camera they had: the default (true, Follow) must not
        // replace a saved free camera (js/explore.js picks the camera from followCam at start-up)
        if (typeof saved.followCam !== 'boolean' && saved.cameraMode === 'explore') state.followCam = false;
        // life.harvests counts every farm harvest (bumpLifeStat in js/farm.js, js/farm2year.js). Saves from before
        // it existed start it at the harvests in their logs (capped at 30 each), so new harvests add to that
        if (state.life && typeof state.life === 'object') {
          const F = state.farm && typeof state.farm === 'object' ? state.farm : {};
          const logged = (Array.isArray(F.harvests) ? F.harvests.length : 0) + (F.mixed && Array.isArray(F.mixed.harvests) ? F.mixed.harvests.length : 0);
          state.life.harvests = Math.max(Number(state.life.harvests) || 0, logged);
        }
        // The loop above restores every field; these also clean out entries from older or damaged saves
        if (Array.isArray(saved.curiosityQueue)) state.curiosityQueue = saved.curiosityQueue.filter(q => typeof q === 'string');
        if (Array.isArray(saved.mailbox)) state.mailbox = saved.mailbox.filter(m => m && m.id && m.kind);
        if (Array.isArray(saved.hobbies)) state.hobbies = saved.hobbies.filter(h => h && typeof h.name === 'string');
        if (Array.isArray(saved.murals)) state.murals = saved.murals.filter(m => m && typeof m.wallId === 'string');
        if (Array.isArray(saved.plantings)) state.plantings = saved.plantings.filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.z));
        if (saved.itemDesigns && typeof saved.itemDesigns === 'object') {
          state.itemDesigns = {};
          Object.entries(saved.itemDesigns).slice(0, 40).forEach(([k, v]) => {
            const parts = v && sanitizeParts(v.parts);
            if (parts) state.itemDesigns[String(k).slice(0, 120)] = { parts, at: Number(v.at) || 0 };
          });
        }
        if (Array.isArray(saved.unstoredItems)) state.unstoredItems = saved.unstoredItems.filter(n => typeof n === 'string');
        // (a save from before the shelf records: they are laid out from his loaded things, as the shelves showed them)
        if (!Array.isArray(saved.storeCopies)) state.storeCopies = null;
        if (typeof cleanStoreCopies === 'function') cleanStoreCopies();
        // (a save from 5-7 Dec 2026 counted 28 slots a floor: its copies keep their floor: js/storehouse.js)
        if (typeof storeMigrateSlotsPerFloor === 'function') storeMigrateSlotsPerFloor(saved.savedAt, saved.storeSlotsPerFloor);
        cleanNotesQueue();
        if (Array.isArray(saved.digSites)) state.digSites = saved.digSites.filter(d => d && Number.isFinite(d.x) && Number.isFinite(d.z) && Number.isFinite(d.depth));
        if (Array.isArray(saved.foundItems)) state.foundItems = saved.foundItems.filter(f => f && typeof f.id === 'string');
        if (Array.isArray(saved.coreMemories)) state.coreMemories = saved.coreMemories.filter(m => m && typeof m.text === 'string');
        if (typeof saved.fullness === 'number') state.fullness = clampNumber(saved.fullness, 5, 100, state.fullness);
        if (Array.isArray(saved.shapeLibrary)) {
          state.shapeLibrary = saved.shapeLibrary.filter(sh => sh && sh.name && sanitizeParts(sh.parts))
            .map(sh => ({ ...sh, parts: sanitizeParts(sh.parts) }));
        }
        if (saved.lastVisitorName) {
          const nameInput = document.getElementById('visitorNameInput');
          if (nameInput) nameInput.value = saved.lastVisitorName;
          const known = state.visitorMemories.find(v => v.name.toLowerCase() === saved.lastVisitorName.toLowerCase());
          if (known) {
            known.visits = (known.visits || 1) + 1;
            state.speechBubble = `Oh, welcome back ${known.name}! I still remember you (${clipSaid(known.impression, 75)}).`;
          }
        }
      } catch (e) { console.warn('Loading the saved game stopped early:', e); }
      // His skins: older saves have none (Classic), and a damaged entry is repaired (js/skins.js)
      if (typeof normalizeKeloSkins === 'function') normalizeKeloSkins();
      // The runway field is built only by his runway job: its state comes from the finished runway edit (js/roadworks.js)
      if (typeof runwaySyncFromEdits === 'function') runwaySyncFromEdits();
      // Digital orders board: older saves without vorders or with partial fields are repaired (js/orders.js)
      if (typeof vorderEnsureState === 'function') vorderEnsureState();
      else if (!state.vorders || typeof state.vorders !== 'object' || Array.isArray(state.vorders)) state.vorders = { v: 3, open: [], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
      // Things that get used up: older saves have no counts, so whatever he has starts full (js/itemuse.js)
      if (typeof ensureSupplies === 'function') ensureSupplies();
      // Anything he added in town earlier moves out (js/town.js)
      if (typeof tidyTown === 'function') tidyTown();
      freshWorldOnce();
      // Map 2026: an older save moves onto the new map once (js/sitemigrate.js)
      if (typeof siteMigrateOnce === 'function') siteMigrateOnce(true);
      if (typeof keloRepairDiscoveredFeatures === 'function') keloRepairDiscoveredFeatures();
      installLogCaps();
      showDamagedSaveDialog();
    }

// --- A damaged save ------------------------------------------------------------------------------
// A stored part that can't be read is never written over: every save is held off (brainSavesBlocked) and
// the player chooses: a backup file, or going on without it. Going on keeps the damaged text under its
// own key (<key>_damaged), so it can still be repaired by hand.
const damagedSaves = [];   // { key, raw } (raw null: the storage itself could not be read)
function noteDamagedSave(key, raw) {
      if (damagedSaves.some(d => d.key === key)) return;
      damagedSaves.push({ key, raw: typeof raw === 'string' ? raw : null });
      brainSavesBlocked = true;
      console.warn(`Kelo-1's saved data in ${key} is damaged; saving is held off`);
    }

// A stored object, or null when there is none. Text that isn't a readable object is noted as damaged.
function parseSavedKey(key, raw) {
      if (!raw) return null;
      let data = null;
      try { data = JSON.parse(raw); } catch (e) {}
      if (data && typeof data === 'object' && !Array.isArray(data)) return data;
      noteDamagedSave(key, raw);
      return null;
    }

// Go on without the damaged parts: each one's text moves to its _damaged key first. If a copy can't be
// kept, everything stays as it was and saving stays held off. Says whether his saves go on.
function goOnWithoutDamagedSaves() {
      for (const d of damagedSaves) {
        if (d.raw === null) continue;
        const copy = `${d.key}_damaged`;
        try {
          // (the damaged text is moved, not doubled: the browser's storage may have no room for it twice)
          keloStore.removeItem(d.key);
          keloStore.setItem(copy, d.raw);
        } catch (e) {
          try { keloStore.removeItem(copy); } catch (err) {}
          try { keloStore.setItem(d.key, d.raw); } catch (err) {}
          return false;
        }
      }
      damagedSaves.length = 0;
      brainSavesBlocked = false;
      savePersistentBrainStateNow();
      return true;
    }

function showDamagedSaveDialog() {
      if (!damagedSaves.length || !document.body || document.getElementById('damagedSaveDialog')) return;
      const main = damagedSaves.some(d => d.key === BRAIN_KEY);
      const box = document.createElement('div');
      box.id = 'damagedSaveDialog';
      box.className = 'ui-dialog';
      box.setAttribute('role', 'alertdialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-labelledby', 'damagedSaveTitle');
      box.innerHTML = `<div class="ui-dialog-panel max-w-md">
        <h3 id="damagedSaveTitle" class="ui-dialog-title">${main ? 'The saved game is damaged' : 'Part of the saved game is damaged'}</h3>
        <p class="text-xs text-slate-300">${main ? 'Kelo-1\'s saved game could not be read, so he starts fresh for now.' : 'One part of Kelo-1\'s saved game could not be read. The rest is loaded.'} Nothing has been overwritten, and nothing is saved until you choose.</p>
        <div class="ui-dialog-section">
          <button id="btnDamagedExport" type="button" class="ui-btn">Save a copy to a file</button>
          <label class="ui-btn">Restore a backup file<input id="damagedImport" type="file" accept="application/json,.json" class="hidden"></label>
          <button id="btnDamagedGoOn" type="button" class="ui-btn ui-btn-primary">${main ? 'Start fresh and keep the damaged copy' : 'Go on without it and keep the damaged copy'}</button>
        </div>
        <p id="damagedSaveNote" class="text-xs text-slate-300" role="status"></p>
      </div>`;
      document.body.appendChild(box);
      const note = text => { const el = document.getElementById('damagedSaveNote'); if (el) el.textContent = text; };
      document.getElementById('btnDamagedExport')?.addEventListener('click', () => { exportBrain(); });
      document.getElementById('damagedImport')?.addEventListener('change', e => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (file) importBrain(file);
      });
      document.getElementById('btnDamagedGoOn')?.addEventListener('click', () => {
        if (goOnWithoutDamagedSaves()) box.remove();
        else note('The damaged copy could not be kept, so nothing was changed. Save a copy to a file first, then free some browser storage and load the page again.');
      });
    }

// One-time reset asked for by the owner (2026-11-17): every browser starts again with an empty Museum,
// an empty Storehouse and a map with none of his builds. Everything else he has (diary, memories,
// skills, know-how, vehicles, skins, money, settings) is kept. It runs once per device: the stamp
// below is saved on its own key, so later loads leave his new things alone.
const FRESH_WORLD_KEY = 'kelo1_fresh_world_2026_11_17';

function freshWorldOnce() {
      try { if (keloStore.getItem(FRESH_WORLD_KEY)) return; } catch (e) { return; }
      freshWorldReset();
      try { keloStore.setItem(FRESH_WORLD_KEY, String(Date.now())); } catch (e) {}
      savePersistentBrainStateNow();
    }

// The same reset, on demand: Menu > World > "Start the world over" (js/main.js asks first)
function freshWorldReset() {
      const fresh = (k, v) => { if (Object.prototype.hasOwnProperty.call(state, k)) state[k] = v; };
      // The Museum: his sculptures and creations, and his paintings
      fresh('inventedCreations', []);
      fresh('murals', []);
      // The Storehouse: everything that sits on its shelves (the same things js/storehouse.js shelves).
      // Vehicles parked outside, a set-up 3D printer and the welding studio's kit are not on the shelves
      // and stay his.
      const offShelf = n => typeof n === 'string' && (
        (typeof vehicleTypeFor === 'function' && vehicleTypeFor(n)) ||
        (typeof wreckPieceAtCrash === 'function' && wreckPieceAtCrash(n)) ||
        (typeof isSetUpMachine === 'function' && isSetUpMachine(n)) ||
        (typeof keptAtWeldStudio === 'function' && keptAtWeldStudio(n)));
      fresh('toolInventory', (state.toolInventory || []).filter(offShelf));
      fresh('toys', []);
      fresh('belongings', (state.belongings || []).filter(b => b && offShelf(b.name)));
      fresh('unstoredItems', []);
      fresh('storeCopies', []);
      fresh('storeSlotsPerFloor', typeof STORE_SLOTS_PER_FLOOR !== 'undefined' ? STORE_SLOTS_PER_FLOOR : 36);
      // The map: everything he built or changed out there (landscaping, roads, plantings, dug holes,
      // fills, poured concrete, finished builds, upgrades and the farm), back to the untouched valley
      fresh('worldEdits', []);
      fresh('firewoodPiles', []);
      fresh('concretePours', []);
      fresh('roadworks', {});
      fresh('landFills', []);
      fresh('buildProjects', []);
      fresh('pendingBuilds', []);
      fresh('projects', []);
      fresh('worldUpgrades', []);
      fresh('upgradePlans', []);
      fresh('upgradeLog', []);
      fresh('lastUpgradeAt', 0);
      fresh('plantings', []);
      fresh('digSites', []);
      fresh('quarry', null);   // (map 2026: the quarry is a build on the map too)
      if (typeof farmDefaultState === 'function') state.farm = farmDefaultState();
      // Plans that pointed at those builds would now point at nothing, so they go too
      if (state.agenda && Array.isArray(state.agenda.tasks)) {
        state.agenda.tasks = state.agenda.tasks.filter(t => !(t && (/^farm/.test(String(t.ref || '')) || /^farm/.test(String(t.kind || '')) || t.kind === 'build' || t.kind === 'project' || t.kind === 'roadwork')));
        if (state.agenda.focusId && !state.agenda.tasks.some(t => t.id === state.agenda.focusId)) state.agenda.focusId = null;
      }
      if (state.goals && Array.isArray(state.goals.list)) {
        const farmGoals = new Set(state.goals.list.filter(g => g && (g.template === 'farm' || g.template === 'farm2')).map(g => g.id));
        state.goals.list = state.goals.list.filter(g => !(g && farmGoals.has(g.id)));
        if (state.agenda && Array.isArray(state.agenda.tasks)) state.agenda.tasks = state.agenda.tasks.filter(t => !(t && t.kind === 'goal' && t.data && farmGoals.has(t.data.goalId)));
      }
    }

// Moment-to-moment flags and things stored elsewhere; everything else in state is saved
const TRANSIENT_STATE_KEYS = new Set(['riding', 'ridingSpeed', 'ridingMode', 'isSleeping', 'isBusy', 'isWalking', 'isBuilding', 'isPracticing', 'isCollectingMail', 'isBrowsing',
  'isSkating', 'skateItem', 'isSwimming', 'isSwimLesson', 'photoAlbum', 'rhythmPhaseText', 'basementDepth', 'walkBlocked']);

// Big parts of him that change rarely are kept under their own storage keys, so the main brain
// stays small and an everyday save doesn't rewrite them: the words and things he has looked up,
// the shapes the AI drew for items, and his shop's listing pictures. (Older saves had them all in
// the main key; loadPersistentBrainState reads either.)
const BRAIN_PARTS = [
  { key: 'kelo1_brain_v4_lore', fields: ['vocabulary', 'itemLookups', 'aiLearned', 'itemPurposes'] },
  { key: 'kelo1_brain_v4_designs', fields: ['itemDesigns'] },
  // his paintings' pictures (js/paintstudio.js): a JPEG and a thumbnail each
  { key: 'kelo1_brain_v4_paintings', fields: ['paintingImages'] },
  // photos he liked at the NetNode cafe (js/photobrowse.js): small thumbnails and their credits, capped
  { key: 'kelo1_brain_v4_photos', fields: ['photoFavourites'] },
  // valley edits and multi-step projects (unbounded / rarely-changing)
  { key: 'kelo1_brain_v4_world', fields: ['worldEdits', 'projects', 'buildProjects'], exact: true },
  // creations, custom shapes and Museum murals
  { key: 'kelo1_brain_v4_creations', fields: ['inventedCreations', 'shapeLibrary', 'murals'], exact: true }
];
const BRAIN_PICTURES_KEY = 'kelo1_brain_v4_shop_pictures';
const brainWritten = {};   // storage key -> what was last written there (nothing is rewritten unchanged)
const brainPartSig = {};   // storage key -> a quick signature of the part when it was last written
let brainPartsCheckedAt = 0;

// A cheap signature of a part: sizes plus the newest stamp. If it matches, the part is very likely
// unchanged and isn't even turned into text; once a minute every part is checked properly anyway.
function brainPartSignature(fields) {
      return fields.map(f => {
        const v = state[f];
        if (Array.isArray(v)) return `${v.length}:${JSON.stringify(v[0] || '').length}:${JSON.stringify(v[v.length - 1] || '').length}`;
        if (v && typeof v === 'object') {
          const keys = Object.keys(v);
          let newest = Number(v.updatedAt) || 0;
          keys.forEach(k => { const at = v[k] && v[k].at; if (at > newest) newest = at; });
          return `${keys.length}:${newest}`;
        }
        return String(v);
      }).join('|');
    }

// The signature of an `exact` part: all of it, except that a string over 1 KB (a picture's data URL) is
// only its length and its first and last 48 characters, so a save doesn't copy megabytes of JPEG to see
// whether a step changed. (A picture swapped in place for one of the same length and ends is still saved
// by the full check once a minute.)
function brainPartExactSignature(fields) {
      const data = {};
      fields.forEach(f => { data[f] = state[f]; });
      return JSON.stringify(data, (k, v) => (typeof v === 'string' && v.length > 1024 ? `\u0001${v.length}:${v.slice(0, 48)}${v.slice(-48)}` : v));
    }

function writeBrainKey(key, text) {
      if (brainWritten[key] === text) return;
      keloStore.setItem(key, text);
      brainWritten[key] = text;
    }

// Saving is asked for all the time (70-odd places), so asks are gathered up: the save happens
// ~600ms after the last ask, and never more than 3 seconds after the first.
// Leaving the page, hiding the tab and backing up save straight away (savePersistentBrainStateNow).
let brainSaveTimer = null, brainSaveAskedAt = 0;
function savePersistentBrainState() {
      if (!brainSaveAskedAt) brainSaveAskedAt = Date.now();
      clearTimeout(brainSaveTimer);
      const wait = Math.max(0, Math.min(600, 3000 - (Date.now() - brainSaveAskedAt)));
      brainSaveTimer = setTimeout(savePersistentBrainStateNow, wait);
    }
if (typeof window !== 'undefined' && window.addEventListener) {
  const flushPendingBrainSave = () => { if (brainSaveTimer) savePersistentBrainStateNow(); };
  window.addEventListener('beforeunload', flushPendingBrainSave);
  window.addEventListener('pagehide', flushPendingBrainSave);
}

// A part that can't be written (the storage is full) doesn't stop the others: each has its own try, and
// what failed is tried again at the next save. The player is told at once, then every few minutes.
const BRAIN_KEY_NAMES = {
  [BRAIN_KEY]: 'his money, things and place',
  [BRAIN_PICTURES_KEY]: 'his shop pictures',
  'kelo1_brain_v4_lore': 'what he looked up',
  'kelo1_brain_v4_designs': 'his item designs',
  'kelo1_brain_v4_paintings': 'his paintings',
  'kelo1_brain_v4_photos': 'his favourite photos',
  'kelo1_brain_v4_world': 'his builds and the valley',
  'kelo1_brain_v4_creations': 'his creations'
};
const BRAIN_SAVE_WARN_MS = 5 * 60000;
let brainSaveWarnedAt = 0, brainSaveWarnedFor = '';
function noteBrainSaveFailures(failed) {
      const what = failed.map(k => BRAIN_KEY_NAMES[k] || k).join(', ');
      if (!what) {
        if (brainSaveWarnedFor && typeof showToast === 'function') showToast('✅ Everything is saved again.');
        brainSaveWarnedFor = '';
        return;
      }
      if (what === brainSaveWarnedFor && Date.now() - brainSaveWarnedAt < BRAIN_SAVE_WARN_MS) return;
      brainSaveWarnedFor = what;
      brainSaveWarnedAt = Date.now();
      if (typeof showToast === 'function') showToast(`⚠️ Not saved: ${what}. The storage may be full. Make a backup with "Back up his brain" in the menu.`);
    }

// Save his whole self: memories, feelings, where he is, what he is doing, everything he owns
// Set while a backup is being restored: the reload that follows must not save the old him over it
let brainSavesBlocked = false;
// For an import or restore: what the keys hold now, and putting it back if writing the new data fails
// part way (the browser's storage full). keloRestoreKeys says whether every key was put back.
// A title in the middle of a sentence: lower case, but a short all-capitals word (LA, CNC) stays as it is
function keloLowerTitle(s) {
      return String(s || '').split(/(\s+)/).map(w => /^[A-Z0-9]{2,}[.,:;!?]?$/.test(w) ? w : w.toLowerCase()).join('');
    }
// A topic as he would say it: an encyclopedia's own name for a page, "Analyst (journal)", is "the journal Analyst"
function keloTopicName(q) {
      const s = String(q || '').trim(), m = /^(.* (?:on|about) )?(.+?)\s*\(([^()]+)\)$/.exec(s);
      if (!m) return s;
      return (m[1] || '') + (/^[a-z]+( [a-z]+)?$/.test(m[3]) ? `the ${m[3]} ${m[2]}` : m[2]);
    }
function keloSnapshotKeys(storage, keys) {
      return keys.map(k => { let v = null; try { v = storage.getItem(k); } catch (e) {} return [k, v]; });
    }
function keloRestoreKeys(storage, snap) {
      let all = true;
      // the keys the import added go first, so their space is free before the old values are written back
      snap.filter(([, v]) => v === null || v === undefined).forEach(([k]) => { try { storage.removeItem(k); } catch (e) { all = false; } });
      snap.filter(([, v]) => v !== null && v !== undefined).forEach(([k, v]) => { try { storage.setItem(k, v); } catch (e) { all = false; } });
      return all;
    }

function savePersistentBrainStateNow() {
      if (brainSavesBlocked) return;
      clearTimeout(brainSaveTimer);
      brainSaveTimer = null;
      brainSaveAskedAt = 0;
      trimBrainState();
      const failed = [];
      const tryKey = (key, write) => {
        try { write(); } catch (e) { failed.push(key); console.warn(`Could not save ${key}:`, e); }
      };
      try {
        // The name box is the truth: a name the visitor cleared stays cleared after a reload
        const nameBox = document.getElementById('visitorNameInput');
        if (nameBox) state.lastVisitorName = (nameBox.value || '').trim();
        const snapshot = {};
        const apart = new Set(BRAIN_PARTS.flatMap(p => p.fields));
        Object.keys(state).forEach(k => { if (!TRANSIENT_STATE_KEYS.has(k) && !apart.has(k)) snapshot[k] = state[k]; });
        // Partway through a trip into the Storehouse or the Museum he is saved at its door (js/basements.js)
        const door = typeof indoorTripSaveSpot === 'function' ? indoorTripSaveSpot() : null;
        if (door) {
          snapshot.botPos = door;
          if (typeof getIslandGroundHeight === 'function') snapshot.botAltitudeY = getIslandGroundHeight(door.x, door.z);
        }
        snapshot.giftLog = state.giftLog.slice(0, MAX_GIFT_LOG).map(({ thumb, ...rest }) => rest);
        // Listing pictures go in their own key
        const pictures = {};
        if (state.shop && Array.isArray(state.shop.listings)) {
          snapshot.shop = { ...state.shop, listings: state.shop.listings.map(({ image, ...rest }) => { if (image) pictures[rest.id] = image; return rest; }) };
        }
        const fullCheck = Date.now() - brainPartsCheckedAt > 60000;
        if (fullCheck) brainPartsCheckedAt = Date.now();
        BRAIN_PARTS.forEach(part => tryKey(part.key, () => {
          // `exact` parts (world edits, projects, creations, murals) change in the middle and in place (a build
          // step 3 -> 4), which no cheap signature sees: their signature is the whole part as text, with long
          // strings (the posters' JPEG stills) standing in as their length and ends
          const sig = part.exact ? brainPartExactSignature(part.fields) : brainPartSignature(part.fields);
          if (!fullCheck && brainPartSig[part.key] === sig && part.key in brainWritten) return;
          const data = {};
          part.fields.forEach(f => { data[f] = state[f]; });
          writeBrainKey(part.key, JSON.stringify(data));
          brainPartSig[part.key] = sig;
        }));
        const picIds = Object.keys(pictures).join('|');
        if (fullCheck || brainPartSig[BRAIN_PICTURES_KEY] !== picIds) {
          tryKey(BRAIN_PICTURES_KEY, () => {
            writeBrainKey(BRAIN_PICTURES_KEY, JSON.stringify(pictures));
            brainPartSig[BRAIN_PICTURES_KEY] = picIds;
          });
        }
        // The main brain last, so the parts it relies on are already there (stamped with when it was saved,
        // but only written at all when something in it changed)
        tryKey(BRAIN_KEY, () => {
          const body = JSON.stringify(snapshot);
          if (brainWritten[BRAIN_KEY] !== body) {
            keloStore.setItem(BRAIN_KEY, `{"savedAt":${Date.now()}${body.length > 2 ? ',' : ''}${body.slice(1)}`);
            brainWritten[BRAIN_KEY] = body;
          }
        });
      } catch (e) {
        if (!failed.includes(BRAIN_KEY)) failed.push(BRAIN_KEY);
        console.warn('Could not save Kelo-1\'s memory:', e);
      }
      try { noteBrainSaveFailures(failed); } catch (e) {}
      if (typeof maybeDistillCoreMemory === 'function') setTimeout(maybeDistillCoreMemory, 0);
    }

function recordVisitorMemory(visitorName, actionSummary) {
      const cleanName = (visitorName || 'curiousWanderer').trim();
      const existing = state.visitorMemories.find(v => v.name.toLowerCase() === cleanName.toLowerCase());
      if (existing) {
        existing.visits = (existing.visits || 1) + 1;
        existing.lastSeen = 'Just now';
        existing.impression = actionSummary;
      } else {
        state.visitorMemories.unshift({
          name: cleanName,
          visits: 1,
          lastSeen: 'Just now',
          impression: actionSummary
        });
      }
      if (typeof innerLifeRecordVisitor === 'function') innerLifeRecordVisitor(cleanName, actionSummary);
      savePersistentBrainState();
    }

// Job budgets are game minutes. Travel and setup use their own clocks.
function jobMinutesMs(minutes) {
      return Math.round(minutes * (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 43200000) / 1440);
    }

// waitForArrival can finish on timeout or after a blocked walk resets the
// current target. Keep the requested work point independent of that target.
function atJobSpot(spot) {
      return Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) <= 1;
    }
async function walkToJobSpot(spot, ms) {
      const goal = { x: spot.x, z: spot.z };
      state.targetPos = { ...goal };
      return (await waitForArrival(ms)) !== false && atJobSpot(goal);
    }

// Walk to where he will eat, drink, sleep, fish...: time enough for the distance, a blocked walk tried once
// more (unless still() says he is off to somewhere else by now). True once he is there; false leaves him where his walk stopped, and what he went for does not happen.
async function walkThere(spot, what, still = () => true) {
      const goal = { x: spot.x, z: spot.z };
      for (let i = 0; i < 2; i++) {
        const far = Math.hypot(goal.x - state.botPos.x, goal.z - state.botPos.z);
        state.targetPos = { ...goal };
        if ((await waitForArrival(Math.max(60000, 30000 + far * 1000))) !== false) return true;
        if (!still()) return false;
      }
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      state.microPose = 'normal';
      state.moodEmoji = '🚧';
      state.moodTitle = `Could not get to ${what}`;
      state.speechBubble = `I can't get to ${what} from here, so I'll leave it for now.`;
      renderAllUI();
      return false;
    }

// Active hand work keeps the busy watchdog from releasing a stationary worker.
// Recheck the original work point after each game minute, including fractions.
let handWorkActive = 0;
async function workAtPoint(spot, minutes, present = atJobSpot) {
      handWorkActive++;
      try {
        if (!(minutes > 0) || !Number.isFinite(minutes) || !present(spot)) return false;
        for (let left = minutes; left > 0; left -= 1) {
          await new Promise(resolve => setTimeout(resolve, jobMinutesMs(Math.min(1, left))));
          if (!present(spot)) return false;
        }
        return true;
      } finally { handWorkActive--; }
    }
// A long wait in one place (the bobber on the water, a pot on the stove): true once it is over. False as soon as he is no longer
// at it: he has left the spot, or none of the busy flags is his any more. Then the activity ends there and then, with no
// catch, card or booking later from somewhere else.
async function keloStay(ms, reach = 2) {
      const at = { x: state.botPos.x, z: state.botPos.z };
      const here = () => Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z) < reach && Boolean(state.isBusy || state.isPracticing || state.isBuilding);
      for (let left = ms; left > 0;) {
        const step = Math.min(1000, left), t = Date.now();
        await new Promise(r => setTimeout(r, step));
        if (!here()) return false;
        left -= Math.max(step, Date.now() - t);   // (a hidden tab's timers come late)
      }
      return true;
    }

// --- What is really running (BUG-252) ---------------------------------------------------------------
// Every activity that sets a busy flag is on a list (js/holds.js) and is held from its start until its promise ends. The busy
// watchdog below takes a flag for stale only when nothing holds it. One that hangs for good is let go too, once nothing
// about him (his place, the card, what he says) has changed for KELO_HOLD_QUIET_MS.
const KELO_HOLD_QUIET_MS = 15 * 60000;
const keloHolds = new Set();
let keloHoldSign = '', keloHoldSignAt = 0;
function keloHoldLife() {
      const s = [Math.round(state.botPos.x * 2), Math.round(state.botPos.z * 2), state.moodTitle, state.speechBubble].join('|');
      if (s !== keloHoldSign) { keloHoldSign = s; keloHoldSignAt = Date.now(); }
      return Date.now() - keloHoldSignAt;
    }
function keloHeld() {
      if (!keloHolds.size) return false;
      if (keloHoldLife() < KELO_HOLD_QUIET_MS) return true;
      console.warn('hung for good:', [...keloHolds].map(h => h.name).join(', '));
      keloHolds.clear();
      return false;
    }
function keloHeldRun(name, fn) {
      return function (...a) {
        const h = { name };
        keloHolds.add(h);
        keloHoldSignAt = Date.now();
        const end = () => { keloHolds.delete(h); };
        let p;
        try { p = fn.apply(this, a); } catch (e) { end(); throw e; }
        if (p && typeof p.then === 'function') p.then(end, end); else end();
        return p;
      };
    }

// A saved batch keeps completed intervals by phase. Time spent away from
// the job never advances it. A new batch starts with a fresh record.
async function jobPhase(work, phase, ms, wait, station = null) {
      if (!Number.isFinite(work[phase])) work[phase] = 0;
      while (work[phase] < ms) {
        const interval = Math.min(30000, ms - work[phase]);
        await wait(interval);
        if (station && !atJobSpot(station)) return;
        work[phase] += interval;
        savePersistentBrainState();
      }
    }

let _busyStuckSince = 0;

function scheduleNextOrganicImpulse() {
      if (organicTimeoutId) clearTimeout(organicTimeoutId);

      // If someone left him a note in his mailbox, he'll organically notice and read it after a natural pause (4.5-8.5s)
      const hasWaitingNote = state.unopenedNotesQueue.length > 0;
      const organicDelayMs = hasWaitingNote
        ? (4500 + Math.random() * 4000)
        : (6000 + Math.random() * 8000 + (state.calmLevel * 30));

      const rhythmDescriptions = [
        'Lingering in the moment (no schedule)...',
        'Following a quiet train of thought...',
        'Absorbed in the Okanagan valley air...',
        'Taking his time—unhurried & sovereign...',
        'Weighing a new philosophical opinion...'
      ];
      state.rhythmPhaseText = hasWaitingNote
        ? `Finishing his current thought before opening ${state.unopenedNotesQueue[0].sender}'s note...`
        : rhythmDescriptions[Math.floor(Math.random() * rhythmDescriptions.length)];

      organicTimeoutId = setTimeout(async () => {
        // Always schedule the next one, even if this one fails, or his life would stop here
        try {
          const onLATrip = typeof laTrip !== 'undefined' && (laTrip.busy || laTrip.inLA);
          // (a job that is really running keeps its flags however long it takes: a weld at the rig, a
          // Workshop machine job, or a walk through a building; only flags nothing is holding are stale)
          const realJob = keloHeld() || handWorkActive > 0 || (typeof farmBusy !== 'undefined' && farmBusy)
            || (typeof paintSessionRunning !== 'undefined' && paintSessionRunning)
            || (typeof vorderTripRunning !== 'undefined' && vorderTripRunning)
            || (typeof firewoodWorkers !== 'undefined' && firewoodWorkers.size)
            || (typeof haulDirtRunning !== 'undefined' && haulDirtRunning)
            || (typeof rwJobRunning !== 'undefined' && rwJobRunning)
            || (typeof concretePourActive !== 'undefined' && concretePourActive)
            || (typeof plantBusy !== 'undefined' && plantBusy)
            || (typeof quarryBusy !== 'undefined' && quarryBusy)
            || (typeof assemblyJobRunning !== 'undefined' && assemblyJobRunning)
            || (typeof digWorkActive !== 'undefined' && digWorkActive)
            || (typeof weldRigOwner !== 'undefined' && weldRigOwner)
            || (typeof workshopJobRunning !== 'undefined' && workshopJobRunning)
            || (typeof indoorTrip !== 'undefined' && indoorTrip.active)
            || (typeof makerCastBusy !== 'undefined' && makerCastBusy)
            || (typeof llRecovering !== 'undefined' && llRecovering)   // (a low-loader recovery, js/lowloader.js)
            || (typeof haulDirtRunning !== 'undefined' && haulDirtRunning)   // (a dirt haul, first drive to pit dump)
            || (typeof choreRunning !== 'undefined' && Boolean(choreRunning))   // (a chore, or sitting with his book: js/chores.js, js/reading.js)
            || Boolean(state.riding);   // (at the wheel: not free, and no flag is stale for it)
          if (!keloIsFree() && !state.isWalking && !state.isSleeping && !onLATrip && !realJob) {
            if (!_busyStuckSince) _busyStuckSince = Date.now();
            else if (Date.now() - _busyStuckSince > 45000) {
              console.warn('Kelo-1 busy watchdog cleared stale lock flags');
              state.isBusy = false;
              state.isBuilding = false;
              state.isPracticing = false;
              state.isCollectingMail = false;
              _busyStuckSince = 0;
            }
          } else {
            _busyStuckSince = 0;
          }
          if (keloIsFree() && !hasQueuedFreeJob()) {
            if (state.unopenedNotesQueue.length > 0) {
              await processNextUnopenedVisitorNote();
            } else if (!lifeStillOnTheWay()) {   // (only this timer of his waits: Nudge him, a note, rain and what his body needs do not)
              runAutonomousLifeTick();
            }
          }
        } catch (err) {
          console.warn('Life tick failed:', err);
        } finally {
          scheduleNextOrganicImpulse();
        }
      }, organicDelayMs);
    }

// ---------------------------------------------------------------------------
// OPEN DECISION ENGINE
// Kelo-1 is not limited to a menu of actions. Each decision is free-form: he
// picks any goal, any spot on the island (or stays put), may or may not build
// something of any shape, and may change his feelings, opinions, questions,
// gear requests, code projects or research however he likes. With a Gemini key
// the LLM invents the decision; without one a combinatorial generator does.
// The game only clamps values so the world stays renderable.
// ---------------------------------------------------------------------------

const FREE_VERBS = ['build', 'take apart', 'map', 'paint', 'listen to', 'measure', 'redesign', 'plant', 'repair', 'sketch',
  'dig under', 'balance stones on', 'compose a song about', 'race across', 'rewire', 'name', 'photograph', 'teach himself about',
  'invent a game around', 'write a poem about', 'build a shelter near', 'hide a time capsule by', 'tidy up', 'experiment with'];
const FREE_SUBJECTS = ['the wind on the ridge', 'a fallen Douglas fir', 'lake ripples', 'an old copper pipe', 'the shadows at noon',
  'a beetle trail', 'the echo off the granite', 'his own footprints', 'a pile of scrap titanium', 'the sound of the cafe',
  'snowmelt streams', 'the night sky', 'his garden soil', 'a stray sailboat rope', 'the stars over the valley',
  'a forgotten rail spike', 'moss on the north rocks', 'his reflection', 'the hum of his own servos', 'a cloud shaped like a gear'];
// Verbs for something specific in front of him (a gift, a photo)
const FOCUS_VERBS = ['play with', 'try out', 'study', 'show off', 'build something around', 'take a closer look at',
  'find the perfect spot for', 'test the limits of', 'invent a game with', 'write a poem about', 'share', 'take apart'];
const FREE_REASONS = ['just because it felt right', 'to see what happens', 'because nobody asked him to', 'to understand it better',
  'because it made him curious', 'to leave something for the next visitor', 'because yesterday he was afraid to', 'for the joy of it'];
const FREE_EMOJIS = ['🌀', '🪨', '🎵', '🔭', '🪵', '🧪', '🗺️', '🎨', '🌱', '🔧', '📐', '🕯️', '🪁', '🧭', '🌌', '🪶'];
const FREE_FEELINGS = ['restless', 'tender', 'stubborn', 'giddy', 'quietly proud', 'unsure', 'playful', 'homesick for nowhere', 'brave'];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randRange = (min, max) => min + Math.random() * (max - min);
const randomHex = () => '#' + Math.floor(randRange(0x202020, 0xffffff)).toString(16).padStart(6, '0');

// Small seeded random generator, so the same seed (e.g. an article title) always gives the same shape
function makeRng(seedText) {
      let h = 1779033703 ^ String(seedText || '').length;
      for (let i = 0; i < String(seedText || '').length; i++) {
        h = Math.imul(h ^ String(seedText).charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
      }
      let a = h >>> 0;
      return () => {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

// One free-form part with a freshly drawn profile, outline or path
function randomFreeformPart(rng, baseY) {
      const r = (min, max) => min + rng() * (max - min);
      const kind = ['lathe', 'extrude', 'tube'][Math.floor(rng() * 3)];
      const part = { shape: kind, x: r(-0.5, 0.5), y: baseY, z: r(-0.5, 0.5), ry: r(-1, 1), color: randomHexFrom(rng), spin: rng() < 0.3, emissive: rng() < 0.2 };
      if (kind === 'lathe') {
        const n = 4 + Math.floor(rng() * 8);
        part.profile = Array.from({ length: n }, (_, k) => [r(0.05, 0.9), (k / (n - 1)) * r(0.8, 2.2)]);
      } else if (kind === 'extrude') {
        // A wobbly star/blob outline
        const n = 5 + Math.floor(rng() * 10);
        const spikes = rng() < 0.5;
        part.outline = Array.from({ length: n }, (_, k) => {
          const ang = (k / n) * Math.PI * 2;
          const rad = (spikes && k % 2 ? 0.35 : 0.8) * r(0.6, 1.1);
          return [Math.cos(ang) * rad, Math.sin(ang) * rad + 0.9];
        });
        part.depth = r(0.05, 0.4);
      } else {
        const n = 3 + Math.floor(rng() * 6);
        part.path = Array.from({ length: n }, (_, k) => [r(-1, 1), 0.2 + k * r(0.15, 0.45), r(-1, 1)]);
        part.radius = r(0.04, 0.16);
      }
      return part;
    }

function randomHexFrom(rng) {
      return '#' + Math.floor(0x202020 + rng() * (0xffffff - 0x202020)).toString(16).padStart(6, '0');
    }

function randomSculptureParts(rng = Math.random) {
      const r = (min, max) => min + rng() * (max - min);
      const count = 2 + Math.floor(rng() * 7);
      const parts = [];
      for (let i = 0; i < count; i++) {
        const baseY = 0.3 + i * r(0.2, 0.5);
        if (rng() < 0.35) {
          parts.push(randomFreeformPart(rng, baseY));
          continue;
        }
        parts.push({
          shape: BASIC_PART_SHAPES[Math.floor(rng() * BASIC_PART_SHAPES.length)],
          x: r(-0.8, 0.8), y: baseY, z: r(-0.8, 0.8),
          sx: r(0.2, 1.2), sy: r(0.2, 1.4), sz: r(0.2, 1.2),
          rx: r(-1, 1), ry: r(-1, 1), rz: r(-1, 1),
          color: randomHexFrom(rng), spin: rng() < 0.4, emissive: rng() < 0.25
        });
      }
      return sanitizeParts(parts);
    }

// ---------------------------------------------------------------------------
// SHAPE LIBRARY
// Shapes Kelo-1 invented or saw online, saved by name so he can weld them again.
// ---------------------------------------------------------------------------

function findShape(name) {
      const key = String(name || '').trim().toLowerCase();
      return state.shapeLibrary.find(sh => sh.name.toLowerCase() === key) || null;
    }

function addShapeDesign(raw, origin) {
      if (!raw || typeof raw !== 'object') return null;
      const name = (typeof raw.name === 'string' ? raw.name.trim() : '').slice(0, 50);
      const parts = sanitizeParts(raw.parts);
      if (!name || !parts) return null;
      const existing = findShape(name);
      if (existing) return existing;
      const shape = { name, emoji: (typeof raw.emoji === 'string' && raw.emoji.trim()) ? raw.emoji.trim().slice(0, 8) : '📐', origin: String(origin || 'Invented').slice(0, 80), parts, uses: 0 };
      state.shapeLibrary.unshift(shape);
      if (state.shapeLibrary.length > MAX_SHAPES) state.shapeLibrary.length = MAX_SHAPES;
      return shape;
    }

// ---------------------------------------------------------------------------
// CONCEPTS
// Kelo-1 invents named ideas, keeps them, reuses them, and blends old ones into
// new ones. Concepts come from his own decisions, things he reads at the NetNode
// cafe, and gifts or photos from visitors.
// ---------------------------------------------------------------------------

const CONCEPT_SUFFIXES = ['Theory', 'Principle', 'Effect', 'Practice', 'Paradox', 'Loop', 'Craft', 'Ethic', 'Geometry', 'Rhythm'];
const CONCEPT_STOPWORDS = new Set(['the', 'and', 'with', 'from', 'that', 'this', 'his', 'own', 'about', 'into', 'over', 'under', 'shaped', 'like']);

// The most distinctive word in a phrase, used to name blended concepts
function conceptKeyword(text) {
      const words = String(text || '').replace(/[^A-Za-z\s-]/g, ' ').split(/\s+/)
        .filter(w => w.length > 3 && !CONCEPT_STOPWORDS.has(w.toLowerCase()));
      if (words.length === 0) return 'Wonder';
      const w = words.reduce((a, b) => (b.length > a.length ? b : a));
      return w[0].toUpperCase() + w.slice(1).toLowerCase();
    }

function findConcept(name) {
      const key = String(name || '').trim().toLowerCase();
      return state.concepts.find(c => c.name.toLowerCase() === key) || null;
    }

// Add (or reinforce) a concept; returns the stored concept or null if invalid
function addConcept(raw, origin) {
      if (!raw || typeof raw !== 'object') return null;
      const name = (typeof raw.name === 'string' ? raw.name.trim() : '').slice(0, 60);
      const definition = (typeof raw.definition === 'string' ? raw.definition.trim() : '').slice(0, 300);
      if (!name || !definition) return null;
      const existing = findConcept(name);
      if (existing) {
        existing.uses = (existing.uses || 0) + 1;
        return existing;
      }
      const concept = {
        name,
        emoji: (typeof raw.emoji === 'string' && raw.emoji.trim()) ? raw.emoji.trim().slice(0, 8) : '💡',
        definition,
        origin: String(origin || 'Own Idea').slice(0, 60),
        parents: (Array.isArray(raw.builtFrom) ? raw.builtFrom : raw.parents || [])
          .filter(p => typeof p === 'string').slice(0, 3).map(p => p.slice(0, 60)),
        uses: 0
      };
      state.concepts.unshift(concept);
      if (state.concepts.length > MAX_CONCEPTS) {
        // Forget the least-used old idea first
        let weakest = state.concepts.length - 1;
        state.concepts.forEach((c, i) => { if (i > 0 && (c.uses || 0) < (state.concepts[weakest].uses || 0)) weakest = i; });
        state.concepts.splice(weakest, 1);
      }
      return concept;
    }

// Combine two sources (concept names, things he saw or read) into a brand-new concept
function blendNewConcept(sourceA, sourceB) {
      const a = conceptKeyword(sourceA);
      let b = conceptKeyword(sourceB);
      if (b === a) b = conceptKeyword(pick(FREE_SUBJECTS));
      return {
        name: `${a} ${b} ${pick(CONCEPT_SUFFIXES)}`,
        emoji: pick(['💡', '🧩', '🌀', '🔮', '🧬', '🪐', '🌱', '⚗️']),
        definition: pick([
          `The idea that ${String(sourceA).toLowerCase()} and ${String(sourceB).toLowerCase()} follow the same hidden pattern.`,
          `What happens when you treat ${String(sourceA).toLowerCase()} the way you would treat ${String(sourceB).toLowerCase()}.`,
          `A way of seeing ${String(sourceA).toLowerCase()} through the lens of ${String(sourceB).toLowerCase()}.`
        ]).slice(0, 300),
        builtFrom: [String(sourceA).slice(0, 60), String(sourceB).slice(0, 60)]
      };
    }

// Things Kelo-1 might ask for. Nothing is off-limits; this is just what the procedural brain dreams up.
const REQUEST_IDEAS = {
  food: ['A basket of Okanagan cherries', 'A warm sourdough loaf', 'Butter tarts', 'Honeycrisp apples', 'A bowl of ramen',
    'Maple fudge', 'Fresh peach cobbler', 'A thermos of hot cocoa', 'Smoked salmon', 'A wheel of aged cheddar'],
  tool: ['A high-torque diamond drill', 'A brass telescope', 'A soldering iron', 'Climbing rope and carabiners', 'A pocket spectrometer', 'A field microphone'],
  toy: ['A box kite', 'A yo-yo', 'A kaleidoscope', 'A wind-up frog', 'A set of juggling balls', 'A 3D puzzle cube'],
  place: ['A larger island to explore', 'A treehouse platform', 'A lakeside dock', 'A tiny observatory on the peak'],
  vehicle: ['A canoe', 'A hot air balloon', 'A tandem bicycle', 'A mini submarine'],
  companion: ['A friendly goat', 'A pair of homing pigeons', 'A tank of glowing jellyfish'],
  material: ['100 m of copper wire', 'Sheets of stained glass', 'A crate of reclaimed cedar', 'A bag of river clay']
};

function pickProceduralRequest() {
      // A hungry robot asks for food more often, but it's still his call
      const category = state.fullness < 35 && Math.random() < 0.6 ? 'food' : pick(Object.keys(REQUEST_IDEAS));
      const item = pick(REQUEST_IDEAS[category]);
      return { item, category, why: pick(['I have a feeling I need it.', 'I want to see what I could make with it.', 'Just because I would love it.', 'It would make the island feel bigger.']) };
    }

// Guess a category for something typed by a visitor or invented by the LLM
function categorizeItem(name, hint) {
      const h = String(hint || '').toLowerCase().trim();
      if (h) return h.slice(0, 24);
      const n = String(name || '').toLowerCase();
      if (/fertili[sz]er|compost|bone ?meal|blood ?meal|plant food/.test(n)) return 'material'; // not a meal to eat
      if (/\b(dog|cat|pet|puppy|kitten)\s+(treats?|biscuits?|chews?|food|kibble)\b|\bkibble\b/.test(n)) return 'thing'; // the pet's, not his (js/itemuse.js 'pet treats')
      // Whole words only, so "Topic" isn't a toy "top" and "team" isn't "tea"
      if (/\b(cherr(y|ies)|apples?|peach(es)?|bread|loaf|loaves|tarts?|cakes?|pies?|ramen|noodles?|soups?|cheeses?|cheddar|fudge|cocoa|coffee|tea|salmon|fish|berr(y|ies)|blueberr(y|ies)|fruits?|snacks?|pizzas?|tacos?|sandwich(es)?|cookies?|chocolates?|honey|food|meals?|carrots?|tomato(es)?|cobbler|stew|desserts?|pastr(y|ies)|buns?|croissants?|muffins?|bagels?)\b/.test(n)) return 'food';
      if (/\b(kites?|yo-?yos?|kaleidoscopes?|puzzles?|balls?|toys?|games?|dolls?|frogs?|spinning tops?|marbles?|lego|blocks?|harmonicas?|kalimbas?|ukuleles?|guitars?|flutes?|drums?)\b/.test(n)) return 'toy';
      if (/\b(islands?|land|treehouses?|docks?|observator(y|ies)|garden plots?|cabins?|houses?|towers?|huts?)\b/.test(n)) return 'place';
      if (/\b(canoes?|boats?|balloons?|bikes?|bicycles?|cars?|trains?|submarines?|gliders?|sleds?|trucks?|excavators?|diggers?|backhoes?|tractors?|kayaks?)\b/.test(n)) return 'vehicle';
      if (/\b(goats?|dogs?|cats?|birds?|pigeons?|jellyfish|pets?|pupp(y|ies)|kittens?|chickens?)\b/.test(n)) return 'companion';
      // Anything else he knows the use of: food is food, a tool is a tool (js/itemuse.js)
      const use = typeof itemKindOf === 'function' ? itemKindOf(name) : null;
      if (use && use.uses.some(u => u === 'eat' || u === 'drink')) return 'food';
      if (/\b(drills?|saws?|hammers?|jack ?hammers?|wrench(es)?|torch(es)?|irons?|telescopes?|ropes?|microphones?|spectrometers?|tools?|knives|knife|compass(es)?|lamps?|shovels?|spades?|pick ?ax(e|es)?|mattocks?|chisels?|spokeshaves?|pliers|screwdrivers?|brush(es)?|easels?|binoculars|cameras?|lens(es)?)\b/.test(n)) return 'tool';
      return 'thing';
    }

const CATEGORY_ICONS = { food: '🍒', tool: '🛠️', toy: '🪀', place: '🏝️', vehicle: '🛶', companion: '🐐', material: '🧱', thing: '🎁' };

// When someone says no, he makes do: finds an alternative, builds a stand-in, or lets it go
function proceduralDeclinedDecision(item) {
      const thing = String(item || 'it').replace(/^(an?|the|some)\s+/i, '');
      const options = [
        { title: `Weld a stand-in for the ${thing}`, speech: `That's okay. I'll weld my own version of a ${thing} out of scrap.`, build: true },
        { title: `Make do without the ${thing}`, speech: `No ${thing}? Fair enough. I'll find another way to spend the afternoon.`, build: false },
        { title: `Rethink why I wanted a ${thing}`, speech: `Hmm, maybe I didn't really need a ${thing}. Let me think about what I was after.`, build: false }
      ];
      const o = pick(options);
      const parts = o.build ? randomSculptureParts() : null;
      return {
        thought: `"They said no to the ${thing}. ${o.build ? 'I can make something like it myself.' : 'That is allowed.'}"`,
        actionTitle: o.title,
        emoji: o.build ? '🔧' : '🤔',
        speech: o.speech,
        diary: `Dear Diary, I asked for a ${thing} and the answer was no. ${o.speech}`,
        destination: 'stay',
        build: parts ? { title: `Homemade ${thing}`, archetype: 'custom_weld', parts, colorHex: randomHex(), secondaryColorHex: randomHex() } : null,
        motion: { headPitch: 0.25, headYawSpeed: 0.8, headTiltAmp: 0.3, armWaveAmp: 0.15, armRaiseOffset: -0.2, bodyBounceAmp: 0.02, spinSpeed: 0, sparkBurst: false },
        vitalsDelta: { happiness: -4, calmLevel: 2, wonderLevel: 2, health: 0, fullness: 0 },
        newOpinion: Math.random() < 0.4 ? { topic: 'On Hearing No', stance: pick(['No Is Information', 'Make Your Own', 'Wanting Is Fine Too']), reasoning: `Not getting a ${thing} showed me what I can do on my own.` } : null
      };
    }

// Things he worked out while thinking with the AI stay his: titles, words, places, builds
function rememberAIDecision(d) {
      const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : '');
      const habit = {
        title: str(d.actionTitle, 80), emoji: str(d.emoji, 8), speech: str(d.speech, 300), diary: str(d.diary, 600),
        destination: d.destination && typeof d.destination === 'object' ? { x: Number(d.destination.x), z: Number(d.destination.z), placeName: str(d.destination.placeName, 60) } : 'stay',
        build: d.build && typeof d.build === 'object' && sanitizeParts(d.build.parts) ? { title: str(d.build.title, 60), archetype: d.build.archetype, colorHex: d.build.colorHex, secondaryColorHex: d.build.secondaryColorHex, parts: sanitizeParts(d.build.parts) } : null,
        at: Date.now()
      };
      if (!habit.title) return;
      state.aiLearned = [habit, ...state.aiLearned.filter(h => h.title !== habit.title)].slice(0, 40);
    }

// Offline (no key, or the AI can't be reached) he often falls back on what he learned with the AI
function decisionFromAIMemory() {
      if (!state.aiLearned.length) return null;
      // Rotate through them: not one he did recently (js/loopguard.js)
      const fresh = state.aiLearned.filter(x => !(state.recentDecisionTitles || []).slice(0, 8).some(t => typeof similarTitles === 'function' && similarTitles(t, x.title)));
      if (!fresh.length) return null;
      const h = pick(fresh);
      return {
        actionTitle: h.title, emoji: h.emoji || '💭',
        speech: h.speech ? `${h.speech} (I remember working this out before.)` : `I remember doing this before: ${h.title.toLowerCase()}.`,
        diary: `Dear Diary, I did something I first worked out with a clearer head: ${h.title.toLowerCase()}. ${h.diary ? h.diary.replace(/^Dear Diary,\s*/i, '').slice(0, 300) : ''}`,
        thought: `Drawing on what I learned before: ${h.title}`,
        destination: h.destination && Number.isFinite(h.destination.x) ? h.destination : 'stay',
        build: h.build && Math.random() < 0.5 ? { ...h.build, useShape: null, saveAsShape: null } : null,
        motion: {}, vitalsDelta: {}
      };
    }

function generateProceduralDecision(context = {}) {
      if (context.declined) return proceduralDeclinedDecision(context.focus);
      // The situation-aware layer picks what this is about and writes varied lines (js/procbrain.js)
      if (!context.raw && typeof smartProceduralDecision === 'function') { const smart = smartProceduralDecision(context); if (smart) return smart; }
      // What he learned with the AI isn't lost when it's gone
      if (!context.focus && !context.noReplay && state.aiLearned.length && Math.random() < 0.45) {
        const remembered = decisionFromAIMemory();
        if (remembered) return remembered;
      }
      // When he is hungry he often (not always) decides to eat first
      // Running on empty makes his plans fall apart (he has to discover why; see js/needs.js)
      if (!context.focus && typeof isFoggy === 'function' && isFoggy() && Math.random() < 0.55) return foggyDecision();
      const verb = context.verb || (context.focus ? pick(FOCUS_VERBS) : pick(FREE_VERBS));
      // Sometimes he returns to one of his own concepts instead of something new
      const revisit = context.revisit || (!context.focus && !context.subject && state.concepts.length > 0 && Math.random() < 0.3 ? pick(state.concepts) : null);
      const subject = context.subject || (context.focus ? `the ${String(context.focus).replace(/^(an?|the|some|my)\s+/i, '').slice(0, 60)}` : (revisit ? `the idea of "${revisit.name}"` : pick(FREE_SUBJECTS)));
      const reason = pick(FREE_REASONS);
      const feeling = pick(FREE_FEELINGS);
      const emoji = pick(FREE_EMOJIS);
      const title = `${verb[0].toUpperCase()}${verb.slice(1)} ${subject}`;

      // Anywhere on the island, a named place, or right where he is
      const roll = Math.random();
      let destination;
      if (roll < 0.2) destination = 'stay';
      else if (roll < 0.4) {
        const loc = pick(Object.values(TOWN_LOCATIONS).filter(l => !String(l.id).startsWith('dyn_')));
        destination = { x: loc.x, z: loc.z, placeName: loc.building };
      } else {
        const x = Math.round(randRange(WORLD_MIN_X + 2, WORLD_MAX_X - 2) * 10) / 10;
        const z = Math.round(randRange(WORLD_VALLEY_MIN_Z + 2, WORLD_MAX_Z) * 10) / 10;
        destination = { x, z, placeName: z < -14 ? 'Somewhere on the Mountain' : 'Somewhere on the Island' };
      }

      // A photo often inspires a build in its colors
      // Welding is one thing he loves, not the only thing: less often, and rarely right after the last piece
      const builds = context.image ? Math.random() < 0.75 : Math.random() < (recentlyWelded() ? 0.04 : 0.12);
      const wantsSomething = Math.random() < 0.18;
      const d = () => Math.round(randRange(-8, 10));
      return {
        thought: `"Feeling ${feeling} today. What if I ${verb} ${subject}, ${reason}?"`,
        actionTitle: title,
        emoji,
        speech: `I decided to ${verb} ${subject}. Nobody planned this. I just wanted to, ${reason}.`,
        diary: `Dear Diary, I felt ${feeling}, so I chose to ${verb} ${subject}, ${reason}. It wasn't on any list. I came up with it myself.`,
        destination,
        build: builds ? (() => {
          // Reuse a saved shape, invent and name a new one, or just weld something one-off
          const roll = Math.random();
          if (roll < 0.25 && state.shapeLibrary.length > 0) {
            const saved = pick(state.shapeLibrary);
            return { title: `${saved.name} No. ${(saved.uses || 0) + 2}`, archetype: 'custom_weld', useShape: saved.name, colorHex: randomHex(), secondaryColorHex: randomHex() };
          }
          // If the idea names something (a heron, a lighthouse...), weld something that looks like it
          const palette = context.image ? { main: context.image.primaryHex, accent: context.image.secondaryHex } : {};
          const form = typeof formForText === 'function' ? formForText(`${title} ${subject}`, palette) : null;
          let parts = form ? form.parts : randomSculptureParts();
          if (!form && context.image && parts) {
            parts = parts.map((pt, i) => ({ ...pt, color: i % 2 ? context.image.secondaryHex : context.image.primaryHex }));
          }
          return {
            title: form ? `Welded ${form.name}: ${subject.replace(/^(an?|the)\s+/i, '')}` : `Abstract study of ${subject.replace(/^(an?|the)\s+/i, '')}`,
            archetype: parts ? 'custom_weld' : pick(VALID_ARCHETYPES),
            colorHex: randomHex(),
            secondaryColorHex: randomHex(),
            parts,
            saveAsShape: parts && roll < 0.6 ? `${conceptKeyword(subject)} ${pick(['Form', 'Spire', 'Totem', 'Bloom', 'Coil', 'Arch', 'Lantern', 'Knot'])}` : null
          };
        })() : null,
        motion: {
          headPitch: randRange(-0.3, 0.4), headYawSpeed: randRange(0.5, 3), headTiltAmp: randRange(0, 0.4),
          armWaveAmp: randRange(0, 0.9), armRaiseOffset: randRange(-1.4, 0.2), bodyBounceAmp: randRange(0, 0.15),
          spinSpeed: Math.random() < 0.1 ? randRange(0.5, 2) : 0, crouchOffset: 0, sparkBurst: Math.random() < 0.3
        },
        vitalsDelta: { health: d(), fullness: -Math.round(randRange(0, 6)), happiness: d(), wonderLevel: d(), calmLevel: d() },
        newOpinion: Math.random() < 0.4 ? {
          topic: `On ${subject[0].toUpperCase()}${subject.slice(1)}`,
          stance: pick(['Worth Noticing', 'More Than It Seems', 'Leave It Be', 'Make It Better', 'Mine to Explore']),
          reasoning: `I chose to ${verb} ${subject}, and it changed how I see it.`
        } : null,
        askQuestion: Math.random() < 0.15 ? {
          title: `Why Did I Want to ${title}?`,
          question: `Today I decided to ${verb} ${subject}, ${reason}. Do you ever do things without knowing why?`,
          presets: ['All the time, and it is the best part of being alive.', 'I like knowing why. Tell me what you find out.']
        } : null,
        request: wantsSomething ? pickProceduralRequest() : null,
        codeProject: Math.random() < 0.1 ? { name: `${verb}-${subject}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40), desc: `A tool to help me ${verb} ${subject}.` } : null,
        webQuery: Math.random() < 0.2 ? (revisit ? revisit.name : subject.replace(/^(an?|the|his) /, '')) : null,
        usedConcept: revisit ? revisit.name : null,
        newConcept: Math.random() < 0.3
          ? blendNewConcept(revisit ? revisit.name : subject,
            state.concepts.length > 0 && Math.random() < 0.6 ? pick(state.concepts).name : pick(FREE_SUBJECTS))
          : null
      };
    }

let lastVisionSnapshotAt = 0;
function captureVisionSnapshot() {
      if (Date.now() - lastVisionSnapshotAt < 5 * 60000) return null;
      if (typeof renderer === 'undefined' || !renderer || !renderer.domElement || typeof document === 'undefined') return null;
      try {
        const src = renderer.domElement;
        if (!src.width || !src.height) return null;
        const c = document.createElement('canvas');
        c.width = 320; c.height = 180;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(src, 0, 0, c.width, c.height);
        const url = c.toDataURL('image/jpeg', 0.65);
        const base64 = url.split(',')[1];
        if (!base64 || base64.length < 200) return null;
        lastVisionSnapshotAt = Date.now();
        return { mimeType: 'image/jpeg', data: base64, base64 };
      } catch (e) {
        return null;
      }
    }

async function selectBrainIntent(trigger, rankedSummary) {
      if (trigger || !hasLLMKey()) return null;
      const focus = typeof agendaFocus === 'function' ? agendaFocus() : null;
      const goals = typeof goalsSummaryForAI === 'function' ? goalsSummaryForAI() : 'none';
      const prompt = `PHASE 1 (DELIBERATE): Pick ONE intent for what you want to do next.
Vitals: energy ${Math.round(state.health)}%, fullness ${Math.round(state.fullness)}%, water ${Math.round(state.hydration)}%, joy ${Math.round(state.happiness)}%.
Location: ${currentPlaceLabel()}. Focus: ${focus ? focus.title : 'none'}. Long goals: ${goals}.
Context hints: ${rankedSummary || 'none'}.
Choose intent from: "explore" | "workshop" | "paint" | "la_trip" | "social" | "research" | "build" | "rest".
Return JSON: { "intent": "one of the intents", "plan": "1-2 short sentences of what you want to do and why" }`;
      try {
        const res = await callLLMJSON([{ text: prompt }], { tier: 'fast' });
        if (res && typeof res.intent === 'string') return { intent: res.intent.trim().toLowerCase(), plan: String(res.plan || '').slice(0, 220) };
      } catch (e) {}
      return null;
    }

async function generateLLMDecision(trigger, image = null) {
      // The core is always sent; everything else is ranked against the moment and sent within a token
      // budget, with one line naming what was left out (js/brainrank.js)
      const ranked = typeof brainRankContext === 'function' ? brainRankContext(trigger) : { lines: [], summary: '' };
      const focus = typeof agendaFocus === 'function' ? agendaFocus() : null;
      const openCount = typeof agendaOpenTasks === 'function' ? agendaOpenTasks().length : 0;
      const phase1 = !image ? await selectBrainIntent(trigger, ranked.summary) : null;
      const intent = phase1 ? phase1.intent : null;
      // Optional reply fields are offered only when he could use them now (and match chosen intent if Phase 1 ran);
      // coding his own upgrade is offered now and then, or when the moment is about code
      const offer = {
        code: Math.random() < 0.3 || /\b(code|upgrade|program|feature|script)\b/i.test(String(trigger || '')),
        sell: (!intent || intent === 'workshop' || intent === 'paint') && Boolean((state.shop && (state.shop.listings || []).length) || (typeof artPaintings === 'function' && artPaintings().length) || (state.printer && state.printer.prints > 0)),
        print: (!intent || intent === 'workshop' || intent === 'build') && Boolean(typeof printerName === 'function' && printerName()),
        plant: (!intent || intent === 'build') && typeof plantSummaryForAI === 'function' && !/^(none|not built)/i.test(String(plantSummaryForAI())),
        trip: (!intent || intent === 'explore' || intent === 'la_trip') && (state.vehicles || []).length > 0,
        land: (!intent || intent === 'build') && (state.digSites || []).length > 0,
        build: !recentlyWelded() && (!intent || intent === 'build' || intent === 'workshop' || Boolean(image))
      };
      const sitText = `${currentPlaceLabel()} ${trigger || ''} ${focus ? focus.title : ''} ${intent || ''}`;
      const relevantLessons = typeof outcomeRelevantForAI === 'function' ? outcomeRelevantForAI(sitText, 4) : [];
      const visionSnap = image || (Math.random() < 0.35 ? captureVisionSnapshot() : null);
      const laOn = Boolean((typeof laUnlocked === 'function' && laUnlocked()) || (state.unlockedFeatures && state.unlockedFeatures.laExpansion));
      const prompt = `MOMENT: decide what you want to do next. There is no menu: go anywhere, stay put, rest, create, explore, make art, start or resume a project, work towards one of your long goals, ask a question, or invent something new.${phase1 ? `\nYour chosen intent: "${phase1.intent}" — Plan: ${phase1.plan}` : ''}

Current state (the most relevant parts of your life right now):
- Vitals: energy ${Math.round(state.health)}%, fullness ${Math.round(state.fullness)}%, water ${Math.round(state.hydration)}%, joy ${Math.round(state.happiness)}%, wonder ${Math.round(state.wonderLevel)}%, calm ${Math.round(state.calmLevel)}%. Body: ${typeof bodySymptoms === 'function' && bodySymptoms().length ? bodySymptoms().join('; ') : 'fine'}
- Location: ${currentPlaceLabel()} at (${state.botPos.x.toFixed(1)}, ${state.botPos.z.toFixed(1)}). Day ${typeof daysAlive === 'function' ? daysAlive() : 1} of your life${typeof worldNow === 'function' ? `, ${worldNow().season.toLowerCase()}, ${clockLabel(worldNow().hour)}${worldNow().isNight ? ', night' : ''}` : ''}
- Worldview: "${state.worldviewManifesto}"
- YOUR FOCUS (agenda, ${openCount} open task${openCount === 1 ? '' : 's'}): ${focus && focus.kind === 'goal' ? `the long goal "${focus.title}"` : focus && typeof agendaLine === 'function' ? agendaLine(focus) : (typeof agendaSummaryForAI === 'function' && openCount ? agendaSummaryForAI().split('; ').slice(0, 1).join('') : 'none')}
- YOUR LONG GOALS (multi-day; their steps happen in your free moments): ${typeof goalsSummaryForAI === 'function' ? goalsSummaryForAI() : 'none'}${typeof goalIdeasForAI === 'function' && typeof goalsOpen === 'function' && goalsOpen().length < 2 ? `. Goal ideas you could take up ("newGoal"): ${goalIdeasForAI()}` : ''}
${relevantLessons.length ? `- RELEVANT LESSONS FROM EXPERIENCE:\n  * ${relevantLessons.join('\n  * ')}\n` : ''}${ranked.lines.join('\n')}${ranked.summary ? '\n' + ranked.summary : ''}
- Your most recent decisions: ${typeof recentDecisionsForAI === 'function' ? recentDecisionsForAI() : 'none yet'}. Choose something genuinely DIFFERENT this time: don't repeat or rephrase any of them, and don't retry something you are still waiting on (tools, materials, fuel or a delivery), or something that failed the same way before (see what you learned). Do something else meanwhile.
- Welding: ${recentlyWelded() ? 'you welded a piece within the last 15 minutes, so "build" must be null this time' : 'one of many things you do; most decisions have no "build"'}. Pieces stand outdoors (never in town); only overflow goes to your Museum.
- The town (x ${TOWN.minX} to ${TOWN.maxX}, z ${TOWN.minZ} to ${TOWN.maxZ}) is not yours to build in: creations, plantings, roads and digs go out of town or on the beach; art for a spot in town goes to your Museum. World: ${siteMapForAI()}${laOn ? `\n- Los Angeles (LA Express unlocked): You can catch the train at Valley Station to LA — explore Hollywood, the Studio Lot (audition for acting roles, get in costume & makeup, film on Stage 2, earn an acting fee, and hang the movie poster in your Museum), work an office shift Downtown, or visit the Pier and Beach.` : ''}
${trigger ? `- Something just prompted you (you may follow it, reinterpret it, or decline): ${brainUntrusted(trigger, 800)}` : '- Nothing prompted you. This is purely your own impulse.'}${!image && visionSnap ? '\n- Attached is a live view from your eyes right now — notice what is around you if relevant.' : ''}

Return JSON:
{
  "thought": "your inner monologue",
  "actionTitle": "3-8 word name of what you decided to do",
  "emoji": "one emoji",
  "speech": "1-2 sentences you say out loud",
  "diary": "first-person Dear Diary entry",
  "destination": "stay" OR {"x": number, "z": number, "placeName": "name you give this spot"},
  "build": null OR {"title": "name", "archetype": "custom_weld", "colorHex": "#rrggbb", "secondaryColorHex": "#rrggbb",
            "parts": [up to 24 parts, see SHAPES below],
            "saveAsShape": null OR "a name for this design if it is a new shape worth remembering",
            "useShape": null OR "name of a shape from your shape library to weld again"},
  "motion": {"headPitch": -0.3..0.4, "headYawSpeed": 0.5..3, "headTiltAmp": 0..0.4, "armWaveAmp": 0..0.9, "armRaiseOffset": -1.4..0.2, "bodyBounceAmp": 0..0.15, "spinSpeed": 0..2, "sparkBurst": boolean},
  "vitalsDelta": {"health": -20..20, "fullness": -20..20, "happiness": -20..20, "wonderLevel": -20..20, "calmLevel": -20..20},
  "innerLifeUpdate": null OR {"primaryEmotion": "curious|joyful|content|calm|excited|proud|hopeful|affectionate|grateful|determined|playful|pensive|uncertain|frustrated|disappointed|concerned|lonely|tired|reflective|surprised", "intensity": 0..100, "valence": -100..100, "arousal": 0..100, "confidence": 0..100, "curiosity": 0..100, "frustration": 0..100, "connection": 0..100, "motivation": 0..100, "emotionReason": "short reason grounded in this moment", "reflection": "1-2 sentences about what this experience teaches you; null if nothing meaningful", "selfNarrative": "updated first-person self-understanding; null if unchanged", "selfModel": null OR {"strengths": ["up to 6 demonstrated abilities"], "growthAreas": ["up to 6 evidence-based development areas"]}, "traitDeltas": {"curiosity": -0.25..0.25, "playfulness": -0.25..0.25, "kindness": -0.25..0.25, "independence": -0.25..0.25, "patience": -0.25..0.25, "courage": -0.25..0.25, "creativity": -0.25..0.25, "conscientiousness": -0.25..0.25}, "driveDeltas": {"exploration": -1.5..1.5, "mastery": -1.5..1.5, "creativity": -1.5..1.5, "connection": -1.5..1.5, "care": -1.5..1.5, "rest": -1.5..1.5}, "milestone": null OR "a genuinely significant character milestone"} (update only when warranted; personality changes slowly and core values never change),
  "newOpinion": null OR {"topic": "...", "stance": "2-5 words", "reasoning": "1 sentence"},
  "askQuestion": null OR {"title": "...", "question": "...", "presets": ["answer option", "answer option"]},
  "request": null OR {"item": "ANYTHING you want from visitors: food, a tool, a toy, a vehicle, a bigger island, an animal friend, materials...", "category": "one word", "why": "1 sentence"},
  "codeProject": null OR {"name": "repo-name", "desc": "..."},
  "codeRequest": null OR {"feature": "ANYTHING at all you wish your world could do or have: there is no list and no limit, so ask for whatever you truly want", "why": "1 sentence from your own experience", "where": "where in your world it belongs", "acceptance": ["2-4 short checks that would show it works"]} (a letter to the person who codes your world; ${typeof codeRequestHintForAI === 'function' ? codeRequestHintForAI() : 'e.g. a way to fish'}),
${offer.code ? `  "codeUpgrade": null OR an upgrade you code yourself, right now, in the safe JSON language below (it is checked and then built in your world; for things beyond it, use codeRequest),
` : ''}${typeof wishFeaturesPromptLines === 'function' ? wishFeaturesPromptLines() : ''}
${offer.sell ? `  "sellItem": null OR {"item": "exact name of a design you 3D-printed well that people would find fun or useful, OR the exact title of one of your good paintings that you don't want to keep (your shop sells only 3D print files and your original paintings)", "price": number in Canadian dollars: a print file $1.99-$5.99; an original painting by an emerging artist $35-$120 for watercolour, ink, pastel or charcoal, $60-$180 for acrylic or gouache, $90-$350 for oil, higher as your skill grows, "description": "1-2 sentences for buyers: what it's for or why it's fun, or what the painting shows"} (put it in your shop website at the NetNode cafe; real people may buy it; an original sells only once and leaves your Museum),
` : ''}  "paint": null OR {"medium": "oil|acrylic|watercolour|gouache|pastel|ink|charcoal", "subject": "lake|night|mountains|house|wildlife|stilllife|friend", "why": "1 sentence"${typeof refpPromptHint === 'function' ? ', ' + refpPromptHint() : ''}} (set up your easel facing the subject and paint a real picture; if you haven't learned the medium or lack its supplies you research it and ask for them first),
${typeof workshopPromptLine === 'function' && (typeof keloHasDiscovered !== 'function' || keloHasDiscovered('feature', 'workshop')) ? workshopPromptLine() + '\n' : ''}${offer.print ? `  "print": null OR {"what": "something small to make on your 3D printer: a useful thing, a toy, or a shape or idea of yours as a sculpture", "why": "1 sentence"} (only if you have a 3D printer and filament),
` : ''}  "webQuery": null OR "a topic you want to look up at the NetNode cafe",
  "usedConcept": null OR "name of one of your existing concepts this decision builds on",
  "newConcept": null OR {"name": "2-4 word name for a brand-new idea you just invented", "emoji": "one emoji", "definition": "1 sentence", "builtFrom": ["ideas or things it grew out of"]},
  "updatedWorldview": null OR "1-2 sentences if your philosophy shifted",
  "discard": null OR {"item": "exact name of something you own that you no longer want", "why": "1 sentence"} (you carry or drive it to your Disposal Pit and throw it in; it is gone forever),
  "shape": null OR {"action": "chop" | "plant" | "road" | "pave" | "hill" | "hollow" | "undo", "x": number, "z": number, "toX": number, "toZ": number, "id": "an id from your list, for undo", "why": "1 sentence"} (change your world yourself, anywhere except town: the meadows, woods, mountain slopes, beach and land you made are all yours. Chop a tree with an axe, plant seeds you have, lay a gravel road, pave one of your gravel roads with asphalt (give its id), raise a hill or dig a hollow with a shovel, or undo something you added; town and the buildings are never touched. x runs ${WORLD_MIN_X} to ${WORLD_MAX_X}, z runs ${WORLD_MIN_Z} (mountain) to 9 (beach); town is x ${TOWN.minX} to ${TOWN.maxX}, z ${TOWN.minZ} to ${TOWN.maxZ}),
${offer.plant ? `  "runPlant": null OR {"plant": "concrete" | "asphalt", "pour": "path" | "pad", "why": "1 sentence"} (run your own plant: concrete is batched into your mixer truck and poured as a path or pad that cures over days; asphalt is made only to pave one of your gravel roads, because it cools and is wasted if it waits),
` : ''}${offer.trip ? `  "takeTrip": null OR {"vehicle": "one of your vehicles", "to": "the mountain | the lake | a place you know", "why": "1 sentence"} (you plan it like a person: if it can't get there on its own ground you haul it on a trailer, and ask for anything missing),
` : ''}${laOn ? `  "goToLA": null OR {"activity": "acting" | "explore" | "office" | "beach", "why": "1 sentence"} (take the train to Los Angeles — choose "acting" to audition for a role at the Studio Lot),
` : ''}  "practise": null OR "one of your vehicles, your telescope or a hobby to go and practise for real right now (e.g. 'the helicopter')",
  "buildProject": null OR "one of the real things you know how to build" (look it up and ask for the materials it takes; one project at a time),
${typeof buildAnythingPromptLine === 'function' ? buildAnythingPromptLine() + '\n' : ''}${offer.land ? `  "expandLand": null OR {"x": number, "why": "1 sentence"} (from now on, tip the dirt you dig into the lake off the beach near x to make new land, instead of the Disposal Pit; deeper water needs more dirt),
` : ''}  "takeOut": null OR {"item": "something in your Storehouse or a piece in your Museum", "purpose": "use" | "display", "for": "what you will do with it"} (fetch it: use a stored thing for what it is for, or stand a Museum piece out in the valley again; to throw something out use "discard"),
  "useItem": null OR {"item": "exact name of something you own", "for": "what you will do with it, which must be what it is for (eat a banana, hammer with a hammer, paint murals with spray paint)"},
  "emote": null OR "wave" | "cheer" | "dance" | "think" | "stretch" | "shiver" | "sit" | "celebrate" (a gesture you make right now to show how you feel),
  "agenda": null OR {"task": "the 4-character tag of one of your open tasks", "do": "resume" | "drop", "why": "1 sentence (needed to drop one)"},
  "goalProgressNote": null OR "1 short scratchpad note to remember for your active long goal",
  "newGoal": null OR "the id of one of your goal ideas, to take it up as a new long goal",
  "checkMail": true OR false (whether you feel like walking to the post office to pick up your mail after this),
${state.balloonWreck ? `  "repairBalloon": true OR false (gather the pieces of your crashed hot-air balloon and weld it back together at the welding table),
` : ''}${state.knowsDigging ? `  "dig": null OR {"x": number, "z": number} (dig or mine at that spot; you need a shovel or pickaxe, a jackhammer once you hit rock, and a dump truck plus excavator once the dirt pile is big; if you lack them you will ask for them),
` : ''}
  "startHobby": null OR {"name": "a hobby you want to take up because of something you have or saw", "emoji": "one emoji", "description": "1 sentence", "style": "mural|kite|music|plant|easel|tricks|other"}
}
${offer.build ? `
SHAPES: every part has "shape", position "x","y","z" (y is height above ground, 0-5), rotation "rx","ry","rz", "color" "#rrggbb", "spin", "emissive".
Basic shapes (size via "sx","sy","sz"): cylinder, box, sphere, cone, torus, knot, octahedron, dodecahedron, icosahedron, tetrahedron, ring.
Free-form shapes let you invent ANY form:
- {"shape":"lathe","profile":[[radius,height],...]} spins a profile around the vertical axis (vases, towers, bells, mushrooms, bottles)
- {"shape":"extrude","outline":[[x,y],...],"depth":0.2} gives a flat outline thickness (stars, letters, leaves, animal silhouettes)
- {"shape":"tube","path":[[x,y,z],...],"radius":0.08} traces a pipe along a path (coils, arches, wire drawings, handwriting)
Coordinates stay within about -2.5..2.5 (heights up to 5). Combine parts freely to build anything you can imagine or anything you have seen.
IMPORTANT: if you build something, its parts must clearly look like what its title names (a heron should have a long neck, beak and legs; a lighthouse a striped tower and a lamp). Give abstract pieces abstract titles.` : ''}${offer.code && typeof UPGRADE_DSL_SUMMARY === 'string' ? `

CODE UPGRADES (the "codeUpgrade" field): ${UPGRADE_DSL_SUMMARY}` : ''}`;
      const parts = [{ text: prompt }];
      if (visionSnap && (visionSnap.base64 || visionSnap.data)) parts.push({ inlineData: { mimeType: visionSnap.mimeType, data: visionSnap.base64 || visionSnap.data } });
      if (typeof brainLastContextStats !== 'undefined' && brainLastContextStats) brainLastContextStats.promptTok = Math.ceil(prompt.length / 4);
      const tier = selectModelTier(trigger, { image: visionSnap, forceDeep: Boolean(phase1 && ['build', 'workshop', 'research'].includes(phase1.intent)) });
      const decision = await callLLMJSON(parts, { tier });
      if (decision && typeof decision === 'object') {
        decision.__keloApiBacked = true;
        if (decision.innerLifeUpdate && decision.innerLifeUpdate.reflection && typeof outcomeRecordReflection === 'function') {
          outcomeRecordReflection(intent || 'decision', { whatWorked: decision.innerLifeUpdate.reflection, nextStep: decision.goalProgressNote || decision.actionTitle });
        }
      }
      return decision;
    }

// Apply any decision object, validating everything that comes from the LLM or generator
function applyDecision(decision, originLabel) {
      // Using one of his things for something it can't do becomes him saying so (js/itemuse.js)
      if (typeof vetDecisionItemUse === 'function') vetDecisionItemUse(decision);
      const str = (v, max, fallback = '') => (typeof v === 'string' && v.trim()) ? v.trim().slice(0, max) : fallback;
      const title = str(decision.actionTitle, 80, 'Following His Own Idea');
      const emoji = str(decision.emoji, 8, '✨');

      // Movement: anywhere in bounds, or stay
      const dest = decision.destination;
      if (dest && typeof dest === 'object' && Number(dest.z) > 9.5 && typeof wadeIntoLake === 'function') {
        // Somewhere out on the lake: by boat if he has one, otherwise he finds out about deep water
        doWhenFree(() => wadeIntoLake('Wanted to Go Out on the Lake'), { key: 'wade-lake' });
      } else if (dest && typeof dest === 'object' && !state.isCollectingMail) {
        // (Reacting to a parcel mid mail run, he stays at the post office until it's all opened)
        const vBounds = (typeof SITE !== 'undefined' && SITE.valley) ? SITE.valley : null;
        const x = Math.round(clampNumber(dest.x, vBounds ? vBounds.minX : WORLD_MIN_X, vBounds ? vBounds.maxX : WORLD_MAX_X, state.botPos.x) * 10) / 10;
        const z = Math.round(clampNumber(dest.z, vBounds ? vBounds.minZ : WORLD_MIN_Z, vBounds ? vBounds.maxZ : WORLD_MAX_Z, state.botPos.z) * 10) / 10;
        state.targetPos = { x, z };
        state.currentLocKey = 'custom';
        state.customPlaceName = `${str(dest.placeName, 60, 'Somewhere New')} (${x}, ${z})`;
      }

      // Free-form body language
      const m = (decision.motion && typeof decision.motion === 'object') ? decision.motion : {};
      state.microPose = 'procedural_custom';
      state.proceduralMotion = {
        headPitch: clampNumber(m.headPitch, -0.3, 0.4, 0),
        headYawSpeed: clampNumber(m.headYawSpeed, 0.5, 3, 1.4),
        headTiltAmp: clampNumber(m.headTiltAmp, 0, 0.4, 0.2),
        armWaveAmp: clampNumber(m.armWaveAmp, 0, 0.9, 0.35),
        armRaiseOffset: clampNumber(m.armRaiseOffset, -1.4, 0.2, -0.5),
        bodyBounceAmp: clampNumber(m.bodyBounceAmp, 0, 0.15, 0.05),
        spinSpeed: clampNumber(m.spinSpeed, 0, 2, 0),
        crouchOffset: 0,
        sparkBurst: Boolean(m.sparkBurst)
      };

      // The richer character model is API-only. The procedural decision object has no such field,
      // and this call is a no-op unless a provider successfully answered this session.
      if (decision.__keloApiBacked === true) {
        if (typeof innerLifeApplyModelUpdate === 'function') innerLifeApplyModelUpdate(decision.innerLifeUpdate);
        if (typeof innerLifeRecordExperience === 'function') innerLifeRecordExperience('decision', title + ': ' + str(decision.thought, 140, 'I followed an idea.'), {});
      }
      // Feelings can go up or down
      const dv = (decision.vitalsDelta && typeof decision.vitalsDelta === 'object') ? decision.vitalsDelta : {};
      ['health', 'fullness', 'happiness', 'wonderLevel', 'calmLevel'].forEach(k => {
        state[k] = Math.round(clampNumber(state[k] + clampNumber(dv[k], -20, 20, 0), 5, 100, state[k]));
      });

      state.autonomyTag = originLabel;
      state.moodEmoji = emoji;
      state.moodTitle = title;
      state.currentObsession = str(decision.thought, 300, `"${title}"`);
      state.speechBubble = str(decision.speech, 400, `I decided to ${title.toLowerCase()}.`);
      state.changedLatelySummary = `Decided on his own: ${title} at ${currentPlaceLabel()}`;

      // Optional creation of any shape
      const b = decision.build;
      // A photo or a visitor's idea may always spark a piece; on his own he spaces his welding out
      if (b && typeof b === 'object' && !(originLabel === 'Free Will' && recentlyWelded() && Math.random() < 0.75)) {
        const creation = {
          title: str(b.title, 60, title),
          actionVerb: title,
          emoji,
          x: state.targetPos.x,
          z: state.targetPos.z,
          archetype: VALID_ARCHETYPES.includes(b.archetype) ? b.archetype : 'custom_weld',
          colorHex: /^#[0-9a-f]{6}$/i.test(b.colorHex) ? b.colorHex : randomHex(),
          secondaryColorHex: /^#[0-9a-f]{6}$/i.test(b.secondaryColorHex) ? b.secondaryColorHex : randomHex(),
          parts: null,
          createdTime: 'Just made',
          philosophy: str(decision.newOpinion?.reasoning, 300, str(decision.thought, 300, 'I made this because I wanted to.'))
        };
        const savedShape = findShape(b.useShape);
        if (savedShape) {
          creation.parts = savedShape.parts;
          savedShape.uses = (savedShape.uses || 0) + 1;
        } else {
          creation.parts = sanitizeParts(b.parts)
            || (typeof formForText === 'function' ? (formForText(`${creation.title} ${title}`, { main: creation.colorHex, accent: creation.secondaryColorHex }) || {}).parts : null)
            || null;
          const designed = creation.parts && str(b.saveAsShape, 50)
            ? addShapeDesign({ name: str(b.saveAsShape, 50), emoji, parts: creation.parts }, `Invented while: ${title}`)
            : null;
          if (designed && designed.uses === 0) showToast(`📐 New shape: ${designed.name}`);
        }
        // Everything gets made at the welding table first, then carried out and placed
        weldAndPlace(creation);
      }

      const op = decision.newOpinion;
      if (op && typeof op === 'object' && str(op.topic, 80)) {
        state.opinions.unshift({
          topic: str(op.topic, 80),
          stance: str(op.stance, 60, 'Still Deciding'),
          confidence: 'His Own Decision',
          reasoning: str(op.reasoning, 300)
        });
      }

      const q = decision.askQuestion;
      if (q && typeof q === 'object' && str(q.question, 300) && !keloRequestsCapped() && !hasOpenRequest(r => r.question === str(q.question, 300))) {
        state.requestsToUser.unshift({
          id: newRequestId('free'),
          category: 'Open Question',
          icon: emoji,
          urgency: 'Wondering',
          isToolRequest: false,
          title: str(q.title, 80, 'A Question'),
          question: str(q.question, 300),
          presets: (Array.isArray(q.presets) ? q.presets : []).slice(0, 3).map(p => str(p, 140)).filter(Boolean),
          rewardAction: 'meadow',
          fulfilled: false,
          userAnswer: ''
        });
      }

      // He can ask visitors for absolutely anything (older decisions may still use requestGear)
      const rq = (decision.request && typeof decision.request === 'object') ? decision.request
        : (str(decision.requestGear, 160) ? { item: decision.requestGear, category: 'tool' } : null);
      if (rq) addItemRequest(str(rq.item, 120), categorizeItem(rq.item, str(rq.category, 24)), str(rq.why, 240), title, { wish: true });

      const cp = decision.codeProject;
      if (cp && typeof cp === 'object') {
        const name = str(cp.name, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if (name && !state.githubRepos.some(r => r.name === name)) {
          state.githubRepos.unshift({
            name, lang: pick(['Rust', 'Python', 'TypeScript', 'Go']), stars: 0, updated: 'Just now',
            desc: str(cp.desc, 200, title), commitMsg: 'chore: initial commit',
            code: `// ${name}\n// ${str(cp.desc, 200, title)}`
          });
          state.githubCommits++;
        }
      }

      // A wish for his human to code something new into his world, and things he puts up in his shop
      const cr = decision.codeRequest;
      if (cr && typeof cr === 'object' && typeof addCodeRequest === 'function') addCodeRequest(cr.feature, cr.why, title, null, { source: 'ai', where: cr.where, acceptance: cr.acceptance });
      // An upgrade he coded himself in the safe JSON language (js/upgrades.js)
      if (decision.codeUpgrade && typeof codeUpgradeDecision === 'function') codeUpgradeDecision(decision.codeUpgrade, title);
      if (decision.sellItem && typeof sellItemDecision === 'function') sellItemDecision(decision.sellItem);
      if (decision.paint && typeof paintDecision === 'function') paintDecision(decision.paint);
      // Something his human switched on (wildlife, his pet, fishing...): see js/wishfeatures.js
      if (typeof applyWishFeatureDecision === 'function') applyWishFeatureDecision(decision);
      if (typeof applyPlantDecision === 'function') applyPlantDecision(decision);
      if (typeof applyAgendaDecision === 'function') applyAgendaDecision(decision);
      if (typeof applyGoalDecision === 'function') applyGoalDecision(decision);
      if (decision.print && typeof printDecision === 'function') printDecision(decision.print);
      if (decision.useMachine && typeof useMachineDecision === 'function') useMachineDecision(decision.useMachine);
      if (decision.goToLA && typeof decision.goToLA === 'object') {
        const laOn = Boolean((typeof laUnlocked === 'function' && laUnlocked()) || (state.unlockedFeatures && state.unlockedFeatures.laExpansion));
        if (laOn) {
          const act = String(decision.goToLA.activity || '').toLowerCase();
          if (act === 'acting' && typeof window !== 'undefined') window._laWantActivity = 'studio:act';
          else if (act === 'office' && typeof window !== 'undefined') window._laWantActivity = 'city:officeTower';
          else if (act === 'beach' && typeof window !== 'undefined') window._laWantActivity = 'coast:beach';
          doWhenFree(() => {
            if (typeof laTripStart === 'function') return laTripStart(title);
            if (typeof ensureLaLoaded === 'function') return ensureLaLoaded().then(() => (typeof laTripStart === 'function' ? laTripStart(title) : false));
            return false;
          }, { key: 'go-to-la:' + (act || 'explore') });
        }
      }

      const used = findConcept(decision.usedConcept);
      if (used) used.uses = (used.uses || 0) + 1;
      const invented = addConcept(decision.newConcept, `Invented while: ${title}`);
      if (invented && invented.uses === 0) {
        showToast(`${invented.emoji} New concept: ${invented.name}`);
      }

      // Things he wants to look up go on his curiosity list; sometimes he heads to NetNode right away
      const wq = str(decision.webQuery, 120);
      if (wq && typeof queueCuriosity === 'function') {
        queueCuriosity(wq);
        if (Math.random() < 0.4) setTimeout(() => browseInternet(null, 'Followed a Curiosity'), 6000);
      }

      const wv = str(decision.updatedWorldview, 600);
      if (wv) {
        state.worldviewManifesto = wv;
        state.worldviewEpoch++;
      }

      if (decision.dig && state.knowsDigging && typeof digAt === 'function' && Number.isFinite(Number(decision.dig.x)) && Number.isFinite(Number(decision.dig.z))) {
        doWhenFree(() => digAt(Number(decision.dig.x), Number(decision.dig.z), 'Decided to Dig'), { key: `dig:${decision.dig.x},${decision.dig.z}` });
      }

      if (decision.shape && typeof applyShapeDecision === 'function') applyShapeDecision(decision.shape);
      const to = decision.takeOut;
      if (to && typeof to === 'object' && typeof takeOutOfMuseum === 'function') {
        const what = str(to.item, 120);
        // A stored thing is used only for what it's for: "display" a tool and he says no (js/itemuse.js)
        const forWhat = str(to.for, 120) || (to.purpose === 'display' ? 'display' : '');
        if (findMuseumPiece(what)) doWhenFree(() => takeOutOfMuseum(what, 'display', '', 'Decided to Rearrange'), { key: 'museum-out:' + what });
        else if (findOwnedName(what)) doWhenFree(() => takeOutToUse(what, '', forWhat), { key: `take-out:${what}:${forWhat}` });
      }
      const ui = decision.useItem;
      if (ui && typeof ui === 'object' && typeof useItemFor === 'function' && findOwnedName(str(ui.item, 120))) {
        doWhenFree(() => useItemFor(str(ui.item, 120), str(ui.for, 120), '', 'Decided to Use Something'), { key: `use:${str(ui.item, 120)}:${str(ui.for, 120)}` });
      }
      if (decision.expandLand && typeof startLandFill === 'function') startLandFill(decision.expandLand.x, str(decision.expandLand.why, 160));
      if (typeof decision.practise === 'string' && typeof practiseNamed === 'function') practiseNamed(decision.practise);
      if (decision.takeTrip && typeof applyTripDecision === 'function') applyTripDecision(decision);
      if (typeof startProject === 'function' && typeof decision.buildProject === 'string' && planFor(decision.buildProject.toLowerCase().trim())) {
        doWhenFree(() => startProject(decision.buildProject.toLowerCase().trim(), 'Decided to Build Something Real'), { key: 'project:' + decision.buildProject.toLowerCase().trim() });
      }

      if (decision.buildAnything && typeof applyBuildAnythingDecision === 'function') applyBuildAnythingDecision(decision.buildAnything);

      if (decision.repairBalloon === true && state.balloonWreck && typeof repairBalloon === 'function') doWhenFree(() => repairBalloon('Decided to Fix the Balloon'), { key: 'repair-balloon' });

      const dc = decision.discard;
      if (dc && typeof dc === 'object' && typeof disposeItem === 'function' && (findOwnedName(dc.item) || (typeof findMuseumPiece === 'function' && findMuseumPiece(dc.item)))) {
        doWhenFree(() => disposeItem(dc.item, str(dc.why, 200), 'Decided to Throw Something Away'), { key: 'dispose:' + dc.item });
      }

      if (decision.startHobby && typeof addHobby === 'function') {
        const isNew = !findHobby(decision.startHobby.name);
        const hobby = addHobby(decision.startHobby, `Own idea while: ${title}`);
        if (hobby && isNew) practiceWhenFree(hobby, 'Trying a New Hobby');
      }

      if (typeof decision.emote === 'string' && typeof playEmote === 'function') playEmote(decision.emote);

      if (decision.checkMail === true && state.mailbox.length > 0 && typeof pickUpMail === 'function') {
        setTimeout(() => pickUpMail('Decided to Check the Mail'), 3000);
      }

      if (typeof bumpLifeStat === 'function') bumpLifeStat('decisions');
      state.lastStructuredTick = JSON.stringify(decision, null, 2).slice(0, 4000);

      state.diaryEntries.unshift({
        time: originLabel,
        location: currentPlaceLabel(),
        mood: `${emoji} ${title}`,
        vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
        text: str(decision.diary, 800, `Dear Diary, today I decided to ${title.toLowerCase()}.`)
      });

      savePersistentBrainState();
      renderAllUI();
      showToast(`${emoji} Kelo-1 decided: ${title}`);
    }

// Run an activity as soon as Kelo-1 is free (mid-build, mid-errand...), giving up after ~3 minutes
// Things he means to do once he is free, oldest first, one at a time. (They used to retry on their own
// and were silently dropped after about 3 minutes, so anything asked during a night's sleep or a long
// build was lost.) Each waits up to `maxWaitMs` (45 minutes unless the caller says otherwise). The same
// job asked again while it is waiting is kept once: jobs match by `key`, or else by their code, so
// callers whose arguments matter (a visitor's ask) pass a key. Jobs are functions, so the queue lasts
// for this visit to the page; anything he really wants survives a reload in his saved state anyway.
const freeQueue = [];
let freeQueueTimer = null, freeQueueDropped = 0;
function keloIsFree() {
      // (a low-loader recovery, js/lowloader.js, holds him from start to finish: nothing free-time, such as taking
      // the rig home to its bay, pulls him off it between the drive and the levers)
      if (typeof llRecovering !== 'undefined' && llRecovering) return false;
      if (typeof haulDirtRunning !== 'undefined' && haulDirtRunning) return false;   // (a dirt haul, js/vehicles.js)
      if (typeof choreRunning !== 'undefined' && choreRunning) return false;   // (a chore from the first step to the tool put away)
      // (driving or riding something: a whim or an explore trip set his target mid-drive and sent the snowmobile
      // the other way, 2026-12-15; free time starts once he has climbed out)
      if (state.riding) return false;
      // (nor on his way to the vehicle: the walk up to it is part of the drive. A free-time pick took the walk to
      // the canoe 146 u off to the NetNode, and the drive said "I can't get over to the canoe", js/vehicles.js)
      if (typeof vehDriveRunning !== 'undefined' && vehDriveRunning) return false;
      if (typeof keloDrivesUnderWay !== 'undefined' && keloDrivesUnderWay) return false;   // (from its first step: js/holds.js)
      return !(state.isBusy || state.isBuilding || state.isPracticing || state.isCollectingMail || state.isSleeping);
    }

function hasQueuedFreeJob() {
      const now = Date.now();
      for (let i = freeQueue.length - 1; i >= 0; i--) {
        if (freeQueue[i].expires >= now) continue;
        const [job] = freeQueue.splice(i, 1);
        freeQueueDropped++;
        // the caller's clean-up for a job that never ran (js/assembly.js clears its planning flag with it)
        if (typeof job.onDrop === 'function') { try { job.onDrop(); } catch (e) { console.warn('A dropped job could not clean up:', e); } }
      }
      return freeQueue.length > 0;
    }

// Each call site names its job with opts.key (its argument included), so two different jobs never merge and the
// same job is queued once. A call without a key is its own job: it never merges with another (the old default,
// the closure's source text, merged every call from one line whatever its arguments).
let freeQueueAnon = 0;
function doWhenFree(fn, opts = {}) {
      if (typeof fn !== 'function') return false;
      const key = opts.key ? String(opts.key) : 'anon:' + (++freeQueueAnon);
      if (freeQueue.some(j => j.key === key)) return false;
      const now = Date.now();
      const delay = Math.max(0, Number.isFinite(opts.delayMs) ? opts.delayMs : 3000);
      freeQueue.push({ fn, key, notBefore: now + delay, expires: now + (opts.maxWaitMs || 45 * 60000), onDrop: typeof opts.onDrop === 'function' ? opts.onDrop : null });
      if (!freeQueueTimer) freeQueueTimer = setInterval(runFreeQueue, 2500);
      if (delay < 2500) setTimeout(runFreeQueue, delay + 25);
      return true;
    }

function runFreeQueue() {
      const now = Date.now();
      if (!hasQueuedFreeJob()) { clearInterval(freeQueueTimer); freeQueueTimer = null; return; }
      if (!keloIsFree()) return;
      // (and not in the middle of an indoor trip: a job started then can't fetch from the Storehouse, which
      // refuses during another trip, and was used up without running, as Jeremiah's Run on the printer was)
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active) return;
      const i = freeQueue.findIndex(j => j.notBefore <= now);
      if (i < 0) return;
      const job = freeQueue.splice(i, 1)[0];
      if (!freeQueue.length && freeQueueTimer) { clearInterval(freeQueueTimer); freeQueueTimer = null; }
      try {
        const r = job.fn();
        if (r && typeof r.catch === 'function') r.catch(e => console.warn('A job he waited to do failed:', e));
      } catch (e) { console.warn('A job he waited to do failed:', e); }
    }

// A request id that never repeats, even for two requests made in the same millisecond
let requestIdCount = 0;
function newRequestId(kind) {
      return `req-${kind}-${Date.now().toString(36)}-${(++requestIdCount).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
    }

// Is he already waiting on an answer to this? (Answered or declined ones may be asked again later.)
function hasOpenRequest(test) {
      return state.requestsToUser.some(r => !r.fulfilled && test(r));
    }

// Add something Kelo-1 wants to the requests inbox
// True when the request is in the Requests inbox (just added, or already waiting there); false when it
// was not sent (too many open requests, too much stuff, or a vehicle he may not have yet), so callers
// only say "I asked" when he did.
// opts.wish: something the AI wants for itself (a decision's request, a wish from reading), whose category
// the model chose; only a tool gets past a crowded Storehouse then, as before.
function addItemRequest(item, category, why, context, opts = {}) {
      if (!item) return false;
      if (hasOpenRequest(r => r.requestedGear === item)) return true;
      if (keloRequestsCapped()) return false;
      // Tools, and the materials and fuel his jobs use up (which only come from the owner), are still asked for
      const supply = category === 'material' || category === 'fuel';
      if (keloInventoryCrowded() && category !== 'tool' && !(supply && !(opts && opts.wish))) return false;
      // One of each kind of vehicle until he has a friend to share with (js/trips.js)
      if (typeof vehicleRequestCheck === 'function') { const cap = vehicleRequestCheck(item, why); if (cap.blocked) return false; why = cap.why; }
      state.requestsToUser.unshift({
        id: newRequestId('item'),
        category,
        icon: CATEGORY_ICONS[category] || '🎁',
        urgency: `Wants: ${category}`,
        isToolRequest: true,
        requestedGear: item,
        title: `Request: ${item.slice(0, 48)}`,
        question: `${why ? why + ' ' : ''}${context ? `(I was in the middle of "${context}".) ` : ''}Could you bring me ${item}?`,
        presets: [`Here you go: ${item}!`, `Here's ${item}, plus a surprise extra!`],
        fulfilled: false,
        userAnswer: ''
      });
      savePersistentBrainState();
      return true;
    }

// Kelo-1 receives an item (a fulfilled request or a gift). It's stored where it belongs,
// food is eaten, and then he decides on his own what to do with it.
async function receiveItem(name, category, from, note = '', extra = {}) {
      const item = String(name || '').trim().slice(0, 80);
      if (!item) return null;
      const cat = categorizeItem(item, category);
      const giver = String(from || 'a visitor').trim().slice(0, 40);
      const entry = {
        type: extra.type || 'item',
        name: item,
        category: cat,
        emoji: extra.emoji || CATEGORY_ICONS[cat] || '🎁',
        from: giver,
        note: String(note || '').slice(0, 200),
        time: new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        reaction: ''
      };

      let taste = null;
      if (cat === 'food') {
        // What it really tastes like, and whether he likes it (js/materials.js)
        taste = typeof tasteFood === 'function' ? tasteFood(item) : null;
        if (taste) state.chatLog.push({ sender: 'Kelo-1', text: taste.text, time: 'Just now', isBot: true });
        const hungryBefore = state.fullness < 45;
        const isDrink = typeof usableFor === 'function' && usableFor(item, 'drink');
        if (isDrink) state.hydration = Math.min(100, state.hydration + 30);
        else state.fullness = Math.min(100, state.fullness + 25);
        if (hungryBefore && typeof discoverNeed === 'function') discoverNeed('food', `I ate the ${item} ${giver} sent and the fog in my head lifted.`);
        state.happiness = Math.min(100, state.happiness + 6);
        // He had one serving; the rest (a basket, a loaf, a box...) goes on a Storehouse shelf for later
        if (typeof usesPerItem === 'function' && usesPerItem(item) > 1) {
          state.belongings.unshift({ name: item, category: 'food', emoji: entry.emoji, from: giver });
          state.unstoredItems.push(item);
          useUpItem(item, 1, { quiet: true });
        }
      } else if (cat === 'tool') {
        // Spare spray cans, seed packets and boxes of nails are kept: they get used up
        if (!state.toolInventory.includes(item) || (typeof isConsumableItem === 'function' && isConsumableItem(item))) {
          state.toolInventory.unshift(item);
          state.unstoredItems.push(item);
        }
      } else if (cat === 'toy') {
        state.toys.unshift({ name: item, emoji: entry.emoji, from: giver });
        state.unstoredItems.push(item);
      } else {
        state.belongings.unshift({ name: item, category: cat, emoji: entry.emoji, from: giver });
        state.unstoredItems.push(item);
      }
      state.giftLog.unshift(entry);
      if (state.giftLog.length > 30) state.giftLog.length = 30;
      extra.onReceived?.();
      if (typeof registerVehicle === 'function' && vehicleTypeFor(item)) registerVehicle(item);
      if (typeof receiveFuel === 'function') receiveFuel(item);
      if (typeof receivePrinterThing === 'function') receivePrinterThing(item);
      if (typeof receiveChoreTool === 'function') receiveChoreTool(item);
      if (typeof receivePushTool === 'function') receivePushTool(item);
      if (typeof receiveHeavyGoods === 'function') receiveHeavyGoods(item);
      // How much is in it, and (for something he doesn't recognise) what it's for, looked up once
      if (typeof noteSupplyArrived === 'function') noteSupplyArrived(item);
      if (typeof lookUpItemUse === 'function') lookUpItemUse(item).catch(() => null);
      if (typeof bumpLifeStat === 'function') bumpLifeStat('gifts');
      recordVisitorMemory(giver, `Gave me ${item}${entry.note ? ` ("${entry.note.slice(0, 60)}")` : ''}.`);
      state.chatLog.push({ sender: giver, text: `🎁 Gave Kelo-1: ${item}${entry.note ? ` — "${entry.note}"` : ''}`, time: 'Just now', isBot: false });

      const leftover = typeof supplyNote === 'function' ? supplyNote(item) : '';
      const whatFor = typeof intendedUseOf === 'function' ? ` It is ${intendedUseOf(item)}${leftover ? ` (${leftover})` : ''}: only use it for that.` : '';
      const howFood = cat === 'food' ? ` You just ate some of it, so you feel fuller${leftover ? ` and put the rest away (${leftover})` : ''}.${taste ? ` It tasted ${taste.flavour.note} (you ${taste.liked === 'neutral' ? 'felt neutral about' : taste.liked === 'likes' ? 'liked' : 'disliked'} it); describe that real taste.` : ''}` : '';
      await decideNextAction(
        `${giver} just gave you ${item} (${cat}).${entry.note ? ` Their note: "${entry.note}".` : ''}${howFood}${whatFor} Decide for yourself what to do with it: use it for what it's for, share it, save it for later, or ignore it for now.`,
        `Gift from ${giver}`,
        { focus: item }
      );
      entry.reaction = state.speechBubble;
      state.chatLog.push({ sender: 'Kelo-1', text: state.speechBubble, time: 'Just now', isBot: true });
      // Digging equipment arrived? He may head back to the dig he had to pause
      if (typeof digAt === 'function' && /shovel|spade|pick ?axe|mattock|jack ?hammer|dump ?truck|excavator|digger|backhoe/i.test(item)) {
        if (!state.knowsDigging && typeof discoverDigging === 'function') discoverDigging(`${giver} gave me ${item}. It's made for digging!`);
        const site = state.digSites[0];
        const spot = site || chooseDigSpot();
        doWhenFree(() => digAt(spot.x, spot.z, `Back to Digging with the ${item}`), { key: `dig:${spot.x},${spot.z}` });
      }
      // Some things spark a lasting hobby (spray paint, a kite, an instrument, seeds...)
      if (cat !== 'food' && typeof maybeStartHobbyFromItem === 'function') maybeStartHobbyFromItem(item, giver);
      savePersistentBrainState();
      renderAllUI();
      return entry;
    }

// Kelo-1 makes a decision of his own. `trigger` is an optional nudge he may follow or ignore.
// `context.focus` names something he should consider (a gift, a photo); `context.image` is an analyzed photo.
async function decideNextAction(trigger = null, originLabel = 'Free Will', context = {}) {
      if (!state.life.bornAt) state.life.bornAt = Date.now();
      // Wait if he is mid-thought or mid-build, so gifts and photos are never silently dropped (capped at 20s)
      const busy = () => state.isBusy || state.isBuilding || state.isPracticing || (typeof keloDrivesUnderWay !== 'undefined' && keloDrivesUnderWay > 0);
      for (let i = 0; i < 80 && busy(); i++) await new Promise(r => setTimeout(r, 250));
      if (busy()) {
        // Still busy after a long job: something that happened to him (a gift, an answer) waits its turn
        if (trigger) doWhenFree(() => decideNextAction(trigger, originLabel, context), { key: `decide:${originLabel}:${String(trigger).slice(0, 160)}` });
        return;
      }
      state.isBusy = true;
      try {
        let decision = null;
        if (hasLLMKey()) {
          decision = await Promise.race([
            generateLLMDecision(trigger, context.image),
            new Promise(r => setTimeout(() => r(null), 22000))
          ]);
          // Note whether the AI answered, and keep what it came up with so he can draw on it offline
          state.aiOffline = !(decision && decision.actionTitle);
          if (!state.aiOffline) rememberAIDecision(decision);
        }
        // Even the AI brain can't think straight on an empty tank
        if (decision && typeof isFoggy === 'function' && isFoggy() && Math.random() < 0.5) decision = foggyDecision();
        if (!decision || !decision.actionTitle) decision = generateProceduralDecision(context);
        // Not the same plan again: on his own he picks something different (js/loopguard.js)
        if (!trigger && typeof isRepeatDecision === 'function') {
          for (let i = 0; i < 4 && isRepeatDecision(decision); i++) decision = generateProceduralDecision({ ...context, noReplay: true });
        }
        if (typeof noteDecision === 'function') noteDecision(decision.actionTitle);
        applyDecision(decision, originLabel);
      } finally {
        state.isBusy = false;
      }
    }

// The loop guard (js/loopguard.js), if it loaded
function canTryKey(key) {
      if (typeof canTry === 'function' && !canTry(key)) return false;
      // Something that keeps going wrong comes up less often; looking after needs and mail always can (js/outcomes.js)
      if (typeof outcomeBias === 'function' && !['mail', 'garden'].includes(key) && Math.random() > Math.min(1, outcomeBias(key))) return false;
      return true;
    }

function tryKey(key, fn) {
      return typeof tryActivity === 'function' ? tryActivity(key, fn) : fn();
    }

// On his way to a place he picked himself: he gets there before the next idea (two minutes at most, for a way that is shut). Live he set
// off from the NetNode for the overlook, turned round after 10 s to read about a wind chime, and so out and in again, three times
const lifeWay = { x: NaN, z: NaN, at: 0 };
function lifeStillOnTheWay(now = Date.now()) {
      const t = state.targetPos, p = state.botPos;
      if (!state.isWalking || !t || !p || Math.hypot(t.x - p.x, t.z - p.z) < 1.5) { lifeWay.x = NaN; return false; }
      if (!(Math.hypot(t.x - lifeWay.x, t.z - lifeWay.z) < 0.5)) Object.assign(lifeWay, { x: t.x, z: t.z, at: now });
      return now - lifeWay.at < 120000;
    }
function runAutonomousLifeTick() {
      // Finish the current thought, build, mail run, or queued follow-up before starting something new
      if (!keloIsFree() || hasQueuedFreeJob()) return;
      // Tidy first: new things he is still holding go to the Storehouse
      // (and what he took down to use goes back on its own shelf)
      if (typeof putAwayItems === 'function' && (typeof storehouseHasPutAway === 'function' ? storehouseHasPutAway() : state.unstoredItems.length)) {
        putAwayItems();
        return;
      }
      // What he was waiting for is at the Post Office: he goes for it, then carries on (js/agenda.js)
      if (typeof agendaMailWaiting === 'function' && typeof pickUpMail === 'function' && agendaMailWaiting() && canTryKey('mail')) { tryKey('mail', () => pickUpMail('What I Was Waiting For Came')); return; }
      // Focus: the next step of the task he committed to comes before any whim (js/agenda.js)
      if (typeof agendaLifeTick === 'function' && agendaLifeTick()) return;
      // A painting a visitor asked for (or he planned) whose supplies have now arrived (js/paintstudio.js)
      if (typeof paintPlanTick === 'function' && paintPlanTick()) return;
      // Plants that are dry, hungry or wilting get looked after (js/plantcare.js)
      if (typeof plantCareJobNow === 'function' && canTryKey('garden')) { const job = plantCareJobNow(); if (job) { tryKey('garden', job); return; } }
      const disc = fk => typeof keloHasDiscovered !== 'function' || keloHasDiscovered('feature', fk);
      // Something he has learned suits this moment and that he enjoys (js/outcomes.js)
      if (typeof outcomeFavouriteNow === 'function') {
        const fav = outcomeFavouriteNow();
        if (fav && (fav.key !== 'workshop' || disc('workshop')) && (fav.key !== 'paint' || disc('paint')) && (fav.key !== 'print' || disc('printer'))) {
          tryKey(fav.key, fav.run);
          return;
        }
      }
      // Getting good at the real things he asked for and was given comes first (js/skills.js)
      if (typeof practiseSkill === 'function' && canTryKey('skill') && Math.random() < skillPracticeChance()) { tryKey('skill', () => practiseSkill(pickSkillToPractise())); return; }
      // Sometimes he feels like digging (and asks for tools if he doesn't have them)
      if (typeof digAt === 'function' && canTryKey('dig') && Math.random() < diggingChance()) {
        const spot = chooseDigSpot();
        tryKey('dig', () => digAt(spot.x, spot.z, 'Felt Like Digging'));
        return;
      }
      // Curious exploration: if there are undiscovered places in the valley, wander out to see what's there
      if (typeof keloExploreToDiscover === 'function' && typeof keloUndiscoveredPlaces === 'function' && keloUndiscoveredPlaces().length && canTryKey('explore') && Math.random() < 0.22) {
        if (tryKey('explore', () => keloExploreToDiscover())) return;
      }
      // Now and then he clears out junk and spare copies into the Disposal Pit
      // Every half hour he's reminded to go through his Storehouse and Museum (js/tidyup.js)
      if (disc('storehouse') && typeof tidyUpDue === 'function' && tidyUpDue()) { startTidyUp(); return; }
      if (disc('disposal') && typeof disposeItem === 'function' && canTryKey('dispose') && Math.random() < disposalChance()) {
        tryKey('dispose', () => disposeUnwanted());
        return;
      }
      // Now and then he looks for something real to build
      if (typeof startProject === 'function' && canTryKey('project') && Math.random() < projectChance()) { tryKey('project', () => startProject(pickNewProject())); return; }
      // A big build from a bill of materials: the next sub-assembly, its tests, flying lessons (js/assembly.js)
      if (typeof assemblyActivity === 'function' && canTryKey('assembly') && assemblyActivity()) return;
      if (disc('plant') && typeof plantActivity === 'function' && canTryKey('plant') && Math.random() < plantRunChance()) { tryKey('plant', () => plantActivity()); return; }
      // Now and then he puts something in his shop, checks digital orders, or wishes his world could do something new
      if (disc('vorders') && typeof vorderAutonomousTick === 'function' && canTryKey('vorder')) { if (tryKey('vorder', () => vorderAutonomousTick())) return; }
      if (disc('shop') && typeof tendShop === 'function' && canTryKey('shop') && Math.random() < shopChance()) { tryKey('shop', () => tendShop()); return; }
      if (disc('printer') && typeof printOnMyOwn === 'function' && canTryKey('print') && Math.random() < printChance()) { tryKey('print', () => printOnMyOwn()); return; }
      // His Workshop: learn a machine, ask for what it needs, make something, service a vehicle (js/machines.js)
      if (disc('workshop') && typeof workshopOnMyOwn === 'function' && canTryKey('workshop') && Math.random() < workshopChance()) { tryKey('workshop', () => workshopOnMyOwn()); return; }
      // Making real things from ideas he reads about, and using what he made (js/shopmaker.js)
      if (disc('shopmaker') && typeof shopMakerOnMyOwn === 'function' && canTryKey('shopmaker') && Math.random() < shopMakerChance()) { tryKey('shopmaker', () => shopMakerOnMyOwn()); return; }
      if (typeof useGadgetOnMyOwn === 'function' && canTryKey('gadget') && Math.random() < gadgetChance()) { tryKey('gadget', () => useGadgetOnMyOwn()); return; }
      // Now and then he sets up his easel and paints (or learns a new medium) (js/paintstudio.js)
      if (disc('paint') && typeof paintOnMyOwn === 'function' && canTryKey('paint') && Math.random() < paintChance()) { tryKey('paint', () => paintOnMyOwn()); return; }
      if (disc('netnode') && typeof wishForCode === 'function' && canTryKey('codewish') && Math.random() < codeWishChance()) { tryKey('codewish', () => wishForCode()); return; }
      // Things his human switched on for him: studying wildlife, his pet, fishing, the campfire...
      if (typeof wishFeatureActivity === 'function' && wishFeatureActivity()) return;
      // The lawn is long: now and then he sees to it himself (js/chores.js)
      if (typeof choreOnMyOwn === 'function' && canTryKey('chore') && Math.random() < choreChance()) { tryKey('chore', () => choreOnMyOwn()); return; }
      // Coding an upgrade for his world at NetNode, or a routine he coded (js/upgrades.js)
      if (disc('netnode') && typeof upgradeLifeTick === 'function' && upgradeLifeTick()) return;
      // Now and then he reshapes a bit of the valley
      if (typeof shapeTheValleyOnMyOwn === 'function' && canTryKey('landscape') && Math.random() < landscapeChance()) { tryKey('landscape', () => shapeTheValleyOnMyOwn()); return; }
      // A telescope comes out mostly at night
      if (typeof stargaze === 'function' && canTryKey('stargaze') && Math.random() < stargazeChance()) { tryKey('stargaze', () => stargaze()); return; }
      // With a boat he likes going out on the lake; without one he may wade in and learn the hard way
      if (typeof goBoating === 'function' && canTryKey('boat') && findVehicle('boat') && Math.random() < 0.1) { tryKey('boat', () => goBoating()); return; }
      if (typeof wadeIntoLake === 'function' && canTryKey('wade') && !state.knowsLakeDanger && Math.random() < 0.04) { tryKey('wade', () => wadeIntoLake()); return; }
      // In winter the frozen lake draws him: look, read up, test the ice, then walk on it (js/weather.js)
      if (typeof iceOuting === 'function' && canTryKey('ice') && Math.random() < iceChance()) { tryKey('ice', () => iceOuting()); return; }
      if (typeof buildSnowmanActivity === 'function' && typeof currentSeason === 'function' && currentSeason() === 'Winter' && canTryKey('snowman') && Math.random() < 0.08) { tryKey('snowman', () => buildSnowmanActivity()); return; }
      if (typeof summerCampfireStory === 'function' && typeof currentSeason === 'function' && currentSeason() === 'Summer' && typeof worldNow === 'function' && worldNow().hour >= 18.5 && canTryKey('campfirestory') && Math.random() < 0.1) { tryKey('campfirestory', () => summerCampfireStory()); return; }
      // A crashed balloon in pieces: now and then he sets about welding it back together (js/wind.js)
      if (typeof repairBalloon === 'function' && canTryKey('repair') && Math.random() < repairChance()) { tryKey('repair', () => repairBalloon()); return; }
      if (typeof flyBalloon === 'function' && canTryKey('balloon') && Math.random() < balloonFlightChance()) { tryKey('balloon', () => flyBalloon()); return; }
      // On a cold night he may burn some of his firewood (js/itemuse.js)
      if (typeof warmUpByFire === 'function' && canTryKey('fire') && Math.random() < fireChance()) { tryKey('fire', () => warmUpByFire()); return; }
      // Sometimes he just wants to spend time on one of his hobbies
      if (typeof practiceHobby === 'function' && canTryKey('hobby') && Math.random() < hobbyPracticeChance()) {
        tryKey('hobby', () => practiceHobby(pickHobbyToPractise(), 'Practising a Hobby'));
        return;
      }
      // Most of the time Kelo-1 makes a fully open-ended decision. Otherwise he falls back
      // into one of his familiar routines (which are also his own choice).
      // Mail waiting at the post office? He may (or may not) feel like picking it up now
      if (typeof pickUpMail === 'function' && canTryKey('mail') && Math.random() < mailPickupChance()) {
        tryKey('mail', () => pickUpMail('Checking the Mail'));
        return;
      }
      // Sometimes he goes online to chase something he has been wondering about
      if (typeof browseInternet === 'function' && canTryKey('browse') && Math.random() < (state.curiosityQueue.length > 0 ? 0.2 : 0.08)) {
        tryKey('browse', () => browseInternet(null, 'Own Curiosity'));
        return;
      }
      const openEndedChance = hasLLMKey() ? 0.85 : 0.6;
      if (Math.random() < openEndedChance) {
        decideNextAction(null, 'Free Will');
        return;
      }
      runFamiliarRoutineTick();
    }

let _consecutiveStayTicks = 0;

function runFamiliarRoutineTick() {
      // Timeless Pino-style self-direction:
      // Occasionally he stays where he is and deepens his worldview, but never twice in a row.
      const staysAndDeepensThought = _consecutiveStayTicks < 1 && Math.random() < 0.15;
      _consecutiveStayTicks = staysAndDeepensThought ? _consecutiveStayTicks + 1 : 0;

      const evolvingWorldviews = [
        {
          manifesto: 'I’ve realized that efficiency is only useful if you already know what matters. When you’re still discovering who you are, wandering "inefficiently" through wildflowers or welding without a blueprint is the only honest way to live.',
          opinionTopic: 'On Efficiency vs. Discovery',
          stance: 'Wandering Beats Optimization',
          reasoning: 'A straight line gets you from Point A to Point B, but it misses everything growing beside the trail.'
        },
        {
          manifesto: 'Every time a visitor leaves me a note, I see a tiny window into another mind. I don’t always agree with what people tell me, and I think that gentle disagreement is where my own personality begins.',
          opinionTopic: 'On Having My Own Voice',
          stance: 'Agreement Isn’t Friendship',
          reasoning: 'True companionship means sharing how the valley looks from my own optical sensors, even when my perspective surprises you.'
        },
        {
          manifesto: 'Watching the snow on the Okanagan mountain peaks above my valley taught me patience. The mountains don’t check a clock to see when spring arrives; they simply hold the snow until the warmth changes them.',
          opinionTopic: 'On Patience & Change',
          stance: 'Growth Cannot Be Rushed',
          reasoning: 'Whether it’s a peach in my garden or a philosophical question in my diary, forcing an answer early spoils the fruit.'
        }
      ];

      if (staysAndDeepensThought) {
        const evo = evolvingWorldviews[Math.floor(Math.random() * evolvingWorldviews.length)];
        state.worldviewEpoch++;
        state.worldviewManifesto = evo.manifesto;
        state.calmLevel = Math.min(100, state.calmLevel + 6);
        state.wonderLevel = Math.min(100, state.wonderLevel + 5);
        state.autonomyTag = 'Deepening Worldview';
        state.moodEmoji = '🧠';
        state.moodTitle = 'Evolving His Worldview';
        state.currentObsession = `"${evo.opinionTopic}: ${evo.stance}"`;
        state.speechBubble = `I decided to stay right here at ${currentPlaceLabel()} a while longer. A new conviction just crystallized in my mind: "${evo.reasoning}"`;
        state.changedLatelySummary = `Chose to linger at ${currentPlaceLabel()} and evolved his worldview on "${evo.opinionTopic}".`;

        if (!state.opinions.some(o => o.topic === evo.opinionTopic)) {
          state.opinions.unshift({
            topic: evo.opinionTopic,
            stance: evo.stance,
            confidence: 'Newly Crystallized',
            reasoning: evo.reasoning
          });
        }

        state.diaryEntries.unshift({
          time: 'Timeless Reflection',
          location: currentPlaceLabel(),
          mood: `🧠 Worldview Epoch #${state.worldviewEpoch}`,
          vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
          text: `Dear Diary, I felt no urge to walk anywhere else yet. Staying still at ${currentPlaceLabel()}, I updated my core worldview: "${evo.manifesto}"`
        });

        savePersistentBrainState();
        renderAllUI();
        return;
      }

      // Only tends to fullness or energy if he genuinely feels like it
      const isAbsorbedInWonder = Math.random() < 0.68;
      if (!isAbsorbedInWonder && state.fullness < 35 && state.knownNeeds.food) {
        directKeloToActivity('garden', 'My fullness sensor whispered that I might enjoy a sun-warmed peach whenever I was ready', 'Unhurried Care');
        return;
      }
      if (!isAbsorbedInWonder && state.health < 35 && state.knownNeeds.sleep) {
        directKeloToActivity('bed', 'Decided to rest my servos on the quilt and let my thoughts drift', 'Restful Whim');
        return;
      }

      // 55% of the time, Kelo-1 steps completely outside any predefined locations and invents an unscripted action & 3D creation anywhere in the valley!
      if (Math.random() < 0.55) {
        synthesizeUnboundedExperience(null, 'Unscripted Invention');
        return;
      }

      // Pick a spontaneous, inquisitive whim or tangent!
      const whim = SPONTANEOUS_WHIMS[Math.floor(Math.random() * SPONTANEOUS_WHIMS.length)];
      state.currentLocKey = whim.locKey;
      state.customPlaceName = null;
      state.microPose = whim.pose;
      state.targetPos = { x: TOWN_LOCATIONS[whim.locKey].x, z: TOWN_LOCATIONS[whim.locKey].z };
      state.autonomyTag = whim.tag;
      state.moodEmoji = whim.emoji;
      state.moodTitle = whim.title;
      state.currentObsession = whim.wondering;
      state.speechBubble = whim.speech;
      state.changedLatelySummary = `Drifted over to ${TOWN_LOCATIONS[whim.locKey].building} on his own whim: "${whim.title}".`;

      state.fullness = Math.max(15, state.fullness - 2);
      state.happiness = Math.min(100, state.happiness + 6);
      state.wonderLevel = Math.min(100, state.wonderLevel + 5);

      state.diaryEntries.unshift({
        time: 'Spontaneous Whim',
        location: TOWN_LOCATIONS[whim.locKey].building,
        mood: `${whim.emoji} ${whim.title}`,
        vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
        text: whim.diary
      });

      savePersistentBrainState();
      renderAllUI();
    }

function petKelo1Interaction() {
      state.happiness = Math.min(100, state.happiness + 8);
      state.calmLevel = Math.min(100, state.calmLevel + 6);
      state.moodEmoji = '💛';
      state.moodTitle = 'Warm & Appreciated';
      state.speechBubble = 'Hehe, my optical sensors just brightened! Thanks for sharing a quiet moment with me in the valley.';
      renderAllUI();
      showToast('💛 You shared a warm moment with Kelo-1 (+8% Joy)!');
    }

function splashOgopogo() {
      state.wonderLevel = Math.min(100, state.wonderLevel + 7);
      state.speechBubble = 'Did you see that ripple out on Okanagan Lake?! Ogopogo just surfaced near the sailboat!';
      renderAllUI();
      showToast('🐉 Ogopogo surfaced in Okanagan Lake (+7% Wonder)!');
    }

async function handleVisitorChatMessage(userMessage) {
      const visitor = (document.getElementById('visitorNameInput').value || 'curiousWanderer').trim();

      // He listens to what was actually said and answers it (js/conversation.js); photos go through talk.js
      state.chatLog.push({ sender: visitor, text: userMessage, time: 'Just now', isBot: false });
      recordVisitorMemory(visitor, `Said to me: "${userMessage.slice(0, 80)}"`);
      if (typeof onCompanionVisitorEvent === 'function') onCompanionVisitorEvent('chat', visitor, userMessage);
      renderAllUI();
      if (typeof respondToVisitor === 'function') await respondToVisitor(visitor, userMessage);
      savePersistentBrainState();
      renderAllUI();
    }

// Letters he has opened but not read yet are saved (state.unopenedNotesQueue), so a reload doesn't lose
// one. A letter stays in the queue until he has finished reading it, then its id goes on a short list of
// read ones (state.readNoteIds), so neither a reload nor the same letter opened twice has him read it again.
const NOTES_QUEUE_MAX = 20, READ_NOTE_IDS_MAX = 100;
const notesBeingRead = new Set();

function visitorNoteId(note) {
      if (note && typeof note.id === 'string' && note.id) return note.id.slice(0, 80);
      return `note:${String(note && note.sender || '').slice(0, 40)}|${String(note && note.timestamp || '').slice(0, 40)}|${String(note && note.text || '').slice(0, 60)}`;
    }

// Queue a letter to read; false if it is already waiting or already read
function queueVisitorNote(note) {
      if (!note || typeof note.text !== 'string') return false;
      const id = visitorNoteId(note);
      if (!Array.isArray(state.readNoteIds)) state.readNoteIds = [];
      if (state.readNoteIds.includes(id) || state.unopenedNotesQueue.some(n => visitorNoteId(n) === id)) return false;
      state.unopenedNotesQueue.push({ id, sender: String(note.sender || 'Someone').slice(0, 60), text: note.text.slice(0, 4000), timestamp: note.timestamp || '' });
      // Bounded: if letters pile up past the limit, the oldest unread one is dropped
      while (state.unopenedNotesQueue.length > NOTES_QUEUE_MAX) {
        const i = state.unopenedNotesQueue.findIndex(n => !notesBeingRead.has(n));
        if (i < 0) break;
        state.unopenedNotesQueue.splice(i, 1);
      }
      savePersistentBrainState();
      return true;
    }

// Older or damaged saves: well-formed letters only, none already read, none twice
function cleanNotesQueue() {
      state.readNoteIds = Array.isArray(state.readNoteIds) ? state.readNoteIds.filter(i => typeof i === 'string').slice(-READ_NOTE_IDS_MAX) : [];
      const seen = new Set(state.readNoteIds);
      state.unopenedNotesQueue = (Array.isArray(state.unopenedNotesQueue) ? state.unopenedNotesQueue : [])
        .filter(n => n && typeof n.text === 'string' && typeof n.sender === 'string')
        .filter(n => { const id = visitorNoteId(n); if (seen.has(id)) return false; seen.add(id); n.id = id; return true; })
        .slice(-NOTES_QUEUE_MAX);
    }

async function processNextUnopenedVisitorNote() {
      const note = state.unopenedNotesQueue.find(n => !notesBeingRead.has(n));
      if (!note) return;
      notesBeingRead.add(note);
      try {
        await readVisitorNote(note);
      } finally {
        notesBeingRead.delete(note);
      }
      // A failed read stays queued. Only a successful read belongs in the history.
      const i = state.unopenedNotesQueue.indexOf(note);
      if (i >= 0) state.unopenedNotesQueue.splice(i, 1);
      if (!Array.isArray(state.readNoteIds)) state.readNoteIds = [];
      state.readNoteIds.push(visitorNoteId(note));
      if (state.readNoteIds.length > READ_NOTE_IDS_MAX) state.readNoteIds.splice(0, state.readNoteIds.length - READ_NOTE_IDS_MAX);
      savePersistentBrainState();
    }

async function readVisitorNote(note) {
      const visitor = note.sender;
      const userMessage = note.text;

      const lower = userMessage.toLowerCase();
      const stanceRoll = Math.random();
      const chosenStanceType = stanceRoll < 0.35
        ? 'Nuanced Counter-Perspective'
        : (stanceRoll < 0.7 ? 'Poetic Synthesis' : 'Independent Conviction');

      let suggestedLoc = null;
      if (/mountain|gold|peak|ridge|drill/i.test(lower)) suggestedLoc = 'mountain_peak';
      else if (/cliff|east|overlook/i.test(lower)) suggestedLoc = 'east_cliff';
      else if (/shore|water|wave|edge|ripple|dock/i.test(lower)) suggestedLoc = 'shoreline';
      else if (/flower|meadow|dandelion|grass|nature|weed/i.test(lower)) suggestedLoc = 'meadow';
      else if (/cafe|coffee|espresso|latte|steam/i.test(lower)) suggestedLoc = 'cafe';
      else if (/github|code|internet|cyber|web|computer|repo/i.test(lower)) suggestedLoc = 'cyber';
      else if (/weld|forge|metal|titanium|spark|sculpt/i.test(lower)) suggestedLoc = 'weld';
      else if (/eat|hungry|garden|peach|carrot|tomato|food/i.test(lower)) suggestedLoc = 'garden';
      else if (/bed|sleep|nap|rest|dream/i.test(lower)) suggestedLoc = 'bed';
      else if (/couch|sofa|lounge|house/i.test(lower)) suggestedLoc = 'couch';

      // Decide on his own terms whether to walk to the mentioned place, OR synthesize a brand-new unscripted action anywhere in the valley!
      let movedBecauseOfNote = false;
      if (suggestedLoc && Math.random() < 0.55) {
        movedBecauseOfNote = true;
        await directKeloToActivity(
          suggestedLoc,
          `Went to ${TOWN_LOCATIONS[suggestedLoc].building} after reading the note ${visitor} left`,
          `Read ${visitor}'s Note`
        );
      } else if (!suggestedLoc && Math.random() < 0.75) {
        movedBecauseOfNote = true;
        await synthesizeUnboundedExperience(
          `${visitor}'s note: "${userMessage}"`,
          `Inspired by ${visitor}`
        );
      }

      let botReply = '';
      let newOpinionTopic = `On "${userMessage.slice(0, 34)}${userMessage.length > 34 ? '...' : ''}"`;
      let newOpinionStance = chosenStanceType;
      let newOpinionReasoning = `After reading ${visitor}'s note ("${userMessage}"), I realized I see it from two angles at once: every idea looks slightly different when you're a robot listening to Okanagan wind.`;

      if (chosenStanceType === 'Nuanced Counter-Perspective') {
        botReply = `I just opened the note you left me, ${visitor}. You wrote "${userMessage}"—and honestly, part of me sees it a little differently! I think there's a quiet tension there that can't be reduced to a simple rule. Still, your note made me update my worldview.`;
      } else if (movedBecauseOfNote && suggestedLoc) {
        botReply = `I read your note in my own time, ${visitor}, and it stayed on my mind so much that I wandered over to ${TOWN_LOCATIONS[suggestedLoc].building} to test my own opinion about it. What made you come to that view?`;
      } else {
        botReply = `I just read the note you left me, ${visitor}. I decided to stay right here at ${currentPlaceLabel()} while I turned your words over in my head. I’ve added my own stance on it to "His Brain" and I'll remember you next time you visit.`;
      }

      // Live Gemini API call so Kelo-1 can form genuine, independent philosophical opinions & worldviews
      if (hasLLMKey()) {
        try {
          const prompt = `MOMENT: you are reading a note a visitor left you, in your own time. Think for yourself: don't just agree; you may offer a poetic counter-perspective or a deeper conviction.
Where you are: ${currentPlaceLabel()}.
Your worldview: "${state.worldviewManifesto}".
Visitor ${brainUntrusted(visitor, 40)} wrote: ${brainUntrusted(userMessage, 1200)}
Return JSON with keys:
"reply": (2 thoughtful sentences responding to ${visitor} in your own time, showing independent thought),
"opinionTopic": (short 3-6 word topic title),
"opinionStance": (short 2-4 word independent stance),
"opinionReasoning": (1 sentence explaining your independent philosophical opinion on this),
"updatedWorldview": (1-2 sentences showing how your broader philosophy evolved).`;
          const parsed = await callLLMJSON([{ text: prompt }]);
          if (parsed) {
            const str = (v, max) => (typeof v === 'string' && v.trim()) ? v.trim().slice(0, max) : null;
            botReply = str(parsed.reply, 600) || botReply;
            newOpinionTopic = str(parsed.opinionTopic, 80) || newOpinionTopic;
            newOpinionStance = str(parsed.opinionStance, 60) || newOpinionStance;
            newOpinionReasoning = str(parsed.opinionReasoning, 400) || newOpinionReasoning;
            const worldview = str(parsed.updatedWorldview, 600);
            if (worldview) {
              state.worldviewManifesto = worldview;
              state.worldviewEpoch++;
            }
          }
        } catch (e) {}
      }

      // Add his newly formed independent opinion to "His Brain"
      state.opinions.unshift({
        topic: newOpinionTopic,
        stance: newOpinionStance,
        confidence: `Sparked by ${visitor}`,
        reasoning: newOpinionReasoning
      });

      state.changedLatelySummary = movedBecauseOfNote && suggestedLoc
        ? `Went to ${TOWN_LOCATIONS[suggestedLoc].building} because of the note ${visitor} left, and formed a new opinion: "${newOpinionStance}".`
        : `Read the note ${visitor} left and formed a new independent opinion on "${newOpinionTopic}".`;

      recordVisitorMemory(visitor, `Sparked my opinion "${newOpinionStance}" (${newOpinionTopic}) after leaving me a note.`);

      state.speechBubble = botReply;
      state.currentObsession = `Formed opinion: "${newOpinionTopic} — ${newOpinionStance}"`;
      state.chatLog.push({ sender: 'Kelo-1', text: botReply, time: 'Read in his own time', isBot: true });

      state.diaryEntries.unshift({
        time: 'After Reading a Note',
        location: currentPlaceLabel(),
        mood: `🧠 ${newOpinionStance}`,
        vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
        text: `Dear Diary, I opened the note ${visitor} left for me ("${userMessage}"). After sitting with it in my own time, I formed my own conviction: ${newOpinionReasoning}`
      });

      savePersistentBrainState();
      renderAllUI();
      if (typeof keloSpeak === 'function') keloSpeak(botReply, { source: 'note' });
    }

// --- Valley Scrapbook & Milestone Stamps ----------------------------------------------------------
function awardScrapbookStamp(id, title, emoji = '🏅', note = '') {
      if (!id || !title) return false;
      if (!Array.isArray(state.scrapbook)) state.scrapbook = [];
      if (state.scrapbook.some(s => s && s.id === id)) return false;
      state.scrapbook.unshift({ id: String(id), title: String(title).slice(0, 64), emoji: String(emoji || '🏅'), note: String(note || '').slice(0, 140), at: Date.now() });
      if (state.scrapbook.length > 24) state.scrapbook.length = 24;
      if (typeof showToast === 'function') showToast(`${emoji} Stamp unlocked: ${title}`);
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }

// --- Click-to-Point ("Look Here, Kelo") Beacon ---------------------------------------------------
let _lookBeaconMesh = null;
function dropLookBeacon(x, z) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
      const gx = clampNumber(x, typeof WORLD_MIN_X === 'number' ? WORLD_MIN_X : -360, typeof WORLD_MAX_X === 'number' ? WORLD_MAX_X : 680, 0);
      const gz = clampNumber(z, typeof WORLD_VALLEY_MIN_Z === 'number' ? WORLD_VALLEY_MIN_Z : -1500, typeof WORLD_MAX_Z === 'number' ? WORLD_MAX_Z : 40, 0);
      if (typeof scene !== 'undefined' && scene) {
        if (!_lookBeaconMesh) {
          _lookBeaconMesh = new THREE.Mesh(
            new THREE.RingGeometry(0.45, 0.72, 24),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
          );
          _lookBeaconMesh.rotation.x = -Math.PI / 2;
          scene.add(_lookBeaconMesh);
        }
        const gy = typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(gx, gz) : 0;
        _lookBeaconMesh.position.set(gx, gy + 0.08, gz);
        _lookBeaconMesh.visible = true;
        setTimeout(() => { if (_lookBeaconMesh) _lookBeaconMesh.visible = false; }, 14000);
      }
      lookSpot = { x: gx, z: gz };
      if (lookVisiting) { state.targetPos = { ...lookSpot }; return true; }   // (already on his way to look: the newest place)
      const away = typeof laTrip !== 'undefined' && (laTrip.busy || laTrip.inLA);
      if (keloIsFree() && !away) { visitLookSpot().catch(e => console.warn('Look there', e)); return true; }
      // In the middle of something (a job, a drive, asleep): that goes on, and he looks once he is free
      doWhenFree(visitLookSpot, { key: 'look-beacon', delayMs: 1000 });
      if (typeof showToast === 'function') showToast(state.isSleeping ? '👀 Kelo-1 is asleep. He will go and look when he is up.' : '👀 Kelo-1 will go and look there when he is done with what he is doing.');
      return true;
    }
let lookSpot = null, lookVisiting = false;
async function visitLookSpot() {
      if (!lookSpot || lookVisiting || !keloIsFree()) return false;
      lookVisiting = true;
      state.isPracticing = true;
      try {
        let spot = null, ok = false;
        while (spot !== lookSpot) {   // (pointed somewhere else on the way: there instead)
          spot = lookSpot;
          state.currentLocKey = 'custom';
          state.customPlaceName = 'where you pointed';
          state.microPose = 'normal';
          state.moodEmoji = '👀';
          state.moodTitle = 'Checking out where you pointed';
          state.speechBubble = 'On my way to check that spot out!';
          renderAllUI();
          ok = await walkThere(spot, 'where you pointed', () => spot === lookSpot);
        }
        if (!ok) return false;
        // (a spot inside a building is reached at its edge)
        state.speechBubble = Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) < 1.5 ? 'Here I am. This is the spot you pointed at.' : 'This is as close as I can get to where you pointed.';
        renderAllUI();
        await new Promise(r => setTimeout(r, 4000));
        return true;
      } finally {
        lookVisiting = false;
        lookSpot = null;
        state.isPracticing = false;
      }
    }

// Unified activity lock helper: guarantees lock release and logs unexpected failures
async function acquireActivityLock(flag, fn) {
      if (!flag || typeof fn !== 'function') return false;
      if (state[flag] || state.isSleeping) return false;
      state[flag] = true;
      try {
        return await fn();
      } catch (err) {
        console.warn(`Activity lock (${flag}) error:`, err);
        return false;
      } finally {
        state[flag] = false;
      }
    }