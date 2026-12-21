const { boot } = require('./boot.cjs');
const [X, Z] = JSON.parse(process.env.PT || '[-10.81,4.97]');
(async () => {
  const g = await boot({ root: process.env.ROOT, port: 8972, seed: 42 });
  const r = await g.page.evaluate(([x, z]) => {
    const from = { x, z }, to = { x: x + 20, z: z + 20 };
    const B = pathBlockedGrid(to, from);
    const col = Math.floor((x - PATH_MIN_X) / PATH_CELL), row = Math.floor((z - PATH_MIN_Z) / PATH_CELL);
    const lines = [];
    for (let r = row - 4; r <= row + 4; r++) { let s = ''; for (let c = col - 4; c <= col + 4; c++) s += (r === row && c === col) ? 'S' : B[r * PATH_COLS + c] ? '#' : '.'; lines.push(s); }
    const touching = worldObstacles.filter(o => !obstacleHoldsTarget(o, to) && obstacleProbe(o, x, z).d < KELO_RADIUS + PATH_MARGIN).map(o => [o.x, o.z, o.r, +obstacleProbe(o, x, z).d.toFixed(3)]);
    const cellC = [PATH_MIN_X + (col + 0.5) * PATH_CELL, PATH_MIN_Z + (row + 0.5) * PATH_CELL];
    return { cell: PATH_CELL, R: KELO_RADIUS + PATH_MARGIN, cellC, lines, touching, pass: !!pathPassRoute(from, to), seg: segmentClear(x, z, to.x, to.z, to) };
  }, [X, Z]);
  console.log(JSON.stringify(r, null, 1)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
