// Why the loaded-for-the-road run-in stalls: along via -> fwd, what drvSpotBlocked / ground / grid say.
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const VIA = (process.env.VIA || '49.7,-197.4').split(',').map(Number), FWD = (process.env.FWD || '35.1,-230.4').split(',').map(Number);
(async () => {
  const g = await boot({ port: 8971, seed: 42 });
  const r = await g.page.evaluate(([A, B]) => {
    const out = [];
    for (let k = 0; k <= 10; k++) {
      const x = A[0] + (B[0] - A[0]) * k / 10, z = A[1] + (B[1] - A[1]) * k / 10;
      const obs = (worldObstacles || []).filter(o => obstacleProbe(o, x, z).d < 0.4).map(o => o.part || o.kind || o.name || o.type || '?').slice(0, 3);
      out.push([+x.toFixed(1), +z.toFixed(1), drvBadGround(x, z) ? 'bad' : '', obs.join('/'), typeof drvGridCell === 'function' ? drvGridCell(x, z) : '', +getIslandGroundHeight(x, z).toFixed(2)]);
    }
    return { out, grid: typeof DRV_GRID !== 'undefined' ? JSON.stringify(DRV_GRID).slice(0, 200) : null };
  }, [VIA, FWD]);
  console.log(JSON.stringify(r)); console.log('page errors', g.errors.length); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
