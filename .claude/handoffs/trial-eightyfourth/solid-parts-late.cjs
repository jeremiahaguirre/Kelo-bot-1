// late0 to late23: he lives as he likes, one world hour each (1800 s of the game's clock), on High, with every landmark built and the quarry at work
const play = async ({ step, arg, wait }) => {
  const api = globalThis.keloLongTermApi, lt = api.liveLongTerm(localStorage), ng = globalThis.keloNextGenApi.liveNextGen(localStorage);
  lt.megaCompleted = api.MEGA_PROJECTS.map(p => p.id); lt.masterworks = 1; ng.premiereAttended = ng.convertibleUnlocked = ng.secondPet = true; if (state.quarry) state.quarry.stage = Math.max(5, state.quarry.stage || 0);
  ensureCalendar().epoch -= ((arg.hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; await wait(2000);
  let t = '', still = 0, at = null; const did = [], stood = [], t0 = Date.now();
  await step('free will from ' + arg.hour + ' h, ' + lt.megaCompleted.length + ' landmarks', async () => {
    while (Date.now() - t0 < 1740000) { await wait(1000);
      const p = state.botPos, far = Math.hypot(state.targetPos.x - p.x, state.targetPos.z - p.z);
      if (at && Math.hypot(p.x - at.x, p.z - at.z) < 0.1 && far > 2 && !indoorTrip.active && !state.isSleeping) { if (++still === 30) stood.push(state.moodTitle + ' ' + p.x.toFixed(0) + ',' + p.z.toFixed(0)); } else still = 0; at = { ...p };
      if (state.moodTitle !== t) { t = state.moodTitle; did.push(worldNow().hour.toFixed(1) + ' ' + t); } }
    return did.length + ' things; stood 30 s with a way to go: ' + stood.length + ' ' + stood.slice(0, 4).join('; ') + ' | ' + did.join(' / ').slice(0, 1200); }, 1e9);
};
for (let h = 0; h < 24; h++) module.exports['late' + h] = { play, arg: { freeWill: true, hour: h }, game: 1800, extra: true };
