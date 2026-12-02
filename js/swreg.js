// Kelo-bot-1 — js/swreg.js
// Registers the service worker (scripts/sw-template.js, built into _site/sw.js) on the published web
// build only: the built page carries <meta name="kelo-sw">, and it must be https (or localhost with
// ?sw=1, for testing). Never in the Windows app (file://) or the phone apps (their files are on the
// device). When a new build is waiting, a toast offers the reload; nothing swaps under a running game.
const keloSW = { registered: false, updateReady: false, error: null };
function keloServiceWorkerAllowed() {
      if (!('serviceWorker' in navigator)) return false;
      if (!document.querySelector('meta[name="kelo-sw"]')) return false;
      if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) return false;
      if (location.protocol === 'https:') return true;
      return location.hostname === 'localhost' && /[?&]sw=1\b/.test(location.search);
    }
function keloRegisterServiceWorker() {
      if (!keloServiceWorkerAllowed()) return;
      const url = document.querySelector('meta[name="kelo-sw"]').getAttribute('content') || './sw.js';
      navigator.serviceWorker.register(url).then(reg => {
        keloSW.registered = true;
        const offer = () => {
          if (!navigator.serviceWorker.controller || keloSW.updateReady) return;   // (first install: nothing to replace)
          keloSW.updateReady = true;
          keloOfferSwReload(reg);
        };
        if (reg.waiting) offer();
        // what this page loaded before the worker took over goes into its cache too (in the background)
        navigator.serviceWorker.ready.then(r => {
          const urls = performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(location.origin) && !/\.(map|json)(\?|$)/.test(u));
          if (r.active && urls.length) r.active.postMessage({ kelo: 'warm', urls: [...new Set(urls)] });
        });
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') offer(); });
        });
      }).catch(e => { keloSW.error = String(e && e.message || e); });
    }
// A small notice with a Reload button: the waiting worker takes over, then the page reloads on it
function keloOfferSwReload(reg) {
      if (document.getElementById('keloSwUpdate')) return;
      const bar = document.createElement('div');
      bar.id = 'keloSwUpdate';
      bar.className = 'ui-toast';
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;display:flex;gap:10px;align-items:center;max-width:calc(100vw - 32px)';
      const text = document.createElement('span');
      text.textContent = 'A new version of Kelo-1 is ready.';
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'ui-btn'; btn.textContent = 'Reload';
      btn.addEventListener('click', () => {
        btn.disabled = true;
        let reloading = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) return; reloading = true; if (typeof savePersistentBrainStateNow === 'function') savePersistentBrainStateNow(); location.reload(); });
        const w = reg.waiting;
        if (w) w.postMessage('kelo-activate-update'); else location.reload();
      });
      bar.append(text, btn);
      document.body.appendChild(bar);
    }
// (after the page has loaded, so it never competes with the first frame's downloads)
window.addEventListener('load', () => setTimeout(keloRegisterServiceWorker, 3000));
