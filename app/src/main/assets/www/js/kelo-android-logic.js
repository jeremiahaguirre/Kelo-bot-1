// Kelo-1 World — Android-only game logic enhancements:
//   1. Floating Auto-Hiding Movement Joystick (invisible until thumb touches bottom-left area)
//   2. Camera Follow & Touch Exploration (1-finger orbit in Follow, pinch twist deadzone,
//      time-normalized Explore pan inertia, complete input/stick reset on pause/blur)
//   3. Offline Brain & Conversation (rich real-state local answers, offline fast-fail for
//      NetNode word lookups + real queued lookup execution when connectivity returns)
//   4. Autonomous Stuck Recovery (perfEvery-scheduled, indoors-safe, obstacle/water-validated
//      non-teleporting detour nudge when walking stalls outdoors)
//   5. Memory-Trim & Resume Lifecycle Polish
// Loaded exclusively inside the Android app right after js/worldsfx.js.

(function initKeloAndroidLogic() {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // ======================================================================================
  // 1. FLOATING AUTO-HIDING MOVEMENT JOYSTICK + CAMERA TOUCH EXPLORATION LOGIC
  // ======================================================================================
  const PINCH_TWIST_DEADZONE_RAD = 0.105; // ~6 degrees before two-finger pinch starts twisting yaw
  const JOY_DEADZONE = 0.12;
  const JOY_RING_SIZE_FALLBACK = 108;

  const inertia = {
    active: false,
    vx: 0, // world units / sec
    vz: 0, // world units / sec
    lastEventMs: 0,
    lastFrameNow: 0,
    lastMoveAt: 0,
    hadPan: false
  };

  const floatJoy = {
    zone: null,
    pad: null,
    knob: null,
    activePointerId: null,
    originX: 0,
    originY: 0,
    half: JOY_RING_SIZE_FALLBACK / 2,
    bound: false
  };

  function cancelPanInertia() {
    inertia.active = false;
    inertia.vx = 0;
    inertia.vz = 0;
    inertia.lastEventMs = 0;
    inertia.lastFrameNow = 0;
    inertia.hadPan = false;
  }

  function isJoystickModeDisabled() {
    if (!document.body) return true;
    if (document.body.classList.contains('menu-open') || document.body.classList.contains('photo-mode')) {
      return true;
    }
    if (typeof state !== 'undefined' && state &&
        (state.cameraMode === 'eyes' || state.cameraMode === 'visit')) {
      return true;
    }
    const pointBtn = document.getElementById('btnPointLook');
    if (pointBtn && pointBtn.getAttribute('aria-pressed') === 'true') {
      return true;
    }
    return false;
  }

  function hasBlockingOverlay() {
    if (document.getElementById('keloViewer')) return true;
    const blockingModal = document.querySelector(
      '#aiConfigModal:not(.hidden), #codeViewerModal:not(.hidden), #freshWorldModal:not(.hidden), ' +
      '#skinBuyDialog:not(.hidden), #skinPreviewDialog:not(.hidden), #exploreHelp:not(.hidden), ' +
      '#explorePlaces:not(.hidden), #svChooser:not(.hidden)'
    );
    return Boolean(blockingModal);
  }

  function resetFloatingJoystick() {
    if (floatJoy.activePointerId !== null && floatJoy.zone && typeof floatJoy.zone.releasePointerCapture === 'function') {
      try { floatJoy.zone.releasePointerCapture(floatJoy.activePointerId); } catch (_) {}
    }
    floatJoy.activePointerId = null;
    if (typeof exploreCam !== 'undefined' && exploreCam && exploreCam.stick) {
      exploreCam.stick.x = 0;
      exploreCam.stick.y = 0;
    }
    if (floatJoy.knob) {
      floatJoy.knob.style.transform = '';
    }
    if (floatJoy.pad) {
      floatJoy.pad.classList.remove('kelo-joy-active');
    }
  }

  function syncJoystickAvailability() {
    const disabled = isJoystickModeDisabled();
    document.documentElement.classList.toggle('kelo-joy-disabled', disabled);
    if ((disabled || hasBlockingOverlay()) && floatJoy.activePointerId !== null) {
      resetFloatingJoystick();
    }
  }

  function readCssInsetPx(varName) {
    try {
      const raw = getComputedStyle(document.documentElement).getPropertyValue(varName);
      const n = parseFloat(raw);
      return Number.isFinite(n) && n > 0 ? n : 0;
    } catch (_) {
      return 0;
    }
  }

  function initFloatingAutoHideJoystick() {
    const pad = document.getElementById('exploreJoystick');
    const knob = document.getElementById('exploreJoystickKnob');
    if (!pad || !knob) return;
    floatJoy.pad = pad;
    floatJoy.knob = knob;

    if (!floatJoy.zone) {
      let zone = document.getElementById('keloFloatJoyZone');
      if (!zone) {
        zone = document.createElement('div');
        zone.id = 'keloFloatJoyZone';
        zone.setAttribute('aria-hidden', 'true');
        const host = document.getElementById('dioramaViewport') || document.body;
        if (host) host.appendChild(zone);
      }
      floatJoy.zone = zone;
    }

    if (floatJoy.bound || !floatJoy.zone) {
      syncJoystickAvailability();
      return;
    }
    floatJoy.bound = true;

    const zone = floatJoy.zone;

    function updateStickFromEvent(e) {
      const max = Math.max(18, floatJoy.half - 14);
      let dx = e.clientX - floatJoy.originX;
      let dy = e.clientY - floatJoy.originY;
      const len = Math.hypot(dx, dy);
      if (len > max) {
        dx = (dx / len) * max;
        dy = (dy / len) * max;
      }
      knob.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)';

      if (typeof exploreCam !== 'undefined' && exploreCam) {
        exploreCam.lastInput = Date.now();
        if (exploreCam.stick) {
          const norm = Math.min(1, len / max);
          if (norm < JOY_DEADZONE || len < 0.001) {
            exploreCam.stick.x = 0;
            exploreCam.stick.y = 0;
          } else {
            // Smoothly rescale deflection past the deadzone so movement ramps cleanly from 0
            const scaled = (norm - JOY_DEADZONE) / (1 - JOY_DEADZONE);
            exploreCam.stick.x = (dx / len) * scaled;
            exploreCam.stick.y = (dy / len) * scaled;
          }
        }
      }
    }

    zone.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (floatJoy.activePointerId !== null) return;
      if (isJoystickModeDisabled()) {
        syncJoystickAvailability();
        return;
      }
      if (hasBlockingOverlay()) return;

      e.preventDefault();
      e.stopPropagation();
      cancelPanInertia();

      floatJoy.activePointerId = e.pointerId;
      try { zone.setPointerCapture(e.pointerId); } catch (_) {}

      const measuredW = pad.offsetWidth || JOY_RING_SIZE_FALLBACK;
      const half = measuredW / 2;
      floatJoy.half = half;

      const padMargin = 8;
      const insetLeft = readCssInsetPx('--safe-area-inset-left');
      const insetRight = readCssInsetPx('--safe-area-inset-right');
      const insetTop = readCssInsetPx('--safe-area-inset-top');
      const insetBottom = readCssInsetPx('--safe-area-inset-bottom');
      const vw = window.innerWidth || 360;
      const vh = window.innerHeight || 640;

      const minX = insetLeft + half + padMargin;
      const maxX = Math.max(minX, vw - insetRight - half - padMargin);
      const minY = insetTop + half + padMargin;
      const maxY = Math.max(minY, vh - insetBottom - half - padMargin);

      floatJoy.originX = Math.max(minX, Math.min(maxX, e.clientX));
      floatJoy.originY = Math.max(minY, Math.min(maxY, e.clientY));

      pad.style.left = (floatJoy.originX - half).toFixed(1) + 'px';
      pad.style.top = (floatJoy.originY - half).toFixed(1) + 'px';
      knob.style.transform = '';
      pad.classList.add('kelo-joy-active');

      if (typeof exploreCam !== 'undefined' && exploreCam) {
        exploreCam.lastInput = Date.now();
        if (exploreCam.stick) {
          exploreCam.stick.x = 0;
          exploreCam.stick.y = 0;
        }
      }
      if (window.keloNative && typeof window.keloNative.hapticFeedback === 'function') {
        window.keloNative.hapticFeedback('tick');
      }
    });

    zone.addEventListener('pointermove', function (e) {
      if (e.pointerId !== floatJoy.activePointerId) return;
      if (isJoystickModeDisabled() || hasBlockingOverlay()) {
        resetFloatingJoystick();
        syncJoystickAvailability();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      updateStickFromEvent(e);
    });

    function handleZonePointerEnd(e) {
      if (e.pointerId !== floatJoy.activePointerId) return;
      e.preventDefault();
      e.stopPropagation();
      resetFloatingJoystick();
    }

    zone.addEventListener('pointerup', handleZonePointerEnd);
    zone.addEventListener('pointercancel', handleZonePointerEnd);
    zone.addEventListener('lostpointercapture', function (e) {
      if (e.pointerId === floatJoy.activePointerId) resetFloatingJoystick();
    });

    // Keep availability in sync when mode or Point-to-Look state changes (including auto-reset after tap)
    const pointBtn = document.getElementById('btnPointLook');
    if (pointBtn && !pointBtn.dataset.keloJoySync) {
      pointBtn.dataset.keloJoySync = '1';
      pointBtn.addEventListener('click', function () {
        setTimeout(syncJoystickAvailability, 0);
      });
      if (typeof MutationObserver === 'function') {
        new MutationObserver(syncJoystickAvailability).observe(pointBtn, {
          attributes: true,
          attributeFilter: ['aria-pressed']
        });
      }
    }
    if (typeof exploreSetMode === 'function' && !exploreSetMode._keloJoyWrapped) {
      const origSetMode = exploreSetMode;
      exploreSetMode = function () {
        const res = origSetMode.apply(this, arguments);
        syncJoystickAvailability();
        if (window.keloAndroidGraphics && typeof window.keloAndroidGraphics.updatePortraitFov === 'function') {
          setTimeout(window.keloAndroidGraphics.updatePortraitFov, 0);
        }
        return res;
      };
      exploreSetMode._keloJoyWrapped = true;
    }
    if (document.body && typeof MutationObserver === 'function') {
      new MutationObserver(syncJoystickAvailability).observe(document.body, {
        attributes: true,
        attributeFilter: ['class']
      });
    }
    syncJoystickAvailability();
  }

  function resetAllTouchAndCameraInputs() {
    cancelPanInertia();
    resetFloatingJoystick();
    try {
      if (typeof exploreCam !== 'undefined' && exploreCam) {
        if (exploreCam.pointers && typeof exploreCam.pointers.clear === 'function') {
          exploreCam.pointers.clear();
        }
        exploreCam.drag = null;
        exploreCam.held = {};
        exploreCam.keys = {};
        if (exploreCam.stick) {
          exploreCam.stick.x = 0;
          exploreCam.stick.y = 0;
        }
      }
    } catch (_) {}
  }

  function wrapTouchCameraLogic() {
    if (typeof exploreStartDrag !== 'function' || typeof exploreMoveDrag !== 'function') return;
    if (exploreStartDrag._keloAndroidWrapped) return;

    const origStartDrag = exploreStartDrag;
    const origMoveDrag = exploreMoveDrag;

    exploreStartDrag = function () {
      const prevDrag = (typeof exploreCam !== 'undefined' && exploreCam) ? exploreCam.drag : null;
      const ptsCount = (typeof exploreCam !== 'undefined' && exploreCam && exploreCam.pointers)
        ? exploreCam.pointers.size
        : 0;
      const joyActive = floatJoy.activePointerId !== null;

      // If lifting the last finger right after an Explore pan, kick off time-normalized inertial glide
      if (ptsCount === 0 && !joyActive && prevDrag && prevDrag.kind === 'pan' && prevDrag.moved &&
          typeof state !== 'undefined' && state && state.cameraMode === 'explore' &&
          !exploreCam.fly && inertia.hadPan && (Date.now() - inertia.lastMoveAt) < 110) {
        const speed = Math.hypot(inertia.vx, inertia.vz);
        if (speed > 2.2) {
          inertia.active = true;
          inertia.lastFrameNow = 0;
        } else {
          cancelPanInertia();
        }
      } else if (ptsCount > 0) {
        cancelPanInertia();
      }

      origStartDrag.apply(this, arguments);

      if (typeof exploreCam === 'undefined' || !exploreCam || !exploreCam.drag) return;
      const d = exploreCam.drag;

      // Upgrade 1: In Follow mode on touch screens, 1-finger drag orbits smoothly around
      // Kelo-1 instead of panning and unexpectedly kicking the user into Explore mode.
      if (d.kind === 'pan' && typeof state !== 'undefined' && state && state.cameraMode === 'follow') {
        const pts = exploreCam.pointers ? Array.from(exploreCam.pointers.values()) : [];
        if (pts.length === 1 && pts[0] && pts[0].type === 'touch') {
          d.kind = 'rotate';
          d.keloTouchFollowOrbit = true;
        }
      }

      // Upgrade 2: Seed pinch twist deadzone accumulator
      if (d.kind === 'pinch') {
        d.keloTwistAccum = 0;
        d.keloTwistUnlocked = false;
      }
    };
    exploreStartDrag._keloAndroidWrapped = true;

    exploreMoveDrag = function (e, px, py) {
      const d = (typeof exploreCam !== 'undefined' && exploreCam) ? exploreCam.drag : null;
      if (!d) return origMoveDrag.apply(this, arguments);

      if (d.kind !== 'pan') {
        cancelPanInertia();
      } else {
        inertia.active = false;
      }

      // Pinch twist deadzone filtering (only affects 2-finger pinch in follow/explore)
      if (d.kind === 'pinch' && typeof state !== 'undefined' && state &&
          state.cameraMode !== 'eyes' && state.cameraMode !== 'visit' &&
          exploreCam.pointers && exploreCam.pointers.size >= 2) {
        const prevAngle = d.a;
        const prevYaw = exploreCam.goal ? exploreCam.goal.yaw : 0;
        const wasUnlocked = Boolean(d.keloTwistUnlocked);
        origMoveDrag.apply(this, arguments);
        if (!wasUnlocked && exploreCam.goal && typeof prevAngle === 'number' && typeof d.a === 'number') {
          let stepDa = d.a - prevAngle;
          while (stepDa > Math.PI) stepDa -= Math.PI * 2;
          while (stepDa < -Math.PI) stepDa += Math.PI * 2;
          d.keloTwistAccum = (d.keloTwistAccum || 0) + stepDa;
          if (Math.abs(d.keloTwistAccum) < PINCH_TWIST_DEADZONE_RAD) {
            // Suppress accidental rotation during pure pinch-zoom
            exploreCam.goal.yaw = prevYaw;
          } else {
            d.keloTwistUnlocked = true;
          }
        }
        return;
      }

      // Track Explore pan velocity in world units/sec (identical feel on 60/90/120Hz touch screens)
      const trackPan = d.kind === 'pan' && typeof state !== 'undefined' && state &&
        state.cameraMode === 'explore' && exploreCam.goal && exploreCam.goal.target;
      const beforeX = trackPan ? exploreCam.goal.target.x : 0;
      const beforeZ = trackPan ? exploreCam.goal.target.z : 0;

      origMoveDrag.apply(this, arguments);

      if (trackPan && exploreCam.goal && exploreCam.goal.target) {
        const dx = exploreCam.goal.target.x - beforeX;
        const dz = exploreCam.goal.target.z - beforeZ;
        const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const dtEv = inertia.lastEventMs ? Math.min(0.06, Math.max(0.004, (nowPerf - inertia.lastEventMs) / 1000)) : 0.016;
        inertia.lastEventMs = nowPerf;
        if (Math.abs(dx) > 0.0001 || Math.abs(dz) > 0.0001) {
          const instVx = Math.max(-90, Math.min(90, dx / dtEv));
          const instVz = Math.max(-90, Math.min(90, dz / dtEv));
          inertia.vx = inertia.vx * 0.55 + instVx * 0.45;
          inertia.vz = inertia.vz * 0.55 + instVz * 0.45;
          inertia.lastMoveAt = Date.now();
          inertia.hadPan = true;
        }
      }
    };
    exploreMoveDrag._keloAndroidWrapped = true;

    // Zero-allocation inertial glide hook on the single shared frame loop (keloEveryFrame passes ms timestamp)
    if (typeof keloEveryFrame === 'function') {
      keloEveryFrame(function androidExploreInertiaTick(now) {
        if (!inertia.active) return;
        const stickActive = typeof exploreCam !== 'undefined' && exploreCam && exploreCam.stick &&
          (Math.abs(exploreCam.stick.x) > 0.001 || Math.abs(exploreCam.stick.y) > 0.001);
        if (typeof state === 'undefined' || !state || state.cameraMode !== 'explore' ||
            typeof exploreCam === 'undefined' || !exploreCam || !exploreCam.goal || !exploreCam.goal.target ||
            (exploreCam.pointers && exploreCam.pointers.size > 0) || exploreCam.fly ||
            floatJoy.activePointerId !== null || stickActive) {
          cancelPanInertia();
          return;
        }
        const t = typeof now === 'number' && Number.isFinite(now) ? now : performance.now();
        const dtSec = inertia.lastFrameNow ? Math.min(0.05, Math.max(0.004, (t - inertia.lastFrameNow) / 1000)) : 0.016;
        inertia.lastFrameNow = t;
        exploreCam.goal.target.x += inertia.vx * dtSec;
        exploreCam.goal.target.z += inertia.vz * dtSec;
        const damping = Math.exp(-8.5 * dtSec);
        inertia.vx *= damping;
        inertia.vz *= damping;
        if (Math.hypot(inertia.vx, inertia.vz) < 0.5) {
          cancelPanInertia();
        }
      });
    }
  }

  window.addEventListener('blur', resetAllTouchAndCameraInputs);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) resetAllTouchAndCameraInputs();
  });
  if (window.keloAndroidLifecycle && typeof window.keloAndroidLifecycle.addPauseListener === 'function') {
    window.keloAndroidLifecycle.addPauseListener(resetAllTouchAndCameraInputs);
  }

  // ======================================================================================
  // 2. OFFLINE BRAIN & CONVERSATION LOGIC
  // ======================================================================================
  const OFFLINE_WORDS_KEY = 'kelo_android_offline_words';
  let flushingOfflineWords = false;

  function isDeviceOnline() {
    if (window.keloAndroidSystem && typeof window.keloAndroidSystem.isOnline === 'function') {
      return window.keloAndroidSystem.isOnline();
    }
    return typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
  }

  function loadQueuedOfflineWords() {
    try {
      const raw = window.localStorage.getItem(OFFLINE_WORDS_KEY);
      const arr = JSON.parse(raw || '[]');
      return Array.isArray(arr) ? arr.filter(function (w) { return typeof w === 'string' && w.length > 0; }) : [];
    } catch (_) {
      return [];
    }
  }

  function saveQueuedOfflineWords(list) {
    try {
      window.localStorage.setItem(OFFLINE_WORDS_KEY, JSON.stringify(list.slice(0, 10)));
    } catch (_) {}
  }

  function queueOfflineWord(word) {
    const clean = String(word || '').trim().toLowerCase();
    if (!clean) return;
    const list = loadQueuedOfflineWords();
    if (list.indexOf(clean) === -1) {
      list.push(clean);
      saveQueuedOfflineWords(list);
    }
  }

  async function flushQueuedOfflineWords() {
    if (flushingOfflineWords || !isDeviceOnline() || typeof lookUpWord !== 'function') return;
    const queued = loadQueuedOfflineWords();
    if (!queued.length) return;
    flushingOfflineWords = true;
    const batch = queued.slice(0, 2);
    const remaining = queued.slice(2);
    const completed = [];
    const retry = [];
    try {
      for (let i = 0; i < batch.length; i++) {
        const w = batch[i];
        if (!isDeviceOnline()) {
          retry.push(w);
          continue;
        }
        try {
          const meaning = await lookUpWord(w);
          if (!meaning && !isDeviceOnline()) {
            retry.push(w);
          } else {
            completed.push(w);
          }
        } catch (_) {
          retry.push(w);
        }
      }
      const nextQueue = retry.concat(remaining);
      saveQueuedOfflineWords(nextQueue);
      if (completed.length > 0) {
        if (typeof renderAllUI === 'function') {
          try { renderAllUI(); } catch (_) {}
        }
        if (typeof showToast === 'function') {
          showToast('📶 Back online · Kelo looked up "' + completed.join('", "') + '"');
        }
      }
      if (nextQueue.length > 0 && retry.length === 0 && isDeviceOnline()) {
        setTimeout(flushQueuedOfflineWords, 4000);
      }
    } finally {
      flushingOfflineWords = false;
    }
  }

  function buildRichLocalAnswer(msg) {
    if (typeof state === 'undefined' || !state) return null;
    const m = String(msg || '').toLowerCase().trim();
    if (!m) return null;

    // Weather / sky / ice
    if (/\b(weather|raining|rain|snowing|snow|sunny|cloudy|wind|sky|cold|hot|temperature|ice)\b/.test(m)) {
      const w = typeof worldNow === 'function' ? worldNow() : null;
      const raining = typeof isRaining === 'function' && isRaining();
      const frozen = typeof lakeFrozen === 'function' && lakeFrozen();
      const cond = raining ? 'rainy' : (w && w.season === 'Winter' ? (frozen ? 'wintry with ice on the lake' : 'chilly winter weather') : (state.weather ? String(state.weather) : 'clear'));
      const season = w && w.season ? w.season.toLowerCase() : 'mild';
      const timeStr = w && typeof clockLabel === 'function' ? clockLabel(w.hour) : '';
      return 'Right now it is ' + cond + ' out here in the valley' +
        (w ? ' — ' + season + ' day ' + w.day + (timeStr ? ', ' + timeStr : '') : '') + '.';
    }

    // Wallet / money / savings / LA progress
    if (/\b(money|wallet|dollars|cash|savings|budget|afford|how much do you have|la trip|los angeles)\b/.test(m)) {
      let amt = 0;
      try {
        if (typeof keloWalletAmount === 'function') amt = Math.round(keloWalletAmount());
        else if (state.wallet && typeof state.wallet.balance === 'number') amt = Math.round(state.wallet.balance);
      } catch (_) {}
      const laOpen = Boolean((typeof laUnlocked === 'function' && laUnlocked()) || (state.unlockedFeatures && state.unlockedFeatures.laExpansion));
      return 'I have $' + amt + ' in my wallet right now.' +
        (laOpen ? ' The train line to LA is unlocked whenever I have a ticket.' : ' I earn it from the farm, workshop, quarry, and orders.');
    }

    // Workshop / jobs / builds / vehicles
    if (/\b(workshop|project|projects|building|build queue|vehicle|vehicles|truck|forklift|excavator|tractor|machines?)\b/.test(m)) {
      const activeProj = Array.isArray(state.projects)
        ? state.projects.find(function (p) { return p && (p.status === 'gathering' || p.status === 'building' || p.status === 'active'); })
        : null;
      const queuedCount = Array.isArray(state.buildQueue) ? state.buildQueue.length : 0;
      const crafted = Array.isArray(state.inventedCreations) ? state.inventedCreations.length : 0;
      if (activeProj && (activeProj.title || activeProj.name || activeProj.key)) {
        return 'In the workshop I am working on ' + (activeProj.title || activeProj.name || activeProj.key) +
          (queuedCount > 0 ? ', with ' + queuedCount + ' more queued.' : '.') +
          (crafted > 0 ? ' So far I have crafted ' + crafted + ' things.' : '');
      }
      if (queuedCount > 0) {
        return 'I have ' + queuedCount + ' build' + (queuedCount === 1 ? '' : 's') + ' lined up in my queue and ' + crafted + ' finished creations.';
      }
      return crafted > 0
        ? 'The workshop is quiet at the moment. I have built ' + crafted + ' creations so far.'
        : 'The workshop is ready whenever supplies arrive from the Post Office.';
    }

    // Farm / garden / crops / pets / companions
    if (/\b(farm|crops?|garden|harvest|pets?|dog|cat|animals?|barn|companion|friend)\b/.test(m)) {
      const hasPet = Boolean(state.unlockedFeatures && state.unlockedFeatures.pet);
      const hasFriend = Boolean(state.unlockedFeatures && state.unlockedFeatures.friend);
      const names = [];
      if (hasPet) names.push(typeof petName === 'function' ? petName() : 'my pet');
      if (hasFriend) names.push(typeof companionName === 'function' ? companionName() : 'my robot friend');
      const harvests = typeof keloLifeTally === 'function' ? (keloLifeTally(state).harvests || 0) : 0;
      return 'The farm and valley are peaceful today.' +
        (harvests > 0 ? ' I have brought in ' + harvests + ' harvests.' : '') +
        (names.length > 0 ? ' ' + names.join(' and ') + ' keep me company around home.' : ' I tend the plots whenever seeds and water are ready.');
    }

    // Post office / mail / supplies / deliveries
    if (/\b(post office|mail|package|delivery|deliveries|supplies|order|requests?)\b/.test(m)) {
      const mailboxCount = Array.isArray(state.mailbox) ? state.mailbox.length : 0;
      const openReqs = Array.isArray(state.requestsToUser)
        ? state.requestsToUser.filter(function (r) { return r && !r.fulfilled && !r.declined; })
        : [];
      if (mailboxCount > 0) {
        return 'There ' + (mailboxCount === 1 ? 'is 1 package' : 'are ' + mailboxCount + ' packages') +
          ' waiting for me at the Post Office!' +
          (openReqs.length > 0 ? ' I also have ' + openReqs.length + ' open request' + (openReqs.length === 1 ? '' : 's') + '.' : '');
      }
      if (openReqs.length > 0) {
        const names = openReqs.slice(0, 3).map(function (r) { return r.item || r.title || r.label || 'supplies'; });
        return 'I have ' + openReqs.length + ' open request' + (openReqs.length === 1 ? '' : 's') +
          ' at the Post Office (' + names.join(', ') + '). Everything I get comes from Jeremiah.';
      }
      return 'Nothing waiting at the Post Office right now. Whenever I need supplies or parts, I put in a request there.';
    }

    // Vocabulary / diary / memories
    if (/\b(words?|vocabulary|diary|journal|memories|remember|learned)\b/.test(m)) {
      const vocabCount = state.vocabulary ? Object.keys(state.vocabulary).length : 0;
      const queued = loadQueuedOfflineWords();
      const diaryCount = Array.isArray(state.diaryEntries) ? state.diaryEntries.length : 0;
      return 'I have learned ' + vocabCount + ' new word' + (vocabCount === 1 ? '' : 's') +
        (diaryCount > 0 ? ' and written ' + diaryCount + ' diary entries.' : '.') +
        (queued.length > 0 ? ' I also jotted down "' + queued.slice(0, 3).join('", "') + '" to look up once we are back online.' : '');
    }

    // Offline / online / internet status
    if (/\b(offline|online|internet|wifi|connection|signal)\b/.test(m)) {
      return isDeviceOnline()
        ? 'We are online right now, so I can look up new words at NetNode or check photos if needed.'
        : 'This phone is offline right now, so I am thinking with my built-in brain here in the valley. Internet lookups will wait until we reconnect.';
    }

    return null;
  }

  let onlineSyncSubscribed = false;
  function wrapOfflineConversationLogic() {
    if (typeof answerAboutHimself === 'function' && !answerAboutHimself._keloAndroidWrapped) {
      const origAnswer = answerAboutHimself;
      answerAboutHimself = function (msg) {
        const base = origAnswer.apply(this, arguments);
        if (base) return base;
        return buildRichLocalAnswer(msg);
      };
      answerAboutHimself._keloAndroidWrapped = true;
    }

    if (typeof lookUpWord === 'function' && !lookUpWord._keloAndroidWrapped) {
      const origLookup = lookUpWord;
      lookUpWord = async function (word) {
        if (!isDeviceOnline()) {
          queueOfflineWord(word);
          return null;
        }
        return origLookup.apply(this, arguments);
      };
      lookUpWord._keloAndroidWrapped = true;
    }

    if (typeof walkToNetNodeAndLookUp === 'function' && !walkToNetNodeAndLookUp._keloAndroidWrapped) {
      const origWalk = walkToNetNodeAndLookUp;
      walkToNetNodeAndLookUp = async function (words, visitor) {
        if (!isDeviceOnline()) {
          const sample = Array.isArray(words) ? words.slice(0, 2) : [];
          for (let i = 0; i < sample.length; i++) queueOfflineWord(sample[i]);
          const found = sample.map(function (w) { return [w, null]; });
          found.where = 'offline';
          if (sample.length && typeof sayToVisitor === 'function') {
            sayToVisitor(
              'We are offline right now, so I wrote down "' + sample.join('" and "') +
              '" to look up at NetNode once your phone is back online.',
              visitor
            );
          }
          return found;
        }
        return origWalk.apply(this, arguments);
      };
      walkToNetNodeAndLookUp._keloAndroidWrapped = true;
    }

    // When connectivity returns, actually look up queued words without interrupting busy work
    if (!onlineSyncSubscribed && window.keloAndroidSystem && typeof window.keloAndroidSystem.subscribe === 'function') {
      onlineSyncSubscribed = true;
      let wasOnline = isDeviceOnline();
      window.keloAndroidSystem.subscribe(function (sys) {
        if (sys.online && !wasOnline) {
          flushQueuedOfflineWords();
        }
        wasOnline = Boolean(sys.online);
      });
    }
  }

  // ======================================================================================
  // 3. AUTONOMOUS ROUTINES & STUCK RECOVERY WATCHDOG (ZERO TELEPORTING)
  // ======================================================================================
  const watchdog = {
    lastTargetKey: '',
    lastSampleX: 0,
    lastSampleZ: 0,
    stalledTicks: 0,
    detourCount: 0,
    detourSide: 1,
    pendingGoal: null,
    browsingSinceMs: 0,
    browsingStillSinceMs: 0,
    browsingSampleX: 0,
    browsingSampleZ: 0,
    scheduled: false
  };

  function getRobotXZ() {
    if (typeof state !== 'undefined' && state && state.botPos &&
        Number.isFinite(state.botPos.x) && Number.isFinite(state.botPos.z)) {
      return state.botPos;
    }
    return null;
  }

  function isWalkableDetourSpot(x, z, minX, maxX, minZ, maxZ) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (x < minX || x > maxX || z < minZ || z > maxZ) return false;
    try {
      if (typeof islandContains === 'function' && !islandContains(x, z, 1.5)) return false;
    } catch (_) {}
    try {
      if (typeof waterDepthAt === 'function' && waterDepthAt(x, z) > 0) return false;
    } catch (_) {}
    try {
      if (typeof obstacleClearAt === 'function' && !obstacleClearAt(x, z, 0.9)) return false;
    } catch (_) {}
    return true;
  }

  function runStuckRecoveryCheck() {
    if (document.hidden || typeof state === 'undefined' || !state) return;
    const pos = getRobotXZ();

    // Guard 1: Clear wedged browsing flag only after full arrival+network timeout (>105s),
    // or if offline AND Kelo is stationary for >12s (never interrupt an active walk to NetNode).
    if (state.isBrowsing) {
      const now = Date.now();
      if (!watchdog.browsingSinceMs) {
        watchdog.browsingSinceMs = now;
        watchdog.browsingStillSinceMs = now;
        if (pos) {
          watchdog.browsingSampleX = pos.x;
          watchdog.browsingSampleZ = pos.z;
        }
      } else if (pos) {
        const moved = Math.hypot(pos.x - watchdog.browsingSampleX, pos.z - watchdog.browsingSampleZ);
        if (moved >= 0.3) {
          watchdog.browsingSampleX = pos.x;
          watchdog.browsingSampleZ = pos.z;
          watchdog.browsingStillSinceMs = now;
        }
      }
      const totalElapsed = now - watchdog.browsingSinceMs;
      const stillElapsed = now - (watchdog.browsingStillSinceMs || now);
      if (totalElapsed > 105000 || (!isDeviceOnline() && stillElapsed > 12000)) {
        state.isBrowsing = false;
        state.isBusy = false;
        watchdog.browsingSinceMs = 0;
        watchdog.browsingStillSinceMs = 0;
        if (typeof renderAllUI === 'function') renderAllUI();
      }
      return;
    } else {
      watchdog.browsingSinceMs = 0;
      watchdog.browsingStillSinceMs = 0;
    }

    if (!pos) return;

    // Never interfere during LA trips, indoor trips, basements, workshop trips, riding, building, sleeping, or busy work
    const onLATrip = typeof laTrip !== 'undefined' && laTrip && (laTrip.inLA || (laTrip.phase && laTrip.phase !== 'home'));
    const indoors = (typeof indoorTrip !== 'undefined' && indoorTrip && indoorTrip.active) ||
      (typeof workshopTrip !== 'undefined' && workshopTrip && workshopTrip.active) ||
      (typeof wnTrip !== 'undefined' && wnTrip && wnTrip.active) ||
      Boolean(state.basementDepth);

    if (onLATrip || indoors || !state.targetPos || state.riding || state.isBuilding ||
        state.isSleeping || state.isPracticing || state.isCollectingMail || state.isBusy) {
      watchdog.stalledTicks = 0;
      watchdog.lastTargetKey = '';
      watchdog.pendingGoal = null;
      return;
    }

    // Resume saved original destination once Kelo reaches our temporary detour waypoint
    if (watchdog.pendingGoal && state.targetPos) {
      const distToDetour = Math.hypot(state.targetPos.x - pos.x, state.targetPos.z - pos.z);
      if (distToDetour < 1.35) {
        const resume = watchdog.pendingGoal;
        watchdog.pendingGoal = null;
        state.targetPos = { x: resume.x, z: resume.z };
        watchdog.stalledTicks = 0;
        return;
      }
    }

    const tx = Number(state.targetPos.x);
    const tz = Number(state.targetPos.z);
    if (!Number.isFinite(tx) || !Number.isFinite(tz)) return;

    const distToTarget = Math.hypot(tx - pos.x, tz - pos.z);
    if (distToTarget < 1.8) {
      watchdog.stalledTicks = 0;
      watchdog.detourCount = 0;
      watchdog.pendingGoal = null;
      return;
    }

    const targetKey = Math.round(tx * 2) + ',' + Math.round(tz * 2);
    if (targetKey !== watchdog.lastTargetKey) {
      watchdog.lastTargetKey = targetKey;
      watchdog.lastSampleX = pos.x;
      watchdog.lastSampleZ = pos.z;
      watchdog.stalledTicks = 0;
      return;
    }

    const moved = Math.hypot(pos.x - watchdog.lastSampleX, pos.z - watchdog.lastSampleZ);
    watchdog.lastSampleX = pos.x;
    watchdog.lastSampleZ = pos.z;

    if (moved < 0.35) {
      watchdog.stalledTicks += 1;
    } else {
      watchdog.stalledTicks = 0;
      return;
    }

    // 3 ticks x 3 seconds = ~9 seconds stalled outdoors on foot
    if (watchdog.stalledTicks < 3) return;
    watchdog.stalledTicks = 0;

    // After 2 failed detours for the exact same blocked target, let Kelo move on cleanly
    if (watchdog.detourCount >= 2) {
      watchdog.detourCount = 0;
      watchdog.pendingGoal = null;
      state.targetPos = { x: pos.x, z: pos.z };
      return;
    }

    // Compute a believable, obstacle- & water-validated intermediate walking waypoint (never teleporting)
    const dx = tx - pos.x;
    const dz = tz - pos.z;
    const len = Math.max(0.001, Math.hypot(dx, dz));
    const dirX = dx / len;
    const dirZ = dz / len;
    const rightX = -dirZ;
    const rightZ = dirX;
    const side = watchdog.detourSide;
    watchdog.detourSide = -side;

    let minX = typeof WORLD_MIN_X === 'number' ? WORLD_MIN_X : -60;
    let maxX = typeof WORLD_MAX_X === 'number' ? WORLD_MAX_X : 86;
    let minZ = typeof WORLD_MIN_Z === 'number' ? WORLD_MIN_Z : -172;
    let maxZ = typeof WORLD_MAX_Z === 'number' ? WORLD_MAX_Z : 10;
    if (typeof SITE !== 'undefined' && SITE && SITE.valley) {
      minX = Math.min(minX, SITE.valley.minX);
      maxX = Math.max(maxX, SITE.valley.maxX);
      minZ = Math.min(minZ, SITE.valley.minZ);
      maxZ = Math.max(maxZ, SITE.valley.maxZ);
    }
    if (typeof RUNWAY_FIELD !== 'undefined' && RUNWAY_FIELD) {
      minX = Math.min(minX, RUNWAY_FIELD.minX);
      maxX = Math.max(maxX, RUNWAY_FIELD.maxX);
      minZ = Math.min(minZ, RUNWAY_FIELD.minZ);
    }

    const candidates = [
      [side * 3.2, 1.1],
      [-side * 3.2, 1.1],
      [side * 2.6, 0.0],
      [-side * 2.6, 0.0],
      [side * 2.4, -1.2],
      [-side * 2.4, -1.2]
    ];

    let chosen = null;
    for (let i = 0; i < candidates.length; i++) {
      const lat = candidates[i][0];
      const fwd = candidates[i][1];
      const cx = pos.x + rightX * lat + dirX * fwd;
      const cz = pos.z + rightZ * lat + dirZ * fwd;
      if (isWalkableDetourSpot(cx, cz, minX, maxX, minZ, maxZ)) {
        chosen = { x: cx, z: cz };
        break;
      }
    }

    if (!chosen) {
      // No safe dry, obstacle-free detour nearby — stand down cleanly without nudging into water/walls
      watchdog.detourCount = 0;
      watchdog.pendingGoal = null;
      state.targetPos = { x: pos.x, z: pos.z };
      return;
    }

    if (!watchdog.pendingGoal) {
      watchdog.pendingGoal = { x: tx, z: tz };
    }
    watchdog.detourCount += 1;
    state.targetPos = chosen;
    watchdog.lastTargetKey = Math.round(chosen.x * 2) + ',' + Math.round(chosen.z * 2);
  }

  function scheduleStuckRecoveryWatchdog() {
    if (watchdog.scheduled) return;
    watchdog.scheduled = true;
    if (typeof perfEvery === 'function') {
      perfEvery(3000, runStuckRecoveryCheck);
    } else {
      setInterval(runStuckRecoveryCheck, 3000);
    }
  }

  // ======================================================================================
  // 4. MEMORY TRIM & LIFECYCLE HOOKS
  // ======================================================================================
  if (window.keloAndroidLifecycle && typeof window.keloAndroidLifecycle.addTrimListener === 'function') {
    window.keloAndroidLifecycle.addTrimListener(function () {
      try {
        if (typeof savePersistentBrainStateNow === 'function') savePersistentBrainStateNow();
      } catch (_) {}
      try {
        // Ask perf module to release far interior models sooner when Android is low on RAM
        if (typeof perfCheckBuildings === 'function') perfCheckBuildings(Date.now() + 60000);
      } catch (_) {}
    });
  }

  // ======================================================================================
  // BOOTSTRAP
  // ======================================================================================
  function bootstrapAndroidLogic() {
    initFloatingAutoHideJoystick();
    wrapTouchCameraLogic();
    wrapOfflineConversationLogic();
    scheduleStuckRecoveryWatchdog();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      bootstrapAndroidLogic();
      setTimeout(bootstrapAndroidLogic, 500);
    });
  } else {
    bootstrapAndroidLogic();
    setTimeout(bootstrapAndroidLogic, 500);
  }

  window.keloAndroidLogic = {
    resetInputs: resetAllTouchAndCameraInputs,
    resetJoystick: resetFloatingJoystick,
    syncJoystickAvailability: syncJoystickAvailability,
    getQueuedOfflineWords: loadQueuedOfflineWords,
    flushQueuedOfflineWords: flushQueuedOfflineWords,
    isOnline: isDeviceOnline
  };
})();
