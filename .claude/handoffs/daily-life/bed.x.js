// the sheet onto the router's bed with the forklift, by itself: play-check's JUMP lines show whether he is in the seat at once (BUG-749)
runAutonomousLifeTick = () => {}; await wait(3000);
if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); }
const v = theForklift(); v.charge = 95; state.knowHow = state.knowHow || {}; state.knowHow.forklift = { at: Date.now(), from: 'probe', how: '' }; renderVehicles3D();
const say = (k, o) => window.__notes.push('BED ' + k + ' ' + JSON.stringify(o));
(async () => { while (!keloIsFree()) await wait(500); say('there', await forkliftSupplyDelivery('R1', 'plywood sheet stock', null, { sheet: {} })); while (!keloIsFree()) await wait(500); say('on the bed', await forkliftSheetToBed('R1')); say('says', state.speechBubble); })();
return 'ready';
