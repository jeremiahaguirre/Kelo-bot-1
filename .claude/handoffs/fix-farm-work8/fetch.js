// KEY fetched from the shed, taken to the yard, put back and the tractor parked. DAY=140
const F = farmState(), v = farmMachineOf('VEH'); state.isPracticing = true; const out = [];
out.push(await farmHitch(v, 'KEY')); out.push(await farmDrive(v, farmWorld(52, 22))); out.push(await farmUnhitch()); out.push(await farmPark(v)); state.isPracticing = false; return out.map(q => q === undefined ? 'down' : q).join();
