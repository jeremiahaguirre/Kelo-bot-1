// Kelo-bot-1 — js/polish.js
// Photo / Scenic mode, floating reward popups, milestone & memory scrapbook, daily bond/streak & wave check-in.

(function initKeloPolish() {
  const MILESTONE_KEY = 'kelo_milestones_v1';
  const BOND_KEY = 'kelo_bond_v1';
  const REDUCED_KEY = 'kelo_reduced_motion';

  const KELO_MILESTONES = [
    { id: 'first_harvest', title: 'First Harvest', desc: 'Harvested a crop on the farm', icon: '🌾', check: (s) => Boolean(s && ((s.cropsHarvested || 0) > 0 || (s.farmEarnings || 0) > 0)) },
    { id: 'first_craft', title: 'Workshop Crafter', desc: 'Built an item in the workshop', icon: '🛠️', check: (s) => Boolean(s && ((s.workshopDone || 0) > 0 || (Array.isArray(s.madeThings) && s.madeThings.length > 0))) },
    { id: 'first_vehicle', title: 'Wheels on the Road', desc: 'Added your first vehicle', icon: '🚗', check: (s) => Boolean(s && Array.isArray(s.vehicles) && s.vehicles.length > 0) },
    { id: 'wallet_500', title: 'Nest Egg', desc: 'Saved $500 in Kelo-1’s wallet', icon: '💵', check: (s) => Boolean(s && (s.wallet || 0) >= 500) },
    { id: 'la_arrival', title: 'California Dreaming', desc: 'Visited the LA Expansion', icon: '🌴', check: (s, la) => Boolean((la && la.inLA) || (s && s.laUnlocked)) },
    { id: 'la_studio', title: 'Hollywood Debut', desc: 'Stepped onto Sunset Studio', icon: '🎬', check: (s, la) => Boolean(la && (la.target === 'studio' || la.place === 'studio')) }
  ];

  function dayKey(nowMs = Date.now()) {
    const d = new Date(nowMs);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function bondLevelForXp(xp) {
    return 1 + Math.floor(Math.max(0, Number(xp) || 0) / 50);
  }

  function loadUnlocked(storage) {
    try {
      const raw = storage ? storage.getItem(MILESTONE_KEY) : null;
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch { return new Set(); }
  }

  function saveUnlocked(set, storage) {
    try { if (storage) storage.setItem(MILESTONE_KEY, JSON.stringify([...set])); } catch {}
  }

  function defaultBond(nowMs = Date.now()) {
    return {
      streak: 0,
      lastVisitDay: '',
      lastSeenAt: 0,
      bondXp: 0,
      dailyDay: dayKey(nowMs),
      dailyEarned: 0,
      dailyWaved: false,
      dailyClaimed: [],
      memories: []
    };
  }

  function loadBond(storage, nowMs = Date.now()) {
    try {
      const raw = storage ? storage.getItem(BOND_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return defaultBond(nowMs);
      return { ...defaultBond(nowMs), ...parsed, dailyClaimed: Array.isArray(parsed.dailyClaimed) ? parsed.dailyClaimed : [], memories: Array.isArray(parsed.memories) ? parsed.memories : [] };
    } catch { return defaultBond(nowMs); }
  }

  function saveBond(bond, storage) {
    try { if (storage) storage.setItem(BOND_KEY, JSON.stringify(bond)); } catch {}
  }

  function applyDailyVisit(bond, nowMs = Date.now()) {
    const today = dayKey(nowMs);
    const yesterday = dayKey(nowMs - 86400000);
    const awayMs = bond.lastSeenAt ? Math.max(0, nowMs - bond.lastSeenAt) : 0;
    let newDay = false;
    if (bond.lastVisitDay !== today) {
      newDay = true;
      bond.streak = (bond.lastVisitDay === yesterday) ? (bond.streak || 0) + 1 : 1;
      bond.lastVisitDay = today;
      bond.bondXp = (bond.bondXp || 0) + 15;
    }
    if (bond.dailyDay !== today) {
      bond.dailyDay = today;
      bond.dailyEarned = 0;
      bond.dailyWaved = false;
      bond.dailyClaimed = [];
    }
    bond.lastSeenAt = nowMs;
    return { newDay, awayHours: awayMs / 3600000, streak: bond.streak };
  }

  function addMemory(bond, id, title, caption, icon, nowMs = Date.now()) {
    if (bond.memories.some(m => m.id === id)) return false;
    bond.memories.unshift({ id, title, caption, icon, date: dayKey(nowMs) });
    if (bond.memories.length > 24) bond.memories.length = 24;
    return true;
  }

  function evaluateDailyWishes(bond) {
    const wishes = [
      { id: 'checkin', label: 'Visit Kelo-1 today', done: Boolean(bond.lastVisitDay === bond.dailyDay), reward: 10 },
      { id: 'wave', label: 'Wave or check in with Kelo-1', done: Boolean(bond.dailyWaved), reward: 15 },
      { id: 'earn50', label: 'Earn $50 together today', done: (bond.dailyEarned || 0) >= 50, reward: 20 }
    ];
    const completed = [];
    for (const w of wishes) {
      if (w.done && !bond.dailyClaimed.includes(w.id)) {
        bond.dailyClaimed.push(w.id);
        bond.bondXp = (bond.bondXp || 0) + w.reward;
        completed.push(w);
      }
    }
    return { wishes, completed };
  }

  function evaluateMilestones(s, la, unlocked) {
    const newly = [];
    for (const m of KELO_MILESTONES) {
      if (!unlocked.has(m.id) && m.check(s, la)) {
        unlocked.add(m.id);
        newly.push(m);
      }
    }
    return newly;
  }

  function hapticTap() {
    try {
      const H = typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (H && typeof H.impact === 'function') H.impact({ style: 'LIGHT' });
    } catch {}
  }

  if (typeof globalThis !== 'undefined') {
    globalThis.keloPolishApi = {
      KELO_MILESTONES, dayKey, bondLevelForXp,
      evaluateMilestones, loadUnlocked, saveUnlocked,
      loadBond, saveBond, applyDailyVisit, addMemory, evaluateDailyWishes
    };
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let photoMode = false;
  let lastWallet = null;
  let lastCheckAt = 0;
  let lastWaveAt = 0;
  let greetedThisSession = false;
  const unlocked = loadUnlocked(window.localStorage);
  const bond = loadBond(window.localStorage);
  const visitInfo = applyDailyVisit(bond, Date.now());
  addMemory(bond, 'arrival_home', 'Home at Okanagan Lake', 'Woke up by the shoreline and started exploring.', '🏡');
  saveBond(bond, window.localStorage);

  try {
    window.keloReducedMotion = window.localStorage.getItem(REDUCED_KEY) === '1';
    if (window.keloReducedMotion) document.body.classList.add('reduced-motion');
  } catch {}

  function setPhotoMode(on) {
    photoMode = Boolean(on);
    document.body.classList.toggle('photo-mode', photoMode);
    const btn = document.getElementById('btnPhotoMode');
    if (btn) btn.setAttribute('aria-pressed', String(photoMode));
    const pill = document.getElementById('photoExitPill');
    if (pill) pill.classList.toggle('hidden', !photoMode);
  }

  function spawnRewardPop(text) {
    if (photoMode || window.keloReducedMotion) return;
    const host = document.getElementById('dioramaViewport') || document.body;
    const el = document.createElement('div');
    el.className = 'kelo-reward-pop';
    el.textContent = text;
    host.appendChild(el);
    setTimeout(() => { el.remove(); }, 1650);
  }

  function syncHouseKeepsakes() {
    const k = window.keloHouseKeepsakes;
    if (!k) return;
    if (k.surf) k.surf.visible = unlocked.has('la_arrival');
    if (k.clapper) k.clapper.visible = unlocked.has('la_studio');
    if (k.craft) k.craft.visible = unlocked.has('first_craft');
  }

  function renderBondAndMilestones() {
    const summary = document.getElementById('bondSummary');
    if (summary) {
      const lvl = bondLevelForXp(bond.bondXp);
      const nextXp = 50 - ((bond.bondXp || 0) % 50);
      const { wishes } = evaluateDailyWishes(bond);
      const wishesHtml = wishes.map(w =>
        `<div class="flex items-center justify-between text-[11px] px-2 py-1 rounded ${w.done ? 'bg-emerald-950/40 text-emerald-200' : 'bg-slate-900/60 text-slate-300'}"><span>${w.done ? '✓' : '○'} ${w.label}</span><span class="font-mono">+${w.reward} XP</span></div>`
      ).join('');
      summary.innerHTML = `<div class="flex items-center justify-between text-xs font-semibold text-slate-100 mb-1.5"><span>💖 Bond Lv.${lvl} (${bond.bondXp} XP · ${nextXp} to next)</span><span>🔥 ${bond.streak || 1}-day streak</span></div><div class="space-y-1">${wishesHtml}</div>`;
    }

    const list = document.getElementById('milestonesList');
    if (list) {
      list.innerHTML = KELO_MILESTONES.map(m => {
        const done = unlocked.has(m.id);
        return `<div class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${done ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-100' : 'bg-slate-900/60 border-slate-800 text-slate-400'}">
          <span class="text-base leading-none">${m.icon}</span>
          <div class="min-w-0 flex-1">
            <div class="text-xs font-semibold truncate">${m.title}</div>
            <div class="text-[11px] opacity-80 truncate">${m.desc}</div>
          </div>
          <span class="text-[11px] font-bold">${done ? '✓' : '—'}</span>
        </div>`;
      }).join('');
    }

    const memEl = document.getElementById('memoriesList');
    if (memEl) {
      memEl.innerHTML = bond.memories.slice(0, 6).map(m =>
        `<div class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-200">
          <span class="text-base leading-none">${m.icon || '📸'}</span>
          <div class="min-w-0 flex-1"><div class="text-xs font-semibold truncate">${m.title}</div><div class="text-[11px] text-slate-400 truncate">${m.caption}</div></div>
          <span class="text-[10px] font-mono text-slate-400 shrink-0">${m.date}</span>
        </div>`
      ).join('');
    }
  }

  function waveAtKelo() {
    const now = Date.now();
    if (now - lastWaveAt < 15000) {
      if (typeof showToast === 'function') showToast('Kelo-1 is still smiling from your wave!');
      return;
    }
    lastWaveAt = now;
    bond.bondXp = (bond.bondXp || 0) + 5;
    bond.dailyWaved = true;
    const { completed } = evaluateDailyWishes(bond);
    saveBond(bond, window.localStorage);
    renderBondAndMilestones();
    hapticTap();
    spawnRewardPop('👋 +5 Bond');
    if (typeof state !== 'undefined' && state) {
      const lines = [
        'Hey! Glad you checked in on me.',
        'I was just thinking about what to build next!',
        'Good to see you—ready when you are.'
      ];
      state.speechBubble = lines[Math.floor(Math.random() * lines.length)];
    }
    completed.forEach(w => { if (typeof showToast === 'function') showToast(`✨ Daily wish done: ${w.label} (+${w.reward} Bond)`); });
  }

  function bindPolishUI() {
    const btn = document.getElementById('btnPhotoMode');
    if (btn) btn.addEventListener('click', () => { hapticTap(); setPhotoMode(!photoMode); });

    const waveBtn = document.getElementById('btnWaveKelo');
    if (waveBtn) waveBtn.addEventListener('click', waveAtKelo);

    const exitPill = document.getElementById('photoExitPill');
    if (exitPill) exitPill.addEventListener('click', () => setPhotoMode(false));

    document.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
      if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'h' || e.key === 'H')) {
        setPhotoMode(!photoMode);
      } else if (e.key === 'Escape' && photoMode) {
        setPhotoMode(false);
      }
    });

    const volRange = document.getElementById('worldVolumeRange');
    const volVal = document.getElementById('worldVolumeVal');
    if (volRange) {
      let saved = 100;
      try {
        const raw = window.localStorage.getItem('kelo_world_vol');
        if (raw !== null) saved = Math.round(Math.max(0, Math.min(1, parseFloat(raw) || 0)) * 100);
      } catch {}
      volRange.value = String(saved);
      if (volVal) volVal.textContent = `${saved}%`;
      volRange.addEventListener('input', () => {
        const pct = Math.max(0, Math.min(100, parseInt(volRange.value, 10) || 0));
        if (volVal) volVal.textContent = `${pct}%`;
        if (typeof window.keloSetWorldVolume === 'function') window.keloSetWorldVolume(pct / 100);
      });
    }

    const rmToggle = document.getElementById('reducedMotionToggle');
    if (rmToggle) {
      rmToggle.checked = Boolean(window.keloReducedMotion);
      rmToggle.addEventListener('change', () => {
        window.keloReducedMotion = Boolean(rmToggle.checked);
        document.body.classList.toggle('reduced-motion', window.keloReducedMotion);
        try { window.localStorage.setItem(REDUCED_KEY, window.keloReducedMotion ? '1' : '0'); } catch {}
      });
    }

    renderBondAndMilestones();
    syncHouseKeepsakes();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindPolishUI);
  else bindPolishUI();

  if (typeof keloEveryFrame === 'function') {
    keloEveryFrame((now) => {
      if (now - lastCheckAt < 500) return;
      lastCheckAt = now;
      if (typeof state !== 'undefined' && state) {
        if (!greetedThisSession && (visitInfo.newDay || visitInfo.awayHours >= 1)) {
          greetedThisSession = true;
          const season = typeof worldNow === 'function' ? String(worldNow().season || '') : '';
          const streakNote = visitInfo.streak > 1 ? ` (${visitInfo.streak}-day streak!)` : '';
          if (typeof showToast === 'function') showToast(`👋 Welcome back!${streakNote}`);
          if (!state.speechBubble) state.speechBubble = `Welcome back! Good to see you${season ? ` this ${season.toLowerCase()}` : ''}.`;
        }

        const w = Number(state.wallet || 0);
        if (lastWallet === null) lastWallet = w;
        else if (w - lastWallet >= 1) {
          const gain = Math.round(w - lastWallet);
          bond.dailyEarned = (bond.dailyEarned || 0) + gain;
          const { completed } = evaluateDailyWishes(bond);
          saveBond(bond, window.localStorage);
          spawnRewardPop(`+$${gain}`);
          hapticTap();
          lastWallet = w;
          if (completed.length) {
            renderBondAndMilestones();
            completed.forEach(c => { if (typeof showToast === 'function') showToast(`✨ Daily wish done: ${c.label} (+${c.reward} Bond)`); });
          }
        } else if (w !== lastWallet) {
          lastWallet = w;
        }

        const la = typeof laTrip !== 'undefined' ? laTrip : null;
        const newly = evaluateMilestones(state, la, unlocked);
        if (newly.length) {
          saveUnlocked(unlocked, window.localStorage);
          newly.forEach(m => {
            addMemory(bond, m.id, m.title, m.desc, m.icon);
            bond.bondXp = (bond.bondXp || 0) + 25;
            if (typeof showToast === 'function') showToast(`${m.icon} Milestone: ${m.title} (+25 Bond)`);
            hapticTap();
          });
          saveBond(bond, window.localStorage);
          renderBondAndMilestones();
        }
        syncHouseKeepsakes();
      }
    });
  }
})();
