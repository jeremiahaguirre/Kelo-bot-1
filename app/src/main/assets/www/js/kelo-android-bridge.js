// Kelo-1 World — Android-only native bridge, phone settings, Photo Mode sharing,
// live connectivity/thermal/battery telemetry, lifecycle hooks, and touch ergonomics.
// Loaded exclusively inside the Android app before js/agent.js.

(function initKeloAndroidBridge() {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const nativeBridge = window.KeloAndroid || null;
  const root = document.documentElement;
  root.classList.add('kelo-native', 'kelo-android');

  const PREF_KEEP_AWAKE = 'kelo_android_keep_awake';
  const PREF_HAPTICS = 'kelo_android_haptics';
  const PREF_ORIENTATION = 'kelo_android_orientation';
  const PREF_IMMERSIVE = 'kelo_android_immersive';

  function readPref(key, fallback) {
    try {
      const v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }

  function writePref(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (_) {}
  }

  function isHapticsEnabled() {
    return readPref(PREF_HAPTICS, 'true') !== 'false';
  }

  function triggerHaptic(kind) {
    if (!isHapticsEnabled() || !nativeBridge) return;
    try {
      if (typeof nativeBridge.hapticFeedback === 'function') {
        nativeBridge.hapticFeedback(kind || 'tick');
      } else if (typeof nativeBridge.hapticTick === 'function') {
        nativeBridge.hapticTick();
      }
    } catch (_) {}
  }

  // --- 1. Live Safe-Area Insets ---------------------------------------------------------
  function applyInsets(top, right, bottom, left, imeOpen) {
    const t = Math.max(0, Number(top) || 0);
    const r = Math.max(0, Number(right) || 0);
    const b = Math.max(0, Number(bottom) || 0);
    const l = Math.max(0, Number(left) || 0);
    root.style.setProperty('--safe-area-inset-top', t + 'px');
    root.style.setProperty('--safe-area-inset-right', r + 'px');
    root.style.setProperty('--safe-area-inset-bottom', b + 'px');
    root.style.setProperty('--safe-area-inset-left', l + 'px');
    root.classList.toggle('kelo-ime-open', Boolean(imeOpen));
  }

  window.keloAndroidInsets = { apply: applyInsets };

  if (nativeBridge && typeof nativeBridge.getSafeAreaInsetsJson === 'function') {
    try {
      const initial = JSON.parse(nativeBridge.getSafeAreaInsetsJson() || '{}');
      applyInsets(initial.top, initial.right, initial.bottom, initial.left, initial.ime);
    } catch (_) {}
  }

  // --- 2. Live System Telemetry (Connectivity, Battery Saver, Thermal) ------------------
  const systemState = {
    online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    powerSave: false,
    thermalStatus: 0,
    thermalLabel: 'cool'
  };
  const systemListeners = [];

  function syncSystemStateFromNative() {
    if (!nativeBridge || typeof nativeBridge.getSystemStateJson !== 'function') return;
    try {
      const parsed = JSON.parse(nativeBridge.getSystemStateJson() || '{}');
      if (typeof parsed.online === 'boolean') systemState.online = parsed.online;
      if (typeof parsed.powerSave === 'boolean') systemState.powerSave = parsed.powerSave;
      if (typeof parsed.thermalStatus === 'number') systemState.thermalStatus = parsed.thermalStatus;
      if (typeof parsed.thermalLabel === 'string') systemState.thermalLabel = parsed.thermalLabel;
    } catch (_) {}
  }

  function updateSystemState(next) {
    if (!next || typeof next !== 'object') return;
    let changed = false;
    if (typeof next.online === 'boolean' && next.online !== systemState.online) {
      systemState.online = next.online;
      changed = true;
    }
    if (typeof next.powerSave === 'boolean' && next.powerSave !== systemState.powerSave) {
      systemState.powerSave = next.powerSave;
      changed = true;
    }
    if (typeof next.thermalStatus === 'number' && next.thermalStatus !== systemState.thermalStatus) {
      systemState.thermalStatus = next.thermalStatus;
      changed = true;
    }
    if (typeof next.thermalLabel === 'string' && next.thermalLabel !== systemState.thermalLabel) {
      systemState.thermalLabel = next.thermalLabel;
      changed = true;
    }
    window.keloAndroidNetwork = { online: systemState.online };
    updateOfflineBadge();
    refreshPhoneSettingsStatus();
    if (changed) {
      const snapshot = Object.assign({}, systemState);
      for (let i = 0; i < systemListeners.length; i++) {
        try {
          systemListeners[i](snapshot);
        } catch (_) {}
      }
      try {
        document.dispatchEvent(new CustomEvent('kelo-android-system', { detail: snapshot }));
      } catch (_) {}
    }
  }

  syncSystemStateFromNative();
  window.keloAndroidNetwork = { online: systemState.online };

  window.keloAndroidSystem = {
    get: function () { return Object.assign({}, systemState); },
    isOnline: function () { return Boolean(systemState.online); },
    isWarmOrPowerSave: function () { return Boolean(systemState.powerSave || systemState.thermalStatus >= 2); },
    update: updateSystemState,
    subscribe: function (fn) {
      if (typeof fn === 'function') systemListeners.push(fn);
    }
  };

  window.addEventListener('online', function () { updateSystemState({ online: true }); });
  window.addEventListener('offline', function () { updateSystemState({ online: false }); });

  // --- 3. Native Storage, Secure Keys, Keep Awake, Haptics & Capacitor Shim -------------
  const ALLOWED_SECURE_KEYS = ['gemini', 'anthropic', 'pexels', 'unsplash', 'pixabay', 'flickr', 'smithsonian', 'europeana', 'rijksmuseum'];
  function cleanSecureKeys(keys) {
    const out = {};
    for (let i = 0; i < ALLOWED_SECURE_KEYS.length; i++) {
      const k = ALLOWED_SECURE_KEYS[i];
      out[k] = (keys && typeof keys[k] === 'string') ? keys[k].trim().slice(0, 300) : '';
    }
    return out;
  }

  function isOwnMemoryKey(key) {
    return typeof key === 'string' && /^kelo1_[a-z0-9_]{1,80}$/i.test(key) && !/api_key/i.test(key);
  }

  const memoryApi = nativeBridge ? {
    getItem: function (key) {
      const k = String(key);
      if (!isOwnMemoryKey(k)) {
        try { return window.localStorage.getItem(k); } catch (_) { return null; }
      }
      try {
        const v = nativeBridge.memoryGetItem(k);
        return v === undefined ? null : v;
      } catch (_) {
        return null;
      }
    },
    setItem: function (key, val) {
      const k = String(key);
      const v = String(val);
      if (!isOwnMemoryKey(k)) {
        try { window.localStorage.setItem(k, v); } catch (_) {}
        return;
      }
      try {
        nativeBridge.memorySetItem(k, v);
      } catch (_) {}
    },
    removeItem: function (key) {
      const k = String(key);
      if (!isOwnMemoryKey(k)) {
        try { window.localStorage.removeItem(k); } catch (_) {}
        return;
      }
      try {
        nativeBridge.memoryRemoveItem(k);
      } catch (_) {}
    },
    keys: function () {
      const merged = new Set();
      try {
        const parsed = JSON.parse(nativeBridge.memoryKeysJson() || '[]');
        if (Array.isArray(parsed)) {
          for (let i = 0; i < parsed.length; i++) merged.add(parsed[i]);
        }
      } catch (_) {}
      try {
        const localKeys = Object.keys(window.localStorage);
        for (let i = 0; i < localKeys.length; i++) merged.add(localKeys[i]);
      } catch (_) {}
      return Array.from(merged);
    },
    usage: function () {
      let used = 0;
      try {
        used = Number(nativeBridge.memoryUsageBytes()) || 0;
      } catch (_) {}
      return { used: used, quota: null };
    },
    usageBytes: function () {
      try {
        return Number(nativeBridge.memoryUsageBytes()) || 0;
      } catch (_) {
        return 0;
      }
    }
  } : null;

  window.keloNative = Object.assign(window.keloNative || {}, {
    isNative: true,
    platform: 'android',
    memory: memoryApi,
    getKeys: async function () {
      if (!nativeBridge || typeof nativeBridge.getKeysJson !== 'function') return cleanSecureKeys({});
      try {
        const parsed = JSON.parse(nativeBridge.getKeysJson() || '{}');
        return cleanSecureKeys(parsed && typeof parsed === 'object' ? parsed : {});
      } catch (_) {
        return cleanSecureKeys({});
      }
    },
    setKeys: async function (obj) {
      if (!nativeBridge || typeof nativeBridge.setKeysJson !== 'function') return false;
      try {
        return Boolean(nativeBridge.setKeysJson(JSON.stringify(cleanSecureKeys(obj || {}))));
      } catch (_) {
        return false;
      }
    },
    keepAwake: function (enabled) {
      if (nativeBridge && typeof nativeBridge.setKeepAwake === 'function') {
        try { nativeBridge.setKeepAwake(Boolean(enabled)); } catch (_) {}
      }
    },
    setOrientationLock: function (mode) {
      if (nativeBridge && typeof nativeBridge.setOrientationLock === 'function') {
        try { nativeBridge.setOrientationLock(String(mode || 'auto')); } catch (_) {}
      }
    },
    setImmersiveMode: function (enabled) {
      if (nativeBridge && typeof nativeBridge.setImmersiveMode === 'function') {
        try { nativeBridge.setImmersiveMode(Boolean(enabled)); } catch (_) {}
      }
    },
    hapticTick: function () { triggerHaptic('tick'); },
    hapticFeedback: triggerHaptic,
    sharePhotoDataUrl: function (dataUrl, caption) {
      if (!nativeBridge || typeof nativeBridge.sharePhotoDataUrl !== 'function') return false;
      try {
        return Boolean(nativeBridge.sharePhotoDataUrl(String(dataUrl || ''), String(caption || '')));
      } catch (_) {
        return false;
      }
    }
  });

  // Capacitor Haptics shim so existing game calls respect Android haptics preference
  window.Capacitor = window.Capacitor || {};
  window.Capacitor.isNativePlatform = function () { return true; };
  window.Capacitor.getPlatform = function () { return 'android'; };
  window.Capacitor.Plugins = window.Capacitor.Plugins || {};
  window.Capacitor.Plugins.Haptics = {
    impact: function (opts) {
      const style = opts && opts.style ? String(opts.style).toUpperCase() : 'LIGHT';
      triggerHaptic(style === 'HEAVY' ? 'confirm' : style === 'MEDIUM' ? 'tap' : 'tick');
      return Promise.resolve();
    },
    selectionChanged: function () {
      triggerHaptic('tick');
      return Promise.resolve();
    },
    notification: function () {
      triggerHaptic('confirm');
      return Promise.resolve();
    }
  };

  // Apply persisted native device preferences on startup
  window.keloNative.keepAwake(readPref(PREF_KEEP_AWAKE, 'true') !== 'false');
  window.keloNative.setOrientationLock(readPref(PREF_ORIENTATION, 'auto'));
  window.keloNative.setImmersiveMode(readPref(PREF_IMMERSIVE, 'false') === 'true');

  // --- 4. WebAudio & Speech Lifecycle Hooks ---------------------------------------------
  const trackedAudioContexts = [];
  const suspendedByPause = [];
  const NativeAudioCtx = window.AudioContext || window.webkitAudioContext;
  if (typeof NativeAudioCtx === 'function') {
    const WrappedAudioContext = function () {
      const ctx = new (Function.prototype.bind.apply(NativeAudioCtx, [null].concat(Array.prototype.slice.call(arguments))))();
      trackedAudioContexts.push(ctx);
      return ctx;
    };
    WrappedAudioContext.prototype = NativeAudioCtx.prototype;
    try {
      window.AudioContext = WrappedAudioContext;
      if (window.webkitAudioContext) window.webkitAudioContext = WrappedAudioContext;
    } catch (_) {}
  }

  function pruneClosedAudioContexts() {
    for (let i = trackedAudioContexts.length - 1; i >= 0; i--) {
      if (!trackedAudioContexts[i] || trackedAudioContexts[i].state === 'closed') {
        trackedAudioContexts.splice(i, 1);
      }
    }
  }

  const pauseHooks = [];
  const resumeHooks = [];
  const trimHooks = [];
  let speechPausedByLifecycle = false;

  window.keloAndroidLifecycle = {
    addPauseListener: function (fn) { if (typeof fn === 'function') pauseHooks.push(fn); },
    addResumeListener: function (fn) { if (typeof fn === 'function') resumeHooks.push(fn); },
    addTrimListener: function (fn) { if (typeof fn === 'function') trimHooks.push(fn); },
    onPause: function () {
      pruneClosedAudioContexts();
      suspendedByPause.length = 0;
      for (let i = 0; i < trackedAudioContexts.length; i++) {
        try {
          const ctx = trackedAudioContexts[i];
          if (ctx && ctx.state === 'running') {
            ctx.suspend();
            suspendedByPause.push(ctx);
          }
        } catch (_) {}
      }
      speechPausedByLifecycle = false;
      try {
        if (window.speechSynthesis && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          speechPausedByLifecycle = true;
        }
      } catch (_) {}
      for (let i = 0; i < pauseHooks.length; i++) {
        try { pauseHooks[i](); } catch (_) {}
      }
    },
    onResume: function () {
      pruneClosedAudioContexts();
      for (let i = 0; i < suspendedByPause.length; i++) {
        try {
          const ctx = suspendedByPause[i];
          if (ctx && ctx.state === 'suspended') {
            ctx.resume();
          }
        } catch (_) {}
      }
      suspendedByPause.length = 0;
      try {
        if (speechPausedByLifecycle && window.speechSynthesis && window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch (_) {}
      speechPausedByLifecycle = false;
      for (let i = 0; i < resumeHooks.length; i++) {
        try { resumeHooks[i](); } catch (_) {}
      }
    },
    onTrimMemory: function (level) {
      for (let i = 0; i < trimHooks.length; i++) {
        try { trimHooks[i](level); } catch (_) {}
      }
    }
  };

  window.addEventListener('pagehide', function () {
    try {
      if (typeof savePersistentBrainStateNow === 'function') savePersistentBrainStateNow();
    } catch (_) {}
  });

  // --- 5. External Links & SAF Downloads ------------------------------------------------
  const origOpen = window.open;
  window.open = function (url) {
    const raw = String(url || '').trim();
    if (raw && nativeBridge && typeof nativeBridge.openExternalUrl === 'function') {
      try {
        const resolved = new URL(raw, window.location.href);
        if (resolved.origin === window.location.origin) {
          const cleanPath = resolved.pathname.replace(/^\/+/, '');
          nativeBridge.openExternalUrl('https://jeremiahaguirre.github.io/Kelo-bot-1/' + cleanPath + resolved.search + resolved.hash);
          return null;
        }
        if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
          nativeBridge.openExternalUrl(resolved.href);
          return null;
        }
      } catch (_) {}
    }
    return typeof origOpen === 'function' ? origOpen.apply(window, arguments) : null;
  };

  function handleAndroidAnchorDownload(anchor) {
    if (!anchor || !nativeBridge) return false;
    const href = anchor.getAttribute('href') || '';
    const filename = anchor.getAttribute('download') || 'kelo1-backup.json';
    if (!href || (!href.startsWith('blob:') && !href.startsWith('data:'))) return false;
    const isPng = /\.png$/i.test(filename) || href.startsWith('data:image/png');
    if (isPng && typeof nativeBridge.sharePhotoDataUrl === 'function') {
      if (href.startsWith('data:image/png;base64,')) {
        nativeBridge.sharePhotoDataUrl(href, buildPhotoCaption());
        return true;
      }
      fetch(href)
        .then(function (r) { return r.blob(); })
        .then(function (blob) {
          return new Promise(function (resolve, reject) {
            const reader = new FileReader();
            reader.onloadend = function () { resolve(typeof reader.result === 'string' ? reader.result : ''); };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        })
        .then(function (dataUrl) {
          if (dataUrl) nativeBridge.sharePhotoDataUrl(dataUrl, buildPhotoCaption());
        })
        .catch(function () {});
      return true;
    }
    if (typeof nativeBridge.saveDownload !== 'function') return false;
    fetch(href)
      .then(function (r) { return r.text(); })
      .then(function (text) { nativeBridge.saveDownload(filename, text); })
      .catch(function () {});
    return true;
  }

  // Catch detached a.click() downloads (Export Save, Share Island, Postcard, Export STL)
  if (typeof HTMLAnchorElement !== 'undefined' && HTMLAnchorElement.prototype && HTMLAnchorElement.prototype.click) {
    const origAnchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this && this.hasAttribute && this.hasAttribute('download') && handleAndroidAnchorDownload(this)) {
        return;
      }
      return origAnchorClick.apply(this, arguments);
    };
  }

  document.addEventListener('click', function (ev) {
    const anchor = ev.target && ev.target.closest ? ev.target.closest('a[download]') : null;
    if (!anchor) return;
    if (handleAndroidAnchorDownload(anchor)) {
      ev.preventDefault();
      ev.stopPropagation();
    }
  }, true);

  // --- 6. Subtle Offline Pill -----------------------------------------------------------
  function ensureOfflineBadge() {
    if (!document.body) return null;
    let pill = document.getElementById('keloOfflinePill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'keloOfflinePill';
      pill.className = 'hidden';
      pill.setAttribute('role', 'status');
      pill.setAttribute('aria-live', 'polite');
      pill.textContent = 'Offline · Valley runs locally';
      document.body.appendChild(pill);
    }
    return pill;
  }

  function updateOfflineBadge() {
    const pill = ensureOfflineBadge();
    if (!pill) return;
    const inPhoto = document.body && document.body.classList.contains('photo-mode');
    pill.classList.toggle('hidden', systemState.online || inPhoto);
  }

  // --- 7. Photo Mode Native Share Shutter Button ----------------------------------------
  function activePhotoFilterMode() {
    const vp = document.getElementById('dioramaViewport');
    if (!vp) return 'none';
    if (vp.classList.contains('kelo-filter-golden')) return 'golden';
    if (vp.classList.contains('kelo-filter-film')) return 'film';
    if (vp.classList.contains('kelo-filter-postcard')) return 'postcard';
    return 'none';
  }

  function buildPhotoCaption() {
    let place = 'Okanagan Valley';
    try {
      if (typeof currentPlaceLabel === 'function') {
        const p = currentPlaceLabel();
        if (p) place = p;
      }
    } catch (_) {}
    let when = '';
    try {
      if (typeof worldNow === 'function') {
        const w = worldNow();
        if (w && w.season && w.day) when = ' · ' + w.season + ' Day ' + w.day;
      }
    } catch (_) {}
    return 'Postcard from Kelo-1 at ' + place + when;
  }

  function injectPhotoShareButton() {
    const bar = document.getElementById('photoFilterBar');
    if (!bar || document.getElementById('keloPhotoShareBtn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'keloPhotoShareBtn';
    btn.className = 'kelo-photo-share-btn';
    btn.setAttribute('aria-label', 'Share postcard photo');
    btn.innerHTML = '<i class="ph-bold ph-share-network" aria-hidden="true"></i><span>Share</span>';
    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      triggerHaptic('confirm');
      btn.disabled = true;
      const origHtml = btn.innerHTML;
      btn.innerHTML = '<span>Saving…</span>';
      window.requestAnimationFrame(function () {
        try {
          const filterMode = activePhotoFilterMode();
          let dataUrl = null;
          if (window.keloAndroidGraphics && typeof window.keloAndroidGraphics.captureSnapshotDataUrl === 'function') {
            dataUrl = window.keloAndroidGraphics.captureSnapshotDataUrl(filterMode);
          } else if (typeof renderer !== 'undefined' && renderer && renderer.domElement) {
            if (typeof renderWorld === 'function') renderWorld();
            else if (typeof scene !== 'undefined' && typeof camera !== 'undefined') renderer.render(scene, camera);
            dataUrl = renderer.domElement.toDataURL('image/png');
          }
          if (dataUrl && window.keloNative.sharePhotoDataUrl(dataUrl, buildPhotoCaption())) {
            if (typeof showToast === 'function') showToast('📸 Opening Android Share sheet…');
          } else if (typeof showToast === 'function') {
            showToast('Could not capture photo right now');
          }
        } catch (_) {
          if (typeof showToast === 'function') showToast('Could not capture photo right now');
        } finally {
          setTimeout(function () {
            btn.disabled = false;
            btn.innerHTML = origHtml;
          }, 450);
        }
      });
    });
    bar.appendChild(btn);
  }

  // --- 8. Settings -> "On this phone" Controls ------------------------------------------
  function refreshPhoneSettingsStatus() {
    const netChip = document.getElementById('keloPhoneNetChip');
    const thermChip = document.getElementById('keloPhoneThermChip');
    const fpsChip = document.getElementById('keloPhoneFpsChip');
    if (netChip) {
      netChip.textContent = systemState.online ? 'Online' : 'Offline (local brain)';
      netChip.className = 'kelo-phone-chip ' + (systemState.online ? 'is-good' : 'is-offline');
    }
    if (thermChip) {
      const label = systemState.powerSave
        ? 'Battery Saver'
        : systemState.thermalStatus >= 4
          ? 'Phone hot'
          : systemState.thermalStatus >= 2
            ? 'Phone warm'
            : 'Phone cool';
      thermChip.textContent = label;
      thermChip.className = 'kelo-phone-chip ' + ((systemState.powerSave || systemState.thermalStatus >= 2) ? 'is-warm' : 'is-good');
    }
    if (fpsChip && window.keloAndroidGraphics && typeof window.keloAndroidGraphics.getFpsStatus === 'function') {
      const info = window.keloAndroidGraphics.getFpsStatus();
      fpsChip.textContent = info.label;
      fpsChip.className = 'kelo-phone-chip ' + (info.throttled ? 'is-warm' : 'is-good');
    }
  }

  function injectPhoneSettingsSection() {
    const modal = document.getElementById('aiConfigModal');
    if (!modal || document.getElementById('keloPhoneSettingsSection')) return;
    const panel = modal.querySelector('.ui-dialog-panel');
    const foot = panel ? panel.querySelector('.ui-dialog-foot') : null;
    if (!panel) return;

    const section = document.createElement('section');
    section.id = 'keloPhoneSettingsSection';
    section.className = 'ui-dialog-section';

    const curBright = (window.keloAndroidGraphics && typeof window.keloAndroidGraphics.getBrightness === 'function')
      ? window.keloAndroidGraphics.getBrightness()
      : readPref('kelo_android_brightness', 'bright');
    const curOrient = readPref(PREF_ORIENTATION, 'auto');
    const curImmersive = readPref(PREF_IMMERSIVE, 'false') === 'true';
    const curAwake = readPref(PREF_KEEP_AWAKE, 'true') !== 'false';
    const curHaptics = isHapticsEnabled();

    section.innerHTML = '' +
      '<h4 class="ui-section-title">On this phone</h4>' +
      '<p class="ui-note">Saved on this device. Automatically lowers to 30 FPS when Battery Saver is on or your phone gets warm.</p>' +
      '<div class="kelo-phone-status-row">' +
        '<span id="keloPhoneNetChip" class="kelo-phone-chip">Online</span>' +
        '<span id="keloPhoneThermChip" class="kelo-phone-chip">Phone cool</span>' +
        '<span id="keloPhoneFpsChip" class="kelo-phone-chip">60 FPS auto</span>' +
      '</div>' +
      '<label class="ui-label">Phone brightness</label>' +
      '<div class="kelo-phone-seg" role="group" aria-label="Phone brightness">' +
        '<button type="button" class="kelo-phone-seg-btn" data-phone-brightness="standard" aria-pressed="' + (curBright === 'standard') + '">Standard</button>' +
        '<button type="button" class="kelo-phone-seg-btn" data-phone-brightness="bright" aria-pressed="' + (curBright === 'bright') + '">Bright</button>' +
        '<button type="button" class="kelo-phone-seg-btn" data-phone-brightness="extra" aria-pressed="' + (curBright === 'extra') + '">Extra bright</button>' +
      '</div>' +
      '<label class="ui-label mt-3">Screen orientation</label>' +
      '<div class="kelo-phone-seg" role="group" aria-label="Screen orientation">' +
        '<button type="button" class="kelo-phone-seg-btn" data-phone-orient="auto" aria-pressed="' + (curOrient === 'auto') + '">Auto</button>' +
        '<button type="button" class="kelo-phone-seg-btn" data-phone-orient="portrait" aria-pressed="' + (curOrient === 'portrait') + '">Portrait</button>' +
        '<button type="button" class="kelo-phone-seg-btn" data-phone-orient="landscape" aria-pressed="' + (curOrient === 'landscape') + '">Landscape</button>' +
      '</div>' +
      '<div class="mt-2 space-y-1">' +
        '<label class="kelo-phone-toggle-row"><span>Immersive fullscreen (hide system bars)</span><input id="keloImmersiveToggle" type="checkbox" role="switch" class="ui-toggle"' + (curImmersive ? ' checked' : '') + '></label>' +
        '<label class="kelo-phone-toggle-row"><span>Keep screen awake while exploring</span><input id="keloKeepAwakeToggle" type="checkbox" role="switch" class="ui-toggle"' + (curAwake ? ' checked' : '') + '></label>' +
        '<label class="kelo-phone-toggle-row"><span>Gentle vibration feedback</span><input id="keloHapticsToggle" type="checkbox" role="switch" class="ui-toggle"' + (curHaptics ? ' checked' : '') + '></label>' +
      '</div>' +
      '<p class="mt-2"><a href="https://jeremiahaguirre.github.io/Kelo-bot-1/privacy.html" target="_blank" rel="noopener noreferrer" class="inline-block text-xs text-amber-300 underline underline-offset-2 py-1">Privacy policy</a></p>';

    if (foot) panel.insertBefore(section, foot);
    else panel.appendChild(section);

    section.querySelectorAll('[data-phone-brightness]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const mode = btn.getAttribute('data-phone-brightness');
        triggerHaptic('tick');
        section.querySelectorAll('[data-phone-brightness]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        if (window.keloAndroidGraphics && typeof window.keloAndroidGraphics.setBrightness === 'function') {
          window.keloAndroidGraphics.setBrightness(mode);
        } else {
          writePref('kelo_android_brightness', mode);
        }
      });
    });

    section.querySelectorAll('[data-phone-orient]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const mode = btn.getAttribute('data-phone-orient') || 'auto';
        triggerHaptic('tick');
        section.querySelectorAll('[data-phone-orient]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        writePref(PREF_ORIENTATION, mode);
        window.keloNative.setOrientationLock(mode);
      });
    });

    const immersiveToggle = section.querySelector('#keloImmersiveToggle');
    if (immersiveToggle) {
      immersiveToggle.addEventListener('change', function () {
        triggerHaptic('tap');
        const enabled = Boolean(immersiveToggle.checked);
        writePref(PREF_IMMERSIVE, enabled);
        window.keloNative.setImmersiveMode(enabled);
      });
    }

    const keepAwakeToggle = section.querySelector('#keloKeepAwakeToggle');
    if (keepAwakeToggle) {
      keepAwakeToggle.addEventListener('change', function () {
        triggerHaptic('tap');
        const enabled = Boolean(keepAwakeToggle.checked);
        writePref(PREF_KEEP_AWAKE, enabled);
        window.keloNative.keepAwake(enabled);
      });
    }

    const hapticsToggle = section.querySelector('#keloHapticsToggle');
    if (hapticsToggle) {
      hapticsToggle.addEventListener('change', function () {
        const enabled = Boolean(hapticsToggle.checked);
        writePref(PREF_HAPTICS, enabled);
        if (enabled) triggerHaptic('confirm');
      });
    }

    refreshPhoneSettingsStatus();
  }

  // --- 9. One-Handed Swipe-Right-to-Close Side Menu -------------------------------------
  function bindSideMenuSwipeClose() {
    const menu = document.getElementById('sideMenu');
    if (!menu || menu.dataset.keloSwipeBound) return;
    menu.dataset.keloSwipeBound = '1';

    let tracking = false;
    let decided = false;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let startAt = 0;

    function resetSwipeState() {
      tracking = false;
      decided = false;
      dragging = false;
      root.classList.remove('kelo-menu-dragging');
      menu.style.transform = '';
    }

    function isInteractiveScrollChild(target) {
      if (!target || !target.closest) return false;
      if (target.closest('input, textarea, select, canvas, pre, [role="slider"], .menu-tabs, .talk-chips')) return true;
      let node = target;
      while (node && node !== menu) {
        if (node.scrollWidth > node.clientWidth + 4) return true;
        node = node.parentElement;
      }
      return false;
    }

    menu.addEventListener('touchstart', function (ev) {
      if (!document.body.classList.contains('menu-open')) return;
      if (!ev.touches || ev.touches.length !== 1) {
        resetSwipeState();
        return;
      }
      if (isInteractiveScrollChild(ev.target)) return;
      const t = ev.touches[0];
      tracking = true;
      decided = false;
      dragging = false;
      startX = lastX = t.clientX;
      startY = t.clientY;
      startAt = Date.now();
    }, { passive: true });

    menu.addEventListener('touchmove', function (ev) {
      if (!tracking) return;
      if (!ev.touches || ev.touches.length !== 1) {
        resetSwipeState();
        return;
      }
      const t = ev.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (!decided) {
        if (Math.abs(dx) < 14 && Math.abs(dy) < 14) return;
        decided = true;
        if (dx > 14 && Math.abs(dx) > Math.abs(dy) * 1.6) {
          dragging = true;
          root.classList.add('kelo-menu-dragging');
        } else {
          tracking = false;
          return;
        }
      }
      if (dragging) {
        lastX = t.clientX;
        const offset = Math.max(0, dx);
        menu.style.transform = 'translateX(' + offset.toFixed(1) + 'px)';
      }
    }, { passive: true });

    function finishDrag() {
      if (!tracking) return;
      const wasDragging = dragging;
      const dx = Math.max(0, lastX - startX);
      const dt = Math.max(16, Date.now() - startAt);
      const velocity = dx / dt;
      resetSwipeState();
      if (!wasDragging) return;
      if (dx > 84 || (dx > 38 && velocity > 0.5)) {
        triggerHaptic('tick');
        const closeBtn = document.getElementById('btnCloseMenu');
        if (closeBtn) closeBtn.click();
      }
    }

    menu.addEventListener('touchend', finishDrag, { passive: true });
    menu.addEventListener('touchcancel', resetSwipeState, { passive: true });

    // Ensure inline transform never lingers when the menu opens/closes via button or Back
    if (typeof MutationObserver === 'function') {
      new MutationObserver(function () {
        if (!dragging) {
          root.classList.remove('kelo-menu-dragging');
          if (menu.style.transform) menu.style.transform = '';
        }
      }).observe(menu, { attributes: true, attributeFilter: ['class'] });
    }
  }

  // --- 10. Subtle Tactile Haptics on Key Controls ---------------------------------------
  function bindAndroidHaptics() {
    document.addEventListener('click', function (ev) {
      const el = ev.target && ev.target.closest ? ev.target.closest(
        '[data-explore-mode], #btnPointLook, #btnPhotoMode, #photoExitPill, #btnToggleMenu, #btnOpenSettings, #talkSendBtn, #btnFocusKelo, [data-where-kelo]'
      ) : null;
      if (!el) return;
      if (el.id === 'talkSendBtn' || el.id === 'btnPhotoMode') triggerHaptic('tap');
      else triggerHaptic('tick');
    }, true);
  }

  // --- 11. DOM Ready Initialization -----------------------------------------------------
  function onDomReady() {
    ensureOfflineBadge();
    updateOfflineBadge();
    injectPhotoShareButton();
    injectPhoneSettingsSection();
    bindSideMenuSwipeClose();
    bindAndroidHaptics();

    // Refresh Settings status chips whenever Settings modal opens (from HUD gear OR Menu)
    const scheduleSettingsRefresh = function () {
      setTimeout(function () {
        injectPhoneSettingsSection();
        refreshPhoneSettingsStatus();
      }, 30);
    };
    const openSettingsBtn = document.getElementById('btnOpenSettings');
    if (openSettingsBtn) openSettingsBtn.addEventListener('click', scheduleSettingsRefresh);
    const openAiConfigBtn = document.getElementById('btnOpenAIConfig');
    if (openAiConfigBtn) openAiConfigBtn.addEventListener('click', scheduleSettingsRefresh);

    // Keep offline pill hidden whenever Photo Mode is active (button, H key, or Back)
    if (document.body && typeof MutationObserver === 'function') {
      new MutationObserver(updateOfflineBadge).observe(document.body, {
        attributes: true,
        attributeFilter: ['class']
      });
    }

    document.addEventListener('kelo-android-fps-change', refreshPhoneSettingsStatus);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onDomReady);
  } else {
    onDomReady();
  }
})();
