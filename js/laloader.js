// Kelo-bot-1 — js/laloader.js
// Lazy-loads the LA expansion scripts (or the single bundled kelo-la.<hash>.js in _site/ / www/)
// on demand: either in the background on startup when the save already uses LA, or when the player
// clicks Buy / Unlock for testing in #laStoreSection.

// Why the LA scripts last failed to load (null when they haven't): the LA panel shows it with a retry
var laLoadError = null;
// LA's ready callbacks (laOnReady, js/lawallet.js) wait here until every LA file has run: loaded one by one
// (the unbundled dev serve), a timer can fire between lastore.js and latrip.js, before laState exists.
const laReadyGate = { open: false, queue: [] };

const ensureLaLoaded = (() => {
  const LA_FILES = [
    './js/lastore.js',
    './js/latrain.js',
    './js/latrip.js',
    './js/lamap.js',
    './js/lacity.js',
    './js/lalife.js',
    './js/laroofs.js',
    './js/lapatio.js',
    './js/lafacade.js',
    './js/lasetfronts.js',
    './js/laland.js',
    './js/lashops.js',
    './js/lahollywood.js',
    './js/lafronts.js',
    './js/lamotors.js',
    './js/lacoast.js',
    './js/lastudio.js',
    './js/lastudiolot.js',
    './js/latowerrooms.js',
    './js/labaked.js',
    './js/lapenthouselook.js',
    './js/lapenthousebaked.js',
    './js/lapenthouseway.js',
    './js/lapenthouseuse.js',
    './js/lapenthouserooms.js',
    './js/laheli.js',
    './js/lahelitour.js',
    './js/lahelitrip.js',
    './js/ladowntown.js',
    './js/lacrowd.js',
    './js/latraffic.js',
    './js/labridge.js',
    './js/lapier.js',
    './js/laboulevard.js',
    './js/lapaving.js',
    './js/laclip.js',
    './js/lasurf.js',
    './js/lasurfmark.js',
    './js/lasurfer.js',
    './js/lalook.js'
  ];

  const LA_BLURB = 'A train through the tunnel to a compact Los Angeles: Hollywood Boulevard, the studio lot, downtown, the pier and the beach. Kelo-1 shops with his own earnings and can land acting roles.';

  let laReady = false;
  // All of LA is in: the last file's (lalook.js) function is defined. (lastore.js, the 2nd of the files, defines
  // renderLaStorePanel long before latrip.js defines laState, so that is no test while the files load one by one.)
  const laAllIn = () => laReady || typeof laLookFountain === 'function';
  let laPromise = null;
  const loadedSrc = new Set();   // (a retry loads only the files that didn't load: none is run twice)

  function openReadyGate() {
    laReady = true;
    if (laReadyGate.open) return;
    laReadyGate.open = true;
    for (const fn of laReadyGate.queue.splice(0)) setTimeout(fn, 0);
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.body.appendChild(s);
    });
  }

  function loadAll() {
    // ready only when every file is in: all of them loaded here, or the last one (lalook.js) already there
    // (the bundle, or a page that ships them), and nothing failed since
    if (laReady || (!laLoadError && (loadedSrc.size === LA_FILES.length || laAllIn()))) {
      openReadyGate();
      return Promise.resolve();
    }
    if (laPromise) return laPromise;
    laPromise = (async () => {
      const bundleMeta = document.querySelector('meta[name="kelo-la-bundle"]');
      const bundleSrc = bundleMeta && bundleMeta.getAttribute('content');
      if (bundleSrc) {
        await loadScript(bundleSrc);
      } else {
        for (const src of LA_FILES) {
          if (loadedSrc.has(src)) continue;
          await loadScript(src);
          loadedSrc.add(src);
        }
      }
      laLoadError = null;
      openReadyGate();
    })().catch(err => {
      laPromise = null;
      laLoadError = err && err.message ? err.message : 'a script failed to load';
      if (typeof renderLaStorePanel === 'function') try { renderLaStorePanel(); } catch (e) {}
      throw err;
    });
    return laPromise;
  }

  // "Unlock for testing" only while the owner's dev unlock is on (Settings; js/skins.js KELO_DEV_UNLOCK), the same
  // rule as js/lastore.js laTestUnlockOn
  const devUnlockOn = () => typeof KELO_DEV_UNLOCK === 'undefined' || Boolean(KELO_DEV_UNLOCK);

  function esc(s) {
    return typeof escapeHtml === 'function' ? escapeHtml(s) : String(s);
  }

  function renderLockedLaStore(loading) {
    if (laAllIn()) return;
    const box = document.getElementById('laStoreBody');
    if (!box) return;
    const meta = document.getElementById('laStoreMeta');
    if (meta) meta.textContent = loading ? 'Loading…' : 'Locked';
    const price = typeof formatSkinPrice === 'function' ? formatSkinPrice({ priceCents: 499, currency: 'USD' }) : '$4.99';
    box.innerHTML = `<p class="text-xs text-slate-300">${esc(LA_BLURB)}</p>
      <div class="flex flex-wrap gap-2 mt-2">
        <button type="button" class="ui-btn ui-btn-primary" data-la-buy ${loading ? 'disabled' : ''}><i class="ph-bold ph-lock-simple-open" data-hud-emoji="🔓" aria-hidden="true"></i>${loading ? 'Loading LA Expansion…' : `Buy for ${esc(price)}`}</button>
        ${devUnlockOn() ? `<button type="button" class="ui-btn" data-la-test-unlock ${loading ? 'disabled' : ''} title="For the owner: switches it on free, no payment">Unlock for testing</button>` : ''}
      </div>
      ${loading ? '<p class="text-2xs text-slate-400 mt-2">Loading Los Angeles expansion…</p>' : ''}`;
  }

  function shouldAutoLoadLa() {
    if (typeof state === 'undefined' || !state) return false;
    if (state.unlockedFeatures && state.unlockedFeatures.laExpansion) return true;
    if (state.la) {
      if (state.la.wearing && Object.keys(state.la.wearing).length > 0) return true;
      if (Array.isArray(state.la.roles) && state.la.roles.length > 0) return true;
      if (Array.isArray(state.la.bag) && state.la.bag.length > 0) return true;
    }
    if (state.botPos && state.botPos.x > 18000) return true;
    return false;
  }

  function initLaLoaderUI() {
    const sec = document.getElementById('laStoreSection');
    if (sec) {
      sec.addEventListener('click', async e => {
        if (laAllIn()) return;
        const b = e.target.closest('button');
        if (!b || b.disabled) return;
        const isBuy = b.hasAttribute('data-la-buy');
        const isUnlock = b.hasAttribute('data-la-test-unlock');
        if (!isBuy && !(isUnlock && devUnlockOn())) return;
        renderLockedLaStore(true);
        try {
          await loadAll();
        } catch (err) {
          console.warn('LA loader', err);
          renderLockedLaStore(false);
          if (typeof showToast === 'function') showToast('Could not load LA Expansion');
          return;
        }
        if (isBuy && typeof buyLaExpansion === 'function') await buyLaExpansion();
        else if (isUnlock && typeof laSetUnlocked === 'function') laSetUnlocked(true, 'test');
        if (typeof renderLaStorePanel === 'function') renderLaStorePanel();
      });
    }
    document.addEventListener('kelo-menu-shown', e => {
      if (!laAllIn() && e.detail && e.detail.tab === 'world') {
        renderLockedLaStore(Boolean(laPromise));
      }
    });
    renderLockedLaStore(Boolean(laPromise));
  }

  function onBoot() {
    setTimeout(() => {
      if (shouldAutoLoadLa()) {
        loadAll().catch(err => console.warn('LA autoload', err));
      }
      initLaLoaderUI();
    }, 0);
  }

  if (document.readyState !== 'loading') onBoot();
  else window.addEventListener('DOMContentLoaded', onBoot);

  return loadAll;
})();
