// node sheets.cjs <dir of a play with --big> [cols=6] [rows=5] [w=312]: contact sheets; a picture in which he stands as in the one before, with the same card, is left out but for every 4th
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), [, , D, C = 6, R = 5, W = 312] = process.argv;
const T = fs.readFileSync(path.join(D, 'log.txt'), 'utf8').split('\n').filter(l => /^[\d.]+s \d+:\d\d /.test(l)), P = []; let last = null, same = 0;
T.forEach((t, i) => { const m = t.match(/^([\d.]+)s (\S+) ([-\d.]+),([-\d.]+),([-\d.]+) ?(.*)$/); if (!m) return; const q = { i, x: +m[3], y: +m[4], z: +m[5], c: m[6].replace(/\d+/g, '') }; const s = last && q.c === last.c && Math.hypot(q.x - last.x, q.y - last.y, q.z - last.z) < 0.6; last = q; if (s && ++same % 4) return; if (!s) same = 0;
  const f = path.join(D, `p-${String(i + 1).padStart(4, '0')}.jpg`), la = q.x > 6000; if (fs.existsSync(f)) P.push({ f, t: `${Math.round(+m[1])}s ${m[2]} ${Math.round(la ? q.x - 12000 : q.x)},${Math.round(q.z)} ${m[6]}`.replace(/[\\%@]/g, ' ') }); });
fs.mkdirSync(path.join(D, 'sheets'), { recursive: true }); const n = C * R; let k = 0;
for (let i = 0; i < P.length; i += n) { const a = []; for (const p of P.slice(i, i + n)) a.push('(', p.f, '-resize', W + 'x', '-background', 'white', '-font', 'DejaVu-Sans', '-pointsize', '10', '-size', W + 'x26', 'caption:' + p.t, '-append', ')');
  execFileSync('montage', ['-', '-tile', C + 'x', '-geometry', '+1+1', '-quality', '80', path.join(D, 'sheets', `s-${String(++k).padStart(3, '0')}.jpg`)], { input: execFileSync('convert', [...a, 'miff:-'], { maxBuffer: 1 << 29 }) }); }
console.log(T.length, 'pictures,', P.length, 'kept,', k, 'sheets');
