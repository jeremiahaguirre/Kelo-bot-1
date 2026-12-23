{ const c=farm2NewAnimal('beef'); c.calf=true; c.kg=45; const X=farm2State(); X.herd.push(c); farm2Place3D(); }
await say('scales '+farm2V.big.map(s=>s.sc.toFixed(2)).join());
await step('out',()=>own(()=>farm2Locked(()=>farm2MoveHerd(true))),400000); await step('in',()=>own(()=>farm2Locked(()=>farm2MoveHerd(false))),400000);
