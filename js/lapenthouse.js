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
const PENTHOUSE_TRIP_MS = 30 * 60000;   // the longest the goal step waits for the trip and the purchase
const PENTHOUSE_SAVED_BOOST = 4;          // once the money is saved it is what he most wants (his own savings goal): far ahead of the rest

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

// What came of the last purchase attempt in LA (set by the LA activity, read by the goal step): 'bought',
// 'no-tower' (no penthouse in LA yet), 'not-reached' (he could not get there), 'no-money' (at the tower he
// could not pay, e.g. he spent some of it in LA first), or null while nothing is known yet
let penthouseOutcome = null;

// In LA: to the tower and pay there. True only when it is his. Every line he says matches what happened:
// with the tower's lift sequence (laPenthouseViewing, js/ladowntown.js) he rides up, looks round and pays
// up there; without it he only gets as far as the tower.
async function penthouseBuyInLa(W) {
      const L = penthouseLongTerm();
      if (!L || L.lt.laLoftUnlocked || !penthouseLaOn()) { penthouseOutcome = L && L.lt.laLoftUnlocked ? 'bought' : 'not-reached'; return false; }
      const price = penthousePrice(), name = L.lt.savingsGoal.title;
      if (!W || !W.places || !W.places[PENTHOUSE_PLACE] || typeof laGoTo !== 'function') {
        state.speechBubble = `I came to see the ${name}, but I can't find its tower in LA yet.`;
        penthouseOutcome = 'no-tower';
        return false;
      }
      state.moodEmoji = '🏙️';
      state.moodTitle = `Going to the ${name}`;
      const there = await laGoTo(PENTHOUSE_PLACE, W);
      if (!there) { state.speechBubble = `I couldn't get to the ${name}'s tower today.`; penthouseOutcome = 'not-reached'; return false; }
      // the payment, made where he stands when it happens (at the top after a look round, or at the tower)
      let viewed = false;
      const pay = () => {
        if (typeof walletSpend !== 'function' || !walletSpend(price, name, 'la')) {
          state.speechBubble = `${viewed ? `I looked round the ${name}` : `I got to the ${name}'s tower`}, but I don't have the $${price} for it any more.`;
          return false;
        }
        L.lt.laLoftUnlocked = true;
        L.lt.penthouseBoughtAt = Date.now();
        L.api.saveLongTerm(L.lt, window.localStorage);
        state.moodTitle = `Bought the ${name}`;
        state.speechBubble = `It's mine. I saved for this ${name}, and I just paid $${price} for it.`;
        return true;
      };
      // up the tower to see it first, and pay up there (js/ladowntown.js laPenthouseViewing: the lobby, the
      // central lift, out into the penthouse and a look round); without that sequence, at the tower
      let paid;
      if (typeof laPenthouseViewing === 'function') {
        const r = await laPenthouseViewing(W, () => { viewed = true; return pay(); });
        paid = !!(r && r.paid);
        if (r && !r.up && !paid) { state.speechBubble = `I couldn't get up to the ${name} today.`; penthouseOutcome = 'not-reached'; return false; }
      } else paid = pay();
      if (!paid) { penthouseOutcome = 'no-money'; return false; }
      penthouseOutcome = 'bought';
      if (Array.isArray(state.diaryEntries)) {
        state.diaryEntries.unshift({ time: 'A Dream Come True', location: `the ${name}`, mood: `🏙️ Bought the ${name}`, vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: viewed
            ? `Dear Diary, I took the train to LA, went in through the lobby of Tower B and rode the lift to the top. I looked round the ${name}, out at the ocean, and bought it there for $${price}, money I saved myself.`
            : `Dear Diary, I took the train to LA, went to the ${name}'s tower and bought it for $${price}, money I saved myself.` });
      }
      if (typeof showToast === 'function') showToast(`🏙️ Kelo-1 bought the ${name}`);
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
// The LA activity that does it: when he is there with the money for it he buys it then (he came home first and rode back nine minutes later to buy it)
function penthouseRegisterActivity() {
      if (typeof LA_ACTIVITIES === 'undefined' || LA_ACTIVITIES.some(a => a.key === PENTHOUSE_ACTIVITY)) return;
      LA_ACTIVITIES.push({ key: PENTHOUSE_ACTIVITY, place: PENTHOUSE_PLACE, weight: () => (!penthouseOwned() && penthouseAffordable() ? 4 : 0), run: W => penthouseBuyInLa(W) });
    }

// When he can set out for it: by day, and not twice in a day. Until then the goal waits, instead of trying every four minutes and ending at once (35 times in a day, BUG-749)
function penthouseTripFrom(now = Date.now()) {
      if (typeof laTrip !== 'undefined' && laTrip.phase !== 'home') return 0;
      const h = typeof worldNow === 'function' ? worldNow().hour : 12, last = typeof laState === 'function' ? Number(laState().lastTripAt) || 0 : 0;
      const rested = last && last <= now ? last + 6 * 3600000 : 0, at = Math.max(now, rested), hAt = (h + (at - now) / 1800000) % 24;
      const from = at + (hAt < 7 ? 7 - hAt : hAt > 17 ? 31 - hAt : 0) * 1800000;
      return from > now + 1000 ? from : 0;
    }

// The goal step: to LA for it (the train and its ticket, js/latrip.js), the purchase there, and it ends as
// soon as the outcome is known. A trip that will not start right now (he is riding, indoors, busy) is not a
// failure: false, so the goal waits a little and tries again. He says he is going only once he is on his way.
async function penthouseTrip(why) {
      if (penthouseOwned()) return true;
      if (!penthouseLaOn()) return 'la-locked';
      if (!penthouseAffordable()) return 'no-money';
      // (by day: he was home at 22:13 and on the train again at 22:44 to buy it; nor twice in a day; false: the goal waits and asks again)
      if (penthouseTripFrom()) return false;
      if (typeof ensureLaLoaded === 'function') { try { await ensureLaLoaded(); } catch (e) { return false; } }
      penthouseRegisterActivity();
      penthouseOutcome = null;
      const L = penthouseLongTerm(), name = L ? L.lt.savingsGoal.title : 'LA penthouse';
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const inLa = () => typeof laTrip !== 'undefined' && laTrip.phase !== 'home';
      if (typeof window !== 'undefined') window._laWantActivity = PENTHOUSE_ACTIVITY;
      if (!inLa()) {
        if (typeof laTripStart !== 'function') return false;
        let settled = null;
        const trip = laTripStart(why || `Buying the ${name}`);
        Promise.resolve(trip).then(r => { settled = r === false ? 'refused' : 'ok'; }, () => { settled = 'refused'; });
        const t0 = Date.now();
        while (!inLa() && settled === null && Date.now() - t0 < 15000) await wait(250);
        if (settled === 'refused' || (!inLa() && settled === null)) {
          if (typeof window !== 'undefined' && window._laWantActivity === PENTHOUSE_ACTIVITY) window._laWantActivity = null;
          return false;
        }
      }
      if (!penthouseOutcome) state.speechBubble = `I've saved enough for the ${name}. I'm on my way to LA to buy it.`;
      const t0 = Date.now();
      while (!penthouseOutcome && !penthouseOwned() && Date.now() - t0 < PENTHOUSE_TRIP_MS) {
        if (!inLa() && Date.now() - t0 > 3000) break;   // the trip ended without getting to it
        await wait(1000);
      }
      if (penthouseOwned()) return true;
      if (typeof window !== 'undefined' && window._laWantActivity === PENTHOUSE_ACTIVITY) window._laWantActivity = null;
      return penthouseOutcome && penthouseOutcome !== 'bought' ? penthouseOutcome : 'not-bought';
    }

if (typeof registerGoalAction === 'function') {
  registerGoalAction('penthouse', {
    key: () => 'penthouse',
    label: () => 'going to LA to buy the penthouse',
    done: () => penthouseOwned(),
    blocker: () => { const from = !penthouseOwned() && penthouseLaOn() && penthouseAffordable() ? penthouseTripFrom() : 0; return from ? { type: 'time', label: 'the next morning train to LA', until: from } : null; },
    run: (t, g) => penthouseTrip(g && g.title)
  });
}
if (typeof registerGoalTemplate === 'function') {
  registerGoalTemplate('la-penthouse', {
    // (once he has saved enough it is what he most wants: his own savings goal)
    emoji: '🏙️', base: 0.55, repeatAfterDays: 3, dream: true,
    keywords: /\b(penthouse|skyscraper|los angeles|\bla\b|city view|downtown)\b/i,
    title: () => { const L = penthouseLongTerm(); return `Buy my ${L ? L.lt.savingsGoal.title : 'LA penthouse'}`; },
    why: () => 'I saved for it myself, and I want a home high above the city',
    params: () => (penthouseChoosable() ? { boost: PENTHOUSE_SAVED_BOOST } : null),
    // (the purchase is the goal: if it cannot be done, the goal is not reached, js/goals.js essential)
    stages: () => [{ name: 'To LA and buy it', tasks: [{ do: 'penthouse', essential: true }] }]
  });
}
