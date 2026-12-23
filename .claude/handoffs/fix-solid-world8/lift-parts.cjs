const P0 = require('../../../scripts/solid-parts.cjs');
const play = async a => { wsChooseFloorRoute = () => 'lift'; const { step, wait } = a; buildWorkshop3D();
  const all = Object.values(WORKSHOP_MACHINES).filter(d => d.at && (d.building || 'shop') === 'shop'), k = f => all.filter(d => d.floor === f).map(d => d.key)[0], o = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos };
  const stops = [[k(1), 1], [k(2), 2], [k(3), 3], [k(2), 2], [k(1), 1]].map(([key, floor]) => ({ key, floor, act: async () => { await wait(800); return true; } }));
  await step('by lift 1 2 3 2 1', async () => JSON.stringify(await goIntoWorkshop({ title: 'x', stops })), 700000); };
module.exports = { lift: { play, game: 900 } };
