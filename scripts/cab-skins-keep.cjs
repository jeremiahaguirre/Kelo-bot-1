// The measured passage of all 30 skins through every cab, kept for tests/cab-skins.test.js: node scripts/cab-skins-keep.cjs <results> [<results of live>] [write]
// <results>: a folder with <cab>.json from scripts/cab-skins.cjs (LIMBS=1), measured on the code as it stands. Without write it only says what is over.
// Whoever changes a table named in `tables` measures the cabs again and writes the new numbers; the test fails until then.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..'), file = path.join(root, 'tests', 'cab-skins.json');
// a table's own text, comments and white space left out: cab by cab, so that the test names the cab
function table(src, name) {
  const s = src.indexOf('const ' + name + ' = {'); if (s < 0) throw new Error('no table ' + name); const a = src.indexOf('{', s); let d = 0, z = a, q = '';
  for (; z < src.length; z++) { const c = src[z]; if (q) { if (c === q) q = ''; continue; } if (c === '/' && src[z + 1] === '/') { z = src.indexOf('\n', z); continue; } if (c === "'" || c === '"') q = c; else if (c === '{') d++; else if (c === '}' && !--d) break; }
  return new Function('return ' + src.slice(a, z + 1))();
}
const TABLES = { KELO_CAB_IN: 'js/kelo-cab.js', KELO_STEP_BALL: 'js/kelo-cab.js', KELO_STEP_ASIDE: 'js/kelo-cab.js', KELO_BOW: 'js/kelo-cab.js', KELO_DOORS: 'js/cabdoors.js' };
const hash = v => crypto.createHash('sha1').update(JSON.stringify(v === undefined ? null : v)).digest('hex').slice(0, 10);
function tablesNow(cabs) { const T = {}; for (const n in TABLES) { const t = table(fs.readFileSync(path.join(root, TABLES[n]), 'utf8'), n); T[n] = Object.fromEntries(cabs.map(c => [c, hash(t[c])])); } return T; }
module.exports = { tablesNow, file };
if (require.main === module) {
  const [dir, live] = process.argv.slice(2).filter(a => a !== 'write'), read = (d, c) => { try { return JSON.parse(fs.readFileSync(path.join(d, c + '.json'), 'utf8')).out; } catch { return null; } }, r1 = v => Math.round(v * 10) / 10;
  const cabs = fs.readdirSync(dir).filter(f => /^\w+\.json$/.test(f)).map(f => f.slice(0, -5)).sort(), M = {}, L = {};
  for (const c of cabs) { M[c] = Object.fromEntries(read(dir, c).map(q => [q.skin, [q.in, q.seat, q.out, q.tin, q.tout].map(r1)])); const l = live && read(live, c); if (l) L[c] = Object.fromEntries(l.map(q => [q.skin, [q.in, q.seat, q.out].map(r1)])); }
  let over = 0; for (const c of cabs) for (const s in M[c]) for (const i of [0, 2]) if (M[c][s][i] > 10) { over++; console.log(c, s, i ? 'out' : 'in', M[c][s][i], L[c] && L[c][s] ? 'live ' + L[c][s][i] : ''); }
  console.log(cabs.length, 'cabs,', over, 'ways over 10 cm');
  if (process.argv.includes('write')) fs.writeFileSync(file, '{\n"what": "cm his head and what he wears is inside the cab, by cab and skin: [in, seated, out, seconds in, seconds out]; written by scripts/cab-skins-keep.cjs",\n"tables": ' + JSON.stringify(tablesNow(cabs)) + ',\n"now": {\n' + cabs.map(c => JSON.stringify(c) + ': ' + JSON.stringify(M[c])).join(',\n') + '\n},\n"live": {\n' + Object.keys(L).map(c => JSON.stringify(c) + ': ' + JSON.stringify(L[c])).join(',\n') + '\n}\n}\n');
}
