import re
S='SCRATCH/'
k=open(S+'job-oil.x.js').read()
i=k.index('const f0 = N.length;'); head=k[:i]; tail=k[i:]
j=tail.index('r = await (async () => {'); e=tail.index('; } catch (e) {')
def job(n,prep,expr):
  h=head if not prep else head.replace('await prep("", wait','await prep("%s", wait'%prep); assert prep=='' or h!=head
  open(S+f'job-{n}.x.js','w').write(h+tail[:j]+'r = await ('+expr+')'+tail[e:])
job('kitchen','','cookAMeal()'); job('barn','farm','farm2Locked(() => farm2HealthCheck())')
job('fout','farm',"farm2Locked(async () => { const F = farmState(); await wait(3000); put(356.2, -44.5); await wait(4000); farmLife.boots = false; return farmHouseOut(); })")
job('rooms','farm',"farm2Locked(async () => { await wait(3000); put(351.1, -44.2); await wait(4000); const o = []; for (const [x, z] of [[356.2, -44.5], [346.9, -44.1], [356.2, -44.5], [351.1, -44.2]]) { o.push(await farmGo({ x, z }, 60000, 0.5)); await wait(1500); } return o; })")
job('net','',"(async () => { const o = [], L = TOWN_LOCATIONS, c = { x: L.cyber.x, z: L.cyber.z }, p = { x: L.post_office.x, z: L.post_office.z }, m = { x: L.museum ? L.museum.x : MAP_LAYOUT.museum.x, z: L.museum ? L.museum.z : MAP_LAYOUT.museum.z }; N.push('AT ' + JSON.stringify([c, p, m])); put(24, 4); await wait(2500); for (const q of [c, { x: 24, z: 4 }, c, p, c, { x: 2, z: -20 }, c, m, { x: -4, z: -20 }]) { N.push('LEG ' + JSON.stringify(q)); o.push(await walkTo(q)); await wait(1200); } return o; })()")
