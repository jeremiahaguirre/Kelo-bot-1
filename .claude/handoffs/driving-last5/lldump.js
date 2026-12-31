// the rig at (100,-22) with LA: its pose there and the room all round, for the search played in node (lab.js)
const run = `(async () => { const v = state.vehicles.find(q => q.kind === 'lowloader'), home = homeBayFor(v), a = home.rotY || 0; const r0 = await driveVehicle(v, { x: 100, z: -22 }, 'a drive', { stayIn: true });
 const from = { x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, goal = { x: home.x - Math.cos(a) * LL_RUN_IN, z: home.z + Math.sin(a) * LL_RUN_IN, h: a + Math.PI / 2, on: LL_RUN_IN }; const u = vehicleMeshes[v.id].userData;
 const tr = articTracks(v, 160), room = articRoom(v, from, [goal]), roads = drvRoads(); let s = '', x0 = -170, x1 = 230, z0 = -250, z1 = 90, t = performance.now(), rd = '';
 for (let z = z0; z <= z1; z += 0.5) { for (let x = x0; x <= x1; x += 0.5) { s += room(x, z); const i = drvCell(x, z); rd += i < 0 || roads[i] ? 1 : 0; } if (z % 5 === 0) await wait(1); }
 return JSON.stringify({ r0, from, goal, home, ax: u.llAxle, art: u.llArtic, tracks: tr, x0, x1, z0, z1, s, rd }); })()`;
require('fs').writeFileSync(__dirname + '/lldump.json', JSON.stringify({ 'q:lldump': { run, day: 200, hour: 9 } }));
