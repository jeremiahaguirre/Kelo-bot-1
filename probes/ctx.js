const { createGameContext, runInCtx, loadScript } = require('/home/user/Kelo-bot-1/tests/harness');
module.exports = () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_LANE_INNER = 2.8, LA_ACTIVITIES = [], LA_U = 1.6;
    var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = {}, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1, LA_ORIGIN = { x: 12000, z: 0 };
    function laOnReady() {}`);
  loadScript(ctx, 'js/lamap.js'); loadScript(ctx, 'js/lapier.js'); loadScript(ctx, 'js/lacoast.js');
  return ctx;
};
