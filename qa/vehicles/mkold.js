// On the main (pre-cab) code: give him vehicles and an old-style road (no grade), a diary line; save and dump the storage
const fs = require('fs');
module.exports = async (page, h) => {
  await h.ev(() => {
    ['Dump truck', 'Excavator', 'A motor grader with a 14 ft moldboard'].forEach(n => { state.toolInventory.push(n); registerVehicle(n); });
    state.vehicles.forEach(v => { v.fuel = 60; });
    state.worldEdits.push({ id: 'road-old-1', type: 'road', pro: true, surface: 'works', stage: 'graded', prog: 1, x: -40, z: -2, toX: -64, toZ: -2, width: RW_LANE_UNITS, at: Date.now() });
    state.diaryEntries.unshift({ time: 'old save', location: 'test', mood: 'test', text: 'Dear Diary, an old save.' });
    savePersistentBrainStateNow();
  });
  await h.wait(1500);
  fs.writeFileSync(__dirname + '/oldsave.json', JSON.stringify(await h.ev(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))));
  // a second load on the same code stamps nothing new; dump again after a reload so the fresh-start stamp is in it
  await page.reload(); await h.wait(6000);
  await h.ev(() => { state.isCollectingMail = true; state.worldEdits.push({ id: 'road-old-1', type: 'road', pro: true, surface: 'works', stage: 'graded', prog: 1, x: -40, z: -2, toX: -64, toZ: -2, width: RW_LANE_UNITS, at: Date.now() }); savePersistentBrainStateNow(); });
  await h.wait(1500);
  fs.writeFileSync(__dirname + '/oldsave.json', JSON.stringify(await h.ev(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])))));
  console.log('old save written', JSON.stringify(await h.ev(() => ({ v: state.vehicles.length, e: state.worldEdits.length, d: state.diaryEntries.length }))));
};
