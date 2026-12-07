// Kelo-bot-1 — js/nextgen-ui.js
// Playable Next-Gen UI, Pier Arcade canvas mini-game, autonomous Kelo-1 routine,
// WebAudio guitar jam, STL & Postcard PNG export, Mic voice input, Gamepad polling, and Onboarding Tour.

(function initKeloNextGenUI() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const api = globalThis.keloNextGenApi;
  if (!api) return;

  const ng = api.loadNextGen(window.localStorage);
  let arcadeLoop = null;
  let lastAutoCheck = 0;

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function persist() { api.saveNextGen(ng, window.localStorage); }

  function playGuitarJam() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = typeof pastimeAudioCtx === 'function' ? pastimeAudioCtx() : new AC();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      const notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const t0 = ctx.currentTime + i * 0.16;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
        osc.connect(g).connect(ctx.destination);
        osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch {} };
        osc.start(t0);
        osc.stop(t0 + 0.38);
      });
    } catch {}
  }

  function downloadPostcardPng() {
    const vp = document.getElementById('dioramaViewport');
    const srcCanvas = vp ? vp.querySelector('canvas') : null;
    const c = document.createElement('canvas');
    c.width = 960; c.height = 540;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, c.width, c.height);
    try { if (srcCanvas && srcCanvas.width > 0) ctx.drawImage(srcCanvas, 18, 18, c.width - 36, c.height - 80); } catch {}
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, c.width - 14, c.height - 14);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Kelo-1 World · ${new Date().toISOString().slice(0, 10)}`, 28, c.height - 26);
    c.toBlob(blob => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `kelo-postcard-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  }

  function startPierArcade(canvasEl, scoreEl) {
    if (!canvasEl || arcadeLoop) return;
    const ctx = canvasEl.getContext('2d');
    let px = 110, obs = [{ x: 60, y: 0 }, { x: 160, y: -70 }], score = 0, alive = true;
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') px = Math.max(12, px - 18);
      if (e.key === 'ArrowRight' || e.key === 'd') px = Math.min(228, px + 18);
    };
    const onTap = (e) => {
      const r = canvasEl.getBoundingClientRect();
      px = Math.max(12, Math.min(228, ((e.clientX - r.left) / r.width) * 240));
    };
    window.addEventListener('keydown', onKey);
    canvasEl.addEventListener('pointerdown', onTap);

    arcadeLoop = setInterval(() => {
      if (!alive || !document.body.contains(canvasEl)) {
        clearInterval(arcadeLoop); arcadeLoop = null;
        window.removeEventListener('keydown', onKey);
        canvasEl.removeEventListener('pointerdown', onTap);
        return;
      }
      ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, 240, 120);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(px - 8, 98, 16, 12);
      ctx.fillStyle = '#f43f5e';
      for (const o of obs) {
        o.y += 4;
        if (o.y > 120) { o.y = -10; o.x = 15 + Math.random() * 210; score += 10; }
        ctx.fillRect(o.x - 8, o.y, 16, 10);
        if (Math.abs(o.x - px) < 14 && o.y > 88 && o.y < 110) { alive = false; }
      }
      if (scoreEl) scoreEl.textContent = alive ? `Score: ${score}` : `Game Over (${score})`;
      if (!alive) {
        const ltApi = globalThis.keloLongTermApi;
        if (ltApi) {
          const lt = ltApi.loadLongTerm(window.localStorage);
          if (score > (lt.arcadeBest || 0)) { lt.arcadeBest = score; ltApi.saveLongTerm(lt, window.localStorage); }
        }
        if (typeof showToast === 'function') showToast(`🕹️ Pier Arcade finished: ${score} pts!`);
      }
    }, 50);
  }

  function renderNextGenPanel() {
    const host = document.getElementById('nextGenHost');
    if (!host) return;
    const st = typeof state !== 'undefined' ? state : {};
    const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
    const hr = typeof worldNow === 'function' ? worldNow().hour : 12;
    const grid = api.updateSolarGrid(ng, hr, st.weather);

    host.innerHTML = `
      <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] space-y-1 mb-2">
        <div class="flex justify-between"><span>⚡ Solar Micro-Grid: <b>${grid.solarKw} kW</b></span><span>🔋 Battery: <b>${grid.batteryPct}%</b></span></div>
        <div class="flex justify-between"><span>🐟 Fish: ${ng.fishCaught.length} · 🔭 Stars: ${ng.constellations.length}</span><span>🍯 Honey: ${ng.honeyJars} · 🍎 Orchard: ${ng.orchardYield}</span></div>
        <div class="text-sky-300/90">🤖 Kelo Autonomous: ${esc(ng.lastAutoNote)}</div>
      </div>
      <div class="flex flex-wrap gap-1.5 mb-2">
        <button type="button" id="btnNgFish" class="ui-btn text-xs">🎣 Fish Dock</button>
        <button type="button" id="btnNgCook" class="ui-btn text-xs">🍳 Cook Meal</button>
        <button type="button" id="btnNgDetect" class="ui-btn text-xs">🧲 Metal Detect</button>
        <button type="button" id="btnNgHoney" class="ui-btn text-xs">🍯 Harvest Honey</button>
        <button type="button" id="btnNgOrchard" class="ui-btn text-xs">🍎 Pick Orchard</button>
        <button type="button" id="btnNgCavern" class="ui-btn text-xs">⛏️ Quarry Cavern</button>
        <button type="button" id="btnNgKayak" class="ui-btn text-xs">🛶 Kayak Islet</button>
        <button type="button" id="btnNgStars" class="ui-btn text-xs">🔭 Stargaze</button>
        <button type="button" id="btnNgDrone" class="ui-btn text-xs">🛸 Fly RC Drone</button>
        <button type="button" id="btnNgGuitar" class="ui-btn text-xs">🎸 Porch Jam</button>
        <button type="button" id="btnNgOwl" class="ui-btn text-xs">${ng.secondPet ? '🦉 Owl Adopted' : '🦉 Adopt Owl'}</button>
        <button type="button" id="btnNgStl" class="ui-btn text-xs">🧊 Export .STL</button>
        <button type="button" id="btnNgPostcard" class="ui-btn text-xs">🖼️ Postcard PNG</button>
        <button type="button" id="btnNgMic" class="ui-btn text-xs">🎙️ Voice Chat</button>
        <button type="button" id="btnNgLang" class="ui-btn text-xs">🌐 ${esc(api.LANG_PACKS[ng.lang]?.label || 'English')}</button>
        <button type="button" id="btnNgTour" class="ui-btn text-xs">🧭 60s Tour</button>
        <button type="button" id="btnNgWhatsNew" class="ui-btn text-xs">✨ What’s New</button>
      </div>
      <div class="p-2 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px]">
        <div class="flex items-center justify-between mb-1"><span>🕹️ Playable Pier Arcade (Tap or ←/→)</span><span id="ngArcadeScore" class="font-mono text-sky-300">Ready</span></div>
        <canvas id="ngArcadeCanvas" width="240" height="120" class="w-full max-w-[240px] rounded border border-slate-800 block mb-1"></canvas>
        <button type="button" id="btnNgArcadePlay" class="ui-btn text-xs">▶ Play Arcade</button>
      </div>`;

    document.getElementById('btnNgFish')?.addEventListener('click', () => {
      const f = api.castFishingLine(ng, st, season);
      persist();
      if (typeof showToast === 'function') showToast(`🎣 Caught ${f.name} (${f.kg} kg, +$${f.value})!`);
      renderNextGenPanel();
    });
    document.getElementById('btnNgCook')?.addEventListener('click', () => {
      const r = api.cookKitchenRecipe(ng, st);
      persist();
      if (typeof showToast === 'function') showToast(`🍳 Cooked ${r.name} (+${r.energy} Energy)!`);
      renderNextGenPanel();
    });
    document.getElementById('btnNgDetect')?.addEventListener('click', () => {
      const r = api.sweepMetalDetector(ng, st);
      persist();
      if (typeof showToast === 'function') showToast(`🧲 Found ${r.name} (+$${r.value})!`);
      renderNextGenPanel();
    });
    document.getElementById('btnNgHoney')?.addEventListener('click', () => {
      const j = api.harvestHoney(ng, st);
      persist();
      if (typeof showToast === 'function') showToast(`🍯 Harvested Honey Jar #${j} (+$22)!`);
      renderNextGenPanel();
    });
    document.getElementById('btnNgOrchard')?.addEventListener('click', () => {
      const y = api.tendOrchard(ng, st);
      persist();
      if (typeof showToast === 'function') showToast(`🍎 Harvested Orchard Fruit #${y} (+$26)!`);
      renderNextGenPanel();
    });
    document.getElementById('btnNgCavern')?.addEventListener('click', () => {
      const c = api.exploreQuarryCavern(ng, st);
      persist();
      if (typeof showToast === 'function') showToast(`⛏️ Mined Quarry Cavern (+$${c.bonus})!`);
      renderNextGenPanel();
    });
    document.getElementById('btnNgKayak')?.addEventListener('click', () => {
      const k = api.paddleKayak(ng);
      persist();
      if (typeof showToast === 'function') showToast(`🛶 Paddled to Okanagan Islet #${k}!`);
      renderNextGenPanel();
    });
    document.getElementById('btnNgStars')?.addEventListener('click', () => {
      const c = api.discoverConstellation(ng);
      persist();
      if (typeof showToast === 'function') showToast(c ? `🔭 Logged Constellation: ${c}!` : '🔭 All constellations mapped!');
      renderNextGenPanel();
    });
    document.getElementById('btnNgDrone')?.addEventListener('click', () => {
      ng.droneFlights += 1;
      persist();
      if (typeof showToast === 'function') showToast(`🛸 RC Drone Flight #${ng.droneFlights} launched!`);
      renderNextGenPanel();
    });
    document.getElementById('btnNgGuitar')?.addEventListener('click', () => {
      playGuitarJam();
      if (typeof showToast === 'function') showToast('🎸 Kelo-1 is playing an acoustic porch jam!');
    });
    document.getElementById('btnNgOwl')?.addEventListener('click', () => {
      ng.secondPet = 'Coastal Barn Owl';
      persist();
      if (typeof showToast === 'function') showToast('🦉 Adopted Coastal Barn Owl! Look on Kelo’s roof.');
      renderNextGenPanel();
    });
    document.getElementById('btnNgStl')?.addEventListener('click', () => {
      const stl = api.buildCraftStlText('Kelo_Creation');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([stl], { type: 'model/stl' }));
      a.download = 'kelo-creation.stl';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    document.getElementById('btnNgPostcard')?.addEventListener('click', downloadPostcardPng);
    document.getElementById('btnNgMic')?.addEventListener('click', () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { if (typeof showToast === 'function') showToast('🎙️ Speech recognition unavailable in this browser.'); return; }
      const rec = new SR();
      rec.lang = (api.LANG_PACKS[ng.lang] || api.LANG_PACKS.en).code;
      rec.onresult = (ev) => {
        const txt = ev.results?.[0]?.[0]?.transcript;
        const inp = document.getElementById('chatInput');
        if (inp && txt) { inp.value = txt; inp.focus(); }
      };
      rec.start();
      if (typeof showToast === 'function') showToast('🎙️ Listening...');
    });
    document.getElementById('btnNgLang')?.addEventListener('click', () => {
      const keys = Object.keys(api.LANG_PACKS);
      ng.lang = keys[(keys.indexOf(ng.lang) + 1) % keys.length];
      persist();
      if (typeof showToast === 'function') showToast(`🌐 Language: ${api.LANG_PACKS[ng.lang].label}`);
      renderNextGenPanel();
    });
    document.getElementById('btnNgTour')?.addEventListener('click', () => {
      ng.tourDone = true;
      persist();
      if (typeof showToast === 'function') showToast(`🧭 ${(api.LANG_PACKS[ng.lang] || api.LANG_PACKS.en).tourDone}`);
    });
    document.getElementById('btnNgWhatsNew')?.addEventListener('click', () => {
      ng.seenChangelog = '1.1.4';
      persist();
      if (typeof showToast === 'function') showToast(`✨ v1.1.4: ${api.CHANGELOG_V114[0]}`);
    });
    document.getElementById('btnNgArcadePlay')?.addEventListener('click', () => {
      startPierArcade(document.getElementById('ngArcadeCanvas'), document.getElementById('ngArcadeScore'));
    });
  }

  function bindUI() {
    document.getElementById('btnOpenSettings')?.addEventListener('click', renderNextGenPanel);
    renderNextGenPanel();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI);
  else bindUI();

  if (typeof keloEveryFrame === 'function') {
    keloEveryFrame((now) => {
      // Autonomous Kelo-1 Next-Gen activities every ~45 seconds when awake & idle
      if (now - lastAutoCheck > 45000) {
        lastAutoCheck = now;
        if (typeof state !== 'undefined' && state && !state.isSleeping && !state.isBusy) {
          const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
          const inLA = typeof laTrip !== 'undefined' && Boolean(laTrip.inLA);
          const note = api.runAutonomousNextGenStep(ng, state, season, inLA);
          persist();
          if (!state.speechBubble) state.speechBubble = note;
        }
      }
      // Gamepad support (#43) in Explore mode
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const gp = pads && pads[0];
        if (gp && typeof camera !== 'undefined' && camera && typeof exploreMode !== 'undefined' && exploreMode === 'explore') {
          const ax = Math.abs(gp.axes[0] || 0) > 0.2 ? gp.axes[0] : 0;
          const ay = Math.abs(gp.axes[1] || 0) > 0.2 ? gp.axes[1] : 0;
          if (ax || ay) {
            camera.position.x += ax * 0.35;
            camera.position.z += ay * 0.35;
          }
        }
      } catch {}
    });
  }

  // 5-second startup FPS probe (#7)
  let fpsFrames = 0, fpsStart = 0;
  function probeFps(ts) {
    if (!fpsStart) fpsStart = ts;
    fpsFrames += 1;
    if (ts - fpsStart >= 5000) {
      const avgFps = (fpsFrames * 1000) / Math.max(1, ts - fpsStart);
      if (avgFps < 22 && typeof setGraphicsLevel === 'function' && typeof graphicsLevel === 'string' && graphicsLevel === 'high') {
        setGraphicsLevel('balanced', false);
      }
      return;
    }
    requestAnimationFrame(probeFps);
  }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(probeFps);
})();
