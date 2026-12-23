({ late, built }) => {
  const api = globalThis.keloLongTermApi, lt = api.liveLongTerm(localStorage), ng = globalThis.keloNextGenApi.liveNextGen(localStorage); if (built) api.MEGA_PROJECTS.forEach(p => { lt.megaProgress[p.id] = Math.min(built, p.steps - 1); });
  if (late) { lt.megaCompleted = api.MEGA_PROJECTS.map(p => p.id); lt.masterworks = 1; lt.laGigs = 1; lt.laFilms = lt.laFilms && lt.laFilms.length ? lt.laFilms : ['A film']; ng.premiereAttended = ng.convertibleUnlocked = ng.secondPet = true; if (state.quarry) state.quarry.stage = Math.max(5, state.quarry.stage || 0); }
}