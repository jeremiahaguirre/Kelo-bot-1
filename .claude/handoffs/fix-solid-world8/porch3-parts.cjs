const play = async ({ step, wait }) => {
  const at = { x: HOUSE.x + 1.45, z: HOUSE.z + HOUSE.d / 2 + 1.05 }, L = { x: HOUSE.x - 1.45, z: at.z }, mat = { x: HOUSE.x, z: at.z };
  const starts = { gloves: [-6.6, -10.8], corner: [-8.3, -10.0], stepside: [-7.9, -9.7], stepwest: [-11.1, -9.7], wgloves: [-12.4, -10.8] }, ends = { shovel: at, left: L, mat };
  for (const [e, t] of Object.entries(ends)) for (const [n, [x, z]] of Object.entries(starts)) {
    state.botPos = { x, z }; state.targetPos = { x, z }; state.isBusy = true; await wait(4500);
    const g = a => +a.toFixed(1), held = worldObstacles.filter(o => !o.drawn && obstacleHoldsTarget(o, t)).length, dr = worldObstacles.filter(o => o.drawn && Math.hypot(o.x - t.x, o.z - t.z) < 1.2).length, way = findPath({ x, z }, t).map(q => g(q.x) + ',' + g(q.z)).join(' ');
    await step(e + ' from ' + n, async () => { const ok = await choreGo(t.x, t.z, 0.2, 40000); return (ok ? 'there ' : 'false ') + g(state.botPos.x) + ',' + g(state.botPos.z) + ' circles dropped ' + held + ' drawn near ' + dr + ' way ' + way; }, 60000);
  }
};
module.exports = { porch: { play, game: 1200 } };
