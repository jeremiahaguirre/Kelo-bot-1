module.exports = async (page, h) => {
  await h.wait(5000);
  console.log('PARK', JSON.stringify(await h.ev(() => ({ v: state.vehicles.map(v => [v.kind, v.x, v.z, +(v.rotY || 0).toFixed(2)]), V: state.machineParkV, obs: worldObstacles.filter(o => o.parkedMachine).length }))));
};
