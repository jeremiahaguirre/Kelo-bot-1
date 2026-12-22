// Kelo-bot-1 — js/polish.js
// Photo / Scenic mode, floating reward popups, unbounded milestones & memory scrapbook,
// daily bond/streak, variable porch surprises, dynamic Life Feed, and Streak Freezes.

// state.wallet is the shared wallet object { v, balance, ledger, ... } (js/lawallet.js). The Life & Play
// side games (polish/longterm/nextgen) were written for a plain number and assigned numbers to it, which
// replaced the object and wiped the balance. They now work on a shadow copy, and keloSideGameSettle moves
// what they earned or spent into the real wallet as ledger entries (Jeremiah: these are real ways for him
// to make money, alongside farm/shop/quarry earnings and the Trade Counter).
function keloWalletAmount() {
  const w = typeof state !== 'undefined' && state ? state.wallet : null;
  if (typeof w === 'number') return w;
  const b = w && typeof w === 'object' ? Number(w.balance) : 0;
  return Number.isFinite(b) ? b : 0;
}
function keloSideGameState() {
  const s = Object.create(state);
  s.wallet = keloWalletAmount();
  return s;
}
// Apply a side game's result: money it earned or spent goes through the wallet (balance + ledger), and the
// non-money fields it may change (nextgen-data.js changes health and fullness) are copied back.
function keloSideGameSettle(s, note) {
  const delta = Math.round(((Number(s.wallet) || 0) - keloWalletAmount()) * 100) / 100;
  if (delta) {
    const why = String(note || 'Life & Play').slice(0, 120);
    if (delta > 0 && typeof walletEarn === 'function') walletEarn(delta, 'life', why);
    else if (delta < 0 && typeof walletSpend === 'function') walletSpend(-delta, why, 'life');
    else {
      // LA scripts (js/lawallet.js) not loaded yet: same entry shape as walletAdd
      let W = state.wallet;
      if (!W || typeof W !== 'object' || Array.isArray(W)) W = state.wallet = { v: 2, balance: 0, ledger: [], seen: {}, migrated: 0 };
      if (!Array.isArray(W.ledger)) W.ledger = [];
      W.balance = Math.max(0, Math.round(((Number(W.balance) || 0) + delta) * 100) / 100);
      W.ledger.unshift({ at: Date.now(), amount: delta, source: 'life', note: why });
      if (W.ledger.length > 80) W.ledger.length = 80;
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
    }
  }
  ['health', 'fullness'].forEach(k => {
    if (Object.prototype.hasOwnProperty.call(s, k) && Number.isFinite(Number(s[k]))) state[k] = Number(s[k]);
  });
}

// What Kelo-1 has really done, read from the fields the game keeps (the milestones, keepsakes and the
// Legacy panel used to read cropsHarvested/workshopDone/madeThings/laUnlocked, which nothing writes).
// harvests: life.harvests counts every farm harvest from now on; older saves fall back to the harvest
// logs (each capped at 30). crafts: finished builds (life.builds) or his workshop creations.
// For the live state (or a side-game shadow of it) the answer is one shared object, worked out at most once
// a second, because the world asks every frame (js/longterm-world.js): read it straight away, don't keep it.
const keloLifeTallyLive = { at: 0, out: { harvests: 0, crafts: 0, laTrips: 0, laRoles: 0, laUnlocked: false } };
function keloLifeTallyFill(st, out) {
  const life = st.life && typeof st.life === 'object' ? st.life : {};
  const farm = st.farm && typeof st.farm === 'object' ? st.farm : {};
  const logged = (Array.isArray(farm.harvests) ? farm.harvests.length : 0) + (farm.mixed && Array.isArray(farm.mixed.harvests) ? farm.mixed.harvests.length : 0);
  const la = st.la && typeof st.la === 'object' ? st.la : {};
  out.harvests = Math.max(Number(life.harvests) || 0, logged);
  out.crafts = Math.max(Number(life.builds) || 0, Array.isArray(st.inventedCreations) ? st.inventedCreations.length : 0);
  out.laTrips = Number(la.trips) || 0;
  out.laRoles = Array.isArray(la.roles) ? la.roles.length : 0;
  out.laUnlocked = Boolean(st.unlockedFeatures && st.unlockedFeatures.laExpansion);
  return out;
}
function keloLifeTally(s) {
  const live = typeof state !== 'undefined' && state ? state : null;
  const st = s || live || {};
  if (live && (st === live || Object.getPrototypeOf(st) === live)) {
    const now = Date.now(), C = keloLifeTallyLive;
    if (now - C.at >= 1000) { keloLifeTallyFill(live, C.out); C.at = now; }
    return C.out;
  }
  return keloLifeTallyFill(st, { harvests: 0, crafts: 0, laTrips: 0, laRoles: 0, laUnlocked: false });
}

(function initKeloPolish() {
  // The balance from a side-game shadow (a number) or from the real state (the wallet object, js/lawallet.js)
  const walletOf = (s) => {
    const w = s ? s.wallet : 0;
    if (typeof w === 'number') return Number.isFinite(w) ? w : 0;
    const b = w && typeof w === 'object' ? Number(w.balance) : 0;
    return Number.isFinite(b) ? b : 0;
  };
  const MILESTONE_KEY = 'kelo_milestones_v1';
  const BOND_KEY = 'kelo_bond_v1';
  const REDUCED_KEY = 'kelo_reduced_motion';

  const KELO_MILESTONES = [
    { id: 'first_harvest', title: 'First Harvest', desc: 'Harvested a crop on the farm', icon: '🌾', check: (s) => keloLifeTally(s).harvests > 0 },
    { id: 'first_craft', title: 'Workshop Crafter', desc: 'Built an item in the workshop', icon: '🛠️', check: (s) => keloLifeTally(s).crafts > 0 },
    { id: 'first_vehicle', title: 'Wheels on the Road', desc: 'Added your first vehicle', icon: '🚗', check: (s) => Boolean(s && Array.isArray(s.vehicles) && s.vehicles.length > 0) },
    { id: 'wallet_500', title: 'Nest Egg', desc: 'Saved $500 in Kelo-1’s wallet', icon: '💵', check: (s) => walletOf(s) >= 500 },
    { id: 'la_arrival', title: 'California Dreaming', desc: 'Visited the LA Expansion', icon: '🌴', check: (s, la) => Boolean((la && la.inLA) || keloLifeTally(s).laTrips > 0) },
    { id: 'la_studio', title: 'Hollywood Debut', desc: 'Acted in his first role at Sunset Studio', icon: '🎬', check: (s) => keloLifeTally(s).laRoles > 0 }
  ];

  const SURPRISE_POOL = [
    { kind: 'cash', amount: 30, label: '+$30 Porch Tip', icon: '💵' },
    { kind: 'cash', amount: 55, label: '+$55 Found by the Dock', icon: '🪙' },
    { kind: 'cash', amount: 75, label: '+$75 Collector Bonus', icon: '💎' },
    { kind: 'xp', amount: 25, label: '+25 Bond XP', icon: '💖' },
    { kind: 'xp', amount: 40, label: '+40 Golden Bond XP', icon: '✨' },
    { kind: 'memory', id: 'bottle_note', title: 'Message in a Bottle', caption: 'Washed up on the Okanagan shore.', icon: '🍾', xp: 20 }
  ];

  const FEED_PROMPTS = [
    { id: 'feed_lake', text: 'Watched the morning light ripple across Okanagan Lake.', icon: '🌊' },
    { id: 'feed_shop', text: 'Swept the workshop floor and lined up my favorite wrenches.', icon: '🔧' },
    { id: 'feed_espresso', text: 'Brewed a fresh espresso by the hearth before heading out.', icon: '☕' },
    { id: 'feed_la', text: 'Daydreaming about palm trees and sunset drives on the coast.', icon: '🌴' }
  ];

  function dayKey(nowMs = Date.now()) {
    const d = new Date(nowMs);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function bondLevelForXp(xp) {
    return 1 + Math.floor(Math.max(0, Number(xp) || 0) / 50);
  }

  function bondTitleForLevel(lvl) {
    if (lvl >= 50) return 'Legend of Kelowna';
    if (lvl >= 25) return 'Lifelong Partner';
    if (lvl >= 12) return 'Kindred Spirit';
    if (lvl >= 6) return 'Trusted Friend';
    if (lvl >= 3) return 'Companion';
    return 'Acquaintance';
  }

  function nextScaleTarget(val, baseTiers) {
    const v = Math.max(0, Number(val) || 0);
    for (const t of baseTiers) {
      if (v < t) return t;
    }
    let tier = baseTiers[baseTiers.length - 1] * 2;
    while (tier <= v) tier *= 2;
    return tier;
  }

  function buildDynamicMilestones(s, bond, unlocked) {
    const out = [];
    const wallet = walletOf(s);
    const tally = keloLifeTally(s);
    const crafts = tally.crafts;
    const harvests = tally.harvests;
    const skillCount = s && s.skills ? Object.keys(s.skills).length : 0;
    const streak = Number((bond && bond.streak) || 1);

    const defs = [
      { prefix: 'dyn_wallet_', val: wallet, tiers: [1000, 2500, 5000, 10000, 25000, 50000], title: (t) => `Fortune $${t.toLocaleString()}`, desc: (t) => `Saved $${t.toLocaleString()} in Kelo-1’s wallet`, icon: '💰' },
      { prefix: 'dyn_craft_', val: crafts, tiers: [5, 15, 30, 50, 100, 250], title: (t) => `Master Builder (${t})`, desc: (t) => `Crafted ${t} workshop creations`, icon: '⚙️' },
      { prefix: 'dyn_harvest_', val: harvests, tiers: [10, 25, 50, 100, 250, 500], title: (t) => `Green Thumb (${t})`, desc: (t) => `Harvested ${t} crops`, icon: '🌻' },
      { prefix: 'dyn_skills_', val: skillCount, tiers: [3, 6, 10, 15, 25, 40], title: (t) => `Polymath (${t} Skills)`, desc: (t) => `Practiced ${t} distinct skills`, icon: '🎓' },
      { prefix: 'dyn_streak_', val: streak, tiers: [7, 30, 100, 365], title: (t) => `${t}-Day Companion`, desc: (t) => `Visited Kelo-1 for ${t} days`, icon: '🔥' }
    ];

    for (const d of defs) {
      // Check any crossed base tiers or doubling tiers not yet unlocked
      let tier = d.tiers[0];
      let idx = 0;
      while (tier <= d.val || !unlocked || !unlocked.has(`${d.prefix}${tier}`)) {
        const id = `${d.prefix}${tier}`;
        const reached = d.val >= tier;
        if (!unlocked || !unlocked.has(id)) {
          out.push({ id, title: d.title(tier), desc: d.desc(tier), icon: d.icon, check: () => reached });
          if (!reached) break;
        }
        idx += 1;
        tier = idx < d.tiers.length ? d.tiers[idx] : tier * 2;
        if (idx > 24) break;
      }
    }
    return out;
  }

  function loadUnlocked(storage) {
    try {
      const raw = storage ? storage.getItem(MILESTONE_KEY) : null;
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch { return new Set(); }
  }

  function saveUnlocked(set, storage) {
    if (typeof brainSavesBlocked !== 'undefined' && brainSavesBlocked) return;
    try { if (storage) storage.setItem(MILESTONE_KEY, JSON.stringify([...set])); } catch {}
  }

  function defaultBond(nowMs = Date.now()) {
    return {
      streak: 0,
      freezes: 0,
      lastVisitDay: '',
      lastSeenAt: 0,
      bondXp: 0,
      dailyDay: dayKey(nowMs),
      dailyEarned: 0,
      dailyWaved: false,
      dailyClaimed: [],
      surpriseReady: true,
      memories: [],
      feed: []
    };
  }

  function loadBond(storage, nowMs = Date.now()) {
    try {
      const raw = storage ? storage.getItem(BOND_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return defaultBond(nowMs);
      return {
        ...defaultBond(nowMs),
        ...parsed,
        dailyClaimed: Array.isArray(parsed.dailyClaimed) ? parsed.dailyClaimed : [],
        memories: Array.isArray(parsed.memories) ? parsed.memories : [],
        feed: Array.isArray(parsed.feed) ? parsed.feed : []
      };
    } catch { return defaultBond(nowMs); }
  }

  function saveBond(bond, storage) {
    if (typeof brainSavesBlocked !== 'undefined' && brainSavesBlocked) return; // (an import or restore waits for the reload)
    try { if (storage) storage.setItem(BOND_KEY, JSON.stringify(bond)); } catch {}
  }

  function applyDailyVisit(bond, nowMs = Date.now()) {
    const dNow = new Date(nowMs);
    const today = dayKey(nowMs);
    const yesterday = dayKey(new Date(dNow.getFullYear(), dNow.getMonth(), dNow.getDate() - 1).getTime());
    const twoDaysAgo = dayKey(new Date(dNow.getFullYear(), dNow.getMonth(), dNow.getDate() - 2).getTime());
    const awayMs = bond.lastSeenAt ? Math.max(0, nowMs - bond.lastSeenAt) : 0;
    let newDay = false;
    let freezeUsed = false;
    if (bond.lastVisitDay !== today) {
      newDay = true;
      if (bond.lastVisitDay === yesterday) {
        bond.streak = (bond.streak || 0) + 1;
        if (bond.streak % 3 === 0) bond.freezes = Math.min(2, (bond.freezes || 0) + 1);
      } else if (bond.lastVisitDay === twoDaysAgo && (bond.freezes || 0) > 0) {
        bond.freezes -= 1;
        bond.streak = (bond.streak || 0) + 1;
        freezeUsed = true;
      } else {
        bond.streak = 1;
      }
      bond.lastVisitDay = today;
      bond.bondXp = (bond.bondXp || 0) + 15;
      bond.surpriseReady = true;
    }
    if (bond.dailyDay !== today) {
      bond.dailyDay = today;
      bond.dailyEarned = 0;
      bond.dailyWaved = false;
      bond.dailyClaimed = [];
    }
    bond.lastSeenAt = nowMs;
    return { newDay, awayHours: awayMs / 3600000, streak: bond.streak, freezeUsed };
  }

  function addMemory(bond, id, title, caption, icon, nowMs = Date.now()) {
    if (bond.memories.some(m => m.id === id)) return false;
    bond.memories.unshift({ id, title, caption, icon, date: dayKey(nowMs) });
    if (bond.memories.length > 500) bond.memories.length = 500;
    return true;
  }

  function addFeedPost(bond, id, text, icon, nowMs = Date.now()) {
    if (bond.feed.some(f => f.id === id)) return false;
    bond.feed.unshift({ id, text, icon, date: dayKey(nowMs), liked: false });
    if (bond.feed.length > 24) bond.feed.length = 24;
    return true;
  }

  function likeFeedPost(bond, id) {
    const post = bond.feed.find(f => f.id === id);
    if (!post || post.liked) return false;
    post.liked = true;
    bond.bondXp = (bond.bondXp || 0) + 4;
    return true;
  }

  function claimDailySurprise(bond, st, rngVal = Math.random(), nowMs = Date.now()) {
    if (!bond.surpriseReady) return null;
    bond.surpriseReady = false;
    const idx = Math.max(0, Math.min(SURPRISE_POOL.length - 1, Math.floor(rngVal * SURPRISE_POOL.length)));
    const pick = SURPRISE_POOL[idx];
    if (pick.kind === 'cash' && st) st.wallet = (Number(st.wallet) || 0) + pick.amount;
    else if (pick.kind === 'xp') bond.bondXp = (bond.bondXp || 0) + pick.amount;
    else if (pick.kind === 'memory') {
      addMemory(bond, `${pick.id}_${dayKey(nowMs)}`, pick.title, pick.caption, pick.icon, nowMs);
      bond.bondXp = (bond.bondXp || 0) + pick.xp;
    }
    return pick;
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
    if (completed.length && wishes.every(w => w.done)) bond.surpriseReady = true;
    return { wishes, completed };
  }

  function evaluateMilestones(s, la, unlocked, bond) {
    const newly = [];
    const all = [...KELO_MILESTONES, ...buildDynamicMilestones(s, bond, unlocked)];
    for (const m of all) {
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
      keloLifeTally,
      KELO_MILESTONES, SURPRISE_POOL, dayKey, bondLevelForXp, bondTitleForLevel,
      nextScaleTarget, buildDynamicMilestones,
      evaluateMilestones, loadUnlocked, saveUnlocked,
      loadBond, saveBond, applyDailyVisit, addMemory, addFeedPost, likeFeedPost, claimDailySurprise, evaluateDailyWishes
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
  // Today's visit, wishes, porch surprise and feed prompt: when the page opens, and again at each midnight
  // it stays open (the frame loop below)
  function startBondDay(nowMs = Date.now()) {
    const info = applyDailyVisit(bond, nowMs);
    const prompt = FEED_PROMPTS[new Date(nowMs).getDate() % FEED_PROMPTS.length];
    addFeedPost(bond, `${prompt.id}_${dayKey(nowMs)}`, prompt.text, prompt.icon, nowMs);
    saveBond(bond, window.localStorage);
    return info;
  }
  addMemory(bond, 'arrival_home', 'Home at Okanagan Lake', 'Woke up by the shoreline and started exploring.', '🏡');
  const visitInfo = startBondDay();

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

  function nextKeepsakeHint() {
    if (!unlocked.has('first_craft')) return 'Next 3D Keepsake: 🛠️ Workshop Trophy (craft 1 item)';
    if (!unlocked.has('la_arrival')) return 'Next 3D Keepsake: 🏄 Porch Surfboard (visit LA)';
    if (!unlocked.has('la_studio')) return 'Next 3D Keepsake: 🎬 Studio Clapperboard (visit Sunset Studio)';
    return 'All 3D Home Keepsakes unlocked!';
  }

  function updateUnreadBadge() {
    const badge = document.getElementById('settingsGiftBadge');
    if (!badge) return;
    const unread = (bond.surpriseReady ? 1 : 0) + bond.feed.filter(f => !f.liked).length;
    badge.classList.toggle('hidden', unread === 0);
    badge.textContent = unread > 0 ? String(unread) : '';
  }

  function syncDynamicFeed(s, la) {
    if (!s) return;
    const dk = dayKey();
    if (s.skills) {
      const topSkill = Object.values(s.skills).sort((a, b) => (b.xp || 0) - (a.xp || 0))[0];
      if (topSkill && topSkill.level >= 1) {
        addFeedPost(bond, `feed_skill_${topSkill.label}_${topSkill.level}`, `Reached level ${topSkill.level} in ${topSkill.label}—still learning new tricks!`, '🎓');
      }
    }
    if (la && la.inLA) {
      addFeedPost(bond, `feed_la_visit_${dk}`, 'Cruising through LA today—always something new around the corner.', '🌴');
    }
  }

  function renderBondAndMilestones() {
    updateUnreadBadge();
    const esc = escapeHtml;   // (js/agent.js: names, titles and saved text are text, never HTML)
    const summary = document.getElementById('bondSummary');
    if (summary) {
      const lvl = bondLevelForXp(bond.bondXp);
      const title = bondTitleForLevel(lvl);
      const xpInLvl = (bond.bondXp || 0) % 50;
      const nextXp = 50 - xpInLvl;
      const pct = Math.round((xpInLvl / 50) * 100);
      const { wishes } = evaluateDailyWishes(bond);
      const wishesHtml = wishes.map(w =>
        `<div class="flex items-center justify-between text-[11px] px-2 py-1 rounded ${w.done ? 'bg-emerald-950/40 text-emerald-200' : 'bg-slate-900/60 text-slate-300'}"><span>${w.done ? '✓' : '○'} ${esc(w.label)}</span><span class="font-mono">+${w.reward} XP</span></div>`
      ).join('');
      const giftBtn = bond.surpriseReady
        ? `<button type="button" id="btnClaimSurprise" class="w-full mt-2 py-1.5 px-3 rounded-lg bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow transition">🎁 Claim Daily Porch Surprise</button>`
        : '';
      summary.innerHTML = `<div class="flex items-center justify-between text-xs font-semibold text-slate-100 mb-1"><span>💖 Lv.${lvl} ${esc(title)} · ${nextXp} XP to next</span><span>🔥 ${bond.streak || 1}d${bond.freezes ? ` · ❄️${bond.freezes}` : ''}</span></div>
        <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mb-1.5"><div class="h-full bg-gradient-to-r from-pink-400 to-amber-300 transition-all" style="width:${pct}%"></div></div>
        <div class="text-[11px] text-sky-300/90 mb-1.5">${esc(nextKeepsakeHint())}</div>
        <div class="space-y-1">${wishesHtml}</div>${giftBtn}`;
      const claimBtn = document.getElementById('btnClaimSurprise');
      if (claimBtn) {
        claimBtn.addEventListener('click', () => {
          const st = typeof state !== 'undefined' && state ? keloSideGameState() : null;
          const pick = claimDailySurprise(bond, st);
          if (!pick) return;
          if (st) { keloSideGameSettle(st, pick.label); lastWallet = keloWalletAmount(); }
          saveBond(bond, window.localStorage);
          hapticTap();
          spawnRewardPop(`${pick.icon} ${pick.label || pick.title}`);
          if (typeof showToast === 'function') showToast(`🎁 Daily Surprise: ${pick.label || pick.title}!`);
          renderBondAndMilestones();
        });
      }
    }

    const feedEl = document.getElementById('feedList');
    if (feedEl) {
      // Every post that is kept (24 at most), in a list that scrolls: the number on the Life tab counts them all,
      // so each one still to like can be reached. Liking one keeps the list where it is.
      const at = feedEl.scrollTop, focused = document.activeElement && document.activeElement.getAttribute('data-like-feed');
      feedEl.innerHTML = bond.feed.map(f =>
        `<div class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-200">
          <span class="text-base leading-none">${esc(f.icon || '✨')}</span>
          <div class="min-w-0 flex-1 text-xs leading-snug">${esc(f.text)}</div>
          <button type="button" data-like-feed="${esc(f.id)}" class="px-2 py-0.5 rounded-full text-[11px] font-semibold border transition ${f.liked ? 'bg-pink-950/60 border-pink-500/50 text-pink-200' : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'}">${f.liked ? '❤️ Liked' : '🤍 Like'}</button>
        </div>`
      ).join('');
      feedEl.scrollTop = at;
      feedEl.querySelectorAll('[data-like-feed]').forEach(btn => {
        if (focused && btn.getAttribute('data-like-feed') === focused) btn.focus({ preventScroll: true });
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-like-feed');
          if (likeFeedPost(bond, id)) {
            saveBond(bond, window.localStorage);
            hapticTap();
            spawnRewardPop('❤️ +4 Bond');
            if (typeof state !== 'undefined' && state && !state.speechBubble) state.speechBubble = 'Thanks for cheering me on!';
            renderBondAndMilestones();
          }
        });
      });
    }

    const list = document.getElementById('milestonesList');
    if (list) {
      const st = typeof state !== 'undefined' ? state : null;
      const all = [...KELO_MILESTONES, ...buildDynamicMilestones(st, bond, unlocked)];
      list.innerHTML = all.map(m => {
        const done = unlocked.has(m.id);
        return `<div class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${done ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-100' : 'bg-slate-900/60 border-slate-800 text-slate-400'}">
          <span class="text-base leading-none">${esc(m.icon)}</span>
          <div class="min-w-0 flex-1">
            <div class="text-xs font-semibold truncate">${esc(m.title)}</div>
            <div class="text-[11px] opacity-80 truncate">${esc(m.desc)}</div>
          </div>
          <span class="text-[11px] font-bold">${done ? '✓' : '—'}</span>
        </div>`;
      }).join('');
    }

    const memEl = document.getElementById('memoriesList');
    if (memEl) {
      memEl.innerHTML = bond.memories.slice(0, 8).map(m =>
        `<div class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/70 border border-slate-800 text-slate-200">
          <span class="text-base leading-none">${esc(m.icon || '📸')}</span>
          <div class="min-w-0 flex-1"><div class="text-xs font-semibold truncate">${esc(m.title)}</div><div class="text-[11px] text-slate-400 truncate">${esc(m.caption)}</div></div>
          <span class="text-[10px] font-mono text-slate-400 shrink-0">${esc(m.date)}</span>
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
        if (e.defaultPrevented || e.isComposing || e.repeat || document.body.classList.contains('menu-open') ||
            document.querySelector('.ui-dialog:not(.hidden), #keloViewer, #exploreHelp:not(.hidden), #explorePlaces:not(.hidden)')) return;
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
    const vvRange = document.getElementById('voiceVolumeRange');
    const vvVal = document.getElementById('voiceVolumeVal');
    if (vvRange) {
      const saved = typeof keloVoice !== 'undefined' ? Math.round(keloVoice.vol * 100) : 100;
      vvRange.value = String(saved);
      if (vvVal) vvVal.textContent = `${saved}%`;
      vvRange.addEventListener('input', () => {
        const pct = Math.max(0, Math.min(100, parseInt(vvRange.value, 10) || 0));
        if (vvVal) vvVal.textContent = `${pct}%`;
        if (typeof keloSetVoiceVolume === 'function') keloSetVoiceVolume(pct / 100);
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

    const openMenuBtn = document.getElementById('btnToggleMenu');
    if (openMenuBtn) openMenuBtn.addEventListener('click', () => renderBondAndMilestones());
    document.addEventListener('kelo-menu-shown', (e) => {
      if (e.detail && e.detail.tab === 'life') renderBondAndMilestones();
    });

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
        // Midnight passed with the page open: a new day, as if it had been opened today
        if (bond.lastVisitDay !== dayKey()) {
          const day = startBondDay();
          renderBondAndMilestones();
          if (typeof showToast === 'function') showToast(`☀️ A new day with Kelo-1!${day.streak > 1 ? ` (${day.streak}-day streak!)` : ''}${day.freezeUsed ? ' ❄️ Streak Freeze saved your streak!' : ''}`);
        }
        if (!greetedThisSession && (visitInfo.newDay || visitInfo.awayHours >= 1)) {
          greetedThisSession = true;
          const season = typeof worldNow === 'function' ? String(worldNow().season || '') : '';
          const freezeNote = visitInfo.freezeUsed ? ' ❄️ Streak Freeze saved your streak!' : '';
          const streakNote = visitInfo.streak > 1 ? ` (${visitInfo.streak}-day streak!)` : '';
          if (typeof showToast === 'function') showToast(`👋 Welcome back!${streakNote}${freezeNote}`);
          if (!state.speechBubble) state.speechBubble = `Welcome back! Good to see you${season ? ` this ${season.toLowerCase()}` : ''}.`;
        }

        const w = keloWalletAmount();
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
        syncDynamicFeed(state, la);
        const newly = evaluateMilestones(keloSideGameState(), la, unlocked, bond);
        if (newly.length) {
          saveUnlocked(unlocked, window.localStorage);
          newly.forEach(m => {
            addMemory(bond, m.id, m.title, m.desc, m.icon);
            addFeedPost(bond, `feed_${m.id}`, `Just unlocked ${m.title}! ${m.desc}.`, m.icon);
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
