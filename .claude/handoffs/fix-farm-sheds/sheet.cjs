// node sheet.cjs out.jpg columns width a.jpg b.jpg ...: a named sheet
const { execFileSync } = require('child_process'), path = require('path'), [,, out, cols, w, ...f] = process.argv, n = f.length, c = Math.min(+cols, n);
if (!n) { console.log("no pictures"); process.exit(1); }
const L = f.map((q, i) => `[${i}:v]scale=${w}:-2,drawtext=text='${path.basename(q, '.jpg')}':fontcolor=yellow:fontsize=20:x=6:y=6:box=1:boxcolor=black@0.5[v${i}]`), h = f.map((_, i) => `[v${i}]`).join('');
const lay = f.map((_, i) => (i % c ? Array(i % c).fill('w0').join('+') : '0') + '_' + (i >= c ? Array(Math.floor(i / c)).fill('h0').join('+') : '0')).join('|');
execFileSync('ffmpeg', ['-v', 'error', '-y', ...f.flatMap(q => ['-i', q]), '-filter_complex', L.join(';') + ';' + (n > 1 ? `${h}xstack=inputs=${n}:layout=${lay}:fill=black` : '[v0]null'), '-frames:v', '1', '-q:v', '4', out]);
