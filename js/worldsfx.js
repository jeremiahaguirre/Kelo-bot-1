// Kelo-bot-1 — js/worldsfx.js
// Contextual synthesized WebAudio world SFX (no external audio assets).
// Reuses pastimeAudioCtx() from js/pastimes.js, respects state.soundMuted and #btnSoundToggle,
// fades out on mute / tab hidden / pagehide, and ducks gently while js/voice.js TTS is speaking.

(function () {
  const WSFX_POLL_MS = 100; // ~10 Hz state polling
  let wsfxNodes = null;
  let wsfxLastPoll = 0;
  let wsfxLastBlastFx = null;
  let wsfxLastRowPhase = -1;
  let wsfxBooted = false;
  // The World volume slider's level (polish.js), saved as 'kelo_world_vol'. Every gain change on the
  // master (the ducking while he speaks, below) is relative to it, so the slider's level sticks.
  let wsfxUserVol = 1.0;
  try { const rawV = localStorage.getItem('kelo_world_vol'); if (rawV !== null) wsfxUserVol = Math.max(0, Math.min(1, parseFloat(rawV) || 0)); } catch {}

  function wsfxCreateNoiseBuffer(ctx) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * 2));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function wsfxMakeNoiseLoop(ctx, buf) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.start();
    return src;
  }

  function wsfxEnsureNodes() {
    if (typeof pastimeAudioCtx !== 'function') return null;
    if (typeof state !== 'undefined' && state.soundMuted) return null;
    const ctx = pastimeAudioCtx();
    if (!ctx || ctx.state !== 'running') return null;
    if (wsfxNodes && wsfxNodes.ctx === ctx) return wsfxNodes;

    const master = ctx.createGain();
    master.gain.value = wsfxUserVol;
    master.connect(ctx.destination);

    const noiseBuf = wsfxCreateNoiseBuffer(ctx);
    noiseBufRef = noiseBuf;

    // 1. AS/RS Storehouse conveyor & lift hum
    const convFilter = ctx.createBiquadFilter();
    convFilter.type = 'lowpass';
    convFilter.frequency.value = 340;
    const convGain = ctx.createGain();
    convGain.gain.value = 0;
    convFilter.connect(convGain).connect(master);

    const convOsc1 = ctx.createOscillator();
    convOsc1.type = 'triangle';
    convOsc1.frequency.value = 108;
    convOsc1.connect(convFilter);
    convOsc1.start();

    const convOsc2 = ctx.createOscillator();
    convOsc2.type = 'sine';
    convOsc2.frequency.value = 216;
    const convSub = ctx.createGain();
    convSub.gain.value = 0.35;
    convOsc2.connect(convSub).connect(convFilter);
    convOsc2.start();

    // 2. Quarry crusher drone
    const crushFilter = ctx.createBiquadFilter();
    crushFilter.type = 'lowpass';
    crushFilter.frequency.value = 200;
    const crushGain = ctx.createGain();
    crushGain.gain.value = 0;
    crushFilter.connect(crushGain).connect(master);

    const crushOsc = ctx.createOscillator();
    crushOsc.type = 'sawtooth';
    crushOsc.frequency.value = 54;
    crushOsc.connect(crushFilter);
    crushOsc.start();

    const crushNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const crushNoiseGain = ctx.createGain();
    crushNoiseGain.gain.value = 0.65;
    crushNoise.connect(crushNoiseGain).connect(crushFilter);

    const crushLfo = ctx.createOscillator();
    crushLfo.type = 'sine';
    crushLfo.frequency.value = 2.6;
    const crushLfoGain = ctx.createGain();
    crushLfoGain.gain.value = 65;
    crushLfo.connect(crushLfoGain).connect(crushFilter.frequency);
    crushLfo.start();

    // 3. Blast boom (persistent nodes triggered via envelope automation)
    const blastOsc = ctx.createOscillator();
    blastOsc.type = 'sine';
    blastOsc.frequency.value = 28;
    const blastOscGain = ctx.createGain();
    blastOscGain.gain.value = 0;
    blastOsc.connect(blastOscGain).connect(master);
    blastOsc.start();

    const blastNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const blastFilter = ctx.createBiquadFilter();
    blastFilter.type = 'lowpass';
    blastFilter.frequency.value = 160;
    const blastNGain = ctx.createGain();
    blastNGain.gain.value = 0;
    blastNoise.connect(blastFilter).connect(blastNGain).connect(master);

    // 4. Vehicle engine
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 220;
    const engGain = ctx.createGain();
    engGain.gain.value = 0;
    engFilter.connect(engGain).connect(master);

    const engOsc1 = ctx.createOscillator();
    engOsc1.type = 'sawtooth';
    engOsc1.frequency.value = 46;
    engOsc1.connect(engFilter);
    engOsc1.start();

    const engOsc2 = ctx.createOscillator();
    engOsc2.type = 'triangle';
    engOsc2.frequency.value = 92;
    const engSub = ctx.createGain();
    engSub.gain.value = 0.45;
    engOsc2.connect(engSub).connect(engFilter);
    engOsc2.start();

    // 5. Rowboat oar splash (persistent noise + bandpass triggered per stroke)
    const splashNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const splashFilter = ctx.createBiquadFilter();
    splashFilter.type = 'bandpass';
    splashFilter.frequency.value = 600;
    splashFilter.Q.value = 1.2;
    const splashGain = ctx.createGain();
    splashGain.gain.value = 0;
    splashNoise.connect(splashFilter).connect(splashGain).connect(master);

    // 6. Rain ambience
    const rainNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1250;
    rainFilter.Q.value = 0.45;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainNoise.connect(rainFilter).connect(rainGain).connect(master);

    // 7. Wind ambience
    const windNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 260;
    windFilter.Q.value = 1.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windNoise.connect(windFilter).connect(windGain).connect(master);

    // 8. Ocean surf along Pacific Beach / Valley lakefront
    const surfNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'bandpass';
    surfFilter.frequency.value = 340;
    surfFilter.Q.value = 0.65;
    const surfGain = ctx.createGain();
    surfGain.gain.value = 0;
    surfNoise.connect(surfFilter).connect(surfGain).connect(master);

    // 9. Workshop spindle hum & welding arc crackle
    const wsNoise = wsfxMakeNoiseLoop(ctx, noiseBuf);
    const wsFilter = ctx.createBiquadFilter();
    wsFilter.type = 'bandpass';
    wsFilter.frequency.value = 1400;
    wsFilter.Q.value = 1.2;
    const wsGain = ctx.createGain();
    wsGain.gain.value = 0;
    wsNoise.connect(wsFilter).connect(wsGain).connect(master);
    const wsOsc = ctx.createOscillator();
    wsOsc.type = 'sawtooth';
    wsOsc.frequency.value = 115;
    const wsOscGain = ctx.createGain();
    wsOscGain.gain.value = 0;
    wsOsc.connect(wsOscGain).connect(master);
    wsOsc.start();

    wsfxNodes = {
      ctx,
      master,
      conveyor: { gain: convGain },
      crusher: { gain: crushGain },
      blast: { osc: blastOsc, oscGain: blastOscGain, filter: blastFilter, nGain: blastNGain },
      engine: { osc1: engOsc1, osc2: engOsc2, filter: engFilter, gain: engGain },
      splash: { filter: splashFilter, gain: splashGain },
      rain: { gain: rainGain, filter: rainFilter },
      wind: { filter: windFilter, gain: windGain },
      surf: { filter: surfFilter, gain: surfGain },
      workshop: { filter: wsFilter, gain: wsGain, osc: wsOsc, oscGain: wsOscGain }
    };
    return wsfxNodes;
  }

  function wsfxSilenceAll(fast) {
    if (!wsfxNodes || !wsfxNodes.ctx) return;
    const t = wsfxNodes.ctx.currentTime;
    const tc = fast ? 0.02 : 0.05;
    wsfxNodes.conveyor.gain.setTargetAtTime(0, t, tc);
    wsfxNodes.crusher.gain.setTargetAtTime(0, t, tc);
    wsfxNodes.engine.gain.setTargetAtTime(0, t, tc);
    wsfxNodes.rain.gain.setTargetAtTime(0, t, tc);
    wsfxNodes.wind.gain.setTargetAtTime(0, t, tc);
    wsfxNodes.surf.gain.setTargetAtTime(0, t, tc);
    wsfxNodes.workshop.gain.setTargetAtTime(0, t, tc);
    wsfxNodes.workshop.oscGain.setTargetAtTime(0, t, tc);
    wsfxNodes.splash.gain.setTargetAtTime(0, t, tc);
    wsfxNodes.blast.oscGain.setTargetAtTime(0, t, tc);
    wsfxNodes.blast.nGain.setTargetAtTime(0, t, tc);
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

  function wsfxTriggerBlast(nodes, t, att) {
    const b = nodes.blast;
    b.osc.frequency.cancelScheduledValues(t);
    b.osc.frequency.setValueAtTime(115, t);
    b.osc.frequency.exponentialRampToValueAtTime(26, t + 0.85);

    b.oscGain.gain.cancelScheduledValues(t);
    b.oscGain.gain.setValueAtTime(0.0001, t);
    b.oscGain.gain.linearRampToValueAtTime(att * 0.16, t + 0.015);
    b.oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);

    b.filter.frequency.cancelScheduledValues(t);
    b.filter.frequency.setValueAtTime(850, t);
    b.filter.frequency.exponentialRampToValueAtTime(120, t + 1.3);

    b.nGain.gain.cancelScheduledValues(t);
    b.nGain.gain.setValueAtTime(0.0001, t);
    b.nGain.gain.linearRampToValueAtTime(att * 0.14, t + 0.02);
    b.nGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
  }

  function wsfxTriggerSplash(nodes, t, att) {
    const s = nodes.splash;
    s.filter.frequency.cancelScheduledValues(t);
    s.filter.frequency.setValueAtTime(720, t);
    s.filter.frequency.exponentialRampToValueAtTime(280, t + 0.22);

    s.gain.gain.cancelScheduledValues(t);
    s.gain.gain.setValueAtTime(0.0001, t);
    s.gain.gain.linearRampToValueAtTime(att * 0.055, t + 0.02);
    s.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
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

    // Duck gently while js/voice.js TTS is speaking
    const speaking = typeof keloVoice !== 'undefined' && Boolean(keloVoice.speaking);
    nodes.master.gain.setTargetAtTime(wsfxUserVol * (speaking ? 0.35 : 1.0), t, 0.08);

    // 1. AS/RS storehouse conveyor/lift hum while kiosk/conveyor is active
    const asrsActive = typeof storehouseLedMeshes !== 'undefined' &&
      storehouseLedMeshes.length > 0 &&
      storehouseLedMeshes[0] &&
      storehouseLedMeshes[0].material &&
      storehouseLedMeshes[0].material.emissiveIntensity > 1.5;
    let asrsAtt = 0;
    if (asrsActive) {
      const sx = typeof STOREHOUSE !== 'undefined' ? STOREHOUSE.x : (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.storehouse ? MAP_LAYOUT.storehouse.x : 9.6);
      const sz = typeof STOREHOUSE !== 'undefined' ? STOREHOUSE.z : (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.storehouse ? MAP_LAYOUT.storehouse.z : -14.9);
      asrsAtt = wsfxDistAtten(sx, 1.5, sz, 14, 70);
    }
    nodes.conveyor.gain.setTargetAtTime(asrsAtt * 0.045, t, 0.08);

    // 2. Quarry crusher drone while crushing
    const crushing = typeof quarryCrushing !== 'undefined' && Boolean(quarryCrushing);
    let crushAtt = 0;
    if (crushing) {
      const cSpot = (typeof SITE !== 'undefined' && SITE.quarry && SITE.quarry.crusher) ? SITE.quarry.crusher : { x: -190, z: -205 };
      const cy = (typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(cSpot.x, cSpot.z) : 0) + 2;
      crushAtt = wsfxDistAtten(cSpot.x, cy, cSpot.z, 22, 110);
    }
    nodes.crusher.gain.setTargetAtTime(crushAtt * 0.065, t, 0.1);

    // 3. Blast boom on blasting (js/blasting.js blastFx)
    if (typeof blastFx !== 'undefined' && blastFx) {
      if (blastFx !== wsfxLastBlastFx && blastFx.t < 0.6) {
        wsfxLastBlastFx = blastFx;
        const bp = blastFx.root && blastFx.root.position;
        const bAtt = bp ? wsfxDistAtten(bp.x, bp.y, bp.z, 35, 220) : 0.4;
        if (bAtt > 0.01) wsfxTriggerBlast(nodes, t, bAtt);
      }
    } else {
      wsfxLastBlastFx = null;
    }

    // 4 & 5. Vehicle engine (pitch by speed) and rowboat oar splashes
    const rid = typeof state !== 'undefined' ? state.riding : null;
    const m = rid && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[rid] : null;
    const v = m && typeof state !== 'undefined' && state.vehicles ? state.vehicles.find(x => x.id === rid) : null;
    const rs = m && typeof vehicleRideStates !== 'undefined' ? vehicleRideStates.get(m) : null;
    const vType = v && typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
    const mode = vType ? vType.mode : 'land';
    const kind = vType ? vType.kind : '';

    if (m && rs && mode !== 'water' && kind !== 'bike') {
      const speedAbs = Math.abs(rs.speed || 0);
      const rotor = rs.rotor || 0;
      const norm = Math.min(1, Math.max(speedAbs / 3.0, rotor * 0.7));
      const freq = 44 + norm * 52;
      const filt = 170 + norm * 210;
      const eAtt = wsfxDistAtten(m.position.x, m.position.y, m.position.z, 18, 85);
      nodes.engine.osc1.frequency.setTargetAtTime(freq, t, 0.08);
      nodes.engine.osc2.frequency.setTargetAtTime(freq * 2, t, 0.08);
      nodes.engine.filter.frequency.setTargetAtTime(filt, t, 0.08);
      nodes.engine.gain.setTargetAtTime(eAtt * (0.024 + norm * 0.028), t, 0.08);
    } else {
      nodes.engine.gain.setTargetAtTime(0, t, 0.08);
    }

    if (m && rs && mode === 'water' && (rs.oarAmp || 0) > 0.08) {
      const phase = rs.rowPhase || 0;
      if (wsfxLastRowPhase >= 0 && phase >= Math.PI * 0.6 && wsfxLastRowPhase < Math.PI * 0.6) {
        const sAtt = wsfxDistAtten(m.position.x, m.position.y, m.position.z, 16, 75);
        if (sAtt > 0.01) wsfxTriggerSplash(nodes, t, sAtt);
      }
      wsfxLastRowPhase = phase;
    } else {
      wsfxLastRowPhase = -1;
    }

    // 6. Rain ambience (warmer/softer when sheltered indoors)
    const rainAmt = typeof rainShown === 'number'
      ? Math.max(0, Math.min(1, rainShown))
      : (typeof isRaining === 'function' && isRaining() ? 1 : 0);
    const sheltered = typeof RAIN_SHELTERS !== 'undefined' && typeof state !== 'undefined' && RAIN_SHELTERS.includes(state.currentLocKey);
    if (nodes.rain.filter) nodes.rain.filter.frequency.setTargetAtTime(sheltered ? 520 : 1200, t, 0.3);
    nodes.rain.gain.setTargetAtTime(rainAmt * (sheltered ? 0.028 : 0.042), t, 0.25);

    // 7. Wind ambience scaled by wind strength
    const windAmt = typeof windNow === 'function' ? Math.max(0, Math.min(1, windNow().strength || 0)) : 0;
    const windGain = windAmt > 0.05 ? Math.pow(windAmt, 1.5) * 0.038 : 0;
    nodes.wind.filter.frequency.setTargetAtTime(220 + windAmt * 420, t, 0.25);
    nodes.wind.gain.setTargetAtTime(windGain, t, 0.25);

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
      surfAtt = wsfxDistAtten(0, 0, SITE.lake.shoreZ + 6, 12, 48) * 0.45;
    }
    const waveSwell = 0.6 + 0.4 * Math.sin(t * 0.85);
    let fountAtt = 0;
    // (both LA fountains, quiet while the pump is off: js/lalook.js; the plaza alone where that is missing)
    if (inLA && typeof laLookFountainSound === 'function') fountAtt = laLookFountainSound(wsfxDistAtten);
    else if (inLA && typeof laSheet === 'function' && typeof LA_ORIGIN !== 'undefined') {
      const f1 = laSheet(1430, 632);
      fountAtt = wsfxDistAtten(LA_ORIGIN.x + f1.x, 1.5, LA_ORIGIN.z + f1.z, 10, 52);
    }
    nodes.surf.filter.frequency.setTargetAtTime(fountAtt > surfAtt ? 950 : 260 + waveSwell * 240, t, 0.2);
    nodes.surf.gain.setTargetAtTime(Math.max(surfAtt * waveSwell * 0.036, fountAtt * 0.026), t, 0.2);

    // 9. Occasional distant hawk call in Home World daytime & train horn near stations
    if (!inLA && typeof wildHawks !== 'undefined' && wildHawks.length && Math.random() < 0.0025) {
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      if (dark < 0.5) {
        const osc = nodes.ctx.createOscillator(), g = nodes.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1920, t);
        osc.frequency.exponentialRampToValueAtTime(1280, t + 0.42);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.018, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        osc.connect(g).connect(nodes.master);
        osc.start(t); osc.stop(t + 0.48);
      }
    }
    const trainLine = typeof laTrainOnLine === 'function' ? laTrainOnLine() : null;
    if (trainLine && Math.random() < 0.004) {
      const tAtt = wsfxDistAtten(trainLine.x || 0, 2, trainLine.z || 0, 28, 180);
      if (tAtt > 0.02) {
        [277, 349].forEach(hz => {
          const o = nodes.ctx.createOscillator(), g = nodes.ctx.createGain();
          o.type = 'sawtooth'; o.frequency.setValueAtTime(hz, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(tAtt * 0.016, t + 0.06);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
          o.connect(g).connect(nodes.master);
          o.start(t); o.stop(t + 0.7);
        });
      }
    }

    // 10. Workshop spindle hum, dust/fume extractor airflow & welding arc crackle
    const isWelding = typeof state !== 'undefined' && Boolean(state.isBuilding);
    const isMachining = typeof workshopJobRunning !== 'undefined' && Boolean(workshopJobRunning);
    if (!inLA && (isWelding || isMachining)) {
      const ws = typeof WORKSHOP_SITE !== 'undefined' ? WORKSHOP_SITE : null;
      const wx = isMachining && ws ? ws.x : (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.weld ? MAP_LAYOUT.weld.x : 50.7);
      const wz = isMachining && ws ? ws.z : (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.weld ? MAP_LAYOUT.weld.z : -24.7);
      const wAtt = wsfxDistAtten(wx, 1.8, wz, 16, 80);
      nodes.workshop.filter.frequency.setTargetAtTime(isWelding ? 1850 + Math.sin(t * 37) * 450 : 720, t, 0.05);
      nodes.workshop.gain.setTargetAtTime(wAtt * (isWelding ? 0.028 : 0.020), t, 0.06);
      nodes.workshop.osc.frequency.setTargetAtTime(isMachining ? 132 : 96, t, 0.06);
      nodes.workshop.oscGain.setTargetAtTime(wAtt * (isMachining ? 0.020 : 0.008), t, 0.06);
    } else {
      nodes.workshop.gain.setTargetAtTime(0, t, 0.08);
      nodes.workshop.oscGain.setTargetAtTime(0, t, 0.08);
    }

    // (11. his steps: wsfxStep below, called as each foot comes down: js/groundmarks.js)
  }

  // His steps by what is under his foot, made here from noise and tones like the rest. grains: how many short crunches,
  // spread over `over` s; f, q: their pitch and how narrow; len: each one's length; attack: how soft it starts;
  // thump: [Hz, length, level] of the weight coming down; ring: the tones a hard sheet rings with
  const WSFX_STEPS = {
    concrete: { grains: 1, f: 1500, q: 0.9, len: 0.05, thump: [105, 0.07, 0.5], vol: 1 },
    stone:    { grains: 1, f: 2500, q: 1.3, len: 0.045, thump: [130, 0.05, 0.35], ring: [1850, 0.05, 0.05], vol: 1 },
    vinyl:    { grains: 1, f: 900, q: 0.9, len: 0.05, thump: [100, 0.07, 0.5], vol: 0.8 },
    wood:     { grains: 1, f: 620, q: 1.2, len: 0.06, thump: [165, 0.11, 0.9], vol: 1.05 },
    metal:    { grains: 1, f: 2600, q: 1, len: 0.03, thump: [140, 0.08, 0.5], ring: [640, 0.16, 0.12], vol: 1 },
    carpet:   { grains: 1, f: 320, q: 0.7, len: 0.08, attack: 0.02, thump: [85, 0.07, 0.4], vol: 0.6 },
    grass:    { grains: 3, over: 0.09, f: 3000, q: 0.6, len: 0.07, attack: 0.025, thump: [80, 0.07, 0.35], vol: 0.55 },
    soil:     { grains: 2, over: 0.05, f: 520, q: 0.8, len: 0.07, attack: 0.012, thump: [80, 0.08, 0.6], vol: 0.8 },
    gravel:   { grains: 7, over: 0.14, f: 2700, q: 1.8, len: 0.028, thump: [95, 0.05, 0.3], vol: 1.15 },
    sand:     { grains: 2, over: 0.07, f: 1250, q: 0.6, len: 0.12, attack: 0.045, vol: 0.8 },
    snow:     { grains: 8, over: 0.2, f: 1350, q: 2.2, len: 0.045, attack: 0.01, vol: 1 }
  };
  function wsfxStep(kind, speed) {
    if (typeof document !== 'undefined' && document.hidden) return;
    const nodes = wsfxEnsureNodes(), S = WSFX_STEPS[kind] || WSFX_STEPS.concrete;
    if (!nodes || !noiseBufRef || typeof state === 'undefined' || !state.botPos) return;
    const ctx = nodes.ctx, t = ctx.currentTime, att = wsfxDistAtten(state.botPos.x, 0, state.botPos.z, 6, 36);
    if (att <= 0.05) return;
    const vol = att * 0.05 * S.vol * Math.min(1.7, 0.8 + 0.25 * (speed || 0));
    const env = (at, attack, len, level) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + attack + len);
      g.connect(nodes.master); return g;
    };
    for (let i = 0; i < S.grains; i++) {
      const at = t + (S.over || 0) * (i + Math.random() * 0.8) / S.grains, attack = S.attack || 0.004, src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = env(at, attack, S.len, vol * (0.55 + Math.random() * 0.45) / Math.sqrt(S.grains) * 1.2);
      src.buffer = noiseBufRef; flt.type = 'bandpass'; flt.frequency.value = S.f * (0.8 + Math.random() * 0.4); flt.Q.value = S.q;
      src.connect(flt).connect(g); src.onended = () => { try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch {} };
      src.start(at, Math.random() * 1.7); src.stop(at + attack + S.len + 0.01);
    }
    for (const T of [S.thump, S.ring]) if (T) {
      const o = ctx.createOscillator(), g = env(t, 0.004, T[1], vol * T[2]);
      o.frequency.setValueAtTime(T[0] * (0.94 + Math.random() * 0.12), t); if (T === S.thump) o.frequency.exponentialRampToValueAtTime(T[0] * 0.6, t + T[1]);
      o.connect(g); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch {} };
      o.start(t); o.stop(t + T[1] + 0.02);
    }
  }
  window.keloStepSound = wsfxStep;

  let noiseBufRef = null;

  window.keloSetWorldVolume = function keloSetWorldVolume(v) {
    const vol = Math.max(0, Math.min(1, Number(v) || 0));
    wsfxUserVol = vol;
    try { localStorage.setItem('kelo_world_vol', String(vol)); } catch {}
    if (wsfxNodes && wsfxNodes.master && wsfxNodes.ctx) {
      const speaking = typeof keloVoice !== 'undefined' && Boolean(keloVoice.speaking);
      wsfxNodes.master.gain.setTargetAtTime(vol * (speaking ? 0.35 : 1.0), wsfxNodes.ctx.currentTime, 0.04);
    }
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
