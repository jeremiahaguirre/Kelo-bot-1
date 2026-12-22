// An old save: the crates of titanium powder and glass cullet are gone (flUsedUp before d17972a7), their goods still booked
const T = WORKSHOP_SUPPLIES.tiPowder.ask, G = WORKSHOP_SUPPLIES.glassBatch.ask, w = workshopState();
decideNextAction = async () => {};
state.belongings = state.belongings.filter(b => b && b.name !== T && b.name !== G);
const give = (n, c) => state.belongings.push({ name: n, category: c, at: Date.now() - 9 * WORLD_DAY_MS });
give(T, 'material'); give(G, 'material');
['respirator', 'gloves'].forEach(k => give(WORKSHOP_SUPPLIES[k].ask, 'tool')); give('An electric forklift', 'vehicle'); registerVehicle('An electric forklift');
w.kept = { [T.toLowerCase()]: 1, [G.toLowerCase()]: 1, [WORKSHOP_SUPPLIES.respirator.ask.toLowerCase()]: 1, [WORKSHOP_SUPPLIES.gloves.ask.toLowerCase()]: 1 };
w.rack = [null, null]; w.pallets = []; w.known.ebm = { at: Date.now() };
state.knowHow = state.knowHow || {}; state.knowHow.forklift = { at: Date.now(), from: 'probe', how: '' };
await savePersistentBrainState(); return { kept: w.kept };
