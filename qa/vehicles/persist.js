module.exports = async (page, h) => {
  console.log(JSON.stringify(await h.ev(() => {
    state.worldEdits.push({ id: 'qa-r', type: 'road', pro: true, surface: 'works', stage: 'graded', prog: 1, x: -40, z: -2, toX: -64, toZ: -2, width: RW_LANE_UNITS, at: Date.now() });
    gradePlan(state.worldEdits[state.worldEdits.length - 1]).done = 2; gradeDirty();
    savePersistentBrainStateNow();
    return { keys: Object.keys(localStorage).map(k => k + ':' + String(localStorage.getItem(k)).length), stamp: keloStore.getItem(FRESH_WORLD_KEY) };
  })));
  await h.wait(2000);
  await page.reload(); await h.wait(6000);
  console.log(JSON.stringify(await h.ev(() => ({ n: state.worldEdits.length, g: state.worldEdits.filter(e => e.grade).length, keys: Object.keys(localStorage).map(k => k + ':' + String(localStorage.getItem(k)).length) }))));
};
