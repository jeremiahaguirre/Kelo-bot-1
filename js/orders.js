// Kelo-bot-1 — js/orders.js
// Digital Virtual Orders Board: remote requests arriving digitally (no townspeople/NPCs).
// Generates periodic game-time orders based on SHOP_KINDS and actual inventory (farm2 stores,
// quarry stock, 3D printer designs, workshop-made items, hand-built projects, paintings, sculptures).
// Payout = fair price + premium, paid through state.shop.earnings + walletWatch() to avoid double counting.

const VORDER_MAX_OPEN = 6;
const VORDER_MAX_COMPLETED = 25;
const VORDER_GEN_INTERVAL_HOURS = 3;

const VORDER_CHANNELS = [
  { id: 'coop', name: 'Okanagan Makers Co-op', tag: 'Digital Co-op' },
  { id: 'kitchen', name: 'Kelowna Community Kitchen', tag: 'Produce Box' },
  { id: 'civil', name: 'Lakeshore Aggregate & Civil', tag: 'Bulk Dispatch' },
  { id: 'guild', name: 'Cascade Studio Guild', tag: 'Custom Commission' },
  { id: 'web', name: 'Direct Online Order', tag: 'Web Request' }
];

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
  return { v: 1, open: [], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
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
  V.open = V.open.filter(o => o && typeof o === 'object' && o.id && Array.isArray(o.reqs)).slice(0, VORDER_MAX_OPEN);
  V.completed = V.completed.filter(c => c && typeof c === 'object' && c.id).slice(0, VORDER_MAX_COMPLETED);
  return V;
}

function vorderIsExpired(order) {
  return Boolean(order && Number.isFinite(order.expiresAtHour) && vorderWorldHours() >= order.expiresAtHour);
}

function vorderPruneExpired() {
  const V = vorderEnsureState();
  const before = V.open.length;
  const nowH = vorderWorldHours();
  V.open = V.open.filter(o => !Number.isFinite(o.expiresAtHour) || o.expiresAtHour > nowH);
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
      return Math.max(0, Math.floor(t * 10) / 10);
    }
    if (req.type === 'quarry') {
      const Q = typeof quarryState === 'function' ? quarryState() : null;
      return Q && Q.stock ? Math.max(0, Math.floor(Q.stock[req.material] || 0)) : 0;
    }
    if (req.type === 'painting') {
      if (typeof artPaintings !== 'function') return 0;
      const p = artPaintings().find(x => x && x.id === req.ref);
      if (!p) return 0;
      if (typeof paintingVerdict === 'function' && !paintingVerdict(p).ok) return 0;
      return 1;
    }
    if (req.type === 'sculpture') {
      if (!Array.isArray(state.inventedCreations)) return 0;
      const cr = state.inventedCreations.find(c => c && !c.keep && (typeof sculptureRef === 'function' ? sculptureRef(c) === req.ref : c.title === req.title));
      return cr ? 1 : 0;
    }
    if (req.type === 'build_project') {
      if (!Array.isArray(state.projects)) return 0;
      const p = state.projects.find(x => x && x.status === 'built' && (typeof buildRefForProject === 'function' ? buildRefForProject(x) === req.ref : x.id === req.ref));
      return p ? 1 : 0;
    }
    if (req.type === 'build_assembly') {
      if (!Array.isArray(state.buildProjects)) return 0;
      const bp = state.buildProjects.find(x => typeof isSellableBuildProject === 'function' && isSellableBuildProject(x) && buildRefForAssembly(x) === req.ref);
      return bp ? 1 : 0;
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
  return order.reqs.every(r => vorderReqHave(r) + 1e-6 >= (Number(r.need) || 1));
}

// --- Candidate order builders (based on SHOP_KINDS & actual world inventory) ----------------

function vorderHasOpenRef(ref) {
  if (!ref) return false;
  const V = vorderEnsureState();
  return V.open.some(o => o.ref === ref || o.reqs.some(r => r.ref === ref));
}

function vorderApplyPremium(fairPrice, pct) {
  const raw = (Number(fairPrice) || 10) * (1 + pct / 100);
  if (raw >= 40) return Math.round(raw / 5) * 5;
  return Math.round(raw * 2) / 2;
}

function vorderBuildCandidates() {
  const out = [];

  // 1. Farm produce boxes (eggs, milk, veg, fruit, beef, hay, flour, grain)
  if (typeof farmState === 'function' && typeof FARM_RETAIL !== 'undefined') {
    const F = farmState();
    if (typeof FARM2_CASE !== 'undefined' && typeof farm2StoreUnits === 'function') {
      const stocked = Object.keys(FARM2_CASE).filter(k => FARM_RETAIL[k] && farm2StoreUnits(k) >= 1);
      if (stocked.length >= 2) {
        const a = stocked[Math.floor(Math.random() * stocked.length)];
        const others = stocked.filter(k => k !== a);
        const b = others[Math.floor(Math.random() * others.length)];
        const qtyA = Math.max(1, Math.min(FARM2_CASE[a] || 4, Math.floor(farm2StoreUnits(a))));
        const qtyB = Math.max(1, Math.min(FARM2_CASE[b] || 4, Math.floor(farm2StoreUnits(b))));
        const fair = (FARM_RETAIL[a].price * qtyA) + (FARM_RETAIL[b].price * qtyB);
        const pct = 22;
        out.push({
          kind: 'farmgoods',
          ref: `vorder-farmbox-${a}-${b}`,
          title: `Farm produce box (${a} & ${b})`,
          channel: VORDER_CHANNELS[1].name,
          emoji: '🧺',
          note: `Digital produce box request: ${qtyA}× ${a} and ${qtyB}× ${b}, packed fresh from the farm.`,
          fairPrice: Math.round(fair * 100) / 100,
          premiumPct: pct,
          payout: vorderApplyPremium(fair, pct),
          durationHours: 18,
          reqs: [
            { type: 'farm_produce', key: a, label: FARM_RETAIL[a].label, need: qtyA, unit: '×' },
            { type: 'farm_produce', key: b, label: FARM_RETAIL[b].label, need: qtyB, unit: '×' }
          ]
        });
      } else if (stocked.length === 1) {
        const k = stocked[0];
        const qty = Math.max(1, Math.min(FARM2_CASE[k] || 4, Math.floor(farm2StoreUnits(k))));
        const fair = FARM_RETAIL[k].price * qty;
        const pct = 20;
        out.push({
          kind: 'farmgoods',
          ref: `vorder-farm-${k}`,
          title: `Farm order: ${qty}× ${k}`,
          channel: VORDER_CHANNELS[1].name,
          emoji: (typeof FARM_EMOJI !== 'undefined' && FARM_EMOJI[k]) || '🌾',
          note: `Remote farm box order for ${FARM_RETAIL[k].label.toLowerCase()}.`,
          fairPrice: Math.round(fair * 100) / 100,
          premiumPct: pct,
          payout: vorderApplyPremium(fair, pct),
          durationHours: 18,
          reqs: [{ type: 'farm_produce', key: k, label: FARM_RETAIL[k].label, need: qty, unit: '×' }]
        });
      }
    }
    if ((F.flour || 0) >= 10 && FARM_RETAIL.flour) {
      const bags = Math.min(3, Math.floor(F.flour / 10));
      const fair = FARM_RETAIL.flour.price * bags;
      const pct = 20;
      out.push({
        kind: 'farmgoods',
        ref: 'vorder-farm-flour',
        title: `${bags}× 10 kg stone-ground flour`,
        channel: VORDER_CHANNELS[1].name,
        emoji: '🫓',
        note: 'Digital bakery order for whole-wheat stone-ground flour.',
        fairPrice: fair,
        premiumPct: pct,
        payout: vorderApplyPremium(fair, pct),
        durationHours: 20,
        reqs: [{ type: 'farm_flour', label: FARM_RETAIL.flour.label, need: bags, unit: 'bags' }]
      });
    }
  }

  // 2. Quarry aggregate / gravel / fines tonnes
  if (typeof quarryState === 'function') {
    const Q = quarryState();
    const prices = typeof QUARRY_PRICE !== 'undefined' ? QUARRY_PRICE : { aggregate: 22, gravel: 18, fines: 12 };
    const labels = typeof QUARRY_LABELS !== 'undefined' ? QUARRY_LABELS : { aggregate: '20 mm crushed aggregate', gravel: 'pit-run gravel', fines: 'quarry fines' };
    ['aggregate', 'gravel', 'fines'].forEach(mat => {
      const stock = Math.floor((Q.stock && Q.stock[mat]) || 0);
      if (stock < 5 && Q.stage < 5) return;
      const t = stock >= 5 ? Math.min(18, Math.max(5, Math.floor(stock * 0.4))) : 8;
      const unitP = prices[mat] || 18;
      const fair = Math.round(t * unitP * 100) / 100;
      const pct = 18;
      out.push({
        kind: 'quarry',
        ref: `vorder-quarry-${mat}`,
        title: `${t} t ${labels[mat] || mat}`,
        channel: VORDER_CHANNELS[2].name,
        emoji: '🪨',
        note: `Remote civil dispatch for ${t} tonnes of ${labels[mat] || mat}.`,
        fairPrice: fair,
        premiumPct: pct,
        payout: vorderApplyPremium(fair, pct),
        durationHours: 24,
        reqs: [{ type: 'quarry', material: mat, label: labels[mat] || mat, need: t, unit: 't' }]
      });
    });
  }

  // 3. Hand-built furniture / projects (SHOP_KINDS.build)
  if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.build) {
    SHOP_KINDS.build.candidates().forEach(c => {
      const fair = SHOP_KINDS.build.price(c);
      const pct = 25;
      const reqType = c.project ? 'build_project' : 'build_assembly';
      out.push({
        kind: 'build',
        ref: `vorder-build-${c.ref}`,
        title: `Custom order: ${c.name}`,
        channel: VORDER_CHANNELS[3].name,
        emoji: c.emoji || '🪵',
        note: `Remote request for ${c.name.toLowerCase()}, hand-built by Kelo-1.`,
        fairPrice: fair,
        premiumPct: pct,
        payout: vorderApplyPremium(fair, pct),
        durationHours: 30,
        reqs: [{ type: reqType, ref: c.ref, label: c.name, need: 1, unit: '×' }]
      });
    });
  }

  // 4. Workshop-made items & physical 3D prints (SHOP_KINDS.made + queueable workshop items)
  if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.made) {
    SHOP_KINDS.made.candidates().forEach(c => {
      const fair = SHOP_KINDS.made.price(c);
      const pct = 25;
      const isPrint = c.belonging && c.belonging.category === 'printed';
      out.push({
        kind: isPrint ? 'printed' : 'made',
        ref: `vorder-made-${c.ref}`,
        title: `${isPrint ? '3D print' : 'Workshop'} order: ${c.name}`,
        channel: VORDER_CHANNELS[0].name,
        emoji: c.emoji || (isPrint ? '🖨️' : '⚙️'),
        note: `Digital order for ${c.name.toLowerCase()}.`,
        fairPrice: fair,
        premiumPct: pct,
        payout: vorderApplyPremium(fair, pct),
        durationHours: 20,
        reqs: [{ type: 'belonging', name: c.name, category: c.belonging ? c.belonging.category : 'made', label: c.name, need: 1, unit: '×' }]
      });
    });
  }

  // 5. Digital 3D print files (SHOP_KINDS.printfile)
  if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.printfile) {
    SHOP_KINDS.printfile.candidates().slice(0, 3).forEach(c => {
      const fair = SHOP_KINDS.printfile.price(c);
      const pct = 30;
      out.push({
        kind: 'printfile',
        ref: `vorder-stl-${c.ref}`,
        title: `Digital STL: ${c.name.replace(/\s*\(3D print file\)$/i, '')}`,
        channel: VORDER_CHANNELS[4].name,
        emoji: '📐',
        note: `Instant digital STL request for ${c.name.toLowerCase()}.`,
        fairPrice: fair,
        premiumPct: pct,
        payout: vorderApplyPremium(fair, pct),
        durationHours: 14,
        reqs: [{ type: 'printfile', ref: c.ref, label: c.name, need: 1, unit: 'STL' }]
      });
    });
  }

  // 6. Paintings & Sculptures (SHOP_KINDS.painting & SHOP_KINDS.sculpture)
  if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.painting) {
    SHOP_KINDS.painting.candidates().slice(0, 2).forEach(c => {
      const fair = SHOP_KINDS.painting.price(c);
      const pct = 28;
      out.push({
        kind: 'painting',
        ref: `vorder-paint-${c.ref}`,
        title: `Art commission: ${c.painting.title}`,
        channel: VORDER_CHANNELS[3].name,
        emoji: '🎨',
        note: `Online collector request for "${c.painting.title}".`,
        fairPrice: fair,
        premiumPct: pct,
        payout: vorderApplyPremium(fair, pct),
        durationHours: 32,
        reqs: [{ type: 'painting', ref: c.ref, title: c.painting.title, label: c.name, need: 1, unit: '×' }]
      });
    });
  }
  if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.sculpture) {
    SHOP_KINDS.sculpture.candidates().slice(0, 2).forEach(c => {
      const fair = SHOP_KINDS.sculpture.price(c);
      const pct = 28;
      out.push({
        kind: 'sculpture',
        ref: `vorder-sculpt-${c.ref}`,
        title: `Sculpture order: ${c.name}`,
        channel: VORDER_CHANNELS[3].name,
        emoji: '🗿',
        note: `Online collector request for the sculpture "${c.name}".`,
        fairPrice: fair,
        premiumPct: pct,
        payout: vorderApplyPremium(fair, pct),
        durationHours: 32,
        reqs: [{ type: 'sculpture', ref: c.ref, title: c.name, label: c.name, need: 1, unit: '×' }]
      });
    });
  }

  // 7. Queueable workshop / 3D print request if board has room (lets Kelo queue via workshopQueueJob)
  if (typeof WORKSHOP_MACHINES !== 'undefined') {
    const queueable = Object.values(WORKSHOP_MACHINES).filter(m => m && Array.isArray(m.products) && m.products.length && (m.kind === 'wood' || m.kind === 'additive'));
    if (queueable.length) {
      const m = queueable[Math.floor(Math.random() * queueable.length)];
      const prod = m.products[Math.floor(Math.random() * m.products.length)];
      const fair = m.kind === 'additive' ? 14 : 34;
      const pct = 25;
      out.push({
        kind: m.kind === 'additive' ? 'printed' : 'made',
        ref: `vorder-wk-${m.key}-${prod}`,
        title: `Custom ${m.kind === 'additive' ? '3D print' : 'workshop'} build: ${prod}`,
        channel: VORDER_CHANNELS[0].name,
        emoji: m.emoji || '🛠️',
        note: `Digital request to fabricate a ${prod.toLowerCase()} in the Workshop.`,
        fairPrice: fair,
        premiumPct: pct,
        payout: vorderApplyPremium(fair, pct),
        durationHours: 24,
        workshopMachine: m.key,
        reqs: [{ type: 'belonging', name: prod, category: m.kind === 'additive' ? 'printed' : 'made', label: prod, need: 1, unit: '×' }]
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
      channel: c.channel,
      emoji: c.emoji || '📦',
      note: String(c.note || '').slice(0, 220),
      status: 'open',
      createdAtHour: nowH,
      expiresAtHour: nowH + (c.durationHours || 20),
      createdAt: Date.now(),
      fairPrice: c.fairPrice,
      premiumPct: c.premiumPct,
      payout: c.payout,
      workshopMachine: c.workshopMachine || null,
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
    workshopQueueJob(order.workshopMachine, { make: req ? req.name : order.title }, { priority: 'normal', batch: false });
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
      Q.log.unshift({ at: Date.now(), text: `Dispatched ${req.need} t of ${req.label} for a digital order.` });
      if (Q.log.length > 40) Q.log.length = 40;
    }
  } else if (req.type === 'painting') {
    const shop = typeof ensureShop === 'function' ? ensureShop() : null;
    if (shop) shop.listings = shop.listings.filter(l => !(l.kind === 'painting' && l.ref === req.ref));
    if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.painting && typeof SHOP_KINDS.painting.onSell === 'function') {
      SHOP_KINDS.painting.onSell({ kind: 'painting', ref: req.ref, price: 0, painting: { id: req.ref, title: req.title || '', medium: '' } });
    }
  } else if (req.type === 'sculpture') {
    const shop = typeof ensureShop === 'function' ? ensureShop() : null;
    if (shop) shop.listings = shop.listings.filter(l => !(l.kind === 'sculpture' && l.ref === req.ref));
    if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.sculpture && typeof SHOP_KINDS.sculpture.onSell === 'function') {
      SHOP_KINDS.sculpture.onSell({ kind: 'sculpture', ref: req.ref });
    }
  } else if (req.type === 'build_project' || req.type === 'build_assembly') {
    const shop = typeof ensureShop === 'function' ? ensureShop() : null;
    if (shop) shop.listings = shop.listings.filter(l => !(l.kind === 'build' && l.ref === req.ref));
    if (typeof SHOP_KINDS !== 'undefined' && SHOP_KINDS.build && typeof SHOP_KINDS.build.onSell === 'function') {
      SHOP_KINDS.build.onSell({ kind: 'build', ref: req.ref });
    }
  } else if (req.type === 'belonging') {
    if (Array.isArray(state.belongings)) {
      const idx = state.belongings.findIndex(b => b && b.name && b.name.toLowerCase() === String(req.name || '').toLowerCase()
        && (typeof isSellableMadeBelonging !== 'function' || isSellableMadeBelonging(b)));
      if (idx >= 0) state.belongings.splice(idx, 1);
    }
    if (typeof cleanStoreCopies === 'function') cleanStoreCopies();
    const shop = typeof ensureShop === 'function' ? ensureShop() : null;
    if (shop && vorderReqHave(req) <= 0) {
      shop.listings = shop.listings.filter(l => !(l.kind === 'made' && l.ref === req.name));
    }
  } else if (req.type === 'printfile') {
    const shop = typeof ensureShop === 'function' ? ensureShop() : null;
    if (shop) {
      const l = shop.listings.find(x => x.kind === 'printfile' && x.ref === req.ref);
      if (l) l.sales = (l.sales || 0) + 1;
    }
  }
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
    V.completed.unshift({
      id: order.id,
      kind: order.kind,
      title: order.title,
      channel: order.channel,
      payout: order.payout,
      completedAt: Date.now()
    });
    if (V.completed.length > VORDER_MAX_COMPLETED) V.completed.length = VORDER_MAX_COMPLETED;
    V.earned = Math.round(((V.earned || 0) + order.payout) * 100) / 100;

    // Pay via existing shop earnings -> walletWatch() path (avoids double counting)
    const shop = typeof ensureShop === 'function'
      ? ensureShop()
      : (state.shop && typeof state.shop === 'object' ? state.shop : (state.shop = { listings: [], sold: [], earnings: 0 }));
    shop.earnings = Math.round(((Number(shop.earnings) || 0) + order.payout) * 100) / 100;
    if (!Array.isArray(shop.sold)) shop.sold = [];
    shop.sold.unshift({ id: order.id, name: `[Order] ${order.title}`.slice(0, 80), price: order.payout, soldAt: Date.now() });
    if (shop.sold.length > 30) shop.sold.length = 30;
    shop.updatedAt = Date.now();
    if (typeof walletWatch === 'function') walletWatch();

    // Activity, mood, chat & diary logging
    state.happiness = Math.min(100, (state.happiness || 70) + 10);
    state.wonderLevel = Math.min(100, (state.wonderLevel || 70) + 4);
    state.moodEmoji = '📦';
    state.moodTitle = `Fulfilled: ${order.title}`.slice(0, 80);
    state.speechBubble = `Fulfilled digital order "${order.title}" for ${order.channel} — earned ${vorderMoney(order.payout)}!`;
    if (Array.isArray(state.chatLog)) {
      state.chatLog.push({ sender: 'Kelo-1', text: state.speechBubble, time: 'Just now', isBot: true });
    }
    if (Array.isArray(state.diaryEntries)) {
      state.diaryEntries.unshift({
        time: 'Digital Orders',
        location: typeof currentPlaceLabel === 'function' ? currentPlaceLabel() : 'Okanagan Valley',
        mood: '📦 Fulfilled an order',
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, I fulfilled a remote digital order (${order.title}) for ${order.channel} and earned ${vorderMoney(order.payout)}.`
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

async function vorderDeliverAndFulfil(id) {
  const V = vorderEnsureState();
  const order = V.open.find(o => o.id === id);
  if (!order || !vorderCanFulfil(order)) return false;
  // Physical orders get a short delivery trip to the Post Office if Kelo is free
  if (order.kind !== 'printfile' && typeof directKeloToActivity === 'function' && typeof waitForArrival === 'function') {
    try {
      directKeloToActivity('post_office', `Headed to the post office to dispatch "${order.title}" for ${order.channel}.`, 'Delivering an Order');
      await waitForArrival(12000);
    } catch (e) {}
  }
  return vorderFulfilOrder(id);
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

function vorderAutonomousTick() {
  vorderTick();
  const V = vorderEnsureState();
  if (!V.open.length) return false;

  // 1. Accept a feasible or workshop-queueable open order
  const openReady = V.open.find(o => o.status === 'open' && (vorderCanFulfil(o) || o.workshopMachine));
  if (openReady) {
    vorderAcceptOrder(openReady.id);
  }

  // 2. Fulfil an accepted (or ready) order when Kelo is free
  const ready = V.open.find(o => o.status === 'accepted' && vorderCanFulfil(o)) || V.open.find(o => vorderCanFulfil(o));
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
          <div class="text-2xs text-slate-400 truncate">${esc(o.channel)} · ${esc(vorderFormatDeadline(o.expiresAtHour))}${o.status === 'accepted' ? ' · Accepted' : ''}</div>
          <div class="text-2xs mt-0.5">${reqHtml}</div>
        </div>
        <div class="flex flex-col gap-1 shrink-0">
          ${o.status !== 'accepted' ? `<button data-vorder-accept="${esc(o.id)}" class="ui-btn ui-btn-sm">Accept</button>` : ''}
          <button data-vorder-fulfil="${esc(o.id)}" class="ui-btn ui-btn-sm ui-btn-primary" ${canFulfil ? '' : 'disabled'}>Fulfil</button>
          <button data-vorder-decline="${esc(o.id)}" class="ui-btn ui-btn-sm ui-btn-quiet">Decline</button>
        </div>
      </div>`;
    }).join('')}</div>` : `<p class="text-2xs text-slate-400">No digital orders right now. Orders arrive periodically as Kelo-1 builds, farms, prints, and quarries.</p>`}
    <p class="ui-note">Remote digital requests from co-ops, kitchens, and studios. Accept to queue workshop builds, or fulfil when inventory is ready.</p>`;

  el.querySelector('#btnVorderRefresh')?.addEventListener('click', () => {
    const added = vorderGenerateBatch(2);
    if (!added && typeof showToast === 'function') showToast('📋 No new digital orders right now.');
    renderVordersPanel();
  });
  el.querySelectorAll('[data-vorder-accept]').forEach(b => b.addEventListener('click', () => vorderAcceptOrder(b.getAttribute('data-vorder-accept'))));
  el.querySelectorAll('[data-vorder-fulfil]').forEach(b => b.addEventListener('click', () => vorderFulfilOrder(b.getAttribute('data-vorder-fulfil'))));
  el.querySelectorAll('[data-vorder-decline]').forEach(b => b.addEventListener('click', () => vorderDeclineOrder(b.getAttribute('data-vorder-decline'))));
}
