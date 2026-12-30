// Kelo-bot-1 — js/orders.js
// Digital Virtual Orders Board: remote requests arriving digitally (no townspeople/NPCs).
// Generates periodic game-time orders based on SHOP_KINDS and actual inventory (farm2 stores,
// quarry stock above its reserve, 3D printer designs, workshop-made items).
// His one-of-a-kind creations (paintings, sculptures, hand-built projects) are never offered here:
// they leave his world only when a real buyer pays and the owner marks the shop listing Sold.
// Physical orders are taken out by Kelo himself (the Post Office, or the quarry weighbridge for stone)
// and fulfilled only once he is there. He is paid the fair price (the same price his own shop, farm
// stand or weighbridge asks), booked once under the business it came from (vorderBook): stone in the
// quarry's book and farm goods in the farm's, which the wallet's watcher credits (js/lawallet.js), and
// workshop items and print files straight into the wallet under 'shop' (state.shop stays the book of
// the real website's sales).

const VORDER_MAX_OPEN = 6;
const VORDER_MAX_COMPLETED = 25;
const VORDER_GEN_INTERVAL_HOURS = 3;
// Requirement types that once offered his one-of-a-kind creations; open orders for them are dropped
const VORDER_RETIRED_REQS = ['painting', 'sculpture', 'build_project', 'build_assembly'];
// How close (beyond the spot's own arrival radius) he must be to hand an order over
const VORDER_HANDOVER_M = 3;

// What an order is called on the board and in his diary (orders arrive online; no named buyers)
const VORDER_KIND_LABEL = { farmgoods: 'online farm order', quarry: 'online stone order', made: 'online workshop order', printed: 'online 3D print order', printfile: 'online print file order' };
function vorderLabel(order) { return VORDER_KIND_LABEL[order && order.kind] || 'online order'; }

function vorderWorldHours() {
  if (typeof worldNow === 'function') {
    const w = worldNow();
    return (Math.max(1, Number(w.day) || 1) - 1) * 24 + (Number(w.hour) || 0);
  }
  return Date.now() / (1000 * 60 * 30);
}

function vorderFormatDeadline(expiresAtHour) {
  const rem = Math.max(0, (Number(expiresAtHour) || 0) - vorderWorldHours());
  if (rem < 1) return `${Math.max(1, Math.round(rem * 60))}m left`;
  if (rem < 24) return `${Math.round(rem)}h left`;
  const days = Math.floor(rem / 24);
  const hrs = Math.round(rem % 24);
  return hrs ? `${days}d ${hrs}h left` : `${days}d left`;
}

function vorderMoney(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return typeof formatCAD === 'function' ? formatCAD(v) : `$${v.toFixed(2)} CAD`;
}

function vorderDefaultState() {
  return { v: 5, open: [], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
}

function vorderEnsureState() {
  if (typeof state === 'undefined' || !state) return vorderDefaultState();
  if (!state.vorders || typeof state.vorders !== 'object' || Array.isArray(state.vorders)) {
    state.vorders = vorderDefaultState();
  }
  const V = state.vorders;
  if (!Number.isFinite(V.v)) V.v = 1;
  if (!Array.isArray(V.open)) V.open = [];
  if (!Array.isArray(V.completed)) V.completed = [];
  if (!Number.isFinite(V.earned)) V.earned = 0;
  if (!Number.isFinite(V.lastGenHour)) V.lastGenHour = -1;
  if (!Number.isFinite(V.seq)) V.seq = 0;
  V.open = V.open.filter(o => o && typeof o === 'object' && o.id && Array.isArray(o.reqs)
    && !o.reqs.some(r => r && VORDER_RETIRED_REQS.includes(r.type))).slice(0, VORDER_MAX_OPEN);
  V.completed = V.completed.filter(c => c && typeof c === 'object' && c.id).slice(0, VORDER_MAX_COMPLETED);
  if (V.v < 2) vorderMigrateShopBook(V);
  if (V.v < 3) vorderMigrateFairPrice(V);
  if (V.v < 4) vorderMigrateLostPayouts(V);
  if (V.v === 4) vorderMigrateLight(V);
  return V;
}

// v1 paid orders into state.shop (earnings and '[Order]' rows in sold), which shop-data.json publishes
// as the real website's sales. Take them back out of that book once. The wallet keeps what it was
// already credited (walletWatch only moves its mark when a total goes down).
function vorderMigrateShopBook(V) {
  const shop = state.shop;
  if (shop && typeof shop === 'object' && !Array.isArray(shop)) {
    if (Array.isArray(shop.sold)) shop.sold = shop.sold.filter(x => !(x && typeof x.name === 'string' && x.name.startsWith('[Order] ')));
    const paid = Math.max(0, Number(V.earned) || 0);
    if (paid > 0 && Number.isFinite(Number(shop.earnings))) {
      shop.earnings = Math.max(0, Math.round((Number(shop.earnings) - paid) * 100) / 100);
    }
  }
  V.v = 2;
}

// v2 orders carried a made-up premium (18-30 % over the fair price) and an invented buyer: open ones now
// pay their fair price, and the buyer names are dropped (completed ones keep what was really paid)
function vorderMigrateFairPrice(V) {
  V.open.forEach(o => {
    if (Number.isFinite(Number(o.fairPrice)) && Number(o.fairPrice) > 0) o.payout = vorderFair(o.fairPrice);
    delete o.premiumPct;
    delete o.channel;
  });
  V.completed.forEach(c => { delete c.channel; });
  V.v = 3;
}

// v3 saves: until js/lawallet.js moved into the main bundle, a workshop order (anything but stone and farm
// goods) fulfilled while the LA expansion was not loaded paid nothing (vorderBook found no walletEarn).
// Credit those once. A completed order counts as already paid if the ledger has its 'Online order: <title>'
// row; if the ledger is full (80 rows, older rows dropped) nothing is credited, so no order is ever paid twice.
// Only orders completed after v3 reached main (merge cf410a2) count: older ones were paid through the shop
// book (v1), which the v1 -> v2 migration and the wallet's own first-run migration already settled.
const VORDER_V3_LIVE_AT = Date.parse('2026-12-07T14:14:56Z');
function vorderMigrateLostPayouts(V) {
  const W = typeof walletState === 'function' ? walletState() : null;
  if (!W) return;   // (no wallet in this context: try again next time)
  const full = W.ledger.length >= 80;
  const paid = new Map();
  W.ledger.forEach(e => { if (e && e.source === 'shop' && typeof e.note === 'string') paid.set(e.note, (paid.get(e.note) || 0) + 1); });
  V.completed.slice().reverse().forEach(c => {
    if (c.booked !== undefined) return;
    if (c.kind === 'quarry' || c.kind === 'farmgoods' || !(Number(c.completedAt) >= VORDER_V3_LIVE_AT)) { c.booked = true; return; }
    const note = `Online order: ${c.title}`;
    if (paid.get(note) > 0) { paid.set(note, paid.get(note) - 1); c.booked = true; return; }
    if (full) { c.booked = 'unknown'; return; }
    const amount = vorderFair(c.payout);
    c.booked = amount > 0 && walletEarn(amount, 'shop', `${note} (paid late)`) ? 'late' : true;
  });
  V.v = 4;
}

// He takes a physical order out in his arms, so none weighs more than he can hold ("Delivering: Farm order: 20x hay" was half a tonne of hay, and
// nothing in his hands). Hay and beef are no goods for the post: the stand and the website sell them
const VORDER_CARRY_KG = 25, VORDER_NOT_BY_POST = ['hay', 'beef'];
function vorderUnitKg(r) {
  if (!r) return 0;
  if (r.type === 'farm_produce') return { eggs: 0.75, milk: 1.5 }[r.key] || (typeof FARM_RETAIL !== 'undefined' && FARM_RETAIL[r.key] && FARM_RETAIL[r.key].kg) || 1;   // (a dozen in its carton; a litre in its glass bottle)
  if (r.type === 'farm_flour') return 10;
  const w = r.type === 'belonging' && typeof heavyWeigh === 'function' ? heavyWeigh(r.name) : null;
  return w ? w.kg : 0;
}
function vorderKg(order) { return order.reqs.reduce((kg, r) => kg + vorderUnitKg(r) * (Number(r && r.need) || 1), 0); }
function vorderTooHeavy(name) { return vorderUnitKg({ type: 'belonging', name }) > VORDER_CARRY_KG; }
// v4 farm orders: hay and beef off them, and of the rest no more than he can carry, at the same price each
function vorderMigrateLight(V) {
  V.v = 5;
  const price = r => (typeof FARM_RETAIL !== 'undefined' && (FARM_RETAIL[r.type === 'farm_flour' ? 'flour' : r.key] || {}).price) || 0;
  V.open = V.open.filter(o => {
    if (o.kind !== 'farmgoods') return true;
    const was = o.reqs.reduce((t, r) => t + price(r) * (Number(r.need) || 1), 0), n0 = JSON.stringify(o.reqs);
    o.reqs = o.reqs.filter(r => r && !(r.type === 'farm_produce' && VORDER_NOT_BY_POST.includes(r.key)));
    if (!o.reqs.length) return false;
    if (vorderKg(o) > VORDER_CARRY_KG) o.reqs.forEach(r => { r.need = Math.max(1, Math.min(Number(r.need) || 1, Math.floor(VORDER_CARRY_KG / o.reqs.length / vorderUnitKg(r) + 1e-6))); });
    if (JSON.stringify(o.reqs) === n0) return true;
    const now = o.reqs.reduce((t, r) => t + price(r) * r.need, 0);
    if (was > 0) o.payout = o.fairPrice = vorderFair((Number(o.payout) || was) * now / was);
    const what = o.reqs.map(r => (r.type === 'farm_flour' ? `${r.need}× 10 kg stone-ground flour` : `${r.need}× ${r.key}`)).join(' and ');
    o.title = o.reqs[0].type === 'farm_flour' ? what : `Farm order: ${what}`; o.note = `Online farm order, packed fresh from the farm: ${what}.`;
    return true;
  });
}

// Stone he can let go: everything above the reserve the quarry keeps on each pile
function vorderQuarryAvailable(mat) {
  const Q = typeof quarryState === 'function' ? quarryState() : null;
  if (!Q || !Q.stock) return 0;
  const keep = typeof QUARRY_RESERVE_T !== 'undefined' ? QUARRY_RESERVE_T : 200;
  return Math.max(0, Math.floor((Q.stock[mat] || 0) - keep));
}

function vorderIsExpired(order) {
  return Boolean(order && Number.isFinite(order.expiresAtHour) && vorderWorldHours() >= order.expiresAtHour);
}

// An order that is declined, ran out or was filled from his shelves takes its Workshop job off the queue, unless he
// has started it (orders accepted before the job's id was kept: the queued job for the same thing)
function vorderDropWorkshopJob(order) {
  if (!order || !order.queuedWorkshop || typeof workshopState !== 'function' || typeof workshopCancelJob !== 'function') return false;
  const job = workshopState().queue.find(q => q && q.status === 'queued' && vorderOwnsJob(order, q));
  return Boolean(job && workshopCancelJob(job.id));
}
function vorderOwnsJob(order, q) {
  if (order.workshopJobId) return q.id === order.workshopJobId;
  const make = order.workshopMake || (order.reqs && order.reqs[0] && order.reqs[0].name) || order.title;
  return q.machine === order.workshopMachine && Boolean(q.job && q.job.make === make);
}
// The board's order a queued Workshop job is for, or null
function vorderForJob(q) { return vorderEnsureState().open.find(o => o.queuedWorkshop && vorderOwnsJob(o, q)) || null; }

// The name a machine gives a thing: its plan's own, so what he makes answers the order. Printer plans put their
// own words in front ("An FDM-printed PETG ..."), so those come off what he is asked to make.
const VORDER_PRINTERS = new Set(['fdm', 'sla', 'dlp', 'msla', 'sls', 'mjf', 'polyjet', 'lom']);   // (metal prints cost far more than a board order pays)
function vorderMakeFor(machine, product) {
  const make = VORDER_PRINTERS.has(machine.key) ? product.replace(/^(an?|the)\s+/i, '').replace(/^\S+-(printed|built)\s+/i, '') : product;
  const plan = typeof machine.plan === 'function' ? machine.plan({ make }) : null;
  return { make, name: plan && plan.product || product };
}

function vorderPruneExpired() {
  const V = vorderEnsureState();
  const before = V.open.length;
  const nowH = vorderWorldHours();
  V.open = V.open.filter(o => {
    const keep = !Number.isFinite(o.expiresAtHour) || o.expiresAtHour > nowH;
    if (!keep) vorderDropWorkshopJob(o);
    return keep;
  });
  return V.open.length !== before;
}

// --- Requirement inventory checks -----------------------------------------------------------

function vorderReqHave(req) {
  if (!req || !req.type) return 0;
  try {
    if (req.type === 'farm_produce') {
      return typeof farm2StoreUnits === 'function' ? Math.max(0, Math.floor(farm2StoreUnits(req.key))) : 0;
    }
    if (req.type === 'farm_flour') {
      const F = typeof farmState === 'function' ? farmState() : null;
      return F ? Math.max(0, Math.floor((F.flour || 0) / 10)) : 0;
    }
    if (req.type === 'farm_grain') {
      const F = typeof farmState === 'function' ? farmState() : null;
      const t = F && F.bins && F.bins[req.crop] ? (F.bins[req.crop].t || 0) : 0;
      const reserve = typeof farm2GrainReserveT === 'function' ? farm2GrainReserveT(req.crop) : 0;
      return Math.max(0, Math.floor((t - reserve) * 10 + 1e-6) / 10);
    }
    if (req.type === 'quarry') {
      return vorderQuarryAvailable(req.material);
    }
    if (req.type === 'belonging') {
      if (!Array.isArray(state.belongings)) return 0;
      return state.belongings.filter(b => b && b.name && b.name.toLowerCase() === String(req.name || '').toLowerCase()
        && (typeof isSellableMadeBelonging !== 'function' || isSellableMadeBelonging(b))).length;
    }
    if (req.type === 'printfile') {
      return typeof printDesignFor === 'function' && printDesignFor(req.ref) ? 1 : 0;
    }
  } catch (e) {
    return 0;
  }
  return 0;
}

function vorderCanFulfil(order) {
  if (!order || vorderIsExpired(order) || !Array.isArray(order.reqs) || !order.reqs.length) return false;
  // Multiple lines can draw on the same bin, case, or stockpile.
  const claimed = new Map();
  return order.reqs.every(r => {
    if (!r) return false;
    const need = Number(r.need ?? 1);
    if (!Number.isFinite(need) || need <= 0) return false;
    if (r.type === 'printfile') return vorderReqHave(r) >= need;
    const item = { farm_produce: r.key, farm_grain: r.crop, quarry: r.material,
      belonging: String(r.name || '').toLowerCase() }[r.type];
    const key = r.type + ':' + (item || '');
    const total = (claimed.get(key) || 0) + need;
    claimed.set(key, total);
    return vorderReqHave(r) + 1e-6 >= total;
  });
}

// --- Candidate order builders (based on SHOP_KINDS & actual world inventory) ----------------

function vorderHasOpenRef(ref) {
  if (!ref) return false;
  const V = vorderEnsureState();
  return V.open.some(o => o.ref === ref || o.reqs.some(r => r.ref === ref));
}

// The fair price, to the cent: what his own shop, farm stand or weighbridge would ask
function vorderFair(fairPrice) {
  return Math.round((Number(fairPrice) || 0) * 100) / 100;
}

function vorderBuildCandidates() {
  const out = [];

  // 1. Farm produce boxes (eggs, milk, veg, fruit, beef, hay, flour, grain)
  if (typeof farmState === 'function' && typeof FARM_RETAIL !== 'undefined') {
    const F = farmState();
    if (typeof FARM2_CASE !== 'undefined' && typeof farm2StoreUnits === 'function') {
      // (he carries it to the Post Office himself, VORDER_CARRY_KG in all)
      const most = (k, kg) => Math.max(1, Math.min(FARM2_CASE[k] || 4, Math.floor(farm2StoreUnits(k)), Math.floor(kg / vorderUnitKg({ type: 'farm_produce', key: k }) + 1e-6)));
      const stocked = Object.keys(FARM2_CASE).filter(k => FARM_RETAIL[k] && !VORDER_NOT_BY_POST.includes(k) && farm2StoreUnits(k) >= 1);
      if (stocked.length >= 2) {
        const a = stocked[Math.floor(Math.random() * stocked.length)];
        const others = stocked.filter(k => k !== a);
        const b = others[Math.floor(Math.random() * others.length)];
        const qtyA = most(a, VORDER_CARRY_KG / 2);
        const qtyB = most(b, VORDER_CARRY_KG / 2);
        const fair = (FARM_RETAIL[a].price * qtyA) + (FARM_RETAIL[b].price * qtyB);
        out.push({
          kind: 'farmgoods',
          ref: `vorder-farmbox-${a}-${b}`,
          title: `Farm produce box (${a} & ${b})`,
          emoji: '🧺',
          note: `Digital produce box request: ${qtyA}× ${a} and ${qtyB}× ${b}, packed fresh from the farm.`,
          fairPrice: Math.round(fair * 100) / 100,
          payout: vorderFair(fair),
          durationHours: 18,
          reqs: [
            { type: 'farm_produce', key: a, label: FARM_RETAIL[a].label, need: qtyA, unit: '×' },
            { type: 'farm_produce', key: b, label: FARM_RETAIL[b].label, need: qtyB, unit: '×' }
          ]
        });
      } else if (stocked.length === 1) {
        const k = stocked[0];
        const qty = most(k, VORDER_CARRY_KG);
        const fair = FARM_RETAIL[k].price * qty;
        out.push({
          kind: 'farmgoods',
          ref: `vorder-farm-${k}`,
          title: `Farm order: ${qty}× ${k}`,
          emoji: (typeof FARM_EMOJI !== 'undefined' && FARM_EMOJI[k]) || '🌾',
          note: `Remote farm box order for ${FARM_RETAIL[k].label.toLowerCase()}.`,
          fairPrice: Math.round(fair * 100) / 100,
          payout: vorderFair(fair),
          durationHours: 18,
          reqs: [{ type: 'farm_produce', key: k, label: FARM_RETAIL[k].label, need: qty, unit: '×' }]
        });
      }
    }
    if ((F.flour || 0) >= 10 && FARM_RETAIL.flour) {
      const bags = Math.min(Math.floor(VORDER_CARRY_KG / 10), Math.floor(F.flour / 10));
      const fair = FARM_RETAIL.flour.price * bags;
      out.push({
        kind: 'farmgoods',
        ref: 'vorder-farm-flour',
        title: `${bags}× 10 kg stone-ground flour`,
        emoji: '🫓',
        note: 'Digital bakery order for whole-wheat stone-ground flour.',
        fairPrice: fair,
        payout: vorderFair(fair),
        durationHours: 20,
        reqs: [{ type: 'farm_flour', label: FARM_RETAIL.flour.label, need: bags, unit: 'bags' }]
      });
    }
  }

  // 2. Quarry aggregate / gravel / fines tonnes, only from what lies above each pile's reserve
  if (typeof quarryState === 'function') {
    const Q = quarryState();
    const prices = typeof QUARRY_PRICE !== 'undefined' ? QUARRY_PRICE : { aggregate: 22, gravel: 18, fines: 12 };
    const labels = typeof QUARRY_LABELS !== 'undefined' ? QUARRY_LABELS : { aggregate: '20 mm crushed aggregate', gravel: 'pit-run gravel', fines: 'quarry fines' };
    ['aggregate', 'gravel', 'fines'].forEach(mat => {
      const stock = vorderQuarryAvailable(mat);
      if (stock < 5 && Q.stage < 5) return;
      const t = stock >= 5 ? Math.min(18, Math.max(5, Math.floor(stock * 0.4))) : 8;
      const unitP = prices[mat] || 18;
      const fair = Math.round(t * unitP * 100) / 100;
      out.push({
        kind: 'quarry',
        ref: `vorder-quarry-${mat}`,
        title: `${t} t ${labels[mat] || mat}`,
        emoji: '🪨',
        note: `Remote civil dispatch for ${t} tonnes of ${labels[mat] || mat}.`,
        fairPrice: fair,
        payout: vorderFair(fair),
        durationHours: 24,
        reqs: [{ type: 'quarry', material: mat, label: labels[mat] || mat, need: t, unit: 't' }]
      });
    });
  }

  // 3. (Hand-built projects are his own creations: only real buyers through the shop)

  // 4. Workshop-made items & physical 3D prints (SHOP_KINDS.made + queueable workshop items)
  if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.made) {
    SHOP_KINDS.made.candidates().filter(c => !vorderTooHeavy(c.name)).forEach(c => {
      const fair = SHOP_KINDS.made.price(c);
      const isPrint = c.belonging && c.belonging.category === 'printed';
      out.push({
        kind: isPrint ? 'printed' : 'made',
        ref: `vorder-made-${c.ref}`,
        title: `${isPrint ? '3D print' : 'Workshop'} order: ${c.name}`,
        emoji: c.emoji || (isPrint ? '🖨️' : '⚙️'),
        note: `Digital order for ${c.name.toLowerCase()}.`,
        fairPrice: fair,
        payout: vorderFair(fair),
        durationHours: 20,
        reqs: [{ type: 'belonging', name: c.name, category: c.belonging ? c.belonging.category : 'made', label: c.name, need: 1, unit: '×' }]
      });
    });
  }

  // 5. Digital 3D print files (SHOP_KINDS.printfile)
  if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.printfile) {
    SHOP_KINDS.printfile.candidates().slice(0, 3).forEach(c => {
      const fair = SHOP_KINDS.printfile.price(c);
      out.push({
        kind: 'printfile',
        ref: `vorder-stl-${c.ref}`,
        title: `Digital STL: ${c.name.replace(/\s*\(3D print file\)$/i, '')}`,
        emoji: '📐',
        note: `Instant digital STL request for ${c.name.toLowerCase()}.`,
        fairPrice: fair,
        payout: vorderFair(fair),
        durationHours: 14,
        reqs: [{ type: 'printfile', ref: c.ref, label: c.name, need: 1, unit: 'STL' }]
      });
    });
  }

  // 6. (Paintings and sculptures are his own creations: only real buyers through the shop)

  // 7. Queueable workshop / 3D print request if board has room (lets Kelo queue via workshopQueueJob)
  if (typeof WORKSHOP_MACHINES !== 'undefined') {
    // (only things he could hand over: a pedal or a drone frame counts as a vehicle or a tool, never as sold stock,
    // and a figure is art: he takes it to his Museum)
    const queueable = Object.values(WORKSHOP_MACHINES).filter(m => m && Array.isArray(m.products) && (m.kind === 'wood' || VORDER_PRINTERS.has(m.key)))
      .flatMap(m => m.products.map(p => ({ m, ...vorderMakeFor(m, p) })))
      .filter(x => typeof isSellableMadeBelonging !== 'function' || isSellableMadeBelonging({ name: x.name, category: 'made' })
        && !(typeof itemKindOf === 'function' && (itemKindOf(x.name) || {}).art) && !vorderTooHeavy(x.name));
    if (queueable.length) {
      const { m, make, name: prod } = queueable[Math.floor(Math.random() * queueable.length)];
      const isPrint = VORDER_PRINTERS.has(m.key);
      const fair = isPrint ? 14 : 34;
      out.push({
        kind: isPrint ? 'printed' : 'made',
        ref: `vorder-wk-${m.key}-${prod}`,
        title: `Custom ${isPrint ? '3D print' : 'workshop'} build: ${prod}`,
        emoji: m.emoji || '🛠️',
        note: `Digital request to make ${isPrint ? prod : prod.toLowerCase()} in the Workshop.`,
        fairPrice: fair,
        payout: vorderFair(fair),
        durationHours: 24,
        workshopMachine: m.key,
        workshopMake: make,
        reqs: [{ type: 'belonging', name: prod, category: 'made', label: prod, need: 1, unit: '×' }]
      });
    }
  }

  return out.filter(c => !vorderHasOpenRef(c.ref));
}

function vorderGenerateBatch(maxToAdd = 2) {
  const V = vorderEnsureState();
  vorderPruneExpired();
  if (V.open.length >= VORDER_MAX_OPEN) return 0;
  const candidates = vorderBuildCandidates();
  if (!candidates.length) return 0;

  // Shuffle candidates
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const nowH = vorderWorldHours();
  let added = 0;
  for (const c of candidates) {
    if (V.open.length >= VORDER_MAX_OPEN || added >= maxToAdd) break;
    V.seq += 1;
    V.open.unshift({
      id: `vo-${Date.now().toString(36)}-${V.seq}`,
      kind: c.kind,
      ref: c.ref,
      title: String(c.title).slice(0, 80),
      emoji: c.emoji || '📦',
      note: String(c.note || '').slice(0, 220),
      status: 'open',
      createdAtHour: nowH,
      expiresAtHour: nowH + (c.durationHours || 20),
      createdAt: Date.now(),
      fairPrice: c.fairPrice,
      payout: c.payout,
      workshopMachine: c.workshopMachine || null,
      workshopMake: c.workshopMake || null,
      queuedWorkshop: false,
      reqs: c.reqs
    });
    added++;
  }
  V.lastGenHour = nowH;
  if (added > 0) {
    if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
    vorderRenderSoon();
  }
  return added;
}

// --- Actions: Accept, Decline, Fulfil -------------------------------------------------------

function vorderAcceptOrder(id) {
  const V = vorderEnsureState();
  const order = V.open.find(o => o.id === id);
  if (!order || vorderIsExpired(order)) return false;
  if (order.status === 'accepted') return true;
  order.status = 'accepted';
  if (order.workshopMachine && !order.queuedWorkshop && typeof workshopQueueJob === 'function') {
    const req = order.reqs[0];
    const job = workshopQueueJob(order.workshopMachine, { make: order.workshopMake || (req ? req.name : order.title) }, { priority: 'normal', batch: false });
    order.workshopJobId = job ? job.id : null;
    order.queuedWorkshop = true;
  }
  if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
  vorderRenderSoon();
  return true;
}

function vorderDeclineOrder(id) {
  const V = vorderEnsureState();
  const idx = V.open.findIndex(o => o.id === id);
  if (idx < 0) return false;
  vorderDropWorkshopJob(V.open[idx]);
  V.open.splice(idx, 1);
  if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
  vorderRenderSoon();
  return true;
}

function vorderConsumeReq(req) {
  if (!req || !req.type) return;
  if (req.type === 'farm_produce' && typeof farm2TakeUnits === 'function') {
    farm2TakeUnits(req.key, req.need);
  } else if (req.type === 'farm_flour' && typeof farmState === 'function') {
    const F = farmState();
    F.flour = Math.max(0, (F.flour || 0) - req.need * 10);
  } else if (req.type === 'farm_grain' && typeof farmTakeGrain === 'function') {
    farmTakeGrain(req.crop, req.need);
  } else if (req.type === 'quarry' && typeof quarryState === 'function') {
    const Q = quarryState();
    Q.stock[req.material] = Math.max(0, Math.round(((Q.stock[req.material] || 0) - req.need) * 100) / 100);
    Q.sold = (Q.sold || 0) + req.need;
    if (Array.isArray(Q.log)) {
      Q.log.unshift({ at: Date.now(), text: `Dispatched ${req.need} t of ${req.label} over the weighbridge for a digital order.` });
      if (Q.log.length > 40) Q.log.length = 40;
    }
  } else if (req.type === 'belonging') {
    if (Array.isArray(state.belongings)) {
      const idx = state.belongings.findIndex(b => b && b.name && b.name.toLowerCase() === String(req.name || '').toLowerCase()
        && (typeof isSellableMadeBelonging !== 'function' || isSellableMadeBelonging(b)));
      if (idx >= 0) {
        // (one he hadn't put away yet is off that list too)
        const ui = Array.isArray(state.unstoredItems) ? state.unstoredItems.indexOf(state.belongings[idx].name) : -1;
        if (ui >= 0) state.unstoredItems.splice(ui, 1);
        state.belongings.splice(idx, 1);
      }
    }
    if (typeof cleanStoreCopies === 'function') cleanStoreCopies();
    const shop = typeof ensureShop === 'function' ? ensureShop() : null;
    if (shop && vorderReqHave(req) <= 0) {
      shop.listings = shop.listings.filter(l => !(l.kind === 'made' && l.ref === req.name));
    }
  }
  // printfile: a digital copy is sent, nothing leaves his stock (and the website listing's own sales
  // count is left to the owner, who records real sales)
}

// One payout, counted once in the wallet:
// - stone: the quarry's book (earnings; the tonnes are already in sold), which walletWatch credits
// - farm goods: the farm's book (earnings and a sold row), which walletWatch credits
// - workshop items and print files: straight into the wallet under 'shop' (state.shop is only the
//   book of the real website's sales, so it is left alone)
function vorderBook(order) {
  const amount = vorderFair(order.payout);
  if (!(amount > 0)) return false;
  const what = `Online order: ${order.title}`;
  if (order.kind === 'quarry' && typeof quarryState === 'function') {
    const Q = quarryState();
    Q.earnings = Math.round(((Number(Q.earnings) || 0) + amount) * 100) / 100;
    if (typeof walletWatch === 'function') walletWatch();
    return true;
  } else if (order.kind === 'farmgoods' && typeof farmState === 'function') {
    if (typeof farm2Earn === 'function' && state.farm && state.farm.mixed) farm2Earn(amount, what);
    else {
      const F = farmState();
      F.earnings = Math.round(((Number(F.earnings) || 0) + amount) * 100) / 100;
      if (Array.isArray(F.sold)) {
        F.sold.unshift({ what: what.slice(0, 80), price: amount, day: typeof farmDayNow === 'function' ? Math.floor(farmDayNow()) : 0 });
        if (F.sold.length > 40) F.sold.length = 40;
      }
    }
    if (typeof walletWatch === 'function') walletWatch();
    return true;
  }
  if (typeof walletEarn !== 'function') { console.warn('orders: no wallet to book', what); return false; }
  return walletEarn(amount, 'shop', what);
}

function vorderFulfilOrder(id) {
  const V = vorderEnsureState();
  const idx = V.open.findIndex(o => o.id === id);
  if (idx < 0) return false;
  const order = V.open[idx];
  if (order._fulfilling) return false;

  if (vorderIsExpired(order)) {
    vorderPruneExpired();
    if (typeof showToast === 'function') showToast('⌛ That digital order has expired.');
    vorderRenderSoon();
    return false;
  }

  if (!vorderCanFulfil(order)) {
    if (typeof showToast === 'function') showToast('📦 Not all required items are in stock yet.');
    return false;
  }

  order._fulfilling = true;
  try {
    // Consume all requirements exactly once
    order.reqs.forEach(vorderConsumeReq);

    // Remove from open & add to completed
    const curIdx = V.open.indexOf(order);
    if (curIdx >= 0) V.open.splice(curIdx, 1);
    vorderDropWorkshopJob(order);
    V.completed.unshift({
      id: order.id,
      kind: order.kind,
      title: order.title,
      payout: order.payout,
      completedAt: Date.now(),
      booked: false
    });
    if (V.completed.length > VORDER_MAX_COMPLETED) V.completed.length = VORDER_MAX_COMPLETED;
    V.earned = Math.round(((V.earned || 0) + order.payout) * 100) / 100;

    // Booked once, under the business it came from (vorderBook)
    V.completed[0].booked = vorderBook(order) !== false;

    // Activity, mood, chat & diary logging
    state.happiness = Math.min(100, (state.happiness || 70) + 10);
    state.wonderLevel = Math.min(100, (state.wonderLevel || 70) + 4);
    state.moodEmoji = '📦';
    state.moodTitle = `Fulfilled: ${order.title}`.slice(0, 80);
    state.speechBubble = `Fulfilled an ${vorderLabel(order)}, "${order.title}", and earned ${vorderMoney(order.payout)}.`;
    if (Array.isArray(state.chatLog)) {
      state.chatLog.push({ sender: 'Kelo-1', text: state.speechBubble, time: 'Just now', isBot: true });
    }
    if (Array.isArray(state.diaryEntries)) {
      state.diaryEntries.unshift({
        time: 'Digital Orders',
        location: typeof currentPlaceLabel === 'function' ? currentPlaceLabel() : 'Okanagan Valley',
        mood: '📦 Fulfilled an order',
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, I fulfilled an ${vorderLabel(order)} (${order.title}) and earned ${vorderMoney(order.payout)}, the fair price.`
      });
    }
    if (typeof showToast === 'function') showToast(`📦 Fulfilled "${order.title}" (+${vorderMoney(order.payout)})`);
    if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
    if (typeof renderAllUI === 'function') renderAllUI();
    return true;
  } finally {
    delete order._fulfilling;
  }
}

// --- Autonomous tick & Post Office delivery trip --------------------------------------------

// Where a physical order is handed over: stone over the quarry weighbridge, everything else at the Post Office
function vorderDispatchSpot(order) {
  if (order.kind === 'quarry') {
    const W = typeof SITE !== 'undefined' && SITE.quarry && SITE.quarry.weighbridge;
    return W ? { x: W.x, z: W.z, label: 'the quarry weighbridge' } : null;
  }
  const P = typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.post_office;
  return P ? { x: P.x, z: P.z, label: 'the Post Office' } : null;
}

// The farm orders he takes in one walk: this one and what else is ready to go, as far as he can carry it all (flour goes in its sacks, all else in the
// crate: never both). One order made of them all, .all: them one by one; the only one is itself
function vorderWithOthers(order) {
  if (order.kind !== 'farmgoods') return order;
  const flour = o => o.reqs.some(r => r.type === 'farm_flour'), all = [order];
  const sum = L => { const reqs = []; for (const o of L) for (const r of o.reqs) { const q = reqs.find(x => x.type === r.type && x.key === r.key); if (q) q.need += Number(r.need) || 1; else reqs.push({ ...r, need: Number(r.need) || 1 }); } return { ...order, reqs }; };
  for (const o of vorderEnsureState().open) {
    if (o === order || o.kind !== 'farmgoods' || flour(o) !== flour(order) || vorderIsExpired(o) || Date.now() - (vorderTripFailedAt.get(o.id) || 0) < VORDER_RETRY_MS) continue;
    const m = sum([...all, o]); if (vorderKg(m) <= VORDER_CARRY_KG + 1e-6 && vorderCanFulfil(m)) all.push(o);
  }
  if (all.length < 2) return order;
  all.forEach(o => { o.status = 'accepted'; });
  return { ...sum(all), id: order.id, title: `${all.length} farm orders`, all };
}

function vorderAtSpot(spot) {
  const r = (typeof arrivalRadius === 'function' ? arrivalRadius(spot) : 0) + VORDER_HANDOVER_M;
  return Math.hypot(spot.x - state.botPos.x, spot.z - state.botPos.z) <= r;
}

let vorderTripRunning = false;
// Order id -> when a delivery trip last ended short of the spot (not saved): the board waits before sending him again
const vorderTripFailedAt = new Map();
const VORDER_RETRY_MS = 10 * 60000;
async function vorderDeliverAndFulfil(id) {
  const V = vorderEnsureState();
  const first = V.open.find(o => o.id === id);
  if (!first || !vorderCanFulfil(first)) return false;
  if (first.kind === 'printfile') return vorderFulfilOrder(id);   // a file: sent from where he is
  const spot = vorderDispatchSpot(first);
  if (!spot || vorderTripRunning || state.isBusy || state.isBuilding || state.isSleeping) return false;
  // He takes it there himself; the order is fulfilled only once he has arrived
  const order = vorderWithOthers(first);
  vorderTripRunning = true;
  state.isBusy = true;
  let ok = false;
  try {
    state.moodEmoji = '📦';
    const stone = order.kind === 'quarry', short = String(order.title).replace(/^(Farm order|Workshop order|3D print order|Custom [^:]*build): /i, '');
    // (what weighs too much for his arms, an old order: on its hand truck or pallet truck, js/heavygoods.js)
    const heavy = !stone && order.reqs.find(r => r.type === 'belonging' && vorderTooHeavy(r.name));
    if (heavy) {
      if (typeof heavyBring !== 'function' || !(await heavyBring(heavy.name, spot.x, spot.z))) return vorderShort(id, order, spot);
    } else {
      if (!stone && !(await vorderTakeUp(order, short))) return vorderShort(id, order, spot);
      // (stone goes over the scale into the buyer's own truck: he books it out there, and does not say he brings it)
      if (stone && typeof keloStepAt === 'function') keloStepAt(`Booking out: ${order.title}`.slice(0, 80), spot.label, spot, `${order.title}, off the pile and over the scale. The buyer hauls it.`, VORDER_HANDOVER_M);
      else { state.moodTitle = `${stone ? 'Booking out' : 'Delivering'}: ${order.title}`.slice(0, 80); state.speechBubble = clipSaid(order.all ? `Taking ${order.title} to ${spot.label} in one go.` : `Taking the ${vorderLabel(order)} "${order.title}" to ${spot.label}.`, 200); }
      if (typeof renderAllUI === 'function') renderAllUI();
      vorderHanding = stone ? null : order.id; vorderLaid = false;
      if (stone && typeof travelTo === 'function') await travelTo(spot, 'Going to the quarry weighbridge');
      else { state.targetPos = { x: spot.x, z: spot.z }; if (typeof waitForArrival === 'function') await waitForArrival(90000); }
      // A ride ends where the vehicle parks (a scooter's stand, open ground for an aircraft), not at the
      // counter: he walks the last of the way himself
      // (set down in the Post Office, js/interiors.js interiorAtParcels: it is there)
      if (!vorderLaid && !vorderAtSpot(spot) && typeof waitForArrival === 'function') {
        state.targetPos = { x: spot.x, z: spot.z };
        await waitForArrival(45000);
      }
      if (!vorderLaid && !vorderAtSpot(spot)) return vorderShort(id, order, spot);
    }
    vorderTripFailedAt.delete(id);
    // (fulfilled while he is still at it: his card says so there, not on the way out)
    if (!order.all) return ok = await vorderFulfilOrder(id);
    const done = order.all.filter(o => vorderFulfilOrder(o.id)); ok = done.length > 0;
    if (done.length > 1) {
      state.moodTitle = `Fulfilled: ${done.length} farm orders`; state.speechBubble = `Fulfilled ${done.length} farm orders in one walk and earned ${vorderMoney(done.reduce((t, o) => t + o.payout, 0))}.`;
      if (typeof renderAllUI === 'function') renderAllUI();
    }
    return ok;
  } finally {
    vorderHanding = null; vorderLaid = false;
    // (set down by hand, not gone out of his arms: his own thing lies there until he takes it home, the crate stays till he is far off, BUG-699)
    if (vorderInHand && typeof carriedObject !== 'undefined' && carriedObject === vorderInHand) {
      const his = ownedItemNames().some(n => jobSameName(n, vorderInHand.userData.itemName)); vorderInHand.userData.jobTool = his;
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      if (his) await jobToolDown(); else { for (let i = 0; i < 20 && state.isWalking; i++) await new Promise(r => setTimeout(r, 50)); setCarriedObject(null); await keloHandoffSettled(); }
      if (his && typeof putAwayItems === 'function') doWhenFree(putAwayItems, { key: 'putaway' });
    }
    vorderInHand = null;
    state.isBusy = false;
    vorderTripRunning = false;
  }
}
function vorderShort(id, order, spot) {
  (order.all || [{ id }]).forEach(o => vorderTripFailedAt.set(o.id, Date.now()));
  state.speechBubble = clipSaid(`I didn't get to ${spot.label} with "${order.title}". I'll try again later.`, 200);
  return false;
}

// --- What he brings, in his arms ------------------------------------------------------------------------
let vorderHanding = null, vorderInHand = null, vorderLaid = false;   // (the order he is bringing to the Post Office, what of it he holds, and that it is set down there)
const vorderDraws = () => typeof THREE !== 'undefined' && typeof buildItemModel3D === 'function' && typeof setCarriedObject === 'function';
// Farm goods: a harvest crate with it in it; flour: its sacks
function vorderGoods(order) {
  const g = new THREE.Group(), U = typeof FARM_U === 'number' ? FARM_U : 1.6, at = (o, x, y, z) => { o.position.set(x * U, y * U, z * U); g.add(o); return o; };
  const item = n => lifeSize(buildItemModel3D(n, { label: false }), Infinity), flour = order.reqs.find(r => r.type === 'farm_flour');
  if (flour) { for (let i = 0; i < Math.min(2, flour.need); i++) { const o = at(item('A 10 kg bag of flour'), 0, i * 0.13, 0); o.rotation.set(-Math.PI / 2, 0, Math.PI / 2); } }
  else {
    const made = typeof farmPackMade === 'function' && farmPackMade(), crop = order.reqs.map(r => r.key).find(k => typeof FARM_PACK_LOOK !== 'undefined' && FARM_PACK_LOOK[k]);
    let c; if (made) { c = farmPackCrate(crop || 'potato', crop ? 0.85 : 0); c.quaternion.identity(); } else c = item('A wooden crate');
    at(c, 0, 0, 0);
    const milk = order.reqs.find(r => r.key === 'milk'), eggs = order.reqs.find(r => r.key === 'eggs'), y = made ? (crop ? 0.17 : 0.02) : 0.05;
    if (milk) for (let i = 0; i < Math.min(6, milk.need); i++) at(item('A glass bottle of milk'), -0.13 + (i % 3) * 0.1, y, i < 3 ? -0.07 : 0.07);
    if (eggs && made) for (let i = 0; i < Math.min(2, eggs.need); i++) { const b = farmPackPiece('box'); b.scale.setScalar(U); at(b, 0, y + (milk ? 0.24 : 0) + i * 0.08, 0); }
  }
  Object.assign(g.userData, { itemName: `The ${vorderLabel(order)}`, ownSize: true, jobTool: true, onFoot: true });
  return g;
}
async function vorderPackAtTable(order, title, say, q) {
  const T = FARM_PACK.table, S = FARM_PACK.stack, at = farmPackSpot(...S.at, 0, -1), top = farmPackV(T.x, T.y, T.z);
  if (typeof keloStepAt === 'function') keloStepAt('Fetching a crate from the stack', 'the farm', at); else say('Fetching a crate from the stack');
  if (!(await farm2StandAt(at))) return false;
  setCarriedObject(vorderInHand = vorderGoods(order), 0, { from: farmPackV(S.at[0], S.y, S.z) }); await keloHandoffSettled();
  if (typeof keloStepAt === 'function') keloStepAt(title, 'the farm', q); else say(title);
  if (!(await farm2StandAt(q))) return false;
  let c = null; setCarriedObject(null, 0, { to: top, placed: o => { c = o; } }); await keloHandoffSettled(); if (!c) return false;
  // (his hands go through what is in it, turn about)
  const l = new THREE.Vector3(), r = new THREE.Vector3(), U = FARM_U, h = keloGroup.rotation.y, sx = Math.cos(h), sz = -Math.sin(h);
  const in3 = (o, side, t) => { const k = Math.sin(t / 420 + (side > 0 ? 0 : Math.PI)), x = side * (0.09 + 0.03 * Math.sin(t / 900)) * U; return o.set(c.position.x + sx * x, c.position.y + (0.27 + 0.05 * Math.max(0, k)) * U, c.position.z + sz * x); };
  const done = await farmPackWork(Math.min(8000, jobMinutesMs(1)), t => ({ l: in3(l, 1, t), r: in3(r, -1, t) }));
  setCarriedObject(vorderInHand = c, 0, { from: c }); await keloHandoffSettled();
  return done;
}
// Up into his arms where it lies: farm goods at the packing shed (the stand or the machine shed while there is none), what he made from the Storehouse
async function vorderTakeUp(order, short) {
  const say = t => { state.moodTitle = t.slice(0, 80); if (typeof renderAllUI === 'function') renderAllUI(); };
  if (order.kind === 'farmgoods') {
    if (typeof farmGo !== 'function' || typeof farmSite !== 'function' || !farmSite()) return true;
    const open = typeof farmPackOpen === 'function' && farmPackOpen(), key = ['packshed', 'stand', 'shed'].find(k => (farmState().buildings[k] || {}).stage === 'done'), r = key && farmBuildingRect(key);
    const q = open ? farmPackSpot(...FARM_PACK.table.at, 0, -1) : r ? { x: r.x, z: r.z + r.hd + 1.2 * FARM_U, face: Math.PI } : null;
    if (!q) return true;
    const title = `Packing: ${short}`;
    // (a crate off the stack onto the table, both hands in it, and up again: he stood 8 s with hanging arms at an empty table, then the crate was in them)
    if (open && vorderDraws() && !order.reqs.some(r => r.type === 'farm_flour')) return vorderPackAtTable(order, title, say, q);
    if (typeof keloStepAt === 'function') keloStepAt(title, 'the farm', q); else say(title);
    if (!(await farm2StandAt(q))) return false;
    await farmPause(Math.min(8000, jobMinutesMs(1)));   // (into the crate, and the crate up)
    if (!vorderDraws()) return true;
    const from = open ? farmPackV(FARM_PACK.table.x, FARM_PACK.table.y, FARM_PACK.table.z) : null;
    setCarriedObject(vorderInHand = vorderGoods(order), 0, from ? { from } : null);
  } else {
    const r = order.reqs.find(q => q.type === 'belonging'); if (!r) return true;
    say(`Fetching ${short}`);
    const got = typeof fetchFromStorehouse === 'function' ? await fetchFromStorehouse(r.name) : null;
    if (!vorderDraws()) return true;
    if (!got || !carriedObject) setCarriedObject(buildItemModel3D(r.name, { label: false }));   // (one he had not put away yet)
    vorderInHand = carriedObject;
  }
  if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
  return true;
}

// The Fulfil button: he still makes the trip (when he is free), nothing is handed over from afar
function vorderRequestFulfil(id) {
  const V = vorderEnsureState();
  const order = V.open.find(o => o.id === id);
  if (!order) return false;
  if (!vorderCanFulfil(order)) {
    if (typeof showToast === 'function') showToast('📦 Not all required items are in stock yet.');
    return false;
  }
  if (order.status !== 'accepted') order.status = 'accepted';
  const queued = typeof doWhenFree === 'function'
    ? doWhenFree(() => vorderDeliverAndFulfil(id), { key: 'vorder-fulfil-' + id, delayMs: 0 })
    : false;
  if (typeof showToast === 'function') showToast(queued ? `📦 Kelo-1 will see to "${order.title}" when he is free` : '📦 He is already on it.');
  vorderRenderSoon();
  return true;
}

function vorderTick() {
  const V = vorderEnsureState();
  const expiredChanged = vorderPruneExpired();
  const nowH = vorderWorldHours();
  if (V.lastGenHour < 0 || V.open.length === 0 || (nowH - V.lastGenHour) >= VORDER_GEN_INTERVAL_HOURS) {
    vorderGenerateBatch(V.open.length === 0 ? 3 : 2);
  } else if (expiredChanged) {
    if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
    vorderRenderSoon();
  }
}

// The order he can hand over now, if there is one: asked before he picks this at all. The board was looked at as a job of its own every few minutes with
// nothing on it that could go, 31 times a day, each time noted down as a job that failed (BUG-749)
let vorderLookedAt = 0;
function vorderToDo(now = Date.now()) {
  if (!(now - vorderLookedAt >= 0 && now - vorderLookedAt < 60000)) { vorderLookedAt = now; vorderTick(); }   // (new ones come in, old ones run out: once a minute is enough)
  const V = vorderEnsureState();
  // 1. Accept a feasible or workshop-queueable open order
  const openReady = V.open.find(o => o.status === 'open' && (vorderCanFulfil(o) || o.workshopMachine));
  if (openReady) {
    vorderAcceptOrder(openReady.id);
  }

  // 2. Fulfil an accepted (or ready) order when Kelo is free
  // (not one whose last trip ended short of the spot, until VORDER_RETRY_MS has passed)
  const tryNow = o => vorderCanFulfil(o) && !(Date.now() - (vorderTripFailedAt.get(o.id) || 0) < VORDER_RETRY_MS);
  return V.open.find(o => o.status === 'accepted' && tryNow(o)) || V.open.find(tryNow) || null;
}

function vorderAutonomousTick() {
  vorderTick();
  const ready = vorderToDo();
  if (ready && typeof doWhenFree === 'function') {
    if (ready.status !== 'accepted') ready.status = 'accepted';
    return doWhenFree(() => vorderDeliverAndFulfil(ready.id), { key: 'vorder-fulfil-' + ready.id, delayMs: 3500 });
  }
  return false;
}

// --- AI context summary ---------------------------------------------------------------------

function vorderSummaryForAI() {
  const V = vorderEnsureState();
  vorderPruneExpired();
  if (!V.open.length) {
    return V.completed.length ? `no open digital orders right now (${V.completed.length} fulfilled so far, ${vorderMoney(V.earned)} earned).` : 'no open digital orders right now.';
  }
  const items = V.open.slice(0, 4).map(o => `${o.title} (${vorderMoney(o.payout)}, ${vorderCanFulfil(o) ? 'ready' : o.status})`);
  return `${V.open.length} open digital order(s): ${items.join('; ')}. Fulfilled ${V.completed.length} total (${vorderMoney(V.earned)}).`;
}

// --- UI Rendering (#keloVordersPanel) -------------------------------------------------------

let vorderRenderPending = false;
function vorderRenderSoon() {
  if (vorderRenderPending) return;
  vorderRenderPending = true;
  setTimeout(() => {
    vorderRenderPending = false;
    renderVordersPanel();
  }, 0);
}

function renderVordersPanel() {
  const el = document.getElementById('keloVordersPanel');
  if (!el) return;
  const V = vorderEnsureState();
  vorderPruneExpired();

  const esc = s => typeof escapeHtml === 'function' ? escapeHtml(s) : String(s);
  const sig = JSON.stringify([
    V.open.map(o => [o.id, o.status, o.queuedWorkshop, Math.floor((o.expiresAtHour || 0) - vorderWorldHours()), o.reqs.map(r => vorderReqHave(r))]),
    V.completed.length,
    V.earned
  ]);
  if (el.dataset.renderKey === sig) return;
  el.dataset.renderKey = sig;

  el.innerHTML = `
    <div class="ui-section-head flex-wrap">
      <div class="min-w-0">
        <h3 class="ui-section-title"><i class="ph-bold ph-clipboard-text" data-hud-emoji="📋" aria-hidden="true"></i>Digital Orders</h3>
        <div class="ui-section-meta">${V.open.length} open · ${V.completed.length} fulfilled · earned <span class="text-white font-semibold">${esc(vorderMoney(V.earned))}</span></div>
      </div>
      <div class="flex gap-1.5">
        <button id="btnVorderRefresh" class="ui-btn ui-btn-sm" title="Check for new remote digital orders">Check orders</button>
      </div>
    </div>
    ${V.open.length ? `<div class="space-y-1.5">${V.open.map(o => {
      const canFulfil = vorderCanFulfil(o);
      const reqHtml = o.reqs.map(r => {
        const have = vorderReqHave(r);
        const ok = have + 1e-6 >= (Number(r.need) || 1);
        return `<span class="inline-block mr-2 ${ok ? 'text-emerald-300' : 'text-amber-300'}">${esc(r.label)}: ${have}/${r.need}${r.unit === 't' ? ' t' : ''} ${ok ? '✓' : ''}</span>`;
      }).join('');
      return `
      <div class="ui-row">
        <div class="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-base shrink-0">${esc(o.emoji || '📦')}</div>
        <div class="min-w-0 flex-1">
          <div class="text-2xs font-semibold text-white truncate">${esc(o.title)} <span class="text-emerald-300 tabular-nums">${esc(vorderMoney(o.payout))}</span></div>
          <div class="text-2xs text-slate-400 truncate">${esc(vorderLabel(o))} · ${esc(vorderFormatDeadline(o.expiresAtHour))}${o.status === 'accepted' ? ' · Accepted' : ''}</div>
          <div class="text-2xs mt-0.5">${reqHtml}</div>
        </div>
        <div class="flex flex-col gap-1 shrink-0">
          ${o.status !== 'accepted' ? `<button data-vorder-accept="${esc(o.id)}" class="ui-btn ui-btn-sm">Accept</button>` : ''}
          <button data-vorder-fulfil="${esc(o.id)}" class="ui-btn ui-btn-sm ui-btn-primary" ${canFulfil ? '' : 'disabled'}>Fulfil</button>
          <button data-vorder-decline="${esc(o.id)}" class="ui-btn ui-btn-sm ui-btn-quiet">Decline</button>
        </div>
      </div>`;
    }).join('')}</div>` : `<p class="text-2xs text-slate-400">No digital orders right now. Orders arrive periodically as Kelo-1 builds, farms, prints, and quarries.</p>`}
    <p class="ui-note">Online orders for his farm goods, stone, workshop items and print files, paid at the fair price. Accept to queue workshop builds, or fulfil when inventory is ready.</p>`;

  el.querySelector('#btnVorderRefresh')?.addEventListener('click', () => {
    const added = vorderGenerateBatch(2);
    if (!added && typeof showToast === 'function') showToast('📋 No new digital orders right now.');
    renderVordersPanel();
  });
  el.querySelectorAll('[data-vorder-accept]').forEach(b => b.addEventListener('click', () => vorderAcceptOrder(b.getAttribute('data-vorder-accept'))));
  el.querySelectorAll('[data-vorder-fulfil]').forEach(b => b.addEventListener('click', () => vorderRequestFulfil(b.getAttribute('data-vorder-fulfil'))));
  el.querySelectorAll('[data-vorder-decline]').forEach(b => b.addEventListener('click', () => vorderDeclineOrder(b.getAttribute('data-vorder-decline'))));
}
