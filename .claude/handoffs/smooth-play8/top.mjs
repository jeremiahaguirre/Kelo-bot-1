// The biggest functions of one build: node top.mjs <json> [play regex] [n]   (hitches.cjs --share 1): ms a frame with all below, and by itself
import fs from 'fs'; const [f, re = '.', n = 50] = process.argv.slice(2), J = JSON.parse(fs.readFileSync(f)), R = new RegExp(re), o = {}; let fr = 0;
for (const k in J.share) if (R.test(k)) { fr += J.by[k][0]; for (const q in J.share[k]) o[q] = (o[q] || 0) + J.share[k][q]; }
const T = Object.entries(o).map(([k, v]) => [k, v / fr]).sort((a, b) => b[1] - a[1]), A = T.filter(q => !q[0].startsWith('self:')).slice(0, n), B = T.filter(q => q[0].startsWith('self:')).slice(0, n);
A.forEach((q, i) => console.log(q[0].slice(0, 34).padEnd(35), q[1].toFixed(2).padStart(6), '   ', (B[i] || [''])[0].slice(5, 39).padEnd(35), B[i] ? B[i][1].toFixed(2).padStart(6) : ''));
