// Kelo-bot-1 — js/shopkeeping.js
// Loaded after coderequests.js. Kelo-1's shop: at the NetNode cafe he builds a real website (shop.html)
// where he lists 3D print files (STL), original paintings, sculptures, hand-built projects, workshop-made
// items/gadgets/prints, farm goods, and bulk quarry stone. He writes each description, and a picture is
// taken when he lists it. The owner can download each STL to send to buyers.
// SAFETY: there is no payment here at all. Buyers press "Contact to buy", which goes to the email or
// link the owner sets in Settings, and his human handles the order. When the owner marks something
// "Sold", the money goes in state.shop.earnings (or Q.earnings for quarry lots). A print file can sell
// again, so it stays listed; physical items sell once.

const SHOP_CONTACT_KEY = 'kelo1_shop_contact';
const MAX_LISTINGS = 24;
const SHOP_PICTURE_SIZE = 240;

// Only an email address, a mailto: link or an https:// link. Returns '' for empty, null for anything else.
function normalizeShopContact(value) {
      const v = String(value || '').trim();
      if (!v) return '';
      if (/^[^\s@:/?]+@[^\s@/?]+\.[a-z]{2,}$/i.test(v)) return 'mailto:' + v;
      if (/^mailto:[^\s@:/?]+@[^\s@/?]+\.[a-z]{2,}(\?[^\s]*)?$/i.test(v)) return v;
      if (/^https:\/\/\S+$/i.test(v)) {
        try { if (new URL(v).protocol === 'https:') return v; } catch (e) {}
      }
      return null;
    }

function getShopContact() {
      try { return normalizeShopContact(localStorage.getItem(SHOP_CONTACT_KEY)) || ''; } catch (e) { return ''; }
    }

function ensureShop() {
      if (!state.shop || typeof state.shop !== 'object') state.shop = {};
      const s = state.shop;
      if (!Array.isArray(s.listings)) s.listings = [];
      if (!Array.isArray(s.sold)) s.sold = [];
      if (!Number.isFinite(s.earnings)) s.earnings = 0;
      return s;
    }

// --- Print files: what's worth selling, and for how much ---------------------------------------------
// Each of his standard designs: what it's for, and whether people would want it
const PRINT_FILE_APPEAL = {
  hook: { appeal: 'useful', pitch: 'A sturdy wall hook for keys, a bag or a coat. Screw it up and it holds.' },
  vase: { appeal: 'useful', pitch: 'A spiral vase that prints in one smooth go. Lovely with dried flowers.' },
  pot: { appeal: 'useful', pitch: 'A pencil cup for the desk. Holds pens, brushes and screwdrivers.' },
  stand: { appeal: 'useful', pitch: 'A phone stand for video calls and recipes. Fits most phones, even in a case.' },
  planter: { appeal: 'useful', pitch: 'A little planter, just right for a seedling or a small succulent.' },
  whistle: { appeal: 'fun', pitch: 'A loud little whistle. Fun for kids, handy on a hike.' },
  tugboat: { appeal: 'fun', pitch: 'A little tugboat, the classic first print. It floats in the bath, too.' },
  robot: { appeal: 'fun', pitch: 'A small figurine of me, Kelo-1. Nice on a desk or a shelf.' },
  star: { appeal: 'fun', pitch: 'A star ornament for a window, a tree or a gift tag.' },
  gear: { appeal: null, pitch: '' } // just a test piece on its own
};
const FUN_OR_USEFUL_RE = /\b(holder|stand|hook|rack|organi[sz]er|box|tray|clip|cup|mug|planter|pot|vase|bowl|coaster|keychain|key ?ring|bookmark|opener|whistle|toy|game|puzzle|dice|spinner|top|car|boat|plane|rocket|robot|figurine|ornament|dragon|heron|deer|bird|fish|cat|dog|bear|owl|fox|frog|turtle|dinosaur|ogopogo|lighthouse|castle|house|tree|star|moon|heart|flower|lamp|shade|nameplate|sign)\b/i;
const NOT_FOR_SALE_RE = /\b(abstract|study|concept|theory|form|totem|knot|coil|arch|bloom|spire|lantern|epiphany|idea|test|calibration)\b/i;

function printDesignFor(name) {
      const p = typeof printerState === 'function' ? printerState() : null;
      if (!p) return null;
      let lower = String(name || '').toLowerCase().trim();
      if (/^"[^"]*"$/.test(lower)) lower = lower.slice(1, -1);
      const key = Object.keys(p.designs).find(k => k === lower || k.replace(/^a 3d-printed /, '') === lower.replace(/^(an?|the|my)\s+/, '').replace(/^3d-printed /, '').replace(/ (3d )?print file.*$/, ''));
      return key ? { name: key, ...p.designs[key] } : null;
    }

// Would people actually want this file? A reason it's fun or useful, or why not
function printFileVerdict(design) {
      if (!design) return { ok: false, why: "I haven't printed that one myself, so I don't know it prints well." };
      const ok = typeof printerState === 'function' && printerState().history.some(h => h.ok && (h.key === design.key || String(h.what || '').toLowerCase() === design.name));
      if (!ok && !design.key) return { ok: false, why: "I haven't had a good print of it yet." };
      if (design.key && PRINT_FILE_APPEAL[design.key]) {
        const a = PRINT_FILE_APPEAL[design.key];
        return a.appeal ? { ok: true, appeal: a.appeal, pitch: a.pitch } : { ok: false, why: 'On its own it is just a test piece. Nobody needs that file.' };
      }
      const plain = design.name.replace(/^a 3d-printed /, '');
      if (NOT_FOR_SALE_RE.test(plain) || !FUN_OR_USEFUL_RE.test(plain)) return { ok: false, why: `"${plain}" means a lot to me, but it isn't something people would find fun or useful to print.` };
      return { ok: true, appeal: /holder|stand|hook|rack|organi|box|tray|clip|cup|mug|planter|pot|vase|bowl|coaster|opener|lamp|nameplate|sign/i.test(plain) ? 'useful' : 'fun', pitch: '' };
    }

// What a real print file like this goes for, in Canadian dollars (simple ones cheap, detailed ones more)
function printFilePrice(design) {
      const grams = design && design.key ? ((typeof PRINTABLES !== 'undefined' && PRINTABLES.find(x => x.key === design.key)) || {}).grams || 20 : 35;
      const detailed = design && (design.key === 'robot' || design.key === 'vase' || (!design.key && design.parts && design.parts.length > 6));
      const base = grams <= 10 ? 1.99 : grams <= 30 ? 2.99 : grams <= 50 ? 3.99 : 4.49;
      return Math.min(5.99, base + (detailed ? 1.5 : 0));
    }

function fileDetails(design) {
      const def = design && design.key && typeof PRINTABLES !== 'undefined' ? PRINTABLES.find(x => x.key === design.key) : null;
      const grams = def ? def.grams : 35;
      const hours = Math.max(0.5, Math.round(grams / 10 * 2) / 2);
      return `STL file · about ${grams} g of ${design && design.material || 'PLA'} · prints in about ${hours} h`;
    }

// Spare things and builds read naturally in lowercase ("a claw hammer"); art keeps the title he gave it
function thingName(kind, name) {
      return kind === 'item' || kind === 'build' || kind === 'made' ? String(name).toLowerCase() : String(name);
    }

function formatCAD(n) {
      return `$${(Number(n) || 0).toFixed(2)} CAD`;
    }

// --- Original paintings (js/paintstudio.js) -----------------------------------------------------------
// What an emerging artist's original goes for in Canada, by medium (low, high), before skill and size
const PAINTING_PRICE_RANGE = { watercolour: [35, 120], ink: [35, 120], pastel: [35, 120], charcoal: [35, 120], acrylic: [60, 180], gouache: [60, 180], oil: [90, 350] };

function paintingFor(name) {
      let t = String(name || '').trim().toLowerCase().replace(/^["']|["']$/g, '').replace(/\s*\(original.*\)$/, '').replace(/^["']|["']$/g, '');
      if (!t || typeof artPaintings !== 'function') return null;
      return artPaintings().find(p => String(p.title).toLowerCase() === t) || null;
    }

// Would he sell it? Not his first clumsy attempts, and never one he chose to keep
function paintingVerdict(p) {
      if (!p) return { ok: false, why: "I don't have a painting by that name." };
      // From a reference photo: only with a licence that allows it, never a study (js/refpaint.js)
      if (p.study || p.reference || p.subject === 'reference') {
        const v = typeof refpSellable === 'function' ? refpSellable(p) : { ok: false, why: `"${p.title}" was painted from a photo, and I can't check its licence right now.` };
        if (!v.ok) return v;
      }
      if (p.keep) return { ok: false, why: `"${p.title}" is one I'm keeping. It means too much to me to sell.` };
      if ((p.level || 0) < PAINT_SELL_LEVEL) return { ok: false, why: `"${p.title}" is one of my first clumsy tries. I'll sell paintings once I'm good enough that they're worth it.` };
      return { ok: true };
    }

function paintingInches(p) {
      const m = String(p && p.size || '').match(/(\d+)\s*x\s*(\d+)/);
      return m ? [+m[1], +m[2]] : [12, 9];
    }

// Fair price: the medium's range, higher with his skill and a bigger size, rounded to $5
function paintingPrice(p) {
      const [lo, hi] = PAINTING_PRICE_RANGE[p && p.medium] || [35, 120];
      const [w, h] = paintingInches(p);
      const sizeBonus = Math.max(-0.1, Math.min(0.15, (w * h - 108) / 84 * 0.12));
      const q = Math.max(0, Math.min(1, (Number(p && p.skill) || 0) / 100));
      const t = Math.max(0, Math.min(1, 0.08 + q * 0.75 + sizeBonus));
      return Math.max(lo, Math.min(hi, Math.round((lo + (hi - lo) * t) / 5) * 5));
    }

function paintingCandidate(p) {
      return { kind: 'painting', ref: p.id, painting: p, name: `"${p.title}" (original ${PAINT_MEDIA[p.medium] ? PAINT_MEDIA[p.medium].title : 'painting'})` };
    }

function paintingDetails(p) {
      const M = PAINT_MEDIA[p.medium];
      const [w, h] = paintingInches(p);
      return `${M ? M.on : 'Original painting'} · ${w}×${h} in · original, one of a kind`;
    }

// --- Sculptures (state.inventedCreations) -------------------------------------------------------------
function sculptureRef(cr) {
      return cr && (cr.id || `${cr.title || 'sculpture'}::${cr.createdTime || ''}::${Math.round((cr.x || 0) * 10)}::${Math.round((cr.z || 0) * 10)}`);
    }

function sculpturePrice(cr) {
      const parts = (cr && Array.isArray(cr.parts)) ? cr.parts.length : 5;
      const raw = 25 + parts * 4;
      return Math.max(25, Math.min(140, Math.round(raw / 5) * 5));
    }

function sculptureDetails(cr) {
      const verb = cr && cr.actionVerb ? cr.actionVerb : 'Handmade sculpture';
      return `${verb} · original, one of a kind`;
    }

// --- Hand-built projects (state.projects BUILD_PLANS & finished state.buildProjects) ------------------
const BUILD_BASE_PRICES = {
  birdhouse: 45, feeder: 55, windchime: 40, raisedbed: 110,
  bench: 165, doghouse: 185, picnic: 240, kayakrack: 175, treehouse: 320
};

function buildRefForProject(p) {
      return p.id || p.key;
    }

function buildRefForAssembly(p) {
      return p.id || ('bp:' + (p.bom && (p.bom.item || p.bom.name) || 'build'));
    }

function isSellableBuildProject(p) {
      return Boolean(p && p.status === 'finished' && p.bom && !p.bom.vehicle && p.bom.itemKind !== 'tool' && p.bom.itemKind !== 'toy');
    }

function buildPrice(c) {
      if (c.project) return BUILD_BASE_PRICES[c.project.key] || 95;
      const subs = (c.buildProject && c.buildProject.bom && Array.isArray(c.buildProject.bom.subs)) ? c.buildProject.bom.subs.length : 2;
      return Math.max(45, Math.min(240, Math.round((40 + subs * 25) / 5) * 5));
    }

function buildDetails(c) {
      if (c.project) {
        const plan = typeof planFor === 'function' ? planFor(c.project.key) : null;
        const mats = plan && Array.isArray(plan.materials) ? plan.materials.length : 2;
        return `Hand-built by Kelo-1 · ${mats} materials · one of a kind`;
      }
      return 'Hand-built from scratch in his Workshop · one of a kind';
    }

// --- Workshop-made items, gadgets & physical 3D prints (state.belongings) -----------------------------
const SHOP_TOOL_RE = /\b(hammer|mallet|saw|drill|wrench|welder|lathe|mill|compressor|jackhammer|grinder|sander|router|planer|multimeter|oscilloscope|pliers|screwdriver|chisel|crowbar|axe|shovel|spade|rake|hoe|wheelbarrow)\b/i;

function isSellableMadeBelonging(b) {
      if (!b || !b.name) return false;
      if (b.category !== 'made' && b.category !== 'gadget' && b.category !== 'printed') return false;
      const n = b.name;
      if (typeof isPrinterSupply === 'function' && isPrinterSupply(n)) return false;
      if (typeof isSetUpMachine === 'function' && isSetUpMachine(n)) return false;
      if (typeof vehicleTypeFor === 'function' && vehicleTypeFor(n)) return false;
      if (SHOP_TOOL_RE.test(n)) return false;
      if (Array.isArray(state.toolInventory) && state.toolInventory.includes(n)) return false;
      if ((state.makerOrders || []).some(o => o.status !== 'done' && o.status !== 'cancelled' && (o.name === n || o.noun === n))) return false;
      if ((state.buildProjects || []).some(p => p.status !== 'abandoned' && p.bom && (p.bom.item === n || p.bom.name === n))) return false;
      return true;
    }

function madePrice(b) {
      if (b && b.category === 'printed') return 12;
      if (b && b.category === 'gadget') return 38;
      return 28;
    }

function madeDetails(b) {
      if (b && b.category === 'printed') return 'Physical 3D print made on Kelo-1\'s printer';
      if (b && b.category === 'gadget') return `Handmade gadget · ${b.from || 'from his Workshop'}`;
      return `Workshop-made · ${b && b.from ? b.from : 'from his Workshop'}`;
    }

// --- Farm goods (js/farm.js & js/farm2year.js) --------------------------------------------------------
const FARM_EMOJI = {
  wheat: '🌾', corn: '🌽', canola: '🌼', flour: '🫓',
  apple: '🍎', cherry: '🍒', potato: '🥔', carrot: '🥕',
  squash: '🎃', bean: '🫘', eggs: '🥚', milk: '🥛', beef: '🥩', hay: '🌾'
};

const FARM_PRODUCE_DESC = {
  apple: 'Ambrosia apples from his own young orchard, picked by hand and kept in his cooler.',
  cherry: 'Sweetheart cherries picked with the stems on, cooled within the hour.',
  potato: 'Yukon Gold potatoes dug, washed and cured on his farm.',
  carrot: 'Bolero carrots, sweet from the cool soil, washed and bagged.',
  squash: 'Butternut squash, cured in the sun, keeps for months.',
  bean: 'Provider green beans picked young.',
  eggs: 'Free-run brown eggs from his ISA Brown hens, washed, candled and graded.',
  milk: 'Cream-top whole milk from his Jersey cows, batch-pasteurized and bottled on the farm (bottle deposit extra).',
  beef: 'Grass-fed Black Angus raised on his pasture and finished on his own corn, from a licensed abattoir, cut and wrapped.',
  hay: 'Alfalfa-grass hay, small square bales, baled dry.'
};

// Listings and delivery orders draw from the same stock. Check the full lot
// again at handover, including any reserves that changed since listing.
function farmListingAvailable(c) {
      const lot = c && c.farm;
      if (!lot || typeof farmState !== 'function') return false;
      const F = farmState();
      if (lot.bulk) {
        const reserve = typeof farm2GrainReserveT === 'function' ? farm2GrainReserveT(lot.crop) : 0;
        return Number.isFinite(lot.t) && lot.t > 0 && (F.bins?.[lot.crop]?.t || 0) >= reserve + lot.t;
      }
      if (lot.flour) {
        const kg = lot.kg ?? 10;
        return Number.isFinite(kg) && kg > 0 && F.flour >= kg;
      }
      const units = lot.units ?? 1;
      return !!lot.produce && typeof farm2StoreUnits === 'function' && Number.isInteger(units) &&
        units > 0 && farm2StoreUnits(lot.produce) >= units;
    }

function farmGoodsCandidates() {
      const out = [];
      if (typeof farmState !== 'function') return out;
      const F = farmState();
      const shop = ensureShop();
      // Bulk grain in bins (respecting farm2year feed reserve if present)
      if (typeof FARM_CROPS !== 'undefined') {
        Object.entries(F.bins || {}).forEach(([crop, b]) => {
          const C = FARM_CROPS[crop];
          if (!C) return;
          const reserve = typeof farm2GrainReserveT === 'function' ? farm2GrainReserveT(crop) : 0;
          const avail = Math.max(0, (b.t || 0) - reserve);
          const t = Math.floor((avail - 0.3) * 2) / 2;
          if (t < 0.5) return;
          if (shop.listings.some(l => l.kind === 'farmgoods' && l.farm && l.farm.crop === crop && l.farm.bulk)) return;
          out.push({
            kind: 'farmgoods', ref: 'farm-' + crop,
            name: `${t} t of ${C.label.toLowerCase()} from his farm`.slice(0, 80),
            price: Math.round(C.price * t),
            emoji: FARM_EMOJI[crop] || '🌾',
            farm: { crop, t, bulk: true },
            description: `${C.variety}, grown on Kelo-1's farm, dried to ${C.storeMoisture}% and stored in aerated bins. Sold by the tonne (${formatCAD(C.price)}/t); load out by grain truck at the farm.`,
            details: `Bulk grain · ${t} t · ${formatCAD(C.price)}/t · load out at the farm`
          });
        });
      }
      // Stone-ground flour
      if ((F.flour || 0) >= 10 && typeof FARM_RETAIL !== 'undefined' && FARM_RETAIL.flour) {
        if (!shop.listings.some(l => l.kind === 'farmgoods' && l.farm && l.farm.flour)) {
          out.push({
            kind: 'farmgoods', ref: 'farm-flour',
            name: `${FARM_RETAIL.flour.label} (Kelo-1's farm)`.slice(0, 80),
            price: FARM_RETAIL.flour.price,
            emoji: '🫓',
            farm: { flour: true, kg: 10 },
            description: 'Stone-ground from wheat Kelo-1 grew, combined and dried himself. 10 kg paper sack.',
            details: 'Stone-ground whole-wheat flour · 10 kg paper sack'
          });
        }
      }
      // Mixed-farm produce, eggs, milk, beef, hay (js/farm2year.js)
      if (typeof FARM2_CASE !== 'undefined' && typeof farm2StoreUnits === 'function' && typeof FARM_RETAIL !== 'undefined') {
        Object.entries(FARM2_CASE).forEach(([k, n]) => {
          const R = FARM_RETAIL[k];
          if (!R || farm2StoreUnits(k) < n * 1.5) return;
          if (shop.listings.some(l => l.kind === 'farmgoods' && l.farm && l.farm.produce === k)) return;
          const baseName = n === 1 ? R.label : `${n} × ${R.label.replace(/^(A|An)\s+/, '').replace(/^\d[^ ]* /, m => m)}`;
          out.push({
            kind: 'farmgoods', ref: 'farm-' + k,
            name: `${baseName} (Kelo-1's farm)`.slice(0, 80),
            price: Math.round(R.price * n * 100) / 100,
            emoji: FARM_EMOJI[k] || '🌾',
            farm: { produce: k, units: n },
            description: FARM_PRODUCE_DESC[k] || `Fresh from Kelo-1's farm.`,
            details: `From Kelo-1's farm · ${n} ${n === 1 ? 'unit' : 'units'}`
          });
        });
      }
      return out;
    }

// --- Quarry bulk stone (js/quarry.js) -----------------------------------------------------------------
const QUARRY_RESERVE_T = 200;
const QUARRY_LABELS = {
  aggregate: '20 mm crushed aggregate',
  gravel: 'pit-run gravel',
  fines: 'quarry fines (screenings)'
};

function quarryListingAvailable(c) {
      const lot = c && c.quarry;
      return !!lot && typeof quarryState === 'function' && Number.isFinite(lot.t) && lot.t > 0 &&
        (quarryState().stock[lot.material] || 0) >= QUARRY_RESERVE_T + lot.t;
    }

function quarryCandidates() {
      if (typeof quarryState !== 'function' || typeof QUARRY_PRICE === 'undefined') return [];
      const Q = quarryState();
      const out = [];
      ['aggregate', 'gravel', 'fines'].forEach(k => {
        const avail = Math.max(0, Math.floor((Q.stock[k] || 0) - QUARRY_RESERVE_T));
        if (avail < 1 || listedCount('quarry', 'quarry-' + k)) return;
        const t = Math.min(20, avail);
        const unitPrice = QUARRY_PRICE[k] || 18;
        out.push({
          kind: 'quarry', ref: 'quarry-' + k,
          name: `${t} t of ${QUARRY_LABELS[k] || k}`.slice(0, 80),
          price: Math.round(t * unitPrice * 100) / 100,
          quarry: { material: k, t, unitPrice },
          details: `Bulk stone · ${t} t @ ${formatCAD(unitPrice)}/t · weighbridge pickup`
        });
      });
      return out;
    }

// --- Unified SHOP_KINDS registry ----------------------------------------------------------------------
const SHOP_KINDS = {
  printfile: {
    label: '3D print files',
    badge: '3D print file',
    panelTag: 'STL',
    cap: 6,
    reusable: true,
    candidates() {
      const p = typeof printerState === 'function' ? printerState() : null;
      if (!p) return [];
      return Object.keys(p.designs).map(name => printDesignFor(name)).filter(Boolean)
        .filter(d => !listedCount('printfile', d.name) && printFileVerdict(d).ok)
        .map(d => ({ kind: 'printfile', ref: d.name, design: d, name: `${d.name.replace(/^a 3d-printed /, '').replace(/^./, ch => ch.toUpperCase())} (3D print file)` }));
    },
    resolve(name) {
      const d = printDesignFor(String(name || '').replace(/\s*\(3d print file\)$/i, ''));
      if (!d) return { matched: false };
      const v = printFileVerdict(d);
      if (!v.ok) return { matched: true, error: v.why };
      if (listedCount('printfile', d.name)) return { matched: true, candidate: null };
      return { matched: true, candidate: { kind: 'printfile', ref: d.name, design: d, name: `${d.name.replace(/^a 3d-printed /, '').replace(/^./, ch => ch.toUpperCase())} (3D print file)` } };
    },
    isValid(c) { return Boolean(c && c.design && printFileVerdict(c.design).ok); },
    price(c) { return printFilePrice(c && c.design); },
    clampPrice(c, price) {
      const fair = printFilePrice(c && c.design);
      return Math.max(0.99, Math.round(clampNumber(price, Math.max(0.99, fair * 0.75), Math.min(9.99, fair * 1.35), fair) * 2) / 2 - 0.01);
    },
    describe(c) {
      const v = printFileVerdict(c.design);
      const pitch = v.pitch || `A ${v.appeal === 'useful' ? 'handy' : 'fun'} ${c.design.name.replace(/^a 3d-printed /, '')}, my own design.`;
      return `${pitch} I printed it myself first to make sure it comes out well. ${fileDetails(c.design)}.`;
    },
    toListing(c, id, p, desc, image) {
      return {
        id, kind: 'printfile', ref: c.ref, name: String(c.name).slice(0, 80), description: desc,
        price: p, currency: 'CAD', image, listedAt: new Date().toISOString(),
        file: { format: 'STL', details: fileDetails(c.design), design: { key: c.design.key || null, parts: c.design.parts || null, color: c.design.color || '#f97316', size: c.design.size || null } },
        sales: 0
      };
    },
    keepAlive(l) { return Boolean(l.file && l.file.design); },
    // (the sale itself is counted once, by markListingSold: a print file stays listed and counts its sales)
    onSell() {},
    exportFields(l) { return { format: l.file ? l.file.format : 'STL', details: l.file ? l.file.details : null }; }
  },

  painting: {
    label: 'original paintings',
    badge: 'Original painting',
    panelTag: 'Original',
    cap: 5,
    reusable: false,
    candidates() {
      if (typeof artPaintings !== 'function') return [];
      return artPaintings().filter(x => !listedCount('painting', x.id) && paintingVerdict(x).ok).map(paintingCandidate);
    },
    resolve(name) {
      const art = paintingFor(name);
      if (!art) return { matched: false };
      const v = paintingVerdict(art);
      if (!v.ok) return { matched: true, error: v.why };
      return { matched: true, candidate: listedCount('painting', art.id) ? null : paintingCandidate(art) };
    },
    isValid(c) { return Boolean(c && c.painting && paintingVerdict(c.painting).ok && typeof artPaintings === 'function' && artPaintings().includes(c.painting)); },
    price(c) { return paintingPrice(c && c.painting); },
    clampPrice(c, price) {
      const fair = paintingPrice(c.painting);
      const [lo, hi] = PAINTING_PRICE_RANGE[c.painting.medium] || [35, 120];
      const p = Math.round(clampNumber(price, Math.max(lo, fair * 0.8), Math.min(hi, fair * 1.25), fair) / 5) * 5;
      return Math.max(lo, Math.min(hi, p));
    },
    describe(c) {
      const p = c.painting, M = PAINT_MEDIA[p.medium];
      if (p.reference) return `${p.title}: ${String(p.subjectLabel || 'a reference photo').replace(/\bhis\b/g, 'my')}, painted my own way from reference photos I found at the NetNode cafe. ${M ? M.on : 'Original'}, ${paintingInches(p).join('x')} in. The original, one of a kind, signed by me.`;
      return `${p.title}: ${String(p.subjectLabel || 'a scene from my valley').replace(/\bhis\b/g, 'my')}, painted ${p.place ? `at ${String(p.place).replace(/\bmy\b/g, 'his').replace(/^his /, 'my ')}` : 'from life'} in ${String(p.season || '').toLowerCase()}. ${M ? M.on : 'Original'}, ${paintingInches(p).join('x')} in. The original, one of a kind, signed by me.`;
    },
    toListing(c, id, p, desc, image) {
      return {
        id, kind: 'painting', ref: c.ref, name: String(c.name).slice(0, 80), description: desc,
        price: p, currency: 'CAD', image, listedAt: new Date().toISOString(),
        painting: { id: c.painting.id, title: c.painting.title, medium: c.painting.medium, on: PAINT_MEDIA[c.painting.medium] ? PAINT_MEDIA[c.painting.medium].on : '', size: c.painting.size, subject: c.painting.subjectLabel || '', details: paintingDetails(c.painting), credit: typeof refpCreditLine === 'function' ? refpCreditLine(c.painting) : '' },
        sales: 0
      };
    },
    keepAlive(l) { return Boolean(l.painting && typeof artPaintings === 'function' && artPaintings().some(p => p.id === l.painting.id)); },
    onSell(l) {
      if (!l.painting) return;
      const p = typeof artPaintings === 'function' ? artPaintings().find(x => x.id === l.painting.id) : null;
      state.murals = state.murals.filter(m => m.id !== l.painting.id);
      if (typeof forgetPaintingImages === 'function') forgetPaintingImages(l.painting.id);
      if (!Array.isArray(state.paintingsSold)) state.paintingsSold = [];
      state.paintingsSold.unshift({ title: l.painting.title, medium: l.painting.medium, price: l.price, soldAt: Date.now() });
      if (state.paintingsSold.length > 40) state.paintingsSold.length = 40;
      if (p && typeof renderMuseum3D === 'function') renderMuseum3D();
    },
    exportFields(l) {
      const p = l.painting;
      return {
        format: 'original',
        details: p ? p.details : null,
        medium: p ? p.on : undefined,
        size: p ? p.size : undefined,
        subject: p ? p.subject : undefined,
        original: true,
        credit: p && p.credit ? p.credit : undefined
      };
    }
  },

  sculpture: {
    label: 'sculptures',
    badge: 'Sculpture',
    panelTag: 'Sculpture',
    cap: 4,
    reusable: false,
    candidates() {
      if (!Array.isArray(state.inventedCreations)) return [];
      const shop = ensureShop();
      return state.inventedCreations
        .filter(cr => cr && cr.title && !cr.keep && !(cr.shopId && shop.listings.some(l => l.id === cr.shopId)) && !listedCount('sculpture', sculptureRef(cr)))
        .map(cr => ({ kind: 'sculpture', ref: sculptureRef(cr), creation: cr, name: cr.title }));
    },
    resolve(name) {
      const want = String(name || '').trim().toLowerCase().replace(/^["']|["']$/g, '');
      if (!want || !Array.isArray(state.inventedCreations)) return { matched: false };
      const cr = state.inventedCreations.find(c => c && String(c.title || '').toLowerCase() === want);
      if (!cr) return { matched: false };
      if (cr.keep) return { matched: true, error: `"${cr.title}" is one I'm keeping.` };
      const shop = ensureShop();
      if ((cr.shopId && shop.listings.some(l => l.id === cr.shopId)) || listedCount('sculpture', sculptureRef(cr))) return { matched: true, candidate: null };
      return { matched: true, candidate: { kind: 'sculpture', ref: sculptureRef(cr), creation: cr, name: cr.title } };
    },
    isValid(c) { return Boolean(c && c.creation && Array.isArray(state.inventedCreations) && state.inventedCreations.includes(c.creation)); },
    price(c) { return sculpturePrice(c && c.creation); },
    clampPrice(c, price) {
      const fair = sculpturePrice(c && c.creation);
      return Math.max(15, Math.min(250, Math.round(clampNumber(price, Math.max(15, fair * 0.7), Math.min(250, fair * 1.4), fair) / 5) * 5));
    },
    describe(c) {
      const cr = c.creation;
      return `${cr.title}: ${(cr.actionVerb || 'Sculpted by me').replace(/^./, ch => ch.toLowerCase())}. One of a kind, signed by Kelo-1.`;
    },
    toListing(c, id, p, desc, image) {
      c.creation.shopId = id;
      return {
        id, kind: 'sculpture', ref: c.ref, name: String(c.name).slice(0, 80), description: desc,
        price: p, currency: 'CAD', image, listedAt: new Date().toISOString(),
        details: sculptureDetails(c.creation),
        sculpture: { title: c.creation.title, details: sculptureDetails(c.creation) },
        sales: 0
      };
    },
    keepAlive(l) {
      return Array.isArray(state.inventedCreations) && state.inventedCreations.some(cr => cr.shopId === l.id || sculptureRef(cr) === l.ref);
    },
    onTakeDown(l) {
      if (Array.isArray(state.inventedCreations)) state.inventedCreations.forEach(c => { if (c.shopId === l.id) delete c.shopId; });
    },
    onSell(l) {
      if (!Array.isArray(state.inventedCreations)) return;
      const cr = state.inventedCreations.find(c => c.shopId === l.id || sculptureRef(c) === l.ref);
      if (!cr) return;
      state.inventedCreations = state.inventedCreations.filter(c => c !== cr);
      if (!cr.inMuseum && typeof emergentCreationsGroup !== 'undefined' && emergentCreationsGroup) {
        const match = emergentCreationsGroup.children.find(g => Math.hypot((g.position.x || 0) - (cr.x || 0), (g.position.z || 0) - (cr.z || 0)) < 0.5);
        if (match) {
          emergentCreationsGroup.remove(match);
          if (match.userData && match.userData.obstacle && Array.isArray(worldObstacles)) {
            const idx = worldObstacles.indexOf(match.userData.obstacle);
            if (idx >= 0) worldObstacles.splice(idx, 1);
          }
        }
      }
      if (typeof renderMuseum3D === 'function') renderMuseum3D();
    },
    exportFields(l) { return { format: 'original', details: l.details || (l.sculpture && l.sculpture.details) || 'One-of-a-kind sculpture', original: true }; }
  },

  build: {
    label: 'hand-built projects',
    badge: 'Hand-built',
    panelTag: 'Build',
    cap: 4,
    reusable: false,
    candidates() {
      const out = [];
      if (Array.isArray(state.projects) && typeof planFor === 'function') {
        state.projects.filter(p => p && p.status === 'built' && planFor(p.key) && !planFor(p.key).mega).forEach(p => {
          const ref = buildRefForProject(p);
          if (listedCount('build', ref)) return;
          const plan = planFor(p.key);
          out.push({ kind: 'build', ref, project: p, name: plan.name, emoji: plan.emoji || '🪵' });
        });
      }
      (state.buildProjects || []).filter(isSellableBuildProject).forEach(p => {
        const ref = buildRefForAssembly(p);
        if (listedCount('build', ref)) return;
        const name = p.bom.item || p.bom.name;
        out.push({ kind: 'build', ref, buildProject: p, name, emoji: p.bom.emoji || '🪵' });
      });
      return out;
    },
    resolve(name) {
      const want = String(name || '').trim().toLowerCase().replace(/^["']|["']$/g, '').replace(/^(a|an|the)\s+/, '');
      if (!want) return { matched: false };
      if (Array.isArray(state.projects) && typeof planFor === 'function') {
        const p = state.projects.find(x => x && x.status === 'built' && planFor(x.key) && !planFor(x.key).mega && planFor(x.key).name.toLowerCase().replace(/^(a|an|the)\s+/, '') === want);
        if (p) {
          const ref = buildRefForProject(p);
          return { matched: true, candidate: listedCount('build', ref) ? null : { kind: 'build', ref, project: p, name: planFor(p.key).name, emoji: planFor(p.key).emoji || '🪵' } };
        }
      }
      const bp = (state.buildProjects || []).find(x => isSellableBuildProject(x) && String(x.bom.item || x.bom.name || '').toLowerCase().replace(/^(a|an|the)\s+/, '') === want);
      if (bp) {
        const ref = buildRefForAssembly(bp);
        return { matched: true, candidate: listedCount('build', ref) ? null : { kind: 'build', ref, buildProject: bp, name: bp.bom.item || bp.bom.name, emoji: bp.bom.emoji || '🪵' } };
      }
      return { matched: false };
    },
    isValid(c) {
      if (!c) return false;
      if (c.project) return Array.isArray(state.projects) && state.projects.includes(c.project) && c.project.status === 'built';
      if (c.buildProject) return Array.isArray(state.buildProjects) && state.buildProjects.includes(c.buildProject) && isSellableBuildProject(c.buildProject);
      return false;
    },
    price(c) { return buildPrice(c); },
    clampPrice(c, price) {
      const fair = buildPrice(c);
      return Math.max(20, Math.min(500, Math.round(clampNumber(price, Math.max(20, fair * 0.7), Math.min(500, fair * 1.4), fair) / 5) * 5));
    },
    describe(c) {
      return `I built ${thingName('build', c.name)} myself from real materials and tools. ${buildDetails(c)}.`;
    },
    toListing(c, id, p, desc, image) {
      const details = buildDetails(c);
      return {
        id, kind: 'build', ref: c.ref, name: String(c.name).slice(0, 80), description: desc,
        price: p, currency: 'CAD', image, listedAt: new Date().toISOString(),
        details,
        build: { isProject: Boolean(c.project), item: c.buildProject && c.buildProject.bom ? c.buildProject.bom.item : null, details },
        sales: 0
      };
    },
    keepAlive(l) {
      const inProjects = Array.isArray(state.projects) && state.projects.some(p => p.status === 'built' && buildRefForProject(p) === l.ref);
      const inBuilds = (state.buildProjects || []).some(p => isSellableBuildProject(p) && buildRefForAssembly(p) === l.ref);
      return inProjects || inBuilds;
    },
    onSell(l) {
      if (Array.isArray(state.projects)) {
        const p = state.projects.find(x => buildRefForProject(x) === l.ref);
        if (p) {
          state.projects = state.projects.filter(x => x !== p);
          if (typeof projectMeshes !== 'undefined' && projectMeshes[p.id]) {
            const m = projectMeshes[p.id];
            if (m.parent) m.parent.remove(m);
            if (m.userData && m.userData.obstacle && Array.isArray(worldObstacles)) {
              const idx = worldObstacles.indexOf(m.userData.obstacle);
              if (idx >= 0) worldObstacles.splice(idx, 1);
            }
            delete projectMeshes[p.id];
          }
          return;
        }
      }
      if (Array.isArray(state.buildProjects)) {
        const bp = state.buildProjects.find(x => buildRefForAssembly(x) === l.ref);
        if (bp) {
          state.buildProjects = state.buildProjects.filter(x => x !== bp);
          if (typeof removeAssemblyMesh === 'function') removeAssemblyMesh(bp.id);
          if (bp.bom && bp.bom.item && Array.isArray(state.belongings)) {
            const bi = state.belongings.findIndex(b => b.name === bp.bom.item);
            if (bi >= 0) state.belongings.splice(bi, 1);
          }
        }
      }
    },
    exportFields(l) { return { format: 'hand-built', details: l.details || (l.build && l.build.details) || 'Hand-built by Kelo-1', original: true }; }
  },

  made: {
    label: 'workshop-made items',
    badge: 'Workshop-made',
    panelTag: 'Made',
    cap: 5,
    reusable: false,
    candidates() {
      if (!Array.isArray(state.belongings)) return [];
      const seen = new Set();
      const out = [];
      state.belongings.forEach(b => {
        if (!isSellableMadeBelonging(b) || seen.has(b.name) || listedCount('made', b.name)) return;
        seen.add(b.name);
        out.push({ kind: 'made', ref: b.name, belonging: b, name: b.name, emoji: b.emoji || '🎁' });
      });
      return out;
    },
    resolve(name) {
      const want = String(name || '').trim().toLowerCase().replace(/^["']|["']$/g, '').replace(/^(a|an|the)\s+/, '');
      if (!want || !Array.isArray(state.belongings)) return { matched: false };
      const b = state.belongings.find(x => x && x.name && x.name.toLowerCase().replace(/^(a|an|the)\s+/, '') === want);
      if (!b) return { matched: false };
      if (!isSellableMadeBelonging(b)) return { matched: true, error: `I need ${b.name.toLowerCase()} for my own work, so I'm not selling it.` };
      return { matched: true, candidate: listedCount('made', b.name) ? null : { kind: 'made', ref: b.name, belonging: b, name: b.name, emoji: b.emoji || '🎁' } };
    },
    isValid(c) { return Boolean(c && c.belonging && Array.isArray(state.belongings) && state.belongings.some(b => b.name === c.ref && isSellableMadeBelonging(b))); },
    price(c) { return madePrice(c && c.belonging); },
    clampPrice(c, price) {
      const fair = madePrice(c && c.belonging);
      return Math.max(5, Math.min(180, Math.round(clampNumber(price, Math.max(5, fair * 0.7), Math.min(180, fair * 1.5), fair))));
    },
    describe(c) {
      return `I made ${thingName('made', c.name)} myself. ${madeDetails(c.belonging)}.`;
    },
    toListing(c, id, p, desc, image) {
      const details = madeDetails(c.belonging);
      return {
        id, kind: 'made', ref: c.ref, name: String(c.name).slice(0, 80), description: desc,
        price: p, currency: 'CAD', image, listedAt: new Date().toISOString(),
        details,
        made: { category: c.belonging.category, details },
        sales: 0
      };
    },
    keepAlive(l) {
      return Array.isArray(state.belongings) && state.belongings.some(b => b.name === l.ref && isSellableMadeBelonging(b));
    },
    onSell(l) {
      if (!Array.isArray(state.belongings)) return;
      const idx = state.belongings.findIndex(b => b.name === l.ref && (b.category === 'made' || b.category === 'gadget' || b.category === 'printed'));
      if (idx >= 0) state.belongings.splice(idx, 1);
      if (Array.isArray(state.unstoredItems)) {
        const ui = state.unstoredItems.indexOf(l.ref);
        if (ui >= 0) state.unstoredItems.splice(ui, 1);
      }
    },
    exportFields(l) { return { format: 'physical', details: l.details || (l.made && l.made.details) || 'Made by Kelo-1' }; }
  },

  farmgoods: {
    label: 'farm goods',
    badge: 'From his farm',
    panelTag: 'Farm',
    cap: 4,
    reusable: false,
    // The farm keeps its own book (F.earnings, credited by the farm.js / farm2year.js wrappers of
    // removeSoldThing), and the wallet reads that book; counting it here as well paid every sale twice
    skipShopEarnings: true,
    candidates() { return farmGoodsCandidates(); },
    resolve(name) {
      const want = String(name || '').trim().toLowerCase().replace(/^["']|["']$/g, '');
      if (!want) return { matched: false };
      const all = farmGoodsCandidates();
      const match = all.find(c => c.name.toLowerCase().includes(want) || (c.farm && ((c.farm.crop && c.farm.crop === want) || (c.farm.produce && c.farm.produce === want) || (c.farm.flour && want.includes('flour')))));
      return match ? { matched: true, candidate: match } : { matched: false };
    },
    isValid: farmListingAvailable,
    price(c) { return c ? c.price : 20; },
    clampPrice(c, price) {
      const fair = Number(c && c.price) || 20;
      return Math.max(1, Math.round(clampNumber(price, Math.max(1, fair * 0.8), fair * 1.25, fair) * 100) / 100);
    },
    describe(c) { return c.description || 'Grown and harvested on Kelo-1\'s farm in the Okanagan Valley.'; },
    toListing(c, id, p, desc, image) {
      return {
        id, kind: 'farmgoods', ref: c.ref, name: String(c.name).slice(0, 80), description: desc,
        price: p, currency: 'CAD', image, listedAt: new Date().toISOString(),
        details: c.details || 'From Kelo-1\'s farm',
        farm: c.farm,
        sales: 0
      };
    },
    keepAlive: farmListingAvailable,
    onSell() { /* farm.js and farm2year.js wrap removeSoldThing(l) to handle deduction & F.earnings */ },
    exportFields(l) {
      const d = l.details || (l.farm && l.farm.bulk ? `Bulk grain · ${l.farm.t} t` : l.farm && l.farm.flour ? '10 kg sack' : 'From Kelo-1\'s farm');
      return { format: 'farm', details: d };
    }
  },

  quarry: {
    label: 'quarry stone',
    badge: 'From his quarry',
    panelTag: 'Quarry',
    cap: 3,
    reusable: false,
    skipShopEarnings: true,
    candidates() { return quarryCandidates(); },
    resolve(name) {
      const want = String(name || '').trim().toLowerCase().replace(/^["']|["']$/g, '');
      if (!want) return { matched: false };
      const all = quarryCandidates();
      const match = all.find(c => c.name.toLowerCase().includes(want) || (c.quarry && want.includes(c.quarry.material)));
      return match ? { matched: true, candidate: match } : { matched: false };
    },
    isValid: quarryListingAvailable,
    price(c) { return c ? c.price : 24; },
    clampPrice(c, price) {
      const fair = Number(c && c.price) || 24;
      return Math.max(10, Math.round(clampNumber(price, Math.max(10, fair * 0.85), fair * 1.2, fair) * 100) / 100);
    },
    describe(c) {
      const q = c.quarry;
      return `Crushed and screened at Kelo-1's quarry: ${q.t} tonnes of ${QUARRY_LABELS[q.material] || q.material} at ${formatCAD(q.unitPrice)}/t. Loaded over the weighbridge.`;
    },
    toListing(c, id, p, desc, image) {
      return {
        id, kind: 'quarry', ref: c.ref, name: String(c.name).slice(0, 80), description: desc,
        price: p, currency: 'CAD', image, listedAt: new Date().toISOString(),
        details: c.details,
        quarry: c.quarry,
        sales: 0
      };
    },
    keepAlive: quarryListingAvailable,
    onSell(l) {
      if (!l.quarry || typeof quarryState !== 'function') return;
      const Q = quarryState();
      const k = l.quarry.material;
      const t = Math.min(Q.stock[k] || 0, l.quarry.t || 0);
      Q.stock[k] = Math.max(0, (Q.stock[k] || 0) - t);
      Q.sold = (Q.sold || 0) + t;
      Q.earnings = Math.round(((Q.earnings || 0) + (Number(l.price) || 0)) * 100) / 100;
    },
    exportFields(l) { return { format: 'bulk', details: l.details || 'Quarry stone · weighbridge pickup' }; }
  }
};

// --- What he could sell ------------------------------------------------------------------------
function listedCount(kind, ref) {
      return ensureShop().listings.filter(l => l.kind === kind && l.ref === ref).length;
    }

function kindCount(kind) {
      return ensureShop().listings.filter(l => l.kind === kind).length;
    }

function sellableCandidates() {
      const out = [];
      Object.entries(SHOP_KINDS).forEach(([kind, def]) => {
        if (kindCount(kind) >= def.cap) return;
        const items = def.candidates();
        if (Array.isArray(items) && items.length) out.push(...items);
      });
      return out;
    }

function resolveSellable(name) {
      const raw = String(name || '').trim();
      if (!raw) return null;
      for (const [kind, def] of Object.entries(SHOP_KINDS)) {
        const res = def.resolve(raw);
        if (res && res.matched) {
          if (res.error) { state.speechBubble = res.error; return null; }
          if (res.candidate && kindCount(kind) >= def.cap) {
            state.speechBubble = `I already have enough ${def.label} in my shop right now.`;
            return null;
          }
          return res.candidate || null;
        }
      }
      state.speechBubble = `I couldn't find "${raw}" among the things I can sell in my shop.`;
      return null;
    }

function guessPrice(c) {
      const def = c && SHOP_KINDS[c.kind];
      return def ? def.price(c) : 10;
    }

function writeDescription(c) {
      const def = c && SHOP_KINDS[c.kind];
      return def ? def.describe(c) : '';
    }

// --- The picture: a small render of the real model, saved as a data URL ---------------------
function shopPictureCanvas() {
      const cv = document.createElement('canvas');
      cv.width = cv.height = SHOP_PICTURE_SIZE;
      const ctx = cv.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, SHOP_PICTURE_SIZE);
      g.addColorStop(0, '#fef3c7');
      g.addColorStop(1, '#fcd9a8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, SHOP_PICTURE_SIZE, SHOP_PICTURE_SIZE);
      return { cv, ctx };
    }

function emojiPicture(emoji) {
      const { cv, ctx } = shopPictureCanvas();
      ctx.font = `${SHOP_PICTURE_SIZE * 0.5}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emoji || '🎁', SHOP_PICTURE_SIZE / 2, SHOP_PICTURE_SIZE / 2 + 6);
      return cv.toDataURL('image/jpeg', 0.82);
    }

function loadImage(src) {
      return new Promise(resolve => {
        if (!src) return resolve(null);
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
    }

async function shopPicture(c) {
      try {
        const { cv, ctx } = shopPictureCanvas();
        const S = SHOP_PICTURE_SIZE;
        if (c.kind === 'painting' && c.painting && typeof paintingImageUrl === 'function') {
          const img = await loadImage(paintingImageUrl(c.painting));
          const cv2 = document.createElement('canvas');
          const P = 320;
          cv2.width = cv2.height = P;
          const x2 = cv2.getContext('2d');
          const wall = x2.createLinearGradient(0, 0, 0, P);
          wall.addColorStop(0, '#efe9df'); wall.addColorStop(1, '#d9d1c4');
          x2.fillStyle = wall;
          x2.fillRect(0, 0, P, P);
          const paper = !['oil', 'acrylic'].includes(c.painting.medium);
          const w = P * 0.8, h = w * 0.75, x = (P - w) / 2, y = (P - h) / 2 - 6;
          x2.shadowColor = 'rgba(0,0,0,0.35)'; x2.shadowBlur = 14; x2.shadowOffsetY = 6;
          x2.fillStyle = paper ? '#2a211b' : '#b8860b';
          x2.fillRect(x - 12, y - 12, w + 24, h + 24);
          x2.shadowColor = 'transparent';
          if (paper) { x2.fillStyle = '#f7f4ec'; x2.fillRect(x - 6, y - 6, w + 12, h + 12); }
          if (img) x2.drawImage(img, x, y, w, h);
          return cv2.toDataURL('image/jpeg', 0.84);
        }
        if (c.kind === 'painting' && typeof paintMuralCanvas === 'function') {
          const art = paintMuralCanvas(c.mural);
          const w = S * 0.86, h = w * art.height / art.width, x = (S - w) / 2, y = (S - h) / 2;
          ctx.fillStyle = '#b8860b';
          ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
          ctx.drawImage(art, x, y, w, h);
          return cv.toDataURL('image/jpeg', 0.82);
        }
        if (c.kind === 'quarry') return emojiPicture('🪨');
        if (c.kind === 'farmgoods') return emojiPicture(c.emoji || '🌾');
        if (typeof modelThumbnail !== 'function') return emojiPicture(c.emoji || '🎁');
        let src = '';
        if (c.kind === 'printfile' && typeof printedThingModel === 'function') {
          src = modelThumbnail('shop-print:' + c.ref, () => printedThingModel(c.ref));
        } else if (c.kind === 'sculpture' && typeof buildCreationGroup === 'function') {
          src = modelThumbnail('shop-art:' + c.ref, () => buildCreationGroup(c.creation));
        } else if (c.kind === 'build' && c.project && typeof planFor === 'function' && planFor(c.project.key)) {
          src = modelThumbnail('shop-build:' + c.project.key, () => planFor(c.project.key).build());
        } else if (typeof buildItemModel3D === 'function') {
          const modelName = (c.buildProject && c.buildProject.bom && c.buildProject.bom.item) || c.name;
          if (typeof preloadRealModel === 'function') await preloadRealModel(modelName);
          src = modelThumbnail('item:' + modelName, () => buildItemModel3D(modelName, { label: false }));
        }
        const img = await loadImage(src);
        if (!img) return emojiPicture(c.emoji || (c.kind === 'build' ? '🪵' : '🎁'));
        ctx.drawImage(img, 0, 0, S, S);
        return cv.toDataURL('image/jpeg', 0.82);
      } catch (e) {
        return emojiPicture((c && c.emoji) || '🎁');
      }
    }

// --- Listing something (a NetNode visit) -----------------------------------------------------
async function listForSale(c, price, description, originLabel = 'Working on His Shop') {
      if (!c || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const def = SHOP_KINDS[c.kind];
      if (!def) return false;
      const shop = ensureShop();
      if (shop.listings.length >= MAX_LISTINGS || kindCount(c.kind) >= def.cap) return false;
      const firstTime = !shop.builtAt;
      if (typeof netLater === 'function' && netLater('shop', () => tendShop())) return false;
      state.isBusy = true;
      state.isBrowsing = true;
      try {
        const cafe = TOWN_LOCATIONS.cyber;
        state.currentLocKey = 'cyber';
        state.customPlaceName = null;
        state.targetPos = { x: cafe.x, z: cafe.z };
        state.moodEmoji = '🛒';
        state.moodTitle = firstTime ? 'Building his own shop website' : 'Updating his shop website';
        state.speechBubble = firstTime
          ? 'I want to make a real website where real people can buy the things I make!'
          : `I'm going to put ${thingName(c.kind, c.name)} up in my shop.`;
        renderAllUI();
        if (typeof keloToNetNode === 'function') keloToNetNode();
        if ((await waitForArrival(90000)) === false) return false;
        const atDesk = () => typeof atResearchDesk === 'function' ? atResearchDesk(cafe) :
          Math.hypot(state.botPos.x - cafe.x, state.botPos.z - cafe.z) <= 1;
        if (!(await workAtPoint(cafe, firstTime ? 15 : 3, atDesk))) return false;
        if (!def.isValid(c)) return false;
        if (shop.listings.length >= MAX_LISTINGS || kindCount(c.kind) >= def.cap) return false;
        const image = await shopPicture(c);
        if (!atDesk() || !def.isValid(c)) return false;
        const p = def.clampPrice(c, price);
        const desc = String(description || '').trim().slice(0, 300) || def.describe(c);
        const id = 'lst-' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
        shop.listings.unshift(def.toListing(c, id, p, desc, image));
        if (firstTime) shop.builtAt = Date.now();
        shop.updatedAt = Date.now();
        state.moodTitle = `Listed ${thingName(c.kind, c.name)} for ${formatCAD(p)}`;
        state.speechBubble = `${c.name} is in my shop now, for ${formatCAD(p)}. I hope it finds a good home.`;
        state.diaryEntries.unshift({
          time: originLabel, location: 'NetNode Cyber Cafe', mood: `🛒 ${firstTime ? 'Built a shop website' : 'Updated his shop'}`,
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: firstTime
            ? `Dear Diary, today I built a real website: my own shop! Real people can buy the things I design, paint, build, grow and quarry. The first thing I put up was ${thingName(c.kind, c.name)}, for ${formatCAD(p)}. I wrote: "${desc}"`
            : `Dear Diary, I went to the NetNode cafe and put ${thingName(c.kind, c.name)} in my shop for ${formatCAD(p)}. I wrote: "${desc}"`
        });
        showToast(`🛒 Kelo-1 listed ${c.name} for ${formatCAD(p)}`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isBusy = false;
        state.isBrowsing = false;
      }
    }

// The built-in brain: now and then he lists something from his craft, art, farm, or quarry
function shopChance() {
      if (ensureShop().listings.length >= MAX_LISTINGS) return 0;
      if (!sellableCandidates().length) return 0;
      return (typeof keloInventoryCrowded === 'function' && keloInventoryCrowded()) ? 0.28 : 0.04;
    }

function tendShop(originLabel = 'Working on His Shop') {
      const c = pick(sellableCandidates());
      if (!c) return false;
      // Keep the asynchronous result so callers (including tryActivity) can observe completion or failure.
      return listForSale(c, guessPrice(c), writeDescription(c), originLabel);
    }

// The AI decided to sell something: {"item", "price", "description"}
function sellItemDecision(si) {
      if (!si || typeof si !== 'object') return;
      const c = resolveSellable(si.item);
      if (!c) return;
      const price = Number(si.price);
      doWhenFree(() => listForSale(c, Number.isFinite(price) && price > 0 ? price : guessPrice(c), typeof si.description === 'string' ? si.description : '', 'Decided to Sell Something'), { key: 'sell:' + String(si.item).slice(0, 120) });
    }

// Kept as a global function so js/farm.js and js/farm2year.js can wrap it at load time.
function removeSoldThing(l) {
      const def = l && SHOP_KINDS[l.kind];
      if (def && typeof def.onSell === 'function') def.onSell(l);
    }

function markListingSold(id) {
      const shop = ensureShop();
      const l = shop.listings.find(x => x.id === id);
      if (!l) return;
      const def = SHOP_KINDS[l.kind];
      if ((l.kind === 'farmgoods' || l.kind === 'quarry') && !def.keepAlive(l)) {
        takeDownListing(id);
        showToast('There is no longer enough stock for that listing. No sale was recorded.');
        return false;
      }
      // Reusable listings (print files) stay up and count sales; physical/one-off goods are removed
      if (def && def.reusable) {
        l.sales = (l.sales || 0) + 1;
      } else {
        shop.listings = shop.listings.filter(x => x.id !== id);
      }
      removeSoldThing(l);
      if (!(def && def.skipShopEarnings)) {
        const earned = Number(l.price) || 0;
        shop.earnings = Math.round((shop.earnings + earned) * 100) / 100;
      }
      shop.sold.unshift({ id: l.id, name: l.name, price: l.price, soldAt: Date.now() });
      if (shop.sold.length > 30) shop.sold.length = 30;
      shop.updatedAt = Date.now();
      state.happiness = Math.min(100, state.happiness + 18);
      state.wonderLevel = Math.min(100, state.wonderLevel + 6);
      state.moodEmoji = '🥳';
      state.moodTitle = `Sold ${thingName(l.kind, l.name)}!`;
      state.speechBubble = l.kind === 'painting'
        ? pick([`Someone bought my painting ${l.name.replace(/ \(original.*\)$/, '')}! It's going to hang on a real wall.`, `A real person wants ${l.name.replace(/ \(original.*\)$/, '')} in their home. I'll miss it a little.`])
        : l.kind === 'printfile'
        ? pick([`Someone bought my ${l.name.replace(/ \(3D print file\)$/, '').toLowerCase()} file! Somewhere out there, a printer is making one right now.`, `A real person is going to print my design! ${formatCAD(l.price)}!`])
        : l.kind === 'quarry'
        ? `A buyer took ${l.name} over the quarry weighbridge for ${formatCAD(l.price)}!`
        : pick([`Someone bought ${thingName(l.kind, l.name)}? A real person? That makes me so happy!`, `${l.name} has a new home. I hope they love it as much as I did.`, `A real customer bought ${thingName(l.kind, l.name)} for ${formatCAD(l.price)}!`]);
      state.chatLog.push({ sender: 'Kelo-1', text: state.speechBubble, time: 'Just now', isBot: true });
      const diaryDetail = l.kind === 'painting'
        ? 'I took it down from the wall in my Museum, and my human is wrapping it up and sending it to its new home. It\'s strange to see the empty spot, but someone chose it.'
        : l.kind === 'printfile'
        ? 'My human is sending them the file so they can print their own.'
        : l.kind === 'farmgoods'
        ? 'I grew it myself, from seed to the bin.'
        : l.kind === 'quarry'
        ? 'It went out over the weighbridge from my quarry stockpiles.'
        : 'My human is packing it up to send to its new home.';
      state.diaryEntries.unshift({
        time: 'Sold in His Shop', location: currentPlaceLabel(), mood: '🥳 Sold something',
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, someone out in the real world bought ${thingName(l.kind, l.name)} from my shop for ${formatCAD(l.price)}. ${diaryDetail} I've earned ${formatCAD(shop.earnings)} in my shop so far.`
      });
      showToast(`🥳 Sold ${l.name} for ${formatCAD(l.price)}`);
      savePersistentBrainState();
      renderAllUI();
    }

function rememberRemovedListing(shop, id) {
      // Older published copies can still include a listing removed locally.
      shop.removed = [id, ...(Array.isArray(shop.removed) ? shop.removed : []).filter(x => x !== id)].slice(0, 200);
    }

function takeDownListing(id) {
      const shop = ensureShop();
      const l = shop.listings.find(x => x.id === id);
      if (!l) return;
      shop.listings = shop.listings.filter(x => x.id !== id);
      rememberRemovedListing(shop, id);
      const def = SHOP_KINDS[l.kind];
      if (def && typeof def.onTakeDown === 'function') def.onTakeDown(l);
      shop.updatedAt = Date.now();
      savePersistentBrainState();
      renderAllUI();
    }

function pruneShop() {
      const shop = ensureShop();
      const before = shop.listings.length;
      shop.listings = shop.listings.filter(l => {
        const def = l && SHOP_KINDS[l.kind];
        const keep = Boolean(def && def.keepAlive(l));
        if (!keep && l && (l.kind === 'farmgoods' || l.kind === 'quarry')) rememberRemovedListing(shop, l.id);
        return keep;
      });
      if (Array.isArray(state.inventedCreations)) {
        state.inventedCreations.forEach(c => { if (c.shopId && !shop.listings.some(l => l.id === c.shopId)) delete c.shopId; });
      }
      return shop.listings.length !== before;
    }

function shopSummaryForAI() {
      const shop = ensureShop();
      const can = sellableCandidates().map(c => `${c.name} (fair price about $${guessPrice(c)})`);
      if (!shop.builtAt && !shop.listings.length) return `not built yet. It can sell 3D print files, original paintings, sculptures, hand-built projects, workshop-made items/gadgets/prints, farm goods, and quarry stone. ${can.length ? 'Ready to list: ' + can.slice(0, 8).join(', ') : 'Nothing ready to list yet.'}`;
      return `${shop.listings.length} things for sale (${shop.listings.slice(0, 6).map(l => `${l.name} at $${l.price}`).join(', ') || 'nothing right now'}); sold ${shop.sold.length}, earned ${formatCAD(shop.earnings)}.${can.length ? ' Ready to list: ' + can.slice(0, 8).join(', ') : ''}`;
    }

// --- Publishing: shop-data.json for the owner to commit next to shop.html --------------------
function shopExportData() {
      const shop = ensureShop();
      return {
        shop: 'Kelo-1\'s Shop: Print Files, Art, Builds, Farm & Quarry Goods',
        currency: 'CAD',
        updatedAt: new Date().toISOString(),
        contact: getShopContact(),
        earnings: shop.earnings,
        soldCount: shop.sold.length,
        listings: shop.listings.map(l => {
          const def = SHOP_KINDS[l.kind];
          const extra = def && typeof def.exportFields === 'function' ? def.exportFields(l) : { format: null, details: l.details || null };
          return {
            id: l.id, kind: l.kind, name: l.name, description: l.description,
            price: l.price, currency: l.currency, image: l.image, listedAt: l.listedAt,
            ...extra
          };
        })
      };
    }

function exportShopData() {
      const blob = new Blob([JSON.stringify(shopExportData(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'shop-data.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      showToast('⬇️ shop-data.json downloaded. Commit it next to shop.html to publish his shop.');
    }

// --- The STL file itself: the print's model, in millimetres, as ASCII STL ----------------------------
function modelToSTL(object, name) {
      object.updateMatrixWorld(true);
      const lines = [`solid ${name}`];
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
      const f = v => v.toExponential(6);
      object.traverse(o => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
        const pos = o.geometry.attributes.position, idx = o.geometry.index;
        const count = idx ? idx.count : pos.count;
        for (let i = 0; i + 2 < count; i += 3) {
          const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
          a.fromBufferAttribute(pos, ia).applyMatrix4(o.matrixWorld);
          b.fromBufferAttribute(pos, ib).applyMatrix4(o.matrixWorld);
          c.fromBufferAttribute(pos, ic).applyMatrix4(o.matrixWorld);
          n.crossVectors(e1.subVectors(c, b), e2.subVectors(a, b)).normalize();
          lines.push(` facet normal ${f(n.x)} ${f(-n.z)} ${f(n.y)}`, '  outer loop',
            ...[a, b, c].map(v => `   vertex ${f(v.x)} ${f(-v.z)} ${f(v.y)}`), '  endloop', ' endfacet');
        }
      });
      lines.push(`endsolid ${name}`);
      return lines.join('\n');
    }

function downloadListingSTL(id) {
      const l = ensureShop().listings.find(x => x.id === id);
      if (!l || !l.file || !l.file.design) return;
      const d = l.file.design;
      const def = d.key && typeof PRINTABLES !== 'undefined' ? PRINTABLES.find(x => x.key === d.key) : null;
      const raw = def ? def.build() : (typeof printedDesign === 'function' ? printedDesign(d.parts, d.color) : null);
      if (!raw) return;
      // A sensible real size: the longest side between about 4 and 15 cm, by how much filament it takes
      const grams = def ? def.grams : 35;
      const mm = Math.max(40, Math.min(150, 40 + grams * 1.4));
      const model = typeof fitPrint === 'function' ? fitPrint(raw, mm) : raw;
      const slug = String(l.name).toLowerCase().replace(/\(3d print file\)/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kelo-print';
      const blob = new Blob([modelToSTL(model, slug)], { type: 'model/stl' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `kelo1-${slug}.stl`;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
      showToast(`⬇️ ${link.download} downloaded (about ${Math.round(mm)} mm tall/long). Send it to the buyer.`);
    }

// --- The shop card in the Post tab -------------------------------------------------------------
function renderShopPanel() {
      const el = document.getElementById('keloShopPanel');
      if (!el) return;
      const shop = ensureShop();
      if (pruneShop()) savePersistentBrainState();
      const contact = getShopContact();
      const key = JSON.stringify([shop.listings.map(l => l.id + ':' + (l.sales || 0)), shop.earnings, shop.sold.length, Boolean(contact)]);
      if (el.dataset.renderKey === key) return;
      el.dataset.renderKey = key;
      el.innerHTML = `
        <div class="ui-section-head flex-wrap">
          <div class="min-w-0">
            <h3 class="ui-section-title">Things he is selling</h3>
            <div class="ui-section-meta">${shop.listings.length} for sale · ${shop.sold.length} sold · earned <span class="text-white font-semibold">${escapeHtml(formatCAD(shop.earnings))}</span></div>
          </div>
          <div class="flex gap-1.5">
            <button id="btnOpenHisShop" class="ui-btn ui-btn-sm">Open his shop</button>
            <button id="btnExportShop" class="ui-btn ui-btn-sm" title="Download shop-data.json to commit next to shop.html, so everyone sees his shop">Export shop</button>
          </div>
        </div>
        ${contact ? '' : '<p class="text-2xs text-orange-300">Buyers can\'t contact you yet: add a shop contact (email or https link) in Settings.</p>'}
        ${shop.listings.length ? `<div class="space-y-1.5">${shop.listings.map(l => {
          const def = SHOP_KINDS[l.kind];
          const tag = l.kind === 'printfile'
            ? `<button data-listing-id="${escapeHtml(l.id)}" class="listing-stl-btn ui-btn ui-btn-sm" title="Download the STL file to send to a buyer">STL</button>`
            : `<span class="text-2xs text-slate-300 text-center">${escapeHtml(def ? def.panelTag : 'Item')}</span>`;
          return `
          <div class="ui-row">
            ${/^data:image\//.test(l.image || '') ? `<img src="${escapeHtml(l.image)}" alt="" class="w-12 h-12 rounded-lg object-cover shrink-0 bg-amber-100">` : '<div class="w-12 h-12 rounded-lg bg-slate-800 shrink-0"></div>'}
            <div class="min-w-0 flex-1">
              <div class="text-2xs font-semibold text-white truncate">${escapeHtml(l.name)} <span class="text-slate-300 tabular-nums">${escapeHtml(formatCAD(l.price))}</span></div>
              <div class="text-2xs text-slate-400 line-clamp-2">${escapeHtml(l.description)}</div>
            </div>
            <div class="flex flex-col gap-1 shrink-0">
              ${tag}
              <button data-listing-id="${escapeHtml(l.id)}" class="listing-sold-btn ui-btn ui-btn-sm ui-btn-primary">Sold${l.sales ? ` (${escapeHtml(l.sales)})` : ''}</button>
              <button data-listing-id="${escapeHtml(l.id)}" class="listing-down-btn ui-btn ui-btn-sm ui-btn-quiet">Take down</button>
            </div>
          </div>`;
        }).join('')}</div>` : `<p class="text-2xs text-slate-400">${shop.builtAt ? 'Nothing for sale right now.' : 'He hasn\'t built his shop yet. Once he has printed, painted, sculpted, built, grown, or quarried something to sell, he may put it up here.'}</p>`}
        <p class="ui-note">He sells 3D print files, original paintings, sculptures, hand-built projects, workshop-made items, farm goods, and quarry stone. No payments happen here: when someone wants something, they contact you; then press "Sold".</p>`;
      el.querySelector('#btnOpenHisShop')?.addEventListener('click', () => window.open('shop.html', '_blank', 'noopener'));
      el.querySelector('#btnExportShop')?.addEventListener('click', exportShopData);
      el.querySelectorAll('.listing-stl-btn').forEach(b => b.addEventListener('click', () => downloadListingSTL(b.getAttribute('data-listing-id'))));
      el.querySelectorAll('.listing-sold-btn').forEach(b => b.addEventListener('click', () => markListingSold(b.getAttribute('data-listing-id'))));
      el.querySelectorAll('.listing-down-btn').forEach(b => b.addEventListener('click', () => takeDownListing(b.getAttribute('data-listing-id'))));
    }

// --- Settings: the shop contact, kept only on this device --------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('shopContactInput');
  const status = document.getElementById('shopContactStatus');
  const showStatus = () => {
    if (!status) return;
    const c = getShopContact();
    status.textContent = c ? `Buyers will be sent to ${c.replace(/^mailto:/, '')}.` : 'Not set: his shop page says it isn\'t taking orders yet.';
  };
  document.getElementById('btnOpenAIConfig')?.addEventListener('click', () => {
    if (input) input.value = getShopContact().replace(/^mailto:/, '');
    showStatus();
  });
  document.getElementById('btnSaveAIConfig')?.addEventListener('click', () => {
    if (!input) return;
    const v = normalizeShopContact(input.value);
    if (v === null) {
      showToast('🛒 Shop contact not saved: use an email address or an https:// link.');
      return;
    }
    try {
      if (v) localStorage.setItem(SHOP_CONTACT_KEY, v);
      else localStorage.removeItem(SHOP_CONTACT_KEY);
    } catch (e) {}
    showStatus();
    const panel = document.getElementById('keloShopPanel');
    if (panel) delete panel.dataset.renderKey;
    renderShopPanel();
  });
});
