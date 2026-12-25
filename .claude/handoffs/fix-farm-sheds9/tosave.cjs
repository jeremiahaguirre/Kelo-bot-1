// node tosave.cjs <what play.cjs printed of save-old.play.js> <save.json>
const fs = require('fs'), t = fs.readFileSync(process.argv[2], 'utf8'), i = t.indexOf('SAVE{'); if (i < 0) { console.log('no save', t.slice(-300)); process.exit(1); }
const l = t.slice(i + 4).split('\n')[0]; let o; try { o = JSON.parse(l); } catch (e) { o = JSON.parse(JSON.parse('"' + l.replace(/"$/, '') + '"')); } fs.writeFileSync(process.argv[3], JSON.stringify(o)); console.log(Object.keys(o).length, 'keys', t.match(/page errors.*/)[0]);
