// Kelo-bot-1 — js/laloader.js
// Lazy-loads the 16 LA expansion scripts (or the single bundled kelo-la.<hash>.js in _site/ / www/)
// on demand: either in the background on startup when the save already uses LA, or when the player
// clicks Buy / Unlock for testing in #laStoreSection.

// Why the LA scripts last failed to load (null when they haven't): the LA panel shows it with a retry
var laLoadError = null;

const ensureLaLoaded = (() => {
  const LA_FILES = [
    './js/lawallet.js',
    './js/lastore.js',
    './js/latrain.js',
    './js/latrip.js',
    './js/lamap.js',
    './js/lacity.js',
    './js/lalife.js',
    './js/lashops.js',
    './js/lahollywood.js',
    './js/lamotors.js',
    './js/lacoast.js',
    './js/lastudio.js',
    './js/latowerrooms.js',
    './js/ladowntown.js',
    './js/lacrowd.js',
    './js/latraffic.js',
    './js/laclip.js'
  ];

  const LA_BLURB = 'A train through the tunnel to a compact Los Angeles: Hollywood Boulevard, the studio lot, downtown, the pier and the beach. Kelo-1 shops with his own earnings and can land acting roles.';

  let laReady = false;
  let laPromise = null;
  const loadedSrc = new Set();   // (a retry loads only the files that didn't load: none is run twice)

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
    // ready only when every file is in: all of them loaded here, or the last one (laclip.js) already there
    // (the bundle, or a page that ships them), and nothing failed since
    if (laReady || (!laLoadError && (loadedSrc.size === LA_FILES.length || typeof laClipOpen === 'function'))) {
      laReady = true;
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
      laReady = true;
      laLoadError = null;
    })().catch(err => {
      laPromise = null;
      laLoadError = err && err.message ? err.message : 'a script failed to load';
      if (typeof renderLaStorePanel === 'function') try { renderLaStorePanel(); } catch (e) {}
      throw err;
    });
    return laPromise;
  }

  function esc(s) {
    return typeof escapeHtml === 'function' ? escapeHtml(s) : String(s);
  }

  function renderLockedLaStore(loading) {
    if (laReady || typeof renderLaStorePanel === 'function') return;
    const box = document.getElementById('laStoreBody');
    if (!box) return;
    const meta = document.getElementById('laStoreMeta');
    if (meta) meta.textContent = loading ? 'Loading…' : 'Locked';
    const price = typeof formatSkinPrice === 'function' ? formatSkinPrice({ priceCents: 499, currency: 'USD' }) : '$4.99';
    box.innerHTML = `<p class="text-xs text-slate-300">${esc(LA_BLURB)}</p>
      <div class="flex flex-wrap gap-2 mt-2">
        <button type="button" class="ui-btn ui-btn-primary" data-la-buy ${loading ? 'disabled' : ''}><i class="ph-bold ph-lock-simple-open" data-hud-emoji="🔓" aria-hidden="true"></i>${loading ? 'Loading LA Expansion…' : `Buy for ${esc(price)}`}</button>
        <button type="button" class="ui-btn" data-la-test-unlock ${loading ? 'disabled' : ''} title="For the owner: switches it on free, no payment">Unlock for testing</button>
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
        if (laReady || typeof renderLaStorePanel === 'function') return;
        const b = e.target.closest('button');
        if (!b || b.disabled) return;
        const isBuy = b.hasAttribute('data-la-buy');
        const isUnlock = b.hasAttribute('data-la-test-unlock');
        if (!isBuy && !isUnlock) return;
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
        else if (typeof renderLaStore === 'function') renderLaStore();
      });
    }
    document.addEventListener('kelo-menu-shown', e => {
      if (!laReady && typeof renderLaStorePanel !== 'function' && e.detail && e.detail.tab === 'world') {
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
