const play = async ({ step, wait, own, arg }) => {
  state.belongings.push({ name: 'An electric snow blower', category: 'tool' }, ...(arg.mower ? [{ name: 'An electric lawn mower', category: 'tool' }] : [])); await wait(9000); const M = choreMachines.blower;
  M.x = CHORE_BAY.blower; M.z = CHORE_SHELTER.z; M.ry = Math.PI; if (M.group) { M.group.position.set(M.x, getAnalyticalGroundHeight(M.x, M.z), M.z); M.group.rotation.y = M.ry; } choreMachineSave(M, 'shelter'); choreMachineObstacle(M, true); await wait(6000);
  for (const [n, x, z] of [['street', 5, -6], ['west', -4, -14], ['east', 12, -14], ['north', 4, -24]]) { state.botPos = { x, z }; state.targetPos = { x, z }; await wait(5000); const M = choreMachines.blower, a = choreHoldSpot(M, 1.5), b = choreHoldSpot(M);
    await step('grab from ' + n + ' M ' + [M.x, M.z, M.ry].map(v => v.toFixed(2)) + ' a ' + [a.x, a.z].map(v => v.toFixed(2)) + ' b ' + [b.x, b.z].map(v => v.toFixed(2)) + ' way ' + findPath({ x, z }, a).map(q => q.x.toFixed(1) + ',' + q.z.toFixed(1)).join(' '), async () => { state.isBusy = true; let r; try { r = await choreGrab(M); } finally { if (M.held) choreRelease(M, 'shelter'); state.isBusy = false; } return r + ' at ' + state.botPos.x.toFixed(2) + ',' + state.botPos.z.toFixed(2); }, 150000); }
  await step('clear', () => own(async () => JSON.stringify(await clearTheSnow()) + ' at ' + state.botPos.x.toFixed(2) + ',' + state.botPos.z.toFixed(2)), 900000);
};
module.exports = { blow: { play, arg: { day: 355 }, game: 1200 }, blowm: { play, arg: { day: 355, mower: true }, game: 1200 } };
