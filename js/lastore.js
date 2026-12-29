// Kelo-bot-1 — js/lastore.js
// The LA expansion in the store: sold like his skins (js/skins.js). One product, bought through the same
// payment provider (skinPayment: today mockPayment, the dev-mode free unlock behind the same confirm sheet;
// a real provider plugs in there, see .claude/handoff.md), plus an "Unlock for testing" button for the
// owner that never takes money. Owning it sets state.unlockedFeatures.laExpansion = { at, via, receipt }.
// With the flag off nothing of the expansion is built, shown or run (the rails on the home map, the train,
// LA, the crowds); only this card is there.
//
// The card lives in the World tab under Skins (index.html #laStoreSection). While the expansion is on it
// also shows his balance (js/lawallet.js), the Trade Counter, and buttons to send him to LA or home.

const LA_EXPANSION = {
  id: 'laExpansion', name: 'LA Expansion', priceCents: 499, currency: 'USD',
  blurb: 'A train through the tunnel to a compact Los Angeles: Hollywood Boulevard, the studio lot, downtown, the pier and the beach. Kelo-1 shops with his own earnings and can land acting roles.'
};

function laOwned() {
      return laUnlocked();
    }

function laSetUnlocked(on, via = 'test', receipt = null) {
      if (!state.unlockedFeatures || typeof state.unlockedFeatures !== 'object' || Array.isArray(state.unlockedFeatures)) state.unlockedFeatures = {};
      if (on) {
        if (!state.unlockedFeatures.laExpansion) state.unlockedFeatures.laExpansion = { at: Date.now(), via, receipt: receipt ? { provider: receipt.provider, id: receipt.id, mock: Boolean(receipt.mock) } : null };
      } else {
        // Off while he is away, or while a trip is under way (walking to the station, at the ticket machine,
        // waiting on the platform): the trip stops and he is brought home first (straight to the home platform)
        const tripOn = (typeof laIsAway === 'function' && laIsAway()) || (typeof laTrip !== 'undefined' && laTrip.busy);
        if (tripOn && typeof laTripAbortHome === 'function') laTripAbortHome();
        delete state.unlockedFeatures.laExpansion;
      }
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      window.dispatchEvent(new CustomEvent('kelo:la', { detail: { phase: on ? 'unlocked' : 'locked' } }));
      renderLaStorePanel();
    }

// The free test unlock follows the skins' owner switch (Settings: dev unlock): hidden when it is off
function laTestUnlockOn() { return typeof KELO_DEV_UNLOCK === 'undefined' || Boolean(KELO_DEV_UNLOCK); }

// Buy through the skins' payment provider: ownership only from an ok result with a receipt
let laBuying = false;
async function buyLaExpansion() {
      if (laOwned()) return { ok: true, already: true };
      if (typeof skinPayment === 'undefined') return { ok: false, reason: 'unavailable' };
      if (skinPayment === mockPayment && !KELO_DEV_UNLOCK) {
        if (typeof laToast === 'function') laToast('Payments coming soon');
        return { ok: false, reason: 'unavailable' };
      }
      if (laBuying) return { ok: false, reason: 'busy' };
      laBuying = true;
      let res;
      try { res = await skinPayment.purchase(LA_EXPANSION); } catch (e) { res = { ok: false, reason: 'error' }; }
      finally { laBuying = false; }
      if (!res || !res.ok || !res.receipt) return { ok: false, reason: (res && res.reason) || 'declined' };
      laSetUnlocked(true, 'purchase', res.receipt);
      if (typeof laToast === 'function') laToast(`${LA_EXPANSION.name} unlocked`);
      return { ok: true, receipt: res.receipt };
    }

// "Take the train to LA": he goes at once when he is free. Busy (he nearly always is), he finishes what he is at and goes
// then, before anything he has lined up for himself, and the panel says so. The press used to be thrown away without a word
// (laTripStart refuses while he is busy: a home activity must never carry on into the trip).
const LA_ASK_KEEP_MS = 2 * 60 * 60 * 1000;
function laAsked() { const a = laState().asked; return a && Date.now() - a.at < LA_ASK_KEEP_MS ? a : null; }
function laAskCancel() {
      laState().asked = null;
      if (typeof freeQueue !== 'undefined') { const i = freeQueue.findIndex(j => j.key === 'la-asked'); if (i >= 0) freeQueue.splice(i, 1); }
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      renderLaStorePanel();
    }
async function laAskGo() {
      const a = laAsked();
      if (!a || !laOwned() || laTrip.phase !== 'home' || laTrip.busy) { if (laState().asked) laAskCancel(); return false; }
      const going = laTripStart('Asked to visit LA');
      if (laTrip.busy) laAskCancel();   // (he has set off)
      const ok = await going;
      if (laState().asked !== a) return ok;
      // Not off yet: his gloves went home first, or something else took him in that moment. He tries again when he is next free.
      if (ok || laTrip.began >= a.at) laAskCancel(); else laAskQueue(3000);
      return ok;
    }
function laAskQueue(delayMs) {
      const a = laAsked();
      if (!a) return false;
      return doWhenFree(laAskGo, { key: 'la-asked', first: true, delayMs, maxWaitMs: Math.max(60000, LA_ASK_KEEP_MS - (Date.now() - a.at)), onDrop: laAskCancel });
    }
function laAskTrip() {
      if (!laOwned() || laTrip.phase !== 'home' || laTrip.busy) return false;
      if (!laAsked()) {
        laState().asked = { at: Date.now() };
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      }
      const free = keloIsFree() && !indoorTrip.active;
      if (free) laAskGo(); else laAskQueue(0);
      if (laAsked() && !laTrip.busy) laToast('He takes the train to LA as soon as he has finished what he is doing');
      renderLaStorePanel();
      return true;
    }
// (asked, and the page was closed before he was free: he still goes)
laOnReady(() => setTimeout(() => { if (laAsked()) laAskQueue(1500); }, 0));

function laStoreSectionHtml() {
      const on = laOwned();
      const price = typeof formatSkinPrice === 'function' ? formatSkinPrice(LA_EXPANSION) : '$4.99';
      const ent = on ? state.unlockedFeatures.laExpansion : null;
      let html = `<p class="text-xs text-slate-300">${escapeHtml(LA_EXPANSION.blurb)}</p>`;
      if (!on) {
        html += `<div class="flex flex-wrap gap-2 mt-2">
          <button type="button" class="ui-btn ui-btn-primary" data-la-buy><i class="ph-bold ph-lock-simple-open" data-hud-emoji="🔓" aria-hidden="true"></i>Buy for ${escapeHtml(price)}</button>
          ${laTestUnlockOn() ? '<button type="button" class="ui-btn" data-la-test-unlock title="For the owner: switches it on free, no payment">Unlock for testing</button>' : ''}</div>`;
        return html;
      }
      const phase = typeof laTripPhase === 'function' ? laTripPhase() : 'home';
      const away = phase !== 'home';
      const W = walletState();
      html += `<div class="flex flex-wrap items-center gap-2 mt-2">
          <span class="ui-chip"><i class="ph-bold ph-check" data-hud-emoji="✓" aria-hidden="true"></i>${ent && ent.via === 'purchase' ? 'Owned' : 'Unlocked for testing'}</span>
          <span class="ui-section-meta" id="laWhere">${escapeHtml(!away && laAsked() ? 'Takes the train to LA when he has finished what he is doing' : laPhaseText(phase))}</span></div>
        <div class="flex flex-wrap gap-2 mt-2">
          ${away ? `<button type="button" class="ui-btn" data-la-home ${phase === 'la' ? '' : 'disabled'}><i class="ph-bold ph-train" data-hud-emoji="🚆" aria-hidden="true"></i>Come home</button>`
            : laAsked() ? `<button type="button" class="ui-btn" data-la-cancel><i class="ph-bold ph-x" data-hud-emoji="✕" aria-hidden="true"></i>Cancel the trip</button>`
            : `<button type="button" class="ui-btn ui-btn-primary" data-la-go><i class="ph-bold ph-train" data-hud-emoji="🚆" aria-hidden="true"></i>Take the train to LA</button>`}
          ${phase === 'la' ? `<button type="button" class="ui-btn" data-la-kuber><i class="ph-bold ph-taxi" data-hud-emoji="🚕" aria-hidden="true"></i>Call a free Kuber</button>` : ''}
          <button type="button" class="ui-btn" data-la-trade ${tradeCounterWhere() ? '' : 'disabled title="The Trade Counter is not on the map yet"'}><i class="ph-bold ph-storefront" data-hud-emoji="🏪" aria-hidden="true"></i>Trade Counter</button>
          ${ent && ent.via !== 'purchase' ? '<button type="button" class="ui-btn ui-btn-quiet" data-la-test-lock title="For the owner: switches the expansion off again">Turn off (testing)</button>' : ''}
        </div>
        ${(laState().roles || []).length ? `<div class="mt-3"><div class="ui-section-title">His films</div><ul class="mt-1 space-y-1">${laState().roles.slice(0, 8).map(r => `<li class="flex items-center justify-between gap-2 text-xs text-slate-300"><span>${escapeHtml(r.title)} · ${escapeHtml(walletMoney(r.fee))}</span><button type="button" class="ui-btn ui-btn-sm" data-la-play="${r.at}">▶ Play</button></li>`).join('')}</ul></div>` : ''}
        <div class="mt-3"><div class="ui-section-title">Balance <span class="text-white font-semibold" id="laBalance">${escapeHtml(walletMoney(W.balance))}</span></div>
          <ul class="mt-1 space-y-0.5">${W.ledger.slice(0, 5).map(e => `<li class="text-2xs text-slate-400">${e.amount > 0 ? '+' : '−'}${escapeHtml(walletMoney(Math.abs(e.amount)))} · ${escapeHtml(e.note || e.source)}</li>`).join('') || '<li class="text-2xs text-slate-400">Nothing earned or spent yet.</li>'}</ul></div>`;
      return html;
    }

function laPhaseText(phase) {
      return ({ home: 'At home', 'to-station': 'Walking to the station', ticket: 'Buying a ticket', waiting: 'Waiting on the platform', boarding: 'Boarding the train',
        'riding-out': 'On the train to LA', 'tunnel-out': 'In the tunnel', la: 'In Los Angeles', 'leaving-la': 'Boarding at LA Station', 'riding-back': 'On the train home', 'tunnel-back': 'In the tunnel',
        arriving: 'Arriving home' })[phase] || phase;
    }

function renderLaStorePanel() {
      const box = document.getElementById('laStoreBody');
      if (!box) return;
      // (the LA scripts load one after another: until they are all in, the panel says it is loading, or,
      // if one failed (whichever it was), says so and offers to try again, never the store over half an LA)
      const failed = typeof laLoadError !== 'undefined' && laLoadError;
      if (failed || typeof laState !== 'function') {
        box.innerHTML = failed
          ? `<div class="text-xs text-rose-300">Los Angeles didn't load (${escapeHtml(String(failed))}).</div><button type="button" class="ui-btn ui-btn-sm mt-2" data-la-retry>Try again</button>`
          : '<div class="text-xs text-slate-400">Loading Los Angeles…</div>';
        const retry = box.querySelector('[data-la-retry]');
        if (retry) retry.addEventListener('click', () => {
          laLoadError = null;
          box.innerHTML = '<div class="text-xs text-slate-400">Loading Los Angeles…</div>';
          if (typeof ensureLaLoaded === 'function') ensureLaLoaded().then(() => renderLaStorePanel()).catch(() => renderLaStorePanel());
        });
        return;
      }
      // A first unlock can render the controls before the loader's queued callbacks run.
      initLaStoreUI();
      box.innerHTML = laStoreSectionHtml();
      const meta = document.getElementById('laStoreMeta');
      if (meta) meta.textContent = laOwned() ? 'On' : 'Locked';
    }

let laStoreBoundSection = null;
function initLaStoreUI() {
      const sec = document.getElementById('laStoreSection');
      if (!sec || sec === laStoreBoundSection) return;
      laStoreBoundSection = sec;
      sec.addEventListener('click', async e => {
        const b = e.target.closest('button');
        if (!b || b.disabled) return;
        if (b.hasAttribute('data-la-buy')) { await buyLaExpansion(); renderLaStorePanel(); }
        else if (b.hasAttribute('data-la-test-unlock')) { if (laTestUnlockOn()) laSetUnlocked(true, 'test'); }
        else if (b.hasAttribute('data-la-test-lock')) laSetUnlocked(false);
        else if (b.hasAttribute('data-la-go')) laAskTrip();
        else if (b.hasAttribute('data-la-cancel')) laAskCancel();
        else if (b.hasAttribute('data-la-home')) { if (typeof laTripReturn === 'function') laTripReturn(); renderLaStorePanel(); }
        else if (b.hasAttribute('data-la-kuber')) { if (typeof laCallKuber === 'function') laCallKuber(); renderLaStorePanel(); }
        else if (b.hasAttribute('data-la-trade')) tradeCounterOpenUI();
        else if (b.dataset.laPlay) { const r = (laState().roles || []).find(x => String(x.at) === b.dataset.laPlay); if (r && typeof laClipOpen === 'function') laClipOpen(r); }
      });
      window.addEventListener('kelo:la', () => renderLaStorePanel());
      document.addEventListener('kelo-menu-shown', e => { if (e.detail && e.detail.tab === 'world') renderLaStorePanel(); });
    }
laOnReady(renderLaStorePanel);
