// Kelo-bot-1 — js/polish.js
// Photo / Scenic mode, floating wallet reward popups, milestone journal, and audio/motion preferences.

(function initKeloPolish() {
  const MILESTONE_KEY = 'kelo_milestones_v1';
  const REDUCED_KEY = 'kelo_reduced_motion';

  const KELO_MILESTONES = [
    { id: 'first_harvest', title: 'First Harvest', desc: 'Harvested a crop on the farm', icon: '🌾', check: (s) => Boolean(s && ((s.cropsHarvested || 0) > 0 || (s.farmEarnings || 0) > 0)) },
    { id: 'first_craft', title: 'Workshop Crafter', desc: 'Built an item in the workshop', icon: '🛠️', check: (s) => Boolean(s && ((s.workshopDone || 0) > 0 || (Array.isArray(s.madeThings) && s.madeThings.length > 0))) },
    { id: 'first_vehicle', title: 'Wheels on the Road', desc: 'Added your first vehicle', icon: '🚗', check: (s) => Boolean(s && Array.isArray(s.vehicles) && s.vehicles.length > 0) },
    { id: 'wallet_500', title: 'Nest Egg', desc: 'Saved $500 in Kelo-1’s wallet', icon: '💵', check: (s) => Boolean(s && (s.wallet || 0) >= 500) },
    { id: 'la_arrival', title: 'California Dreaming', desc: 'Visited the LA Expansion', icon: '🌴', check: (s, la) => Boolean((la && la.inLA) || (s && s.laUnlocked)) },
    { id: 'la_studio', title: 'Hollywood Debut', desc: 'Stepped onto Sunset Studio', icon: '🎬', check: (s, la) => Boolean(la && (la.target === 'studio' || la.place === 'studio')) }
  ];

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
    globalThis.keloPolishApi = { KELO_MILESTONES, evaluateMilestones, loadUnlocked, saveUnlocked };
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let photoMode = false;
  let lastWallet = null;
  let lastCheckAt = 0;
  const unlocked = loadUnlocked(window.localStorage);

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

  function renderMilestones() {
    const list = document.getElementById('milestonesList');
    if (!list) return;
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

  function bindPolishUI() {
    const btn = document.getElementById('btnPhotoMode');
    if (btn) btn.addEventListener('click', () => { hapticTap(); setPhotoMode(!photoMode); });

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

    renderMilestones();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindPolishUI);
  else bindPolishUI();

  if (typeof keloEveryFrame === 'function') {
    keloEveryFrame((now) => {
      if (now - lastCheckAt < 500) return;
      lastCheckAt = now;
      if (typeof state !== 'undefined' && state) {
        const w = Number(state.wallet || 0);
        if (lastWallet === null) lastWallet = w;
        else if (w - lastWallet >= 1) {
          spawnRewardPop(`+$${Math.round(w - lastWallet)}`);
          hapticTap();
          lastWallet = w;
        } else if (w !== lastWallet) {
          lastWallet = w;
        }
        const la = typeof laTrip !== 'undefined' ? laTrip : null;
        const newly = evaluateMilestones(state, la, unlocked);
        if (newly.length) {
          saveUnlocked(unlocked, window.localStorage);
          renderMilestones();
          newly.forEach(m => {
            if (typeof showToast === 'function') showToast(`${m.icon} Milestone: ${m.title}`);
            hapticTap();
          });
        }
      }
    });
  }
})();
