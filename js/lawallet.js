// Kelo-bot-1 — js/lawallet.js
// One shared money balance for Kelo-1 (state.wallet) and the Trade Counter's selling logic.
//
// state.wallet = { v, balance, ledger: [{ at, amount, source, note }], seen: { farm, shop, quarry }, migrated }
//   balance   dollars (CAD), two decimals
//   ledger    newest first, the last 80 moves in and out
//   seen      the last earnings total read from each of his businesses: anything they earn past it is
//             credited here (farm sales: state.farm.earnings, his website shop: state.shop.earnings,
//             the quarry: state.quarry.earnings), so their own books keep working unchanged
//   migrated  when an old save was first given a wallet: his past farm, shop and quarry earnings were
//             credited once (v2; a v1 wallet was given the shop and quarry part it had missed, once)
//
// Earning: quarry sales, workshop builds and farm sales (through their own books, watched here), the
// Trade Counter (tradeCounterSell) and the digital orders board (js/orders.js: the fair price, booked once under
// the business it came from: stone and farm goods through their own books, workshop items as 'shop').
// Spending: the LA shops (walletSpend). Workshop and farm supplies still
// come only from the owner, never from this balance.
//
// The wallet runs whether or not the LA expansion is unlocked (it is only numbers: nothing is drawn and
// nothing is shown), so the balance is right the day the expansion is switched on. That is why this file
// is in the main bundle (index.html, right after agent.js) and not in the lazy LA bundle: the orders board
// books workshop payouts straight into it. The UI for it is shown
// only while the expansion is on (js/lastore.js).

function walletDefault() {
      return { v: 2, balance: 0, ledger: [], seen: {}, migrated: 0 };
    }
// Created before main.js loads the save, so an old save without it keeps this default and a new one is restored
if (typeof state !== 'undefined' && state && !state.wallet) state.wallet = walletDefault();

// Where each business keeps its own running total
const WALLET_SOURCES = {
  farm: { label: 'farm sales', read: () => state.farm && Number(state.farm.earnings) },
  shop: { label: 'workshop builds sold', read: () => state.shop && Number(state.shop.earnings) },
  quarry: { label: 'quarry sales', read: () => state.quarry && Number(state.quarry.earnings) }
};

const walletRound = n => Math.round((Number(n) || 0) * 100) / 100;

// Repairs whatever is there (damaged or missing fields) and runs the one-time migration
function walletState() {
      if (!state.wallet || typeof state.wallet !== 'object' || Array.isArray(state.wallet)) state.wallet = walletDefault();
      const W = state.wallet;
      if (!Number.isFinite(W.balance)) W.balance = 0;
      W.balance = walletRound(Math.max(0, W.balance));
      if (!Array.isArray(W.ledger)) W.ledger = [];
      W.ledger = W.ledger.filter(e => e && Number.isFinite(e.amount)).slice(0, 80);
      if (!W.seen || typeof W.seen !== 'object' || Array.isArray(W.seen)) W.seen = {};
      if (!W.migrated) {
        walletMigrate(W);
      } else if ((Number(W.v) || 1) < 2) {
        // v1 saves marked shop & quarry as seen without crediting prior Homeworld earnings. What was credited
        // since is read back from the ledger; a full ledger may have dropped its oldest credits (it keeps 80),
        // and then the sum would come out short and pay those again, so a full one backfills nothing.
        const complete = W.ledger.length < 80;
        const credited = src => W.ledger.filter(e => e.source === src && e.amount > 0).reduce((s, e) => s + e.amount, 0);
        Object.entries(WALLET_SOURCES).forEach(([k, s]) => {
          const v = s.read();
          if (Number.isFinite(v) && v > 0) {
            const miss = complete ? walletRound(v - credited(k)) : 0;
            if (miss > 0.004 && (k !== 'farm' || (W.balance === 0 && W.ledger.length === 0))) {
              walletAdd(W, miss, k, `Past ${s.label}, moved into wallet`);
            }
            W.seen[k] = v;
          }
        });
        W.v = 2;
      }
      return W;
    }

// First time this save has a wallet: everything he has earned at home (farm, shop/orders, quarry) is his to spend
function walletMigrate(W) {
      Object.entries(WALLET_SOURCES).forEach(([k, s]) => {
        const v = s.read();
        W.seen[k] = Number.isFinite(v) ? v : 0;
        if (Number.isFinite(v) && v > 0) walletAdd(W, v, k, `Past ${s.label}, moved into one balance`);
      });
      W.migrated = Date.now();
      W.v = 2;
    }

function walletAdd(W, amount, source, note) {
      amount = walletRound(amount);
      if (!amount) return;
      W.balance = walletRound(Math.max(0, W.balance + amount));
      W.ledger.unshift({ at: Date.now(), amount, source: String(source || 'other').slice(0, 24), note: String(note || '').slice(0, 120) });
      if (W.ledger.length > 80) W.ledger.length = 80;
    }

function walletBalance() {
      return walletState().balance;
    }

// Money in from anywhere that isn't one of the watched books (the Trade Counter, an acting fee...)
function walletEarn(amount, source, note) {
      amount = walletRound(amount);
      if (!(amount > 0)) return false;
      walletAdd(walletState(), amount, source, note);
      walletChanged();
      return true;
    }

// Money out. False (and nothing changes) if he hasn't got it.
function walletSpend(amount, what, source = 'la') {
      amount = walletRound(amount);
      const W = walletState();
      if (!(amount > 0) || W.balance + 1e-9 < amount) return false;
      walletAdd(W, -amount, source, what);
      walletChanged();
      return true;
    }

function walletCanAfford(amount) {
      return walletBalance() + 1e-9 >= walletRound(amount);
    }

// "$1,234.50"
function walletMoney(n) {
      return typeof formatCAD === 'function' ? formatCAD(walletRound(n)) : '$' + walletRound(n).toFixed(2);
    }

let walletRenderPending = false;
function walletChanged() {
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      if (walletRenderPending) return;
      walletRenderPending = true;
      setTimeout(() => {
        walletRenderPending = false;
        if (typeof renderLaStorePanel === 'function') try { renderLaStorePanel(); } catch (e) {}
        window.dispatchEvent(new CustomEvent('kelo:wallet', { detail: { balance: walletBalance() } }));
      }, 0);
    }

// Whatever his businesses earned since the last look goes into the wallet. A total that went down
// (a book reset by "Start the world over") just moves the mark; it never takes money back.
function walletWatch() {
      const W = walletState();
      let moved = false;
      Object.entries(WALLET_SOURCES).forEach(([k, s]) => {
        const v = s.read();
        if (!Number.isFinite(v)) return;
        const was = Number.isFinite(W.seen[k]) ? W.seen[k] : v;
        if (v > was + 0.004) { walletAdd(W, v - was, k, s.label); moved = true; }
        W.seen[k] = v;
      });
      if (moved) walletChanged();
    }

// --- The Trade Counter ------------------------------------------------------------------------------
// A counter on the home map (placed by the map: tradeCounterSpot(), js/railway.js on map2026) where
// off-map buyers take his surplus. A lot is { id, source, label, qty, unit, price (each), take(n) -> got }.
// Buyers pay a trade price: TRADE_COUNTER_RATE of the retail price.
const TRADE_COUNTER_RATE = 0.6;
// Quarry stone by the tonne, if the quarry's own prices aren't there
const TRADE_STONE_PRICE = { aggregate: 32, gravel: 24, fines: 14 };

function tradeCounterLots() {
      const lots = [];
      try {
        // Farm: grain in the bins (by the tonne), produce in the store (by the retail unit), flour
        if (state.farm && typeof farmState === 'function' && typeof FARM_CROPS !== 'undefined') {
          const F = farmState();
          Object.entries(F.bins || {}).forEach(([crop, b]) => {
            const C = FARM_CROPS[crop], keep = typeof farm2GrainReserveT === 'function' ? farm2GrainReserveT(crop) : 0;
            const t = Math.floor(Math.max(0, (b && b.t || 0) - keep) * 10) / 10;
            if (!C || !(t >= 0.1) || !C.price) return;
            lots.push({ id: 'grain:' + crop, source: 'farm', label: `${C.label} (grain)`, qty: t, unit: 't', price: walletRound(C.price * TRADE_COUNTER_RATE), take: n => farmTakeGrain(crop, n) });
          });
          if ((F.flour || 0) >= 10 && FARM_RETAIL.flour) {
            lots.push({ id: 'flour', source: 'farm', label: FARM_RETAIL.flour.label, qty: Math.floor(F.flour / 10), unit: 'bags', price: walletRound(FARM_RETAIL.flour.price * TRADE_COUNTER_RATE),
              take: n => { const got = Math.min(Math.floor(F.flour / 10), n); F.flour -= got * 10; return got; } });
          }
          if (F.mixed && typeof farm2StoreUnits === 'function' && typeof farm2TakeUnits === 'function') {
            Object.keys(FARM_RETAIL).forEach(k => {
              if (k === 'flour' || FARM_CROPS[k] && FARM_CROPS[k].use === 'grain') return;
              let units = 0;
              try { units = Math.floor(farm2StoreUnits(k)); } catch (e) { return; }
              // two cases stay back for his own stand and the website
              const keep = typeof FARM2_CASE !== 'undefined' && FARM2_CASE[k] ? FARM2_CASE[k] * 2 : 0;
              const n = units - keep;
              if (n < 1) return;
              lots.push({ id: 'produce:' + k, source: 'farm', label: FARM_RETAIL[k].label, qty: n, unit: '×', price: walletRound(FARM_RETAIL[k].price * TRADE_COUNTER_RATE), take: q => farm2TakeUnits(k, q) });
            });
          }
        }
        // Quarry stockpiles past what his own plants need
        if (state.quarry && state.quarry.stock) {
          const Q = state.quarry;
          Object.entries(Q.stock).forEach(([k, t]) => {
            const keep = 20, n = Math.floor(Math.max(0, (Number(t) || 0) - keep));
            const price = (typeof QUARRY_PRICES !== 'undefined' && QUARRY_PRICES[k]) || TRADE_STONE_PRICE[k];
            if (n < 1 || !price) return;
            lots.push({ id: 'stone:' + k, source: 'quarry', label: `Crushed ${k}`, qty: n, unit: 't', price: walletRound(price * TRADE_COUNTER_RATE), take: q => { const got = Math.min(Math.floor(Q.stock[k] - keep), q); Q.stock[k] -= got; if (typeof quarryShowStock === 'function') quarryShowStock(); return got; } });
          });
        }
      } catch (e) { console.warn('trade counter lots', e); }
      return lots;
    }

// Sell n of a lot (all of it by default). The money goes through the business's own books, so its
// panel shows the sale and walletWatch moves it into the wallet; returns { ok, got, cash }.
function tradeCounterSell(lotId, n = Infinity) {
      const lot = tradeCounterLots().find(l => l.id === lotId);
      if (!lot) return { ok: false, reason: 'none' };
      const want = Math.min(lot.qty, Math.max(0, Number(n) || 0));
      if (!(want > 0)) return { ok: false, reason: 'none' };
      const got = Number(lot.take(want)) || 0;
      if (!(got > 0)) return { ok: false, reason: 'none' };
      const cash = walletRound(got * lot.price);
      if (lot.source === 'farm') {
        if (typeof farm2Earn === 'function' && state.farm && state.farm.mixed) farm2Earn(cash, `Trade Counter: ${lot.label}`);
        else { const F = farmState(); F.earnings = walletRound(F.earnings + cash); F.sold.unshift({ what: `Trade Counter: ${lot.label}`.slice(0, 80), price: cash, day: typeof farmDayNow === 'function' ? Math.floor(farmDayNow()) : 0 }); }
      } else if (lot.source === 'quarry') {
        state.quarry.sold = (Number(state.quarry.sold) || 0) + got;
        state.quarry.earnings = walletRound((Number(state.quarry.earnings) || 0) + cash);
      } else {
        walletEarn(cash, 'trade', `Trade Counter: ${lot.label}`);
      }
      walletWatch();
      const W = walletState();
      W.trades = (W.trades || 0) + 1;
      return { ok: true, got, cash, label: lot.label, unit: lot.unit };
    }

// Where the counter stands on the home map, or null while the map doesn't have it yet
function tradeCounterWhere() {
      try { if (typeof tradeCounterSpot === 'function') return tradeCounterSpot(); } catch (e) {}
      return null;
    }

// He walks to the counter and sells everything on offer, a lot at a time. Only with the expansion on
// and the counter built; true if he sold anything.
let tradeCounterBusy = false;
async function tradeCounterVisit(why = 'Selling at the Trade Counter') {
      if (!laUnlocked() || tradeCounterBusy) return false;
      const spot = tradeCounterWhere();
      const lots = tradeCounterLots();
      if (!spot || !lots.length) return false;
      if (typeof laIsAway === 'function' && laIsAway()) return false;
      tradeCounterBusy = true;
      state.isBusy = true;
      try {
        state.moodTitle = why;
        state.speechBubble = 'Off to the Trade Counter with what I can spare.';
        if (!(await laWalkTo(spot))) return false;
        state.botRotY = Number.isFinite(spot.rotY) ? spot.rotY : state.botRotY;
        const sold = [];
        let total = 0;
        // his hand on the counter while the buyer weighs and pays
        const ct = spot.counter ? new THREE.Vector3(spot.counter.x, spot.counter.y + 0.1, spot.counter.z) : null;
        const reach = () => (ct ? { l: null, r: ct } : null);
        if (ct && typeof setKeloReach === 'function') setKeloReach(reach);
        if (ct && typeof setKeloFocus === 'function') setKeloFocus(() => ct);
        for (const lot of lots) {
          const r = tradeCounterSell(lot.id);
          if (r.ok) { sold.push(`${Math.round(r.got * 10) / 10} ${r.unit} ${r.label.toLowerCase()}`); total += r.cash; }
          await new Promise(res => setTimeout(res, 900));
        }
        if (typeof clearKeloReach === 'function') clearKeloReach(reach);
        if (typeof clearKeloFocus === 'function') clearKeloFocus();
        if (sold.length) {
          state.speechBubble = `Sold ${sold.slice(0, 2).join(' and ')}${sold.length > 2 ? ' and more' : ''} for ${walletMoney(total)}. I have ${walletMoney(walletBalance())} now.`;
          if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({ time: 'Trade Counter', location: 'the Trade Counter', mood: '💵 Sold my surplus',
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: `Dear Diary, I took my surplus to the Trade Counter: ${sold.join(', ')}. The buyers paid ${walletMoney(total)}, and my balance is ${walletMoney(walletBalance())}.` });
        }
        if (typeof renderAllUI === 'function') renderAllUI();
        return sold.length > 0;
      } finally {
        tradeCounterBusy = false;
        state.isBusy = false;
      }
    }

// The Trade Counter sheet: what is on offer and a Sell button for each lot (the owner can sell for him)
function tradeCounterOpenUI() {
      if (!laUnlocked()) return false;
      let dlg = document.getElementById('tradeCounterDialog');
      if (!dlg) {
        dlg = document.createElement('div');
        dlg.id = 'tradeCounterDialog';
        dlg.className = 'hidden ui-dialog';
        dlg.setAttribute('role', 'dialog');
        dlg.setAttribute('aria-modal', 'true');
        dlg.setAttribute('aria-labelledby', 'tradeCounterTitle');
        dlg.innerHTML = `<div class="ui-dialog-panel max-w-md">
          <div class="ui-dialog-head"><h3 id="tradeCounterTitle" class="ui-dialog-title">Trade Counter</h3>
          <button type="button" class="ui-icon-btn" data-tc-close aria-label="Close"><i class="ph-bold ph-x" data-hud-emoji="✕" aria-hidden="true"></i></button></div>
          <p class="ui-note">Buyers from outside the valley take his surplus at ${Math.round(TRADE_COUNTER_RATE * 100)}% of retail. The money goes into his balance.</p>
          <div id="tradeCounterBalance" class="ui-section-meta"></div>
          <ul id="tradeCounterList" class="space-y-1.5"></ul></div>`;
        document.body.appendChild(dlg);
        dlg.addEventListener('click', e => {
          const t = e.target.closest('button');
          if (e.target === dlg || (t && t.hasAttribute('data-tc-close'))) { dlg.classList.add('hidden'); return; }
          if (t && t.dataset.tcSell) {
            const r = tradeCounterSell(t.dataset.tcSell);
            if (r.ok && typeof showToast === 'function') showToast(`Sold for ${walletMoney(r.cash)}`);
            tradeCounterRenderUI();
          }
        });
        dlg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); dlg.classList.add('hidden'); } });
      }
      tradeCounterRenderUI();
      dlg.classList.remove('hidden');
      const first = dlg.querySelector('button');
      if (first) first.focus();
      return true;
    }
function tradeCounterRenderUI() {
      const list = document.getElementById('tradeCounterList'), bal = document.getElementById('tradeCounterBalance');
      if (!list) return;
      if (bal) bal.textContent = `Balance: ${walletMoney(walletBalance())}`;
      const lots = tradeCounterLots();
      list.innerHTML = lots.length ? lots.map(l => `<li class="flex items-center justify-between gap-2 text-xs text-slate-200">
          <span>${escapeHtml(l.label)} · ${escapeHtml(String(Math.round(l.qty * 10) / 10))} ${escapeHtml(l.unit)} at ${escapeHtml(walletMoney(l.price))}</span>
          <button type="button" class="ui-btn ui-btn-sm" data-tc-sell="${escapeHtml(l.id)}">Sell for ${escapeHtml(walletMoney(l.qty * l.price))}</button></li>`).join('')
        : '<li class="ui-note">Nothing spare to sell right now.</li>';
    }

// Walk him to a point on the home map the normal way (pathfinding, js/motion.js), like farmGo:
// true when he is there, false if he got stuck or it took too long
async function laWalkTo(target, ms = 240000) {
      state.targetPos = { x: target.x, z: target.z };
      const t0 = Date.now();
      let last = { ...state.botPos }, still = Date.now(), held = 0;
      while (Date.now() - t0 - held < ms) {
        if (typeof laTrip !== 'undefined' && laTrip.busy && laTrip.abort) return false;   // the LA trip was called off on the way
        // (seeing to his snowshoes or the farm's gate, he walks to and fro on his own account: js/holds.js)
        if (typeof keloSeeingTo === 'function' && keloSeeingTo()) { still = Date.now(); await new Promise(r => setTimeout(r, 250)); held += Date.now() - still; continue; }
        // (nothing else sends him somewhere else on the way: the trip is what he is doing)
        if (state.targetPos.x !== target.x || state.targetPos.z !== target.z) state.targetPos = { x: target.x, z: target.z };
        state.isBusy = true;
        const d = Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z);
        const near = Math.max(0.6, typeof arrivalRadius === 'function' ? arrivalRadius(state.targetPos) + 0.2 : 0.6);
        if (d < near) return true;
        if (Math.hypot(state.botPos.x - last.x, state.botPos.z - last.z) > 0.5) { last = { ...state.botPos }; still = Date.now(); }
        else if (Date.now() - still > 25000) return false;
        await new Promise(r => setTimeout(r, 250));
      }
      return false;
    }

// Is the LA expansion switched on? (js/railway.js on map2026 has laExpansionOn too; this one works without it)
function laUnlocked() {
      return Boolean(typeof state !== 'undefined' && state && state.unlockedFeatures && state.unlockedFeatures.laExpansion);
    }

// Runs fn once the page is up and every LA file has run (the loader's laReadyGate, js/laloader.js).
function laOnReady(fn) {
      if (typeof laReadyGate !== 'undefined' && !laReadyGate.open) { laReadyGate.queue.push(fn); return; }
      if (document.readyState !== 'loading') setTimeout(fn, 0);
      else window.addEventListener('DOMContentLoaded', fn);
    }

// (the wallet itself is in the main bundle and runs whether LA ever loads or not: it starts when the page is
// up, not behind the LA loader's gate, which only opens once LA has loaded; and in the bundle laReadyGate,
// declared later by js/laloader.js, is not yet initialised when this line runs)
(document.readyState !== 'loading' ? (fn => setTimeout(fn, 0)) : (fn => window.addEventListener('DOMContentLoaded', fn)))(() => setTimeout(() => {
      try { walletState(); walletWatch(); } catch (e) { console.warn('wallet', e); }
      const walletWatchTick = () => { try { walletWatch(); } catch (e) {} };
      if (typeof perfEvery === 'function') perfEvery(5000, walletWatchTick); else setInterval(walletWatchTick, 5000);
    }, 0));
