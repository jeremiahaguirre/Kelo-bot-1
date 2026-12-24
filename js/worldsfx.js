// Kelo-bot-1 — js/worldsfx.js
// Contextual synthesized WebAudio world SFX (no external audio assets).
// Reuses pastimeAudioCtx() from js/pastimes.js, respects state.soundMuted and #btnSoundToggle,
// fades out on mute / tab hidden / pagehide, and ducks gently while js/voice.js TTS is speaking.

(function () {
  const WSFX_POLL_MS = 100; // ~10 Hz state polling
  let wsfxNodes = null;
  let wsfxLastPoll = 0;
  let wsfxBooted = false;

  function wsfxMakeNoiseLoop(ctx, buf) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.start(0, Math.random() * 1.8);
    return src;
  }

  function wsfxEnsureNodes() {
    if (typeof pastimeAudioCtx !== 'function') return null;
    if (typeof state !== 'undefined' && state.soundMuted) return null;
    const ctx = pastimeAudioCtx();
    if (!ctx || ctx.state !== 'running') return null;
    if (wsfxNodes && wsfxNodes.ctx === ctx) return wsfxNodes;

    // (the World volume, the duck under Kelo's voice and the hidden-tab silence are on the shared output,
    // js/pastimes.js keloAudioOut)
    const master = ctx.createGain();
    master.gain.value = 1;
    master.connect(keloAudioOut(ctx));

    const noiseBuf = sndNoise(ctx);
    // The weather and the sea come in dull and quieter when the listener is in a building
    const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 18000; air.Q.value = 0.4;
    const airGain = ctx.createGain(); airGain.gain.value = 1;
    air.connect(airGain).connect(master);

    // 6. Rain ambience
    const rainNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1250;
    rainFilter.Q.value = 0.45;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainNoise.connect(rainFilter).connect(rainGain);

    // 7. Wind ambience
    const windNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 260;
    windFilter.Q.value = 1.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windNoise.connect(windFilter).connect(windGain);

    // 8. Ocean surf along Pacific Beach / Valley lakefront
    const surfNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'bandpass';
    surfFilter.frequency.value = 340;
    surfFilter.Q.value = 0.65;
    const surfGain = ctx.createGain();
    surfGain.gain.value = 0;
    surfNoise.connect(surfFilter).connect(surfGain);

    // (.gain here is the GainNode's AudioParam)
    wsfxNodes = {
      ctx, master, air: air.frequency, airGain: airGain.gain,
      rain: { gain: rainGain.gain, filter: rainFilter, end: rainGain, air, on: false, idle: 0 },
      wind: { gain: windGain.gain, filter: windFilter, end: windGain, air, on: false, idle: 0 },
      surf: { gain: surfGain.gain, filter: surfFilter, end: surfGain, air, on: false, idle: 0 }
    };
    return wsfxNodes;
  }

  // Weather or sea at this level; a bed that has been silent for 3 s is taken off the output, so it costs nothing
  function wsfxBed(B, level, t, tc) {
    if (level > 0) { B.idle = 0; if (!B.on) { B.end.connect(B.air); B.on = true; } } else if (B.on) {
      if (!B.idle) B.idle = t + 3; else if (t > B.idle) { B.end.disconnect(); B.on = false; B.idle = 0; }
    }
    B.gain.setTargetAtTime(level, t, tc);
  }

  function wsfxSilenceAll(fast) {
    if (!wsfxNodes || !wsfxNodes.ctx) return;
    const t = wsfxNodes.ctx.currentTime, tc = fast ? 0.02 : 0.05;
    for (const k of ['rain', 'wind', 'surf']) wsfxNodes[k].gain.setTargetAtTime(0, t, tc);
    sndSilence(t, tc);
  }

  const wsfxSurfSpot = { x: 0, z: 0 };   // (the surf's place in LA, made once: js/lamap.js laSurfSoundSpot)
  function wsfxDistAtten(wx, wy, wz, refDist, maxDist) {
    let lx = 0, ly = 12, lz = 18;
    if (typeof camera !== 'undefined' && camera && camera.position) {
      lx = camera.position.x;
      ly = camera.position.y;
      lz = camera.position.z;
    } else if (typeof state !== 'undefined' && state.botPos) {
      lx = state.botPos.x || 0;
      ly = 2;
      lz = state.botPos.z || 0;
    }
    const d = Math.hypot(lx - wx, (ly - wy) * 0.65, lz - wz);
    if (d >= maxDist) return 0;
    const att = refDist / (refDist + d);
    const fade = Math.max(0, 1 - d / maxDist);
    return att * fade;
  }

  function wsfxTick(now) {
    if (now - wsfxLastPoll < WSFX_POLL_MS) return;
    wsfxLastPoll = now;

    const muted = (typeof state !== 'undefined' && state.soundMuted) ||
      (typeof document !== 'undefined' && document.hidden);
    if (muted) {
      wsfxSilenceAll(false);
      return;
    }

    const nodes = wsfxEnsureNodes();
    if (!nodes) return;
    const t = nodes.ctx.currentTime;

    // The World volume and the duck while js/voice.js TTS is speaking (js/pastimes.js keloAudioApply: only
    // when the level changed; it multiplies the duck by the player's volume)
    keloAudioApply();

    // Machines, tools, vehicles, his steps: js/soundwork.js (what is running: js/soundwatch.js)
    sndTick(nodes.ctx, nodes.master, t, performance.now());
    const inside = Boolean(sndS.ear.room);
    nodes.air.setTargetAtTime(inside ? 900 : 18000, t, 0.25);
    nodes.airGain.setTargetAtTime(inside ? 0.6 : 1, t, 0.25);

    // 6. Rain ambience (warmer/softer when sheltered indoors)
    const rainAmt = typeof rainShown === 'number'
      ? Math.max(0, Math.min(1, rainShown))
      : (typeof isRaining === 'function' && isRaining() ? 1 : 0);
    const sheltered = typeof RAIN_SHELTERS !== 'undefined' && typeof state !== 'undefined' && RAIN_SHELTERS.includes(state.currentLocKey);
    nodes.rain.filter.frequency.setTargetAtTime(sheltered && !inside ? 520 : 1200, t, 0.3);
    wsfxBed(nodes.rain, rainAmt * (sheltered && !inside ? 0.028 : 0.042), t, 0.25);

    // 7. Wind ambience scaled by wind strength
    const windAmt = typeof windNow === 'function' ? Math.max(0, Math.min(1, windNow().strength || 0)) : 0;
    const windGain = windAmt > 0.05 ? Math.pow(windAmt, 1.5) * 0.038 : 0;
    nodes.wind.filter.frequency.setTargetAtTime(220 + windAmt * 420, t, 0.25);
    wsfxBed(nodes.wind, windGain, t, 0.25);

    // 8. Ocean surf in LA coast / gentle lakefront lap in Home World
    const inLA = typeof laTrip !== 'undefined' && laTrip.inLA;
    let surfAtt = 0;
    if (inLA && typeof LA_ORIGIN !== 'undefined' && typeof LA_BEACH_EDGE !== 'undefined') {
      // (the breakers out from the waterline level with the listener along the coast: it runs on a slant south of the
      // promenade's north end, js/lamap.js laSurfSoundSpot)
      if (typeof laSurfSoundSpot === 'function' && typeof camera !== 'undefined' && camera && camera.position) {
        laSurfSoundSpot(camera.position.z - LA_ORIGIN.z, wsfxSurfSpot);
        surfAtt = wsfxDistAtten(LA_ORIGIN.x + wsfxSurfSpot.x, 0, LA_ORIGIN.z + wsfxSurfSpot.z, 35, 160);
      } else surfAtt = wsfxDistAtten(LA_ORIGIN.x + LA_BEACH_EDGE - 12, 0, LA_ORIGIN.z, 35, 160);
    } else if (!inLA && typeof SITE !== 'undefined' && SITE.lake) {
      // (the water nearest the listener: the shore bends out south of the Workshop)
      const sx = typeof camera !== 'undefined' && camera && camera.position ? Math.max(0, Math.min(84, camera.position.x)) : 0;
      surfAtt = wsfxDistAtten(sx, 0, (typeof siteShoreZ === 'function' ? siteShoreZ(sx) : SITE.lake.shoreZ) + 6, 12, 48) * 0.45;
    }
    let waveSwell = 0.6 + 0.4 * Math.sin(t * 0.85);
    // (south of the pier the waves that are really breaking there are what is heard: js/lasurf.js)
    if (inLA && typeof laSurfLoud === 'function' && typeof camera !== 'undefined' && camera && camera.position) {
      const loud = laSurfLoud(camera.position.x - LA_ORIGIN.x, camera.position.z - LA_ORIGIN.z);
      waveSwell = waveSwell * Math.max(0.3, 1 - loud) + 1.5 * loud;
    }
    let fountAtt = 0;
    // (both LA fountains, quiet while the pump is off: js/lalook.js; the plaza alone where that is missing)
    if (inLA && typeof laLookFountainSound === 'function') fountAtt = laLookFountainSound(wsfxDistAtten);
    else if (inLA && typeof laSheet === 'function' && typeof LA_ORIGIN !== 'undefined') {
      const f1 = laSheet(1430, 632);
      fountAtt = wsfxDistAtten(LA_ORIGIN.x + f1.x, 1.5, LA_ORIGIN.z + f1.z, 10, 52);
    }
    nodes.surf.filter.frequency.setTargetAtTime(fountAtt > surfAtt ? 950 : 260 + waveSwell * 240, t, 0.2);
    wsfxBed(nodes.surf, Math.max(surfAtt * waveSwell * 0.036, fountAtt * 0.026), t, 0.2);

    // 9. Occasional distant hawk call in Home World daytime & train horn near stations
    if (!inLA && typeof wildHawks !== 'undefined' && wildHawks.length && Math.random() < 0.0025) {
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      if (dark < 0.5) {
        keloSound('hawk', sndS.ear.x + (Math.random() - 0.5) * 60, 30, sndS.ear.z - 30);
      }
    }
    const trainLine = typeof laTrainOnLine === 'function' ? laTrainOnLine() : null;
    if (trainLine && Math.random() < 0.004) {
      keloSound('trainhorn', trainLine.x || 0, 2, trainLine.z || 0);
    }
    // (11. his steps: wsfxStep below, called as each foot comes down: js/groundmarks.js)
  }

  // His steps by what is under his foot, made here from noise and tones like the rest. grains: how many short crunches,
  // spread over `over` s; f, q: their pitch and how narrow; len: each one's length; attack: how soft it starts;
  // thump: [Hz, length, level] of the weight coming down; ring: the tones a hard sheet rings with
  const WSFX_STEPS = {
    concrete: { grains: 1, f: 1500, q: 0.9, len: 0.05, thump: [105, 0.07, 0.5], vol: 1.2 },
    stone:    { grains: 1, f: 2500, q: 1.3, len: 0.045, thump: [130, 0.05, 0.35], ring: [1850, 0.05, 0.05], vol: 1.5 },
    vinyl:    { grains: 1, f: 900, q: 0.9, len: 0.05, thump: [100, 0.07, 0.5], vol: 1.1 },
    wood:     { grains: 1, f: 620, q: 1.2, len: 0.06, thump: [165, 0.11, 0.9], vol: 1.05 },
    metal:    { grains: 1, f: 2600, q: 1, len: 0.03, thump: [140, 0.08, 0.5], ring: [640, 0.16, 0.12], vol: 1 },
    carpet:   { grains: 1, f: 320, q: 0.7, len: 0.08, attack: 0.02, thump: [85, 0.07, 0.4], vol: 0.9 },
    grass:    { grains: 3, over: 0.09, f: 3000, q: 0.6, len: 0.07, attack: 0.025, thump: [80, 0.07, 0.35], vol: 1.1 },
    soil:     { grains: 2, over: 0.05, f: 520, q: 0.8, len: 0.07, attack: 0.012, thump: [80, 0.08, 0.6], vol: 0.8 },
    gravel:   { grains: 7, over: 0.14, f: 2700, q: 1.8, len: 0.028, thump: [95, 0.05, 0.3], vol: 2.1 },
    sand:     { grains: 2, over: 0.07, f: 1250, q: 0.6, len: 0.12, attack: 0.045, vol: 2 },
    snow:     { grains: 8, over: 0.2, f: 1350, q: 2.2, len: 0.045, attack: 0.01, vol: 3 }
  };
  function wsfxStep(kind, speed) {
    if (typeof document !== 'undefined' && document.hidden) return;
    const nodes = wsfxEnsureNodes(), S = WSFX_STEPS[kind] || WSFX_STEPS.concrete;
    if (!nodes || typeof state === 'undefined' || !state.botPos) return;
    if (sndS.ctx !== nodes.ctx) return;   // (made at the first tick)
    const y = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position.y + 0.2 : 0.2;
    sndHitAt(S.hit || (S.hit = wsfxStepHit(S)), state.botPos.x, y, state.botPos.z, Math.min(1.7, 0.8 + 0.25 * (speed || 0)), 1, 0);
  }
  // A step as a blow for js/soundwork.js
  function wsfxStepHit(S) {
    return {
      near: 6, far: 36, vol: 0.05 * S.vol, grains: S.grains, over: S.over || 0,
      n: ['bandpass', S.f, S.q, 1.2 / Math.sqrt(S.grains), S.attack || 0.004, S.len],
      o: S.thump ? ['sine', S.thump[0], S.thump[0] * 0.6, S.thump[2], S.thump[1]] : null, r: S.ring ? ['sine', S.ring[0], 0, S.ring[2], S.ring[1]] : null
    };
  }
  window.keloStepSound = wsfxStep;

  // js/soundwork.js keloSound: null while muted, hidden or before the first click
  window.keloSoundReady = function keloSoundReady() {
    if (!wsfxNodes || sndS.ctx !== wsfxNodes.ctx || wsfxNodes.ctx.state !== 'running' || document.hidden || (typeof state !== 'undefined' && state.soundMuted)) return null;
    return wsfxNodes.master;
  };

  function wsfxUnlock() {
    if (typeof state !== 'undefined' && state.soundMuted) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    wsfxEnsureNodes();
  }

  function wsfxBindEvents() {
    if (wsfxBooted) return;
    wsfxBooted = true;

    const btn = document.getElementById('btnSoundToggle');
    if (btn) {
      btn.addEventListener('click', () => {
        setTimeout(() => {
          if (typeof state !== 'undefined' && state.soundMuted) wsfxSilenceAll(true);
          else wsfxUnlock();
        }, 0);
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) wsfxSilenceAll(true);
    });
    window.addEventListener('pagehide', () => wsfxSilenceAll(true));
    window.addEventListener('pointerdown', wsfxUnlock, { passive: true });
    window.addEventListener('keydown', wsfxUnlock, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wsfxBindEvents);
  } else {
    wsfxBindEvents();
  }

  if (typeof keloEveryFrame === 'function') {
    keloEveryFrame(wsfxTick);
  }
})();
