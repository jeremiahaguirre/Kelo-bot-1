// Kelo-bot-1 — js/discovery.js
// Loaded right after agent.js. Everything Kelo-1 can do is discovered through exploration,
// proximity, reading, or receiving items — never pre-known from day 1.

const KELO_DISCOVERY_STARTER = {
  places: ['bed', 'couch', 'shoreline'],
  features: []
};

// Map valley location IDs to the capability/feature keys they unlock when Kelo discovers them.
// Keys are TOWN_LOCATIONS ids, or the ids of the sites in KELO_DISCOVERY_SITES (places on the map
// that are not TOWN_LOCATIONS entries).
const KELO_PLACE_FEATURES = {
  workshop: ['workshop', 'shopmaker'],
  workshopNorth: ['workshop', 'welding'],
  weld: ['welding'],
  post_office: ['postoffice', 'shop', 'vorders'],
  cyber: ['netnode'],
  storehouse: ['storehouse'],
  museum: ['museum', 'paint'],
  quarry: ['quarry'],
  farm: ['farm'],
  aggregate_plant: ['plant'],
  runway: ['roadworks'],
  disposal_pit: ['disposal'],
  helipad: ['helipad'],
  garden: ['garden'],
  station: ['la']
};

// Sites he discovers by going near them that are not TOWN_LOCATIONS entries. box() is a rectangle in
// world units (or null while the site does not exist yet); he discovers it within `near` of its edge.
const KELO_DISCOVERY_SITES = [
  { id: 'quarry', label: 'the Stone Quarry', near: 15, box: () => typeof SITE !== 'undefined' && SITE.quarry || null },
  { id: 'workshopNorth', label: 'the North Yard', near: 15, box: () => typeof SITE !== 'undefined' && SITE.northYard || null },
  { id: 'helipad', label: 'the Helipad', near: 15, box: () => keloDiscoveryPointBox(typeof SITE !== 'undefined' && SITE.helipad, typeof SITE !== 'undefined' && SITE.helipad && SITE.helipad.r) },
  // the south end of the runway field, where it meets the north yard
  { id: 'runway', label: 'the Runway Field', near: 15, box: () => {
    const R = typeof SITE !== 'undefined' && SITE.runway;
    return R ? { minX: R.minX, maxX: R.maxX, minZ: R.maxZ - 60, maxZ: R.maxZ } : null;
  } },
  // his farm exists only once he has surveyed and chosen its land (js/farm.js)
  { id: 'farm', label: 'my Farm', near: 15, box: () => state.farm && state.farm.site && Number.isFinite(state.farm.site.minX) ? state.farm.site : null },
  // the rail line and its stations exist only while the LA expansion is on (js/railway.js)
  { id: 'station', label: 'Valley Station', near: 16, box: () => {
    if (typeof laExpansionOn !== 'function' || !laExpansionOn() || typeof SITE === 'undefined' || !SITE.railCorridor) return null;
    return keloDiscoveryPointBox(SITE.railCorridor.laStop, 6);
  } }
];

function keloDiscoveryPointBox(p, r) {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
  const h = Number(r) || 0;
  return { minX: p.x - h, maxX: p.x + h, minZ: p.z - h, maxZ: p.z + h };
}

function keloNearBox(b, x, z, near) {
  const dx = Math.max(b.minX - x, 0, x - b.maxX), dz = Math.max(b.minZ - z, 0, z - b.maxZ);
  return dx * dx + dz * dz <= near * near;
}

function keloEnsureDiscovered() {
  if (typeof state === 'undefined' || !state) return { places: {}, features: {}, la: {} };
  if (!state.discovered || typeof state.discovered !== 'object') {
    const d = { places: {}, features: {}, la: {} };
    KELO_DISCOVERY_STARTER.places.forEach(k => { d.places[k] = 1; });
    // Existing saves with established progress keep what they have already touched
    const veteran = (Array.isArray(state.diaryEntries) && state.diaryEntries.length > 4)
      || (Array.isArray(state.belongings) && state.belongings.length > 4)
      || (Array.isArray(state.projects) && state.projects.length > 0);
    if (veteran) {
      if (typeof TOWN_LOCATIONS !== 'undefined') {
        Object.keys(TOWN_LOCATIONS).forEach(k => {
          if (!String(k).startsWith('dyn_')) d.places[k] = 1;
        });
      }
      ['workshop', 'shopmaker', 'welding', 'postoffice', 'shop', 'vorders', 'netnode',
        'storehouse', 'museum', 'paint', 'quarry', 'farm', 'plant', 'disposal',
        'helipad', 'garden', 'printer', 'landscape', 'roadworks', 'la'].forEach(f => { d.features[f] = 1; });
    }
    state.discovered = d;
  }
  if (!state.discovered.places) state.discovered.places = {};
  if (!state.discovered.features) state.discovered.features = {};
  if (!state.discovered.la) state.discovered.la = {};
  return state.discovered;
}

// Once, when a save is loaded (loadPersistentBrainState): a place found before its features were mapped
// to the right id (aggregate_plant once mapped as 'plant') still unlocks them, so every known place gives
// its features. (keloDiscover gives a new place's features as it is found.)
function keloRepairDiscoveredFeatures() {
  const d = keloEnsureDiscovered();
  Object.keys(d.places).forEach(k => {
    const fs = d.places[k] && KELO_PLACE_FEATURES[k];
    if (fs) fs.forEach(fk => { if (!d.features[fk]) d.features[fk] = d.places[k]; });
  });
  return d;
}

function keloHasDiscovered(kind, key) {
  if (!key) return true;
  const d = keloEnsureDiscovered();
  const bucket = kind === 'la' ? d.la : (kind === 'feature' ? d.features : d.places);
  return Boolean(bucket && bucket[key]);
}

function keloDiscover(kind, key, label = '', quiet = false) {
  if (!key) return false;
  const d = keloEnsureDiscovered();
  const bucket = kind === 'la' ? d.la : (kind === 'feature' ? d.features : d.places);
  if (bucket[key]) return false;
  bucket[key] = Date.now();
  if (kind === 'place' && KELO_PLACE_FEATURES[key]) {
    KELO_PLACE_FEATURES[key].forEach(fk => {
      if (!d.features[fk]) d.features[fk] = Date.now();
    });
  }
  if (!quiet && label && typeof state !== 'undefined') {
    if (typeof showToast === 'function') showToast(`🧭 Kelo-1 discovered ${label}!`);
    if (!state.speechBubble) state.speechBubble = `Ooh, look what I found — ${label}!`;
  }
  if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
  return true;
}

// Automatically discover nearby valley landmarks & LA places as Kelo moves around
let keloDiscoverLastMs = 0;
function keloDiscoverNearTick() {
  const now = Date.now();
  if (now - keloDiscoverLastMs < 500) return;
  keloDiscoverLastMs = now;
  if (typeof state === 'undefined' || !state.botPos) return;
  const bx = state.botPos.x, bz = state.botPos.z;

  // LA places
  if (typeof laIsAway === 'function' && laIsAway() && typeof laWorld !== 'undefined' && laWorld && laWorld.places) {
    const ox = typeof LA_ORIGIN !== 'undefined' ? LA_ORIGIN.x : 0;
    const oz = typeof LA_ORIGIN !== 'undefined' ? LA_ORIGIN.z : 0;
    const pos = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos ? indoorTrip.pos : state.botPos;
    const lx = pos.x - ox, lz = pos.z - oz;
    Object.entries(laWorld.places).forEach(([id, pl]) => {
      if (!pl || !pl.door || keloHasDiscovered('la', id)) return;
      if (Math.hypot(pl.door.x - lx, pl.door.z - lz) < 16) {
        keloDiscover('la', id, pl.name || id, false);
      }
    });
    return;
  }

  // Valley landmarks
  if (typeof TOWN_LOCATIONS !== 'undefined') {
    Object.values(TOWN_LOCATIONS).forEach(loc => {
      if (!loc || !loc.id || String(loc.id).startsWith('dyn_') || keloHasDiscovered('place', loc.id)) return;
      if (Math.hypot(loc.x - bx, loc.z - bz) < 15) {
        keloDiscover('place', loc.id, loc.building || loc.id, false);
      }
    });
  }
  for (let i = 0; i < KELO_DISCOVERY_SITES.length; i++) {
    const site = KELO_DISCOVERY_SITES[i];
    if (keloHasDiscovered('place', site.id)) continue;
    const b = site.box();
    if (b && keloNearBox(b, bx, bz, site.near)) keloDiscover('place', site.id, site.label, false);
  }

  // Item-based capability discovery (e.g. receiving a 3D printer or seeds)
  if (!keloHasDiscovered('feature', 'printer') && typeof printerState === 'function' && (printerState().owned || printerState().installed)) {
    keloDiscover('feature', 'printer', '3D Printing', true);
  }
  if (!keloHasDiscovered('feature', 'vorders') && state.vorders && ((state.vorders.completed || []).length > 0 || (state.vorders.open || []).some(o => o.accepted))) {
    keloDiscover('feature', 'vorders', 'Digital Orders Board', true);
  }
}

function keloUndiscoveredPlaces() {
  if (typeof TOWN_LOCATIONS === 'undefined') return [];
  return Object.values(TOWN_LOCATIONS).filter(l => l && l.id && !String(l.id).startsWith('dyn_') && !keloHasDiscovered('place', l.id));
}

function keloExploreToDiscover() {
  const unseen = keloUndiscoveredPlaces();
  if (!unseen.length || typeof state === 'undefined' || !state.botPos) return false;
  // Bias toward nearer undiscovered places so he explores outward naturally
  const sorted = unseen.slice().sort((a, b) =>
    Math.hypot(a.x - state.botPos.x, a.z - state.botPos.z) - Math.hypot(b.x - state.botPos.x, b.z - state.botPos.z)
  );
  const pickPool = sorted.slice(0, Math.min(3, sorted.length));
  const target = pickPool[Math.floor(Math.random() * pickPool.length)];
  if (!target) return false;
  if (typeof directKeloToActivity === 'function') {
    directKeloToActivity(target.id, `I wonder what's over by ${target.building || 'that part of the valley'}… Let's go see!`, 'Exploring the Valley', true);
    return true;
  }
  return false;
}

function discoverSummaryForAI() {
  const d = keloEnsureDiscovered();
  const knownCount = typeof TOWN_LOCATIONS !== 'undefined'
    ? Object.keys(d.places).filter(k => TOWN_LOCATIONS[k] && !String(k).startsWith('dyn_')).length
    : Object.keys(d.places).length;
  const totalCount = typeof TOWN_LOCATIONS !== 'undefined'
    ? Object.keys(TOWN_LOCATIONS).filter(k => !String(k).startsWith('dyn_')).length
    : knownCount;
  const remaining = Math.max(0, totalCount - knownCount);
  return remaining > 0
    ? `${knownCount}/${totalCount} valley landmarks discovered (${remaining} still unexplored)`
    : `all ${totalCount} valley landmarks discovered`;
}

if (typeof keloEveryFrame === 'function') keloEveryFrame(keloDiscoverNearTick);
