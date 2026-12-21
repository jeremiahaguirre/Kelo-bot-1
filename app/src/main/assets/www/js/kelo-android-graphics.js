// Kelo-1 World — Android-only WebGL safety, phone brightness presets, aspect-adaptive
// portrait FOV, first-frame splash handoff, 60/30 FPS thermal & battery governor, and
// filtered Photo Mode snapshot capture.
// Loaded exclusively inside the Android app right after js/perf.js.

(function initKeloAndroidGraphics() {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const BRIGHTNESS_KEY = 'kelo_android_brightness';
  const FPS_MANUAL_KEY = 'kelo_android_fps_manual';
  const BRIGHTNESS_PRESETS = {
    standard: { exposureBoost: 0.0, hemiFloor: 0.06, hemiMult: 1.0 },
    bright:   { exposureBoost: 0.16, hemiFloor: 0.18, hemiMult: 1.12 },
    extra:    { exposureBoost: 0.32, hemiFloor: 0.28, hemiMult: 1.24 }
  };

  let brightnessMode = 'bright';
  try {
    const saved = window.localStorage.getItem(BRIGHTNESS_KEY);
    if (saved && BRIGHTNESS_PRESETS[saved]) brightnessMode = saved;
  } catch (_) {}

  // --- 1. Mobile GPU RenderTarget & Shader Safety ---------------------------------------
  // Many Android GPUs (Adreno/Mali/PowerVR in WebView) struggle or black-screen on
  // multisampled half-float render targets (samples: 4). Force samples: 0 on Android
  // while preserving HalfFloatType when supported.
  if (typeof THREE !== 'undefined' && THREE.WebGLRenderTarget) {
    const OrigRenderTarget = THREE.WebGLRenderTarget;
    const AndroidSafeRenderTarget = function (width, height, options) {
      let opts = options;
      if (opts && typeof opts === 'object') {
        opts = Object.assign({}, opts);
        if (opts.samples && opts.samples > 0) {
          opts.samples = 0;
        }
      }
      return new OrigRenderTarget(width, height, opts);
    };
    AndroidSafeRenderTarget.prototype = OrigRenderTarget.prototype;
    Object.setPrototypeOf(AndroidSafeRenderTarget, OrigRenderTarget);
    THREE.WebGLRenderTarget = AndroidSafeRenderTarget;
  }

  // Clamp high-precision GLSL pow() edge cases on mobile GPUs where pow(0.0, 0.0) or
  // pow(negative, y) can produce NaNs and spread black blocks into post-processing.
  if (typeof THREE !== 'undefined' && THREE.ShaderChunk) {
    try {
      const chunkKeys = ['lights_physical_fragment', 'tonemapping_fragment', 'fog_fragment'];
      for (let i = 0; i < chunkKeys.length; i++) {
        const key = chunkKeys[i];
        const src = THREE.ShaderChunk[key];
        if (typeof src === 'string' && src.indexOf('kelo_safe_pow') === -1 && src.indexOf('pow(') !== -1) {
          // Only patch safe non-destructive guard if needed; keep original semantics intact
          THREE.ShaderChunk[key] = src.replace(/pow\(\s*max\(\s*([^,]+),\s*0\.0\s*\)/g, 'pow( max( $1, 1e-5 )');
        }
      }
    } catch (_) {}
  }

  // --- 2. 60 FPS Normal / Auto 30 FPS Thermal & Battery Governor ------------------------
  let manualFpsOverride = false;
  try {
    manualFpsOverride = window.localStorage.getItem(FPS_MANUAL_KEY) === '1';
  } catch (_) {}

  let activeAutoFps = 60;
  let coolSinceMs = 0;
  let coolTimer = null;

  function applyFpsCapSilently(targetCap) {
    // Update the running cap without stamping localStorage['kelo1_fps_cap'] as a manual choice
    try {
      if (typeof perfFpsCap !== 'undefined') {
        perfFpsCap = targetCap;
      }
      if (typeof perfLastFrameMs !== 'undefined') {
        perfLastFrameMs = 0;
      }
      const sel = document.getElementById('fpsCapSelect');
      if (sel && !manualFpsOverride) {
        sel.value = String(targetCap);
      }
    } catch (_) {}
    try {
      document.dispatchEvent(new CustomEvent('kelo-android-fps-change', { detail: getFpsStatus() }));
    } catch (_) {}
  }

  function evaluateThermalFpsGovernor() {
    if (manualFpsOverride) {
      try {
        document.dispatchEvent(new CustomEvent('kelo-android-fps-change', { detail: getFpsStatus() }));
      } catch (_) {}
      return;
    }
    const sys = window.keloAndroidSystem && typeof window.keloAndroidSystem.get === 'function'
      ? window.keloAndroidSystem.get()
      : { powerSave: false, thermalStatus: 0 };
    const shouldThrottle = Boolean(sys.powerSave || sys.thermalStatus >= 2);

    if (shouldThrottle) {
      coolSinceMs = 0;
      if (coolTimer) {
        clearTimeout(coolTimer);
        coolTimer = null;
      }
      if (activeAutoFps !== 30) {
        activeAutoFps = 30;
        applyFpsCapSilently(30);
      } else {
        applyFpsCapSilently(30);
      }
      return;
    }

    // Device is cool and not in Battery Saver
    if (activeAutoFps === 30) {
      const now = Date.now();
      if (!coolSinceMs) {
        coolSinceMs = now;
        coolTimer = setTimeout(function () {
          coolTimer = null;
          evaluateThermalFpsGovernor();
        }, 15000);
        return;
      }
      if (now - coolSinceMs >= 14500) {
        activeAutoFps = 60;
        coolSinceMs = 0;
        applyFpsCapSilently(60);
      }
    } else {
      activeAutoFps = 60;
      applyFpsCapSilently(60);
    }
  }

  function getFpsStatus() {
    const cap = typeof perfGetFpsCap === 'function' ? perfGetFpsCap() : activeAutoFps;
    if (manualFpsOverride) {
      return {
        cap: cap,
        manual: true,
        throttled: cap === 30,
        label: cap === 0 ? 'Unlimited (manual)' : cap + ' FPS (manual)'
      };
    }
    const throttled = activeAutoFps === 30;
    return {
      cap: activeAutoFps,
      manual: false,
      throttled: throttled,
      label: throttled ? '30 FPS (auto cool/battery)' : '60 FPS (auto)'
    };
  }

  // Initialize default 60 FPS (or 30 if already warm/Battery Saver) unless user previously chose a manual cap
  evaluateThermalFpsGovernor();
  if (window.keloAndroidSystem && typeof window.keloAndroidSystem.subscribe === 'function') {
    window.keloAndroidSystem.subscribe(evaluateThermalFpsGovernor);
  }

  // --- 3. Phone Brightness Lift & Aspect-Adaptive Portrait FOV --------------------------
  function applyBrightnessToScene() {
    const preset = BRIGHTNESS_PRESETS[brightnessMode] || BRIGHTNESS_PRESETS.bright;
    try {
      if (typeof renderer !== 'undefined' && renderer && typeof renderer.toneMappingExposure === 'number') {
        const base = typeof renderer.userData === 'object' && typeof renderer.userData.keloBaseExposure === 'number'
          ? renderer.userData.keloBaseExposure
          : renderer.toneMappingExposure;
        if (!renderer.userData) renderer.userData = {};
        renderer.userData.keloBaseExposure = base;
        renderer.toneMappingExposure = Math.min(2.2, Math.max(0.7, base + preset.exposureBoost));
      }
      if (typeof hemiLight !== 'undefined' && hemiLight) {
        const baseHemi = typeof hemiLight.userData.keloBaseIntensity === 'number'
          ? hemiLight.userData.keloBaseIntensity
          : hemiLight.intensity;
        hemiLight.userData.keloBaseIntensity = baseHemi;
        hemiLight.intensity = Math.max(preset.hemiFloor, baseHemi * preset.hemiMult);
      }
    } catch (_) {}
  }

  function setBrightness(mode) {
    if (!BRIGHTNESS_PRESETS[mode]) return;
    brightnessMode = mode;
    try { window.localStorage.setItem(BRIGHTNESS_KEY, mode); } catch (_) {}
    try {
      if (typeof applyTimeOfDay === 'function') {
        applyTimeOfDay();
      } else {
        applyBrightnessToScene();
      }
    } catch (_) {
      applyBrightnessToScene();
    }
  }

  function updatePortraitAdaptiveFov() {
    try {
      if (typeof camera === 'undefined' || !camera || !camera.isPerspectiveCamera) return;
      const mode = typeof state !== 'undefined' && state ? state.cameraMode : 'follow';
      if (mode === 'eyes' || mode === 'visit') return;
      const vp = typeof renderer !== 'undefined' && renderer && renderer.domElement
        ? renderer.domElement.parentElement
        : null;
      const w = (vp && vp.clientWidth) || window.innerWidth || 360;
      const h = (vp && vp.clientHeight) || window.innerHeight || 640;
      const aspect = w / Math.max(1, h);
      let targetFov = 45;
      if (aspect < 0.85) {
        // Smoothly widen FOV on tall portrait phones so Kelo-1 and nearby buildings frame naturally
        const t = Math.min(1, Math.max(0, (0.85 - aspect) / 0.4));
        targetFov = Math.round((45 + t * 19) * 10) / 10; // 45° -> 64°
      }
      if (Math.abs(camera.fov - targetFov) > 0.25) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
    } catch (_) {}
  }

  // --- 4. Filtered Photo Mode Snapshot Capture ------------------------------------------
  function cssFilterForPhotoMode(filterMode) {
    if (filterMode === 'golden') return 'sepia(0.24) saturate(1.28) contrast(1.06) brightness(1.04)';
    if (filterMode === 'film') return 'sepia(0.18) contrast(1.12) saturate(0.86) brightness(0.98)';
    if (filterMode === 'postcard') return 'saturate(1.34) contrast(1.1) brightness(1.03)';
    return 'none';
  }

  function captureSnapshotDataUrl(filterMode) {
    if (typeof renderer === 'undefined' || !renderer || !renderer.domElement) return null;
    try {
      if (typeof renderWorld === 'function') renderWorld();
      else if (typeof scene !== 'undefined' && typeof camera !== 'undefined') renderer.render(scene, camera);

      const src = renderer.domElement;
      const sw = src.width || src.clientWidth || 1080;
      const sh = src.height || src.clientHeight || 1920;
      const maxEdge = 1600;
      const scale = Math.min(1, maxEdge / Math.max(sw, sh));
      const dw = Math.max(1, Math.round(sw * scale));
      const dh = Math.max(1, Math.round(sh * scale));

      const out = document.createElement('canvas');
      out.width = dw;
      out.height = dh;
      const ctx = out.getContext('2d');
      if (!ctx) return src.toDataURL('image/png');
      ctx.filter = cssFilterForPhotoMode(filterMode);
      ctx.drawImage(src, 0, 0, dw, dh);
      return out.toDataURL('image/png');
    } catch (_) {
      return null;
    }
  }

  // --- 5. First-Frame Splash Handoff & Runtime Hooks (after realism/look load) ----------
  let firstFrameNotified = false;
  function signalFirstFrame() {
    if (firstFrameNotified) return;
    firstFrameNotified = true;
    try {
      if (window.KeloAndroid && typeof window.KeloAndroid.notifyFirstFrameRendered === 'function') {
        window.KeloAndroid.notifyFirstFrameRendered();
      }
    } catch (_) {}
  }

  function hookLateGraphicsRuntime() {
    // Hook applySkyForHour so our phone brightness preset stays layered over dynamic time-of-day
    if (typeof applySkyForHour === 'function' && !applySkyForHour._keloAndroidWrapped) {
      const origSky = applySkyForHour;
      applySkyForHour = function () {
        origSky.apply(this, arguments);
        try {
          if (typeof renderer !== 'undefined' && renderer) {
            if (!renderer.userData) renderer.userData = {};
            renderer.userData.keloBaseExposure = renderer.toneMappingExposure;
          }
          if (typeof hemiLight !== 'undefined' && hemiLight) {
            hemiLight.userData.keloBaseIntensity = hemiLight.intensity;
          }
        } catch (_) {}
        applyBrightnessToScene();
      };
      applySkyForHour._keloAndroidWrapped = true;
    }

    // Hook applyGraphicsLevel to keep shadow depth & portrait FOV clean on Android
    if (typeof applyGraphicsLevel === 'function' && !applyGraphicsLevel._keloAndroidWrapped) {
      const origApply = applyGraphicsLevel;
      applyGraphicsLevel = function () {
        origApply.apply(this, arguments);
        if (typeof sunLight !== 'undefined' && sunLight && sunLight.shadow) {
          sunLight.shadow.bias = Math.min(sunLight.shadow.bias, -0.00045);
          sunLight.shadow.normalBias = Math.max(sunLight.shadow.normalBias, 0.035);
        }
        updatePortraitAdaptiveFov();
        applyBrightnessToScene();
      };
      applyGraphicsLevel._keloAndroidWrapped = true;
    }

    // Hook renderWorld to signal splash dismissal on the very first real rendered frame
    if (typeof renderWorld === 'function' && !renderWorld._keloAndroidWrapped) {
      const origRender = renderWorld;
      renderWorld = function () {
        const res = origRender.apply(this, arguments);
        if (!firstFrameNotified) signalFirstFrame();
        return res;
      };
      renderWorld._keloAndroidWrapped = true;
    }

    // Hook WebGL context lost / restored cleanly
    if (typeof renderer !== 'undefined' && renderer && renderer.domElement && !renderer.domElement.dataset.keloCtxBound) {
      renderer.domElement.dataset.keloCtxBound = '1';
      renderer.domElement.addEventListener('webglcontextlost', function (ev) {
        ev.preventDefault();
      }, false);
      renderer.domElement.addEventListener('webglcontextrestored', function () {
        try {
          if (typeof applyGraphicsLevel === 'function') applyGraphicsLevel();
          if (typeof applyTimeOfDay === 'function') applyTimeOfDay();
          updatePortraitAdaptiveFov();
        } catch (_) {}
      }, false);
    }

    // Hook manual FPS selector so explicit user choices are respected over the auto governor
    const fpsSel = document.getElementById('fpsCapSelect');
    if (fpsSel && !fpsSel.dataset.keloAndroidBound) {
      fpsSel.dataset.keloAndroidBound = '1';
      if (!manualFpsOverride) {
        fpsSel.value = String(activeAutoFps);
      }
      fpsSel.addEventListener('change', function () {
        manualFpsOverride = true;
        try { window.localStorage.setItem(FPS_MANUAL_KEY, '1'); } catch (_) {}
        try {
          document.dispatchEvent(new CustomEvent('kelo-android-fps-change', { detail: getFpsStatus() }));
        } catch (_) {}
      });
    }

    updatePortraitAdaptiveFov();
    applyBrightnessToScene();
    evaluateThermalFpsGovernor();
  }

  window.addEventListener('resize', function () {
    setTimeout(updatePortraitAdaptiveFov, 40);
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(updatePortraitAdaptiveFov, 120);
  });

  if (window.keloAndroidLifecycle && typeof window.keloAndroidLifecycle.addResumeListener === 'function') {
    window.keloAndroidLifecycle.addResumeListener(function () {
      updatePortraitAdaptiveFov();
      evaluateThermalFpsGovernor();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      hookLateGraphicsRuntime();
      setTimeout(hookLateGraphicsRuntime, 600);
      setTimeout(hookLateGraphicsRuntime, 2000);
    });
  } else {
    hookLateGraphicsRuntime();
    setTimeout(hookLateGraphicsRuntime, 600);
  }

  window.keloAndroidGraphics = {
    getBrightness: function () { return brightnessMode; },
    setBrightness: setBrightness,
    getFpsStatus: getFpsStatus,
    updatePortraitFov: updatePortraitAdaptiveFov,
    captureSnapshotDataUrl: captureSnapshotDataUrl,
    evaluateThermalFpsGovernor: evaluateThermalFpsGovernor
  };
})();
