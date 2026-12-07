// Kelo-bot-1 — js/nextgen-ui.js
// Autonomous Kelo-1 activity status, user-playable Pier Arcade mini-game,
// STL & Postcard PNG export, Mic voice input, Gamepad polling, 5s FPS probe & Tour.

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
    const hr = typeof worldNow === 'function' ? worldNow().hour : 12;
    const grid = api.updateSolarGrid(ng, hr, st.weather);

    host.innerHTML = `
      <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] space-y-1 mb-2">
        <div class="flex justify-between"><span>⚡ Solar Micro-Grid: <b>${grid.solarKw} kW</b></span><span>🔋 Battery: <b>${grid.batteryPct}%</b></span></div>
        <div class="flex justify-between"><span>🐟 Fish: ${ng.fishCaught.length} · 🔭 Stars: ${ng.constellations.length}</span><span>🍯 Honey: ${ng.honeyJars} · 🍎 Orchard: ${ng.orchardYield}</span></div>
        <div class="flex justify-between"><span>🛸 Drones: ${ng.droneFlights} · ⛏️ Cavern: ${ng.cavernFinds}</span><span>${ng.secondPet ? `🦉 ${esc(ng.secondPet)}` : '🛶 Islets: ' + ng.isletsVisited}</span></div>
        <div class="text-sky-300/90">🤖 Kelo-1: ${esc(ng.lastAutoNote)}</div>
      </div>
      <div class="flex flex-wrap gap-1.5 mb-2">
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
    document.getElementById('btnToggleMenu')?.addEventListener('click', renderNextGenPanel);
    document.addEventListener('kelo-menu-shown', (e) => {
      if (e.detail && e.detail.tab === 'life') renderNextGenPanel();
    });
    renderNextGenPanel();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI);
  else bindUI();

  if (typeof keloEveryFrame === 'function') {
    keloEveryFrame((now) => {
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
