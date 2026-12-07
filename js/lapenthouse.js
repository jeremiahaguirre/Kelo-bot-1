// Kelo-bot-1 — js/lapenthouse.js
// Loaded after js/longterm-ui.js. His dream: the penthouse at the top of a downtown LA tower (the LA place
// 'penthouse', built by the LA scripts). Nobody buys it for him: once the LA Expansion is unlocked and he has
// saved enough, buying it is one of the long goals he may choose for himself in his normal goal pipeline
// (js/goals.js weighs it against everything else he could do; with his needs low he does not take it up).
// When he does, he takes the train to LA with a ticket like any trip, walks to the tower's lobby and up by
// lift (laGoTo('penthouse')), and pays from his wallet (walletSpend, a ledger entry). Only then is it his
// (laLoftUnlocked in the long-term save, the field's old name). Locked LA, too little money, no penthouse in
// LA yet, or a payment that fails: nothing changes.

const PENTHOUSE_PLACE = 'penthouse';
const PENTHOUSE_ACTIVITY = 'penthouse:buy';
const PENTHOUSE_TRIP_MS = 30 * 60000;   // how long the goal step waits for the trip and the purchase

function penthouseLongTerm() {
      const api = globalThis.keloLongTermApi;
      return api && typeof window !== 'undefined' ? { api, lt: api.loadLongTerm(window.localStorage) } : null;
    }
function penthouseOwned() { const L = penthouseLongTerm(); return !!(L && L.lt.laLoftUnlocked); }
function penthousePrice() { const L = penthouseLongTerm(); return L && L.lt.savingsGoal ? Number(L.lt.savingsGoal.target) || 0 : 0; }
function penthouseLaOn() { return typeof laUnlocked === 'function' ? laUnlocked() : !!(state.unlockedFeatures && state.unlockedFeatures.laExpansion); }
function penthouseAffordable() {
      const price = penthousePrice();
      if (!(price > 0)) return false;
      if (typeof walletCanAfford === 'function') return walletCanAfford(price);
      return typeof keloWalletAmount === 'function' && keloWalletAmount() >= price;
    }
// Could he choose it now? LA unlocked, not his yet, the money saved, and he is not hungry or worn out
function penthouseChoosable() {
      if (!penthouseLaOn() || penthouseOwned() || !penthouseAffordable()) return false;
      return (Number(state.fullness) || 0) > 35 && (Number(state.health) || 0) > 35;
    }

// In LA: to the tower, up to the top, and pay. True only when it is his.
async function penthouseBuyInLa(W) {
      const L = penthouseLongTerm();
      if (!L || L.lt.laLoftUnlocked || !penthouseLaOn()) return false;
      const price = penthousePrice(), name = L.lt.savingsGoal.title;
      if (!W || !W.places || !W.places[PENTHOUSE_PLACE] || typeof laGoTo !== 'function') {
        state.speechBubble = `I came to see the ${name}, but I can't find its tower in LA yet.`;
        return false;
      }
      state.moodEmoji = '🏙️';
      state.moodTitle = `Going to the ${name}`;
      const there = await laGoTo(PENTHOUSE_PLACE, W);
      if (!there) { state.speechBubble = `I couldn't get to the ${name} today.`; return false; }
      if (typeof walletSpend !== 'function' || !walletSpend(price, name, 'la')) {
        state.speechBubble = `I looked round the ${name}, but I don't have the $${price} for it after all.`;
        return false;
      }
      L.lt.laLoftUnlocked = true;
      L.lt.penthouseBoughtAt = Date.now();
      L.api.saveLongTerm(L.lt, window.localStorage);
      state.moodTitle = `Bought the ${name}`;
      state.speechBubble = `It's mine. I saved for this ${name}, and I just paid $${price} for it.`;
      if (Array.isArray(state.diaryEntries)) {
        state.diaryEntries.unshift({ time: 'A Dream Come True', location: `the ${name}`, mood: `🏙️ Bought the ${name}`, vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I took the train to LA, rode the lift to the top of the tower and bought the ${name} for $${price}, money I saved myself. I stood at the window for a long time.` });
      }
      if (typeof showToast === 'function') showToast(`🏙️ Kelo-1 bought the ${name}`);
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
// The LA activity that does it (only ever picked when he asks for it: weight 0)
function penthouseRegisterActivity() {
      if (typeof LA_ACTIVITIES === 'undefined' || LA_ACTIVITIES.some(a => a.key === PENTHOUSE_ACTIVITY)) return;
      LA_ACTIVITIES.push({ key: PENTHOUSE_ACTIVITY, place: PENTHOUSE_PLACE, weight: () => 0, run: W => penthouseBuyInLa(W) });
    }

// The goal step: to LA for it (the train and its ticket, js/latrip.js), the purchase there, and wait for it
async function penthouseTrip(why) {
      if (penthouseOwned()) return true;
      if (!penthouseLaOn()) return 'la-locked';
      if (!penthouseAffordable()) return 'no-money';
      if (typeof ensureLaLoaded === 'function') { try { await ensureLaLoaded(); } catch (e) { return 'no-la'; } }
      penthouseRegisterActivity();
      if (typeof window !== 'undefined') window._laWantActivity = PENTHOUSE_ACTIVITY;
      const L = penthouseLongTerm(), name = L ? L.lt.savingsGoal.title : 'penthouse';
      state.speechBubble = `I've saved enough for the ${name}. I'm going to LA to buy it.`;
      if (!(typeof laTrip !== 'undefined' && laTrip.phase === 'la')) {
        if (typeof laTripStart !== 'function') return 'no-la';
        const started = await laTripStart(why || `Buying the ${name}`);
        if (started === false) { if (typeof window !== 'undefined' && window._laWantActivity === PENTHOUSE_ACTIVITY) window._laWantActivity = null; return 'no-trip'; }
      }
      const t0 = Date.now();
      while (!penthouseOwned() && Date.now() - t0 < PENTHOUSE_TRIP_MS) {
        // the trip is over (he came home) without buying it
        if (typeof laTrip !== 'undefined' && laTrip.phase === 'home' && Date.now() - t0 > 5000) break;
        await new Promise(r => setTimeout(r, 2000));
      }
      return penthouseOwned() ? true : 'not-bought';
    }

if (typeof registerGoalAction === 'function') {
  registerGoalAction('penthouse', {
    key: () => 'la',
    label: () => 'go to LA and buy the penthouse',
    done: () => penthouseOwned(),
    run: (t, g) => penthouseTrip(g && g.title)
  });
}
if (typeof registerGoalTemplate === 'function') {
  registerGoalTemplate('la-penthouse', {
    emoji: '🏙️', base: 0.55, repeatAfterDays: 3,
    keywords: /\b(penthouse|skyscraper|los angeles|\bla\b|city view|downtown)\b/i,
    title: () => { const L = penthouseLongTerm(); return `Buy my ${L ? L.lt.savingsGoal.title : 'LA penthouse'}`; },
    why: () => 'I saved for it myself, and I want a home high above the city',
    params: () => (penthouseChoosable() ? {} : null),
    stages: () => [{ name: 'To LA and up the tower', tasks: [{ do: 'penthouse' }] }]
  });
}
