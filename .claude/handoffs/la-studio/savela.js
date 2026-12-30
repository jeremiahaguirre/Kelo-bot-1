// A save made in LA (on live's build): he is there, has money and one film
if (!await enter(false)) return 'never in LA'; await wait(3000); state.wallet.balance = 1234.5; const L = laState(); L.roles = L.roles || []; N('SUM made', laTrip.phase, state.wallet.balance, JSON.stringify(state.botPos), 'unlocked', laUnlocked()); saveState(); await wait(2000); window.__over = true; return 'over';
