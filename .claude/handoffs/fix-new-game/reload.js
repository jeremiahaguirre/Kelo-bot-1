// After a reload of a save in which he is shut in beside his bed: can he walk out? For long.cjs with SAVE=, HOUR as in the save, STOPS=0. Asked at once, and every minute for ten
(async () => { const say = window.__say; decideNextAction = async () => {}; startProject = async () => false; const out = [];
  const P = () => companionPet ? `${companionPet.mode} ${companionPet.pos.x.toFixed(2)},${companionPet.pos.z.toFixed(2)}` : 'no pet';
  for (let i = 0; i < 10; i++) { const p = { ...state.botPos }; findPath(p, { x: 4.2, z: 11.8 }); const way = !currentPathPartial; currentPathKey = ''; say(`MIN ${i} he ${p.x.toFixed(2)},${p.z.toFixed(2)} pet ${P()} way out ${way} hour ${worldNow().hour.toFixed(1)} night ${worldNow().isNight} squares ${solidYard.put} inOf ${Boolean(solid.inOf)}`); out.push(way); await wait(60000); }
  const ok = await Promise.race([walkThere({ x: 4.2, z: 11.8 }, 'the lake'), wait(120000).then(() => 'TIME')]); say(`WALKS OUT ${ok}`); return out; })()
