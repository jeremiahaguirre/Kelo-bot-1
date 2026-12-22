// One drive (or a few) of the pickup from a spot to a goal, nothing drawn: result, notes, track, what stands near where it stopped.
//   ROOT=<_site> DRIVES="69,-20,1.57>30,-8;..." [NAME="A pickup truck"] node .claude/handoffs/fix-driving-next-drive.cjs
const path = require('path'), { serve, boot } = require('../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.env.ROOT)), { browser, page, errors } = await boot(srv, { level: 'low', nodraw: true, settle: 2000 });
  const r = await page.evaluate(async ([D, NAME]) => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), R = x => +x.toFixed(1), out = [], t0 = performance.now(), s = () => R((performance.now() - t0) / 1000);
    decideNextAction = async () => {}; scheduleReturnHome = () => {}; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; if (typeof readyToOperate === 'function') readyToOperate = () => true;
    let notes = []; const n = drvNote; drvNote = function (k, x) { notes.push(s() + ' ' + k + ' ' + JSON.stringify(x || '').slice(0, 120)); return n.apply(this, arguments); };
    for (let i = 0; i < 300 && !keloIsFree(); i++) await wait(100);
    const v = (state.vehicles || []).find(x => x.name === NAME) || registerVehicle(NAME); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100);
    for (const d of D.split(';')) {
      const [a, b] = d.split('>').map(q => q.split(',').map(Number)); v.x = a[0]; v.z = a[1]; v.rotY = a[2] || 0; v.fuel = 100; renderVehicles3D(); await wait(300); const sp = boardingSpot(v); state.botPos = { x: sp.x, z: sp.z }; state.targetPos = { ...sp }; notes = []; const track = [], iv = setInterval(() => track.push([R(state.botPos.x), R(state.botPos.z), R(state.botRotY)].join()), 700), f = s();
      const ok = await Promise.race([driveVehicle(v, { x: b[0], z: b[1] }, 'x'), wait(120000).then(() => 'time up')]); clearInterval(iv); const p = { x: v.x, z: v.z };
      out.push({ d, ok, secs: R(s() - f), at: [R(p.x), R(p.z)], notes, track, near: ok === true ? [] : worldObstacles.map(o => [R(obstacleProbe(o, p.x, p.z).d), o.building || o.kind || o.what || (o.parkedMachine ? 'machine ' + o.parkedMachine : 'solid'), R(o.x), R(o.z), R(o.hw || o.r || 0), R(o.hd || 0)]).filter(o => o[0] < 6).sort((x, y) => x[0] - y[0]).slice(0, 8),
        bad: ok === true ? '' : [...Array(17)].map((_, j) => [...Array(25)].map((_, i) => { const x = Math.round(p.x) - 12 + i, z = Math.round(p.z) - 8 + j; return drvBadGround(x, z) ? '#' : worldObstacles.some(o => obstacleProbe(o, x, z).d < 0.3) ? 'O' : (drvRoads()[drvCell(x, z)] ? '=' : '.'); }).join('')).join('\n') });
      if (ok === 'time up') break;
    }
    return out;
  }, [process.env.DRIVES, process.env.NAME || 'A pickup truck']);
  for (const q of r) { console.log(q.d, q.ok, q.secs + ' s', 'at', q.at.join()); if (q.ok !== true || process.env.ALL) console.log(' notes', q.notes.join(' ; ').slice(0, 2500), '\n track', q.track.join(' ').slice(0, 1200), '\n near', JSON.stringify(q.near), '\n' + q.bad); }
  console.log('page errors', errors.length); await browser.close(); srv.close(); process.exit(0);
})();
