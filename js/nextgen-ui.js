// Kelo-bot-1 — js/nextgen-ui.js
// What Kelo-1 is wishing for between activities, the user-playable Pier Arcade mini-game,
// STL export of his latest creation, Postcard PNG export, Mic voice input and Gamepad polling.

(function initKeloNextGenUI() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const api = globalThis.keloNextGenApi;
  if (!api) return;

  const ng = api.liveNextGen(window.localStorage);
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

  // His most recent workshop creation (state.inventedCreations[0]) as an STL: the same model the world
  // shows (buildCreationGroup, js/scene.js), every mesh's triangles in world units, then disposed.
  function downloadLatestCreationStl() {
    const st = typeof state !== 'undefined' ? state : null;
    const creation = st && Array.isArray(st.inventedCreations) ? st.inventedCreations[0] : null;
    if (!creation || typeof buildCreationGroup !== 'function' || typeof THREE === 'undefined') {
      if (typeof showToast === 'function') showToast('🧊 Kelo-1 has not finished a creation yet, so there is nothing to export.');
      return;
    }
    const group = buildCreationGroup(creation);
    group.updateMatrixWorld(true);
    const coords = [];
    const v = new THREE.Vector3();
    group.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position, idx = o.geometry.index;
      const count = idx ? idx.count : pos.count;
      for (let i = 0; i + 2 < count; i += 3) {
        for (let k = 0; k < 3; k++) {
          v.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(o.matrixWorld);
          coords.push(v.x, v.y, v.z);
        }
      }
    });
    group.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
    });
    const title = String(creation.title || 'Kelo_Creation');
    const stl = api.buildStlFromTriangles(title, coords);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([stl], { type: 'model/stl' }));
    a.download = `${title.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'kelo-creation'}.stl`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    if (typeof showToast === 'function') showToast(`🧊 Exported "${title}" as STL (${(stl.match(/facet normal/g) || []).length} triangles, mm)`); // (degenerate ones are left out)
  }

  let arcadeGameId = 'shooter';
  let arcadePaused = false;
  let arcadeRaf = null;
  let arcadeCleanup = null;

  function arcadeSfx(type) {
    try {
      if (typeof state !== 'undefined' && state && state.soundMuted) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!window._keloArcadeAudio) window._keloArcadeAudio = new AC();
      const ctx = window._keloArcadeAudio;
      if (document.hidden) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g); g.connect(typeof keloAudioOut === 'function' ? keloAudioOut(ctx) : ctx.destination);
      const t = ctx.currentTime;
      if (type === 'shoot') {
        o.type = 'square'; o.frequency.setValueAtTime(760, t); o.frequency.exponentialRampToValueAtTime(240, t + 0.08);
        g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        o.start(t); o.stop(t + 0.08);
      } else if (type === 'hit') {
        o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.14);
        g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        o.start(t); o.stop(t + 0.14);
      } else if (type === 'coin') {
        o.type = 'triangle'; o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1320, t + 0.06);
        g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        o.start(t); o.stop(t + 0.15);
      } else if (type === 'over') {
        o.type = 'sawtooth'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(75, t + 0.4);
        g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        o.start(t); o.stop(t + 0.4);
      }
    } catch {}
  }

  function stopPierArcade() {
    if (arcadeRaf) { cancelAnimationFrame(arcadeRaf); arcadeRaf = null; }
    if (arcadeLoop) { clearInterval(arcadeLoop); arcadeLoop = null; }
    if (arcadeCleanup) { try { arcadeCleanup(); } catch {} arcadeCleanup = null; }
    arcadePaused = false;
  }

  function startPierArcade(canvasEl, scoreEl, gameId) {
    if (!canvasEl) return;
    stopPierArcade();
    canvasEl.focus({ preventScroll: true });
    if (gameId) arcadeGameId = gameId;
    const W = 360, H = 220;
    canvasEl.width = W; canvasEl.height = H;
    const ctx = canvasEl.getContext('2d');
    const ltApi = globalThis.keloLongTermApi;
    let best = ltApi ? (ltApi.liveLongTerm(window.localStorage).arcadeBest || 0) : 0;

    let score = 0, lives = 3, level = 1, alive = true, lastT = 0;
    const keys = { left: false, right: false, up: false, down: false, fire: false };
    const particles = [], popups = [];
    const stars = Array.from({ length: 36 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random() * 1.5, v: 20 + Math.random() * 50 }));

    function boom(x, y, color, n = 10) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 35 + Math.random() * 110;
        particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, color });
      }
    }
    function addScore(pts, x, y, color = '#fde047') {
      score += pts;
      if (x !== undefined) popups.push({ x, y, text: `+${pts}`, life: 0.65, color });
    }
    function finishGame() {
      alive = false;
      // The game is over: let go of the window key/pointer listeners now (they used to stay attached
      // until the next game, swallowing Space and the arrows in the Talk box)
      if (arcadeCleanup) { try { arcadeCleanup(); } catch {} arcadeCleanup = null; }
      arcadeSfx('over');
      let isNewBest = false;
      if (ltApi) {
        const lt = ltApi.liveLongTerm(window.localStorage);
        if (score > (lt.arcadeBest || 0)) { lt.arcadeBest = score; best = score; isNewBest = true; ltApi.saveLongTerm(lt, window.localStorage); }
      }
      if (typeof showToast === 'function') showToast(isNewBest ? `🏆 New Arcade Record: ${score} pts!` : `🕹️ Game Over: ${score} pts`);
    }

    // --- Game-specific state ---
    // 1) STAR KELONA (Space Shooter)
    let sx = W / 2, sy = H - 26, fireCd = 0, rapidT = 0, shieldT = 0;
    const bullets = [], enemies = [], eBullets = [], powerups = [];
    let spawnT = 0;
    // 2) NEON BREAKOUT
    let padX = W / 2, padW = 68, wideT = 0;
    let balls = [{ x: W / 2, y: H - 30, vx: 135, vy: -155, stuck: true }];
    let bricks = [];
    function initBricks() {
      bricks = [];
      const cols = 8, rows = 4, bw = 38, bh = 12, gap = 4, ox = (W - (cols * (bw + gap) - gap)) / 2;
      const pal = ['#f43f5e', '#f97316', '#facc15', '#22d3ee'];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        bricks.push({ x: ox + c * (bw + gap), y: 28 + r * (bh + gap), w: bw, h: bh, hp: r === 0 && level > 1 ? 2 : 1, color: pal[r % pal.length] });
      }
    }
    if (arcadeGameId === 'breakout') initBricks();
    // 3) PIER RUNNER (Dodge & Coins)
    let rx = W / 2, obs = [], coins = [], rSpawn = 0;

    // --- Input wiring ---
    // Keys typed into a text field (the Talk box is a TEXTAREA) or while the Life pane is hidden are not
    // the arcade's
    const drawer = document.getElementById('sideMenu');
    const pane = document.getElementById('tab-life');
    const section = canvasEl.closest('details');
    const hidden = () => document.hidden || drawer?.getAttribute('aria-hidden') === 'true' ||
      pane?.classList.contains('hidden') || (section && !section.open);
    const typingOrHidden = (e) => {
      const el = e.target && e.target.nodeType === 1 ? e.target : document.activeElement;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return true;
      return !document.body.contains(canvasEl) || canvasEl.offsetParent === null;
    };
    const onKeyDown = (e) => {
      if (e.defaultPrevented || hidden() || typingOrHidden(e)) return;
      if (e.key === ' ' && e.target?.closest?.('button, summary')) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = true;
      if (e.key === ' ') keys.fire = true;
      if (e.key === 'p' || e.key === 'P') arcadePaused = !arcadePaused;
    };
    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
      if (e.key === ' ') keys.fire = false;
    };
    let dragging = false;
    const movePtr = (e) => {
      const r = canvasEl.getBoundingClientRect();
      const px = Math.max(18, Math.min(W - 18, ((e.clientX - r.left) / r.width) * W));
      sx = px; padX = px; rx = px;
    };
    const onPtrDown = (e) => { dragging = true; movePtr(e); if (arcadeGameId === 'breakout') balls.forEach(b => { b.stuck = false; }); keys.fire = true; };
    const onPtrMove = (e) => { if (dragging) movePtr(e); };
    const onPtrUp = () => { dragging = false; keys.fire = false; };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvasEl.addEventListener('pointerdown', onPtrDown);
    window.addEventListener('pointermove', onPtrMove);
    window.addEventListener('pointerup', onPtrUp);
    window.addEventListener('pointercancel', onPtrUp);

    // On-screen arcade control buttons
    const bindHold = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return () => {};
      const press = e => {
        if (hidden() || (e.type === 'pointerdown' && e.button !== 0)) return;
        e.preventDefault();
        keys[key] = true;
        if (key === 'fire' && arcadeGameId === 'breakout') balls.forEach(b => { b.stuck = false; });
      };
      const release = () => { keys[key] = false; };
      const activation = e => e.key === ' ' || e.key === 'Enter';
      const events = {
        keydown: e => { if (activation(e)) press(e); },
        keyup: e => { if (activation(e)) release(); },
        blur: release, pointerdown: press, pointerup: release, pointerleave: release,
        pointercancel: release, lostpointercapture: release
      };
      for (const [type, fn] of Object.entries(events)) el.addEventListener(type, fn);
      return () => {
        for (const [type, fn] of Object.entries(events)) el.removeEventListener(type, fn);
      };
    };
    const unholds = [bindHold('btnArcLeft', 'left'), bindHold('btnArcRight', 'right'), bindHold('btnArcFire', 'fire')];

    // Suspend this round without losing the canvas, score or manual pause.
    function releaseInputs() {
      dragging = false;
      for (const key of Object.keys(keys)) keys[key] = false;
    }
    window.addEventListener('blur', releaseInputs);
    function syncVisibility() {
      if (hidden()) {
        if (arcadeRaf !== null) cancelAnimationFrame(arcadeRaf);
        arcadeRaf = null;
        lastT = 0;
        releaseInputs();
      } else if (alive && arcadeRaf === null) {
        arcadeRaf = requestAnimationFrame(step);
      }
    }
    const visibility = new MutationObserver(syncVisibility);
    if (drawer) visibility.observe(drawer, { attributeFilter: ['aria-hidden'] });
    if (pane) visibility.observe(pane, { attributeFilter: ['class'] });
    if (section) visibility.observe(section, { attributeFilter: ['open'] });
    document.addEventListener('visibilitychange', syncVisibility);
    arcadeCleanup = () => {
      visibility.disconnect();
      window.removeEventListener('blur', releaseInputs);
      document.removeEventListener('visibilitychange', syncVisibility);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvasEl.removeEventListener('pointerdown', onPtrDown);
      window.removeEventListener('pointermove', onPtrMove);
      window.removeEventListener('pointerup', onPtrUp);
      window.removeEventListener('pointercancel', onPtrUp);
      unholds.forEach(fn => fn());
    };

    function step(now) {
      if (!document.body.contains(canvasEl)) { stopPierArcade(); return; }
      const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
      lastT = now;

      if (!arcadePaused && alive) {
        for (const st of stars) { st.y += st.v * dt; if (st.y > H) { st.y = 0; st.x = Math.random() * W; } }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
          const p = popups[i]; p.y -= 28 * dt; p.life -= dt;
          if (p.life <= 0) popups.splice(i, 1);
        }

        if (arcadeGameId === 'shooter') {
          if (keys.left) sx = Math.max(18, sx - 210 * dt);
          if (keys.right) sx = Math.min(W - 18, sx + 210 * dt);
          if (keys.up) sy = Math.max(40, sy - 160 * dt);
          if (keys.down) sy = Math.min(H - 18, sy + 160 * dt);
          if (rapidT > 0) rapidT -= dt;
          if (shieldT > 0) shieldT -= dt;
          fireCd -= dt;
          if ((keys.fire || keys.up) && fireCd <= 0) {
            bullets.push({ x: sx - 5, y: sy - 12, vy: -340 }, { x: sx + 5, y: sy - 12, vy: -340 });
            fireCd = rapidT > 0 ? 0.1 : 0.22;
            arcadeSfx('shoot');
          }
          spawnT -= dt;
          if (spawnT <= 0) {
            const boss = Math.random() < 0.14 + level * 0.02;
            enemies.push({ x: 24 + Math.random() * (W - 48), y: -16, vy: (boss ? 42 : 68) + level * 9, vx: (Math.random() - 0.5) * 60, hp: boss ? 3 : 1, r: boss ? 14 : 10, boss });
            spawnT = Math.max(0.32, 1.05 - level * 0.08);
          }
          for (let i = bullets.length - 1; i >= 0; i--) {
            bullets[i].y += bullets[i].vy * dt;
            if (bullets[i].y < -10) bullets.splice(i, 1);
          }
          for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            e.x += e.vx * dt; e.y += e.vy * dt;
            if (e.x < 16 || e.x > W - 16) e.vx *= -1;
            if (e.boss && Math.random() < dt * 0.9) eBullets.push({ x: e.x, y: e.y + 10, vy: 165 });
            let killed = false;
            for (let j = bullets.length - 1; j >= 0; j--) {
              if (Math.hypot(bullets[j].x - e.x, bullets[j].y - e.y) < e.r + 4) {
                bullets.splice(j, 1);
                e.hp--;
                if (e.hp <= 0) {
                  killed = true;
                  const pts = e.boss ? 50 : 15;
                  addScore(pts, e.x, e.y);
                  boom(e.x, e.y, e.boss ? '#facc15' : '#f43f5e', e.boss ? 16 : 9);
                  arcadeSfx('hit');
                  if (Math.random() < 0.15) powerups.push({ x: e.x, y: e.y, kind: Math.random() < 0.5 ? 'rapid' : 'shield' });
                  level = 1 + Math.floor(score / 200);
                  break;
                }
              }
            }
            if (killed) { enemies.splice(i, 1); continue; }
            if (Math.hypot(e.x - sx, e.y - sy) < e.r + 11) {
              enemies.splice(i, 1);
              if (shieldT <= 0) { lives--; boom(sx, sy, '#38bdf8', 14); arcadeSfx('hit'); if (lives <= 0) finishGame(); }
            } else if (e.y > H + 20) enemies.splice(i, 1);
          }
          for (let i = eBullets.length - 1; i >= 0; i--) {
            eBullets[i].y += eBullets[i].vy * dt;
            if (Math.hypot(eBullets[i].x - sx, eBullets[i].y - sy) < 12) {
              eBullets.splice(i, 1);
              if (shieldT <= 0) { lives--; boom(sx, sy, '#38bdf8', 12); arcadeSfx('hit'); if (lives <= 0) finishGame(); }
            } else if (eBullets[i].y > H + 10) eBullets.splice(i, 1);
          }
          for (let i = powerups.length - 1; i >= 0; i--) {
            const p = powerups[i]; p.y += 75 * dt;
            if (Math.hypot(p.x - sx, p.y - sy) < 16) {
              if (p.kind === 'rapid') rapidT = 7; else shieldT = 7;
              addScore(25, p.x, p.y, '#34d399'); arcadeSfx('coin');
              powerups.splice(i, 1);
            } else if (p.y > H + 10) powerups.splice(i, 1);
          }
        } else if (arcadeGameId === 'breakout') {
          if (wideT > 0) wideT -= dt;
          const curPadW = wideT > 0 ? 96 : padW;
          if (keys.left) padX = Math.max(curPadW / 2 + 4, padX - 240 * dt);
          if (keys.right) padX = Math.min(W - curPadW / 2 - 4, padX + 240 * dt);
          if (keys.fire) balls.forEach(b => { b.stuck = false; });
          for (let bi = balls.length - 1; bi >= 0; bi--) {
            const b = balls[bi];
            if (b.stuck) { b.x = padX; b.y = H - 24; continue; }
            b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.x < 6) { b.x = 6; b.vx = Math.abs(b.vx); }
            if (b.x > W - 6) { b.x = W - 6; b.vx = -Math.abs(b.vx); }
            if (b.y < 22) { b.y = 22; b.vy = Math.abs(b.vy); }
            if (b.vy > 0 && b.y >= H - 22 && b.y <= H - 10 && Math.abs(b.x - padX) <= curPadW / 2 + 5) {
              const hit = (b.x - padX) / (curPadW / 2);
              b.vx = hit * 210; b.vy = -Math.abs(b.vy);
              arcadeSfx('shoot');
            }
            for (let k = bricks.length - 1; k >= 0; k--) {
              const br = bricks[k];
              if (b.x > br.x - 4 && b.x < br.x + br.w + 4 && b.y > br.y - 4 && b.y < br.y + br.h + 4) {
                b.vy *= -1;
                br.hp--;
                if (br.hp <= 0) {
                  bricks.splice(k, 1);
                  addScore(20, br.x + br.w / 2, br.y + 6, br.color);
                  boom(br.x + br.w / 2, br.y + 6, br.color, 8);
                  arcadeSfx('coin');
                  if (Math.random() < 0.14) wideT = 8;
                } else arcadeSfx('hit');
                break;
              }
            }
            if (b.y > H + 10) balls.splice(bi, 1);
          }
          if (balls.length === 0) {
            lives--; arcadeSfx('hit');
            if (lives <= 0) finishGame();
            else balls.push({ x: padX, y: H - 24, vx: 145 + level * 15, vy: -165 - level * 15, stuck: true });
          }
          if (bricks.length === 0) {
            level++; addScore(100, W / 2, H / 2, '#38bdf8');
            initBricks(); balls = [{ x: padX, y: H - 24, vx: 150 + level * 18, vy: -175 - level * 18, stuck: true }];
          }
        } else if (arcadeGameId === 'runner') {
          if (keys.left) rx = Math.max(18, rx - 225 * dt);
          if (keys.right) rx = Math.min(W - 18, rx + 225 * dt);
          rSpawn -= dt;
          if (rSpawn <= 0) {
            if (Math.random() < 0.45) coins.push({ x: 24 + Math.random() * (W - 48), y: -12 });
            else obs.push({ x: 24 + Math.random() * (W - 48), y: -14, w: 22 + Math.random() * 14 });
            rSpawn = Math.max(0.24, 0.72 - level * 0.05);
          }
          const spd = 120 + level * 22;
          for (let i = coins.length - 1; i >= 0; i--) {
            const c = coins[i]; c.y += spd * dt;
            if (Math.hypot(c.x - rx, c.y - (H - 26)) < 18) {
              addScore(25, c.x, c.y, '#facc15'); arcadeSfx('coin');
              level = 1 + Math.floor(score / 150);
              coins.splice(i, 1);
            } else if (c.y > H + 15) coins.splice(i, 1);
          }
          for (let i = obs.length - 1; i >= 0; i--) {
            const o = obs[i]; o.y += spd * dt;
            if (Math.abs(o.x - rx) < o.w / 2 + 8 && Math.abs(o.y - (H - 26)) < 14) {
              obs.splice(i, 1); lives--; boom(rx, H - 26, '#f43f5e', 12); arcadeSfx('hit');
              if (lives <= 0) finishGame();
            } else if (o.y > H + 20) { obs.splice(i, 1); addScore(5); level = 1 + Math.floor(score / 150); }
          }
        }
      }

      // --- Render ---
      ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      for (const st of stars) ctx.fillRect(st.x, st.y, st.s, st.s);

      if (arcadeGameId === 'shooter') {
        for (const b of bullets) { ctx.fillStyle = '#38bdf8'; ctx.fillRect(b.x - 1.5, b.y - 6, 3, 10); }
        for (const b of eBullets) { ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2); ctx.fill(); }
        for (const p of powerups) {
          ctx.fillStyle = p.kind === 'rapid' ? '#facc15' : '#34d399';
          ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#090d16'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
          ctx.fillText(p.kind === 'rapid' ? '⚡' : 'S', p.x, p.y + 3);
        }
        for (const e of enemies) {
          ctx.fillStyle = e.boss ? '#f59e0b' : '#f43f5e';
          ctx.beginPath(); ctx.moveTo(e.x, e.y + e.r); ctx.lineTo(e.x - e.r, e.y - e.r * 0.6); ctx.lineTo(e.x + e.r, e.y - e.r * 0.6); ctx.closePath(); ctx.fill();
        }
        // Kelo starfighter
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.moveTo(sx, sy - 13); ctx.lineTo(sx - 12, sy + 9); ctx.lineTo(sx, sy + 4); ctx.lineTo(sx + 12, sy + 9); ctx.closePath(); ctx.fill();
        if (shieldT > 0) { ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, 16, 0, Math.PI * 2); ctx.stroke(); }
      } else if (arcadeGameId === 'breakout') {
        const curPadW = wideT > 0 ? 96 : padW;
        for (const br of bricks) {
          ctx.fillStyle = br.color; ctx.fillRect(br.x, br.y, br.w, br.h);
          if (br.hp > 1) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.strokeRect(br.x + 1, br.y + 1, br.w - 2, br.h - 2); }
        }
        ctx.fillStyle = wideT > 0 ? '#34d399' : '#38bdf8';
        ctx.fillRect(padX - curPadW / 2, H - 18, curPadW, 8);
        for (const b of balls) { ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2); ctx.fill(); }
        if (balls[0]?.stuck && alive) { ctx.fillStyle = '#94a3b8'; ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillText('PRESS SPACE OR TAP TO LAUNCH', W / 2, H / 2 + 24); }
      } else if (arcadeGameId === 'runner') {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)'; ctx.lineWidth = 2;
        [W * 0.33, W * 0.66].forEach(lx => { ctx.beginPath(); ctx.moveTo(lx, 20); ctx.lineTo(lx, H); ctx.stroke(); });
        for (const c of coins) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(c.x, c.y, 7, 0, Math.PI * 2); ctx.fill(); }
        for (const o of obs) { ctx.fillStyle = '#f43f5e'; ctx.fillRect(o.x - o.w / 2, o.y - 7, o.w, 14); }
        ctx.fillStyle = '#22d3ee'; ctx.fillRect(rx - 10, H - 36, 20, 20);
      }

      for (const p of particles) { ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, p.life * 2); ctx.fillRect(p.x - 2, p.y - 2, 4, 4); }
      ctx.globalAlpha = 1;
      for (const p of popups) { ctx.fillStyle = p.color; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillText(p.text, p.x, p.y); }

      // Top HUD bar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'; ctx.fillRect(0, 0, W, 20);
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'left';
      ctx.fillText(`SCORE ${score}  LV ${level}`, 8, 13);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fb7185';
      ctx.fillText(`${'♥'.repeat(Math.max(0, lives))}  HI ${Math.max(best, score)}`, W - 8, 13);

      // CRT scanlines
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let y = 20; y < H; y += 3) ctx.fillRect(0, y, W, 1);

      if (arcadePaused && alive) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.65)'; ctx.fillRect(0, 20, W, H - 20);
        ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center';
        ctx.fillText('PAUSED', W / 2, H / 2);
      } else if (!alive) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)'; ctx.fillRect(0, 20, W, H - 20);
        ctx.fillStyle = '#f43f5e'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', W / 2, H / 2 - 8);
        ctx.fillStyle = '#f8fafc'; ctx.font = '12px monospace';
        ctx.fillText(`FINAL SCORE: ${score}`, W / 2, H / 2 + 12);
      }

      if (scoreEl) scoreEl.textContent = alive ? `${score} pts · Lv ${level}` : `Game Over (${score})`;
      if (alive) arcadeRaf = requestAnimationFrame(step);
    }

    syncVisibility();
  }

  function renderNextGenPanel() {
    const host = document.getElementById('nextGenHost');
    if (!host) return;
    const st = typeof state !== 'undefined' ? state : {};
    const hr = typeof worldNow === 'function' ? worldNow().hour : 12;
    const grid = api.updateSolarGrid(ng, hr, typeof isRaining === 'function' && isRaining() ? 'rain' : 'clear');
    const ltApi = globalThis.keloLongTermApi;
    const hi = ltApi ? (ltApi.loadLongTerm(window.localStorage).arcadeBest || 0) : 0;
    // What he really did (js/pastimes.js keeps these)
    const life = st.life || {};
    const fishCaught = Math.max(Number(life.fishCaught) || 0, Array.isArray(st.fishLog) ? st.fishLog.length : 0);
    const mealsCooked = Math.max(Number(life.mealsCooked) || 0, Array.isArray(st.mealsCooked) ? st.mealsCooked.length : 0);
    const starsKnown = st.unlockedFeatures && st.unlockedFeatures.stars && Array.isArray(st.unlockedFeatures.stars.known) ? st.unlockedFeatures.stars.known.length : 0;

    const stats = `
      <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] space-y-1 mb-2">
        <div class="flex justify-between"><span>⚡ Workshop roof solar array: <b>${grid.solarKw} kW</b></span><span>${grid.panels} panels · ${grid.peakKw} kW peak</span></div>
        <div class="flex justify-between"><span>🐟 Fish caught: ${fishCaught} · ✨ Constellations: ${starsKnown}</span><span>🍳 Meals cooked: ${mealsCooked}${ng.secondPet ? ` · 🦉 ${esc(ng.secondPet)}` : ''}</span></div>
        <div class="text-sky-300/90">💭 Kelo-1 is thinking: ${esc(ng.lastAutoNote)}</div>
      </div>`;
    // Refresh the live figures without replacing the player's controls or game.
    const existing = host.querySelector('[data-life-stats]');
    if (existing) {
      existing.innerHTML = stats;
      return;
    }
    host.innerHTML = `
      <div data-life-stats>${stats}</div>
      <div class="flex flex-wrap gap-1.5 mb-2">
        <button type="button" id="btnNgStl" class="ui-btn text-xs" title="Download Kelo-1’s most recent creation as a 3D-printable STL (millimetres)">🧊 Export .STL</button>
        <button type="button" id="btnNgPostcard" class="ui-btn text-xs">🖼️ Postcard PNG</button>
        <button type="button" id="btnNgMic" class="ui-btn text-xs">🎙️ Voice Chat</button>
        <button type="button" id="btnNgLang" class="ui-btn text-xs" title="The language Voice Chat listens for">🎙️ Voice: ${esc(api.LANG_PACKS[ng.lang]?.label || 'English')}</button>
        <button type="button" id="btnNgWhatsNew" class="ui-btn text-xs">✨ What’s New</button>
      </div>
      <div class="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-semibold text-slate-200">🕹️ Pier Arcade Cabinet</span>
          <span id="ngArcadeScore" class="font-mono text-sky-300">Best: ${hi} pts</span>
        </div>
        <div class="flex flex-wrap gap-1">
          <button type="button" data-arc-game="shooter" aria-pressed="${arcadeGameId === 'shooter'}" class="ui-chip text-[11px]">🚀 Star Kelona</button>
          <button type="button" data-arc-game="breakout" aria-pressed="${arcadeGameId === 'breakout'}" class="ui-chip text-[11px]">🧱 Breakout</button>
          <button type="button" data-arc-game="runner" aria-pressed="${arcadeGameId === 'runner'}" class="ui-chip text-[11px]">🏎️ Pier Runner</button>
        </div>
        <canvas id="ngArcadeCanvas" tabindex="-1" aria-label="Pier Arcade game" width="360" height="220" class="w-full rounded border border-slate-800 block bg-[#070b14] touch-none"></canvas>
        <div class="arcade-controls flex items-center justify-between gap-1.5">
          <div class="flex gap-1">
            <button type="button" aria-label="Move left" id="btnArcLeft" class="ui-btn ui-btn-sm">◀</button>
            <button type="button" aria-label="Move right" id="btnArcRight" class="ui-btn ui-btn-sm">▶</button>
            <button type="button" id="btnArcFire" class="ui-btn ui-btn-sm">🔥 Fire</button>
          </div>
          <div class="flex gap-1">
            <button type="button" aria-label="Pause or resume" id="btnNgArcadePause" class="ui-btn ui-btn-sm">⏸</button>
            <button type="button" id="btnNgArcadePlay" class="ui-btn ui-btn-sm ui-btn-primary">▶ Play</button>
          </div>
        </div>
      </div>`;

    document.getElementById('btnNgStl')?.addEventListener('click', downloadLatestCreationStl);
    document.getElementById('btnNgPostcard')?.addEventListener('click', downloadPostcardPng);
    document.getElementById('btnNgMic')?.addEventListener('click', e => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const notify = text => { if (typeof showToast === 'function') showToast(text); };
      if (!SR) return notify('Speech recognition is unavailable in this browser.');
      const mic = e.currentTarget;
      let active = true;
      let rec;
      const finish = () => {
        if (!active) return;
        active = false;
        mic.disabled = false;
        document.removeEventListener('kelo-menu-closed', cancel);
        document.removeEventListener('kelo-menu-shown', tabChanged);
        document.removeEventListener('visibilitychange', visibilityChanged);
        window.removeEventListener('pagehide', cancel);
      };
      const cancel = () => {
        finish();
        try { rec?.abort(); } catch { /* recognition may already have ended */ }
      };
      const tabChanged = event => { if (event.detail?.tab !== 'life') cancel(); };
      const visibilityChanged = () => { if (document.hidden) cancel(); };
      const failed = () => { if (!active) return; finish(); notify('Could not record speech. Check microphone access or type in Talk.'); };
      mic.disabled = true;
      try {
        rec = new SR();
        document.addEventListener('kelo-menu-closed', cancel);
        document.addEventListener('kelo-menu-shown', tabChanged);
        document.addEventListener('visibilitychange', visibilityChanged);
        window.addEventListener('pagehide', cancel);
        rec.lang = (api.LANG_PACKS[ng.lang] || api.LANG_PACKS.en).code;
        rec.onend = finish;
        rec.onerror = failed;
        rec.onresult = ev => {
          if (!active) return;
          finish();
          const text = ev.results?.[0]?.[0]?.transcript?.trim();
          const input = document.getElementById('chatInput');
          if (!input || !text) return;
          const words = input.value + (input.value && !/\s$/.test(input.value) ? ' ' : '') + text;
          if (input.maxLength > 0 && words.length > input.maxLength) {
            return notify('That recording would exceed the message limit. Your draft is unchanged.');
          }
          input.value = words;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          if (typeof window.openKeloMenu === 'function') window.openKeloMenu('talk');
          else document.querySelector('[data-tab="talk"]')?.click();
          input.focus();
        };
        notify('Listening…');
        rec.start();
      } catch { failed(); }
    });
    document.getElementById('btnNgLang')?.addEventListener('click', () => {
      const keys = Object.keys(api.LANG_PACKS);
      ng.lang = keys[(keys.indexOf(ng.lang) + 1) % keys.length];
      persist();
      if (typeof showToast === 'function') showToast(`🎙️ Voice Chat now listens for ${api.LANG_PACKS[ng.lang].label}`);
      document.getElementById('btnNgLang').textContent = '🎙️ Voice: ' + api.LANG_PACKS[ng.lang].label;
    });
    document.getElementById('btnNgWhatsNew')?.addEventListener('click', () => {
      ng.seenChangelog = '1.1.4';
      persist();
      if (typeof showToast === 'function') showToast(`✨ v1.1.4: ${api.CHANGELOG_V114[0]}`);
    });
    host.querySelectorAll('[data-arc-game]').forEach(btn => {
      btn.addEventListener('click', () => {
        arcadeGameId = btn.getAttribute('data-arc-game') || 'shooter';
        host.querySelectorAll('[data-arc-game]').forEach(choice => {
          choice.setAttribute('aria-pressed', String(choice === btn));
        });
        startPierArcade(document.getElementById('ngArcadeCanvas'), document.getElementById('ngArcadeScore'), arcadeGameId);
      });
    });
    document.getElementById('btnNgArcadePause')?.addEventListener('click', () => { arcadePaused = !arcadePaused; });
    document.getElementById('btnNgArcadePlay')?.addEventListener('click', () => {
      startPierArcade(document.getElementById('ngArcadeCanvas'), document.getElementById('ngArcadeScore'), arcadeGameId);
    });
  }

  function bindUI() {
    document.addEventListener('kelo-menu-shown', (e) => {
      if (e.detail && e.detail.tab === 'life') renderNextGenPanel();
    });
    renderNextGenPanel();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI);
  else bindUI();

  // A gamepad's left stick moves the view exactly like the on-screen joystick (js/explore.js
  // exploreCam.stick): same speed, same limits, and in Follow it takes over the same way. A finger on
  // the joystick wins, and nothing moves behind an open menu or while typing.
  // Windows also reports wheels, pedals, virtual and worn-out sticks as gamepads, and those rest anywhere: such a one
  // pushed the view to the edge of the map and threw it out of Follow all the time. So only a pad the browser knows
  // the layout of counts, only after its stick was seen at rest in the middle, and only from a real push on.
  let padMoving = false, padLetGo = 0;
  const padRested = new Set();   // pads (by index) whose stick was at rest since the view was last asked for
  const PAD_REST = 0.2, PAD_PUSH = 0.5;
  function pollGamepad() {
    if (typeof exploreCam === 'undefined' || !exploreCam.stick || !navigator.getGamepads) return;
    if (padLetGo !== exploreCam.letGo) { padLetGo = exploreCam.letGo; padRested.clear(); padMoving = false; }
    const pads = navigator.getGamepads();
    let gp = null, most = 0;
    for (let i = 0; pads && i < pads.length; i++) {
      const p = pads[i];
      if (!p || p.connected === false || p.mapping !== 'standard') { padRested.delete(i); continue; }
      const push = Math.hypot(p.axes[0] || 0, p.axes[1] || 0);
      if (push <= PAD_REST) padRested.add(i);
      if (padRested.has(i) && push > most) { gp = p; most = push; }
    }
    if (!gp && !padMoving) return;
    const stick = exploreCam.stick;
    if (stick.id != null) { padMoving = false; return; }
    const blocked = document.body.classList.contains('menu-open') || (typeof exploreTyping === 'function' && exploreTyping({ target: document.activeElement }));
    // (past the stick's slack, from standing still up to full speed)
    const share = gp && !blocked && most > (padMoving ? PAD_REST : PAD_PUSH) ? Math.min(1, (most - PAD_REST) / 0.75) / most : 0;
    if (share) {
      if (!padMoving && state.cameraMode === 'follow' && typeof showToast === 'function') showToast('Your controller moves the view now. Follow brings you back to Kelo-1.');
      stick.x = (gp.axes[0] || 0) * share; stick.y = (gp.axes[1] || 0) * share; padMoving = true;
    } else if (padMoving) { stick.x = stick.y = 0; padMoving = false; }
  }

  if (typeof keloEveryFrame === 'function') {
    keloEveryFrame((now) => {
      if (now - lastAutoCheck > 45000) {
        lastAutoCheck = now;
        if (typeof state !== 'undefined' && state && !state.isSleeping && !state.isBusy) {
          const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
          const inLA = typeof laTrip !== 'undefined' && Boolean(laTrip.inLA);
          // Wishes only (js/nextgen-data.js): no money, food or stats change
          const note = api.runAutonomousNextGenStep(ng, state, season, inLA);
          persist();
          if (!state.speechBubble && (typeof keloIsFree !== 'function' || keloIsFree())) state.speechBubble = note;   // (at work the card's line stays empty rather than tell of something else)
        }
      }
      try {
        pollGamepad();
      } catch {}
    });
  }

  // (The 5-second startup FPS probe that was here is gone: it lowered a Graphics level the visitor had
  // chosen. js/realism.js runs the one frame-rate watcher, which leaves a chosen level alone.)
})();
