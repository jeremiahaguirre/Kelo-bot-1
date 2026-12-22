// A trailer hitch: cut on the plasma table, then welded at the studio by the game's own follow-up. A game hour is 6 s here
// (the cut and the beads are short); gear and supplies given, free will paused.
for (let i = 0; i < 60 && !keloIsFree(); i++) await wait(100);
inSnow = () => false; wsWorldHourMs = () => 6000; const R = { says: [], big: [], err: [] };
['steelPlate', 'plasmaKit', 'migWire', 'shieldGas', 'weldHelmet', 'gloves'].forEach(k => state.toolInventory.push(WORKSHOP_SUPPLIES[k].ask));
['A welding hood with an auto-darkening lens', 'A pair of leather welding gloves', 'A 75/25 argon-CO2 shielding gas cylinder', 'A spool of ER70S-6 MIG wire (0.030 inch)', 'A bundle of mild steel stock (square tube, angle, flat bar and plate)'].forEach(n => state.toolInventory.push(n));
Object.assign(weldSetupState(), { cylinder: 'A 75/25 argon-CO2 shielding gas cylinder', wire: 'A spool of ER70S-6 MIG wire (0.030 inch)', regulator: true, hoses: { gas: true, gun: true, clamp: true }, flow: 25, hoodAt: 'cart', glovesAt: 'cart' }); syncWeldRig();
const at = { at: Date.now() }; state.jobKnowledge = Object.assign(state.jobKnowledge || {}, { weld_mig: at }); Object.assign(workshopState().known, { plasma: at, migtig: at, garage: at });
let cut = null; const t0 = performance.now(), made = () => (state.workshop.made || []).map(m => [m.name, m.from]); let last = null, tail = 0;
makerShopRun('garage', { make: 'trailer hitch' }, 'Live').then(r => cut = r, e => cut = 'threw ' + e.message);
while (performance.now() - t0 < 480000) { await keloNextFrame(); const s = state.moodTitle, k = keloGroup.position; if (R.says[R.says.length - 1] !== s) { R.says.push(s); log(r2((performance.now() - t0) / 1000), s); }
  if (last && Math.hypot(k.x - last.x, k.z - last.z) > 0.6 && !state.riding) R.big.push([s, r2(Math.hypot(k.x - last.x, k.z - last.z))]); last = k.clone(); if (cut !== null && cut !== true) break; if (made().some(m => /hitch/.test(m[0])) && ++tail > 200) break; }
return { cut, made: made().slice(0, 4), big: R.big, wallet: state.wallet && state.wallet.balance, say: state.speechBubble };
