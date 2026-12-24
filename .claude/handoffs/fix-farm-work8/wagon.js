// The bales off the hay field to the shed, with the wagon. DAY=200
const X = farm2State(), f = farmState().fields[2]; X.plots.push(f); X.hayId = f.id; f.use = "hay"; f.soil = "seeded"; X.fieldBales = { field: f.id, round: 8, square: 0, q: 0.8 }; X.wagonBales = 0;
state.isPracticing = true; const r = await farm2Locked(() => farm2HaulBales()); state.isPracticing = false; return JSON.stringify(r) + ' ' + X.hay.round;
