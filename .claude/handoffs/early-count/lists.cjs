// node lists.cjs: every entry of final/part1-4.txt once, in the order the early count plays them, in lists of about 1.5 h (two pages at a time, 45 s to open + 0.28 real s for a second of the game's clock). l01.txt... in this folder
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '../trial-update4c/final'), rd = f => fs.readFileSync(path.join(F, f), 'utf8').split('\n').filter(Boolean), T = {};
for (const i of [1, 2, 3, 4]) for (const [k, e] of Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname, `../live-count/live-${i}.json`))).entries)) T[k] = e.s;
const all = [1, 2, 3, 4].flatMap(i => rd(`part${i}.txt`)), r = k => 45 + 0.28 * (Number.isFinite(T[k]) ? T[k] : 300);
// (played already on code with 0165efee: the tows, join20 and join21; the heavy wrecker's garage jobs, join23; the grown game's 125, join21, are lists of their own)
const late = k => /^tow:/.test(k) || /^garage:.*heavy wrecker/.test(k), P = [/^(garage|fuel|drive|scooter|parts|skill:(driving|operating|flying|riding|running|boating))/, /^round:/, /^(quarry|road|haul|farmland|farmbuild|shape|deed:(pit|vein))|^do:(refuelWith|returnVehicleHome|runAsphaltPlant|runBatchPlant|fuelDepotRefuel|loadingBayRun|forklift\w*|pave\w*|pourConcrete.*|farmHaulSupplies|raiseHill.*|digAt|clearTheSnow|mowTheLawn|flyB\w*|goBoating|learnToFly|solarBringHome|lineBringIn)$/, /^farm/, /^trip:/];
const rank = k => late(k) ? 98 : /^la[ :]/.test(k) ? 50 : (i => i < 0 ? 40 : i)(P.findIndex(p => p.test(k)));
const by = {}; for (const k of all) (by[rank(k)] = by[rank(k)] || []).push(k);
const L = [[]]; let t = 0; for (const g of Object.keys(by).map(Number).sort((a, b) => a - b)) for (const k of by[g]) { if (L.at(-1).length >= 80 || t + r(k) / 2 > 5700) { L.push([]); t = 0; } L.at(-1).push(k); t += r(k) / 2; }
if (new Set(L.flat()).size !== all.length) throw new Error('lost one or twice');
L.forEach((l, i) => { fs.writeFileSync(path.join(__dirname, `l${String(i + 1).padStart(2, '0')}.txt`), l.join('\n') + '\n'); console.log(i + 1, l.length, (l.reduce((a, k) => a + r(k), 0) / 7200).toFixed(1) + ' h', l[0], '...', l.at(-1)); }); console.log(all.length);
