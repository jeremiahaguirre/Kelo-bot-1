// The night: his pet goes to its rug, he sleeps, and walks out in the morning; three nights. For long.cjs with HOUR=21.5
(async () => { const say = window.__say, out = []; state.unlockedFeatures = { ...(state.unlockedFeatures || {}), pet: { at: Date.now(), kind: 'dog', name: 'Biscuit' } }; buildPet3D(); for (let i = 0; i < 3; i++) {
  state.fullness = state.hydration = state.energy = 95; for (let k = 0; k < 200 && !companionPet.group.userData.blenderModel; k++) await wait(100);
  await free(900); const rug = companionHomeSpot('rug');
  state.health = 60; const s = await Promise.race([goToSleep('Sleepy'), wait(600000).then(() => 'TIME')]);
  // (it lies on its rug as he wakes up beside his bed, and has for a minute)
  Object.assign(companionPet.pos, rug); Object.assign(companionPet, { mode: 'rest', restHere: false }); for (let k = 0; k < 120; k++) { state.isWalking = false; await wait(500); }
  const P = () => `${companionPet.mode} ${companionPet.pos.x.toFixed(2)},${companionPet.pos.z.toFixed(2)} lie ${companionPet.lie.toFixed(2)} off its rug ${Math.hypot(companionPet.pos.x - rug.x, companionPet.pos.z - rug.z).toFixed(2)}`; say(`slept ${s}, pet ${P()}`);
  let least = 9, close = 0; const watch = setInterval(() => { const d = Math.hypot(companionPet.pos.x - state.botPos.x, companionPet.pos.z - state.botPos.z); least = Math.min(least, d); if (d < 0.8) close += 0.033; }, 33);
  const from = { ...state.botPos }, t0 = Date.now(), ok = await Promise.race([walkThere({ x: 4.2, z: 11.8 }, 'the lake'), wait(300000).then(() => 'TIME')]); clearInterval(watch);
  say(`NIGHT ${i} out: ${ok} in ${Math.round((Date.now() - t0) / 1000)} s from ${from.x.toFixed(2)},${from.z.toFixed(2)}, nearest to the pet ${least.toFixed(2)}, under 0.8 for ${close.toFixed(1)} s, ${JSON.stringify(state.walkBlocked && state.walkBlocked.why)}, net ${typeof solidShut === 'undefined' ? '-' : JSON.stringify(solidShut.log)}`); out.push(ok); await wait(60000); say('pet later ' + P());
  ensureCalendar().epoch -= ((21.5 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; } return out; })()
