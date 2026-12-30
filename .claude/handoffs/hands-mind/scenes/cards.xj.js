// The cards no job of the list comes to (scripts/hands-cards.json), each started where it shows. XJ=<this file> node scripts/all-jobs.cjs --hands 1 --looks 1 --at 3,12 --only '^xk:' --out <dir>
const farm = (run, o = {}) => ({ prep: 'farm', run: `(async () => { const X = farm2State(), F = farmState(); ${run} })()`, ...o });
module.exports = {
  'xk:orchard': farm("X.orchard.planted.apple = X.orchard.planted.cherry = 0; X.orchard.trellisRows = 0; farm2Place3D(); return farm2Locked(() => farm2PlantOrchard());", { day: 110 }),
  'xk:hay by hand': farm("F.owned.mixer = false; X.bunk = 0; return farm2Locked(() => farm2FeedCattle());"),
  'xk:cows from the mixer': farm("F.bins.corn = { t: 5 }; F.bins.wheat = { t: 5 }; X.bunk = 0; return farm2Locked(() => farm2FeedCattle());"),
  'xk:layer mash': farm("F.bins.corn = { t: 5 }; F.bins.wheat = { t: 9 }; F.stock.layer = 5000; X.feeder = 0; return farm2Locked(() => farm2FeedHens());"),
  'xk:gate hinge': farm("return farm2Locked(() => farmShedWeld());"),
  'xk:can of diesel': { run: "(async () => { const v = findVehicle('truck'); v.fuel = 60; return fuelByCans(v, 'diesel', { trips: 1 }); })()" },
  'xk:crate by hand': { run: "(async () => { state.poCrate = { what: 'a table saw', at: Date.now(), name: 'A table saw' }; await wait(4000); return poCrateCarryByHand(); })()" },
  'xk:fill a hole': { run: "(async () => { const q = chooseDigSpot(), s = { id: 'dig-x', x: q.x, z: q.z, depth: 1.2, dirt: 1.2, finds: [], startedAt: Date.now(), pile: pileSideFor(q.x, q.z) || undefined }; state.digSites.unshift(s); await wait(2000); state.isPracticing = true; try { return await fillDigSite(s); } finally { state.isPracticing = false; } })()" },
  'xk:jackhammer': { run: "(async () => { state.toolInventory.push('A jackhammer'); const q = chooseDigSpot(), s = { id: 'dig-x', x: q.x, z: q.z, depth: 1.8, dirt: 1.8, finds: [], startedAt: Date.now(), pile: pileSideFor(q.x, q.z) || undefined }; state.digSites.unshift(s); await wait(2000); return digAt(s.x, s.z); })()" },
  'xk:cat': { run: "(async () => { disposeCompanionPet(); state.unlockedFeatures.pet = { at: Date.now(), name: 'Miso', kind: 'cat' }; for (let i = 0; i < 40 && !(companionPet && companionPet.kind === 'cat'); i++) await wait(500); return playFetch(); })()" },
  'xk:survey kit': { prep: 'farmbare', run: "(async () => { const F = farmState(); F.surveyed = false; state.toolInventory.push('A survey kit: total station, tripod and prism pole'); state.isPracticing = true; try { return await farmDoSurvey({ id: 'x', step: 1 }); } finally { state.isPracticing = false; } })()" }
};
