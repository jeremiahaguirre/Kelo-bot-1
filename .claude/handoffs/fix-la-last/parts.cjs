// MYPARTS for fix-solid-world7/hooked.sh: he buys one thing after the other in one of LA's shops (arg.items: ids of its catalog)
const O = require('../../../scripts/solid-parts-out.cjs');
const play = new Function('return async ({ step, arg, wait, free, own, S }) => {' + O.laEnter + O.laPut
  + 'laJobLeft = () => 0; put(arg.shop); await wait(300); for (const id of arg.items) { walletState().balance = 5000; laState().bought = []; laState().bag = [];'
  + 'await step("buy " + id, async () => { const r = await laShopVisit(arg.shop, id); const b = laState().bag.concat(laState().bought).some(q => q.id === id); return b ? "done" : "NOT REACHED, " + r; }, 200000); } }')();
const P = (shop, ...items) => ({ play, arg: { shop, items }, game: 900 });
module.exports = {
  'buy-surf': P('pacificSurf', 'ps-boogie', 'ps-board', 'ps-tee', 'ps-wax'),
  'buy-beach1': P('beachGear', 'cb-umbrella', 'cb-towel', 'cb-ball', 'cb-bucket'), 'buy-beach2': P('beachGear', 'cb-shades', 'cb-cap', 'cb-visor', 'cb-cooler'),
  'buy-bright': P('brightByte', 'bb-drone', 'bb-phones', 'bb-watch', 'bb-handheld', 'bb-speaker')
};
Object.assign(module.exports, { 'buy-boogie': P('pacificSurf', 'ps-boogie'), 'buy-umbrella': P('beachGear', 'cb-umbrella'), 'buy-ball': P('beachGear', 'cb-ball'), 'buy-cooler': P('beachGear', 'cb-cooler') });
Object.assign(module.exports, { 'buy-casa': P('casaLuz', 'cl-vase', 'cl-lantern', 'cl-planter', 'cl-throw', 'cl-rug'), 'buy-star': P('starLane', 'sl-globe', 'sl-magnet', 'sl-mug', 'sl-clapper', 'sl-postcards', 'sl-tee'), 'buy-sunset': P('sunsetThreads', 'st-fedora', 'st-cap', 'st-shades', 'st-scarf') });
// The office shift at its full length, from its first task to its pay (arg.job: 0 to 3; 2 is the longest, 120 game minutes)
const office = new Function('return async ({ step, arg, wait, free, own, S }) => {' + O.laEnter + O.laPut + 'put("officeTower"); await wait(300); laState().shift = { job: arg.job, step: 0, done: 0 }; const b = walletBalance(), n = laState().officeShifts || 0; await step("the whole shift", async () => { const r = await laOfficeShift(laWorld); return (r === true && (laState().officeShifts || 0) === n + 1 && !laState().shift ? "done" : "NOT REACHED, " + r) + ", paid " + (walletBalance() - b); }, 1e8); }')();
module.exports['office-full'] = { play: office, arg: { job: 2 }, game: 2400 };
