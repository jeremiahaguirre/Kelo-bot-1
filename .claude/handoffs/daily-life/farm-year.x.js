// The farm save with its year running: --save fresh-eyes3b/farm.json --day <day> --do this --keep farm-year.json
const a = farmStartSeason('The farm is built: now the first crop'), b = farm2StartYear('The mixed farm is set up: now its first year');
await wait(9000);
return { day: worldNow().dayOfYear, season: worldNow().season, fields: farmState().fields.map(f => [f.name, f.soil, f.planned, farmOpWanted(f, 'plough')]), a: [a.status, a.step, farmSeasonBlocker(a)], b: [b.status, b.step, farm2YearBlocker(b)], open: agendaOpenTasks().map(t => t.kind + ':' + t.status) };
