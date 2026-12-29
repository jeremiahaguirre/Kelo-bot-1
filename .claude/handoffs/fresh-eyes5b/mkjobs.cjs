// node mkjobs.cjs <jobs.json of dumpjobs.cjs> <out.x.js> <prep> <cap s> "key" "key" ... : jobs of scripts/all-jobs-list.cjs one after the other, for --do of play-check.
// Notes START / END of each, and ten times a second whether head and both hands can be seen (JOB line: seconds by clip: hands hidden behind his back or a thing)
const L = require('../../../scripts/all-jobs-list.cjs'), fs = require('fs'), [from, out, prep, cap, ...keys] = process.argv.slice(2), J = JSON.parse(fs.readFileSync(from)); keys.forEach(k => { if (!J[k]) throw new Error('no job ' + k); });
fs.writeFileSync(out, `window.__pre = ${L.prepare.toString()};
const N = (...a) => window.__notes.push(a.join(' ')), W = window; W.wait = wait; W.__put = put; W.free = async (s = 120) => { for (let i = 0; i < s * 5 && !keloIsFree(); i++) await wait(200); return keloIsFree(); };
W.again = async f => { let r; for (let i = 0; i < 60; i++) { state.isPracticing = true; try { r = await f(); } finally { state.isPracticing = false; } if (r === true || r === false || r && typeof r === 'object') return r; await wait(500); } return r; };
W.parcel = (name, category) => { state.mailbox.push({ id: 'p' + Date.now(), name, category, from: 'a friend', kind: 'item', at: Date.now() }); };
await __pre(${JSON.stringify(prep)}, wait, put, {}); await wait(3000);
let T = {}; setInterval(() => { const c = keloClip.cur, k = (c ? c.A.name + (c.phase === 'loop' ? '' : '*') : '-') + (state.isWalking ? ' walk' : ''), t = T[k] = T[k] || { s: 0, back: 0, hid: 0, head: 0 }; if (!fcamView.on || state.cameraMode !== 'follow') return; t.s += 0.1;
  const P = { x: camera.position.x, y: camera.position.y, z: camera.position.z }, w = new THREE.Vector3(), h = [keloRightHand, keloLeftHand].map(x => { x.getWorldPosition(w); return [fcamSightBack(P, w), fcamSightLine(P, w, 0.35) >= 1]; });
  if (h.every(q => q[0])) t.back += 0.1; if (h.every(q => q[0] || q[1])) t.hid += 0.1; if (fcamSightLine(P, keloHead.getWorldPosition(w), 0.5) >= 1) t.head += 0.1; }, 100);
for (const [key, run] of [${keys.map(k => `[${JSON.stringify(k)}, async () => (${J[k].run})]`).join(',\n')}]) { await W.free(); state.isBusy = false; T = {}; N('START', key); let r;
  try { r = await Promise.race([run(), wait(${cap} * 1000).then(() => 'time up')]); } catch (e) { r = 'ERROR ' + String(e && e.stack || e).slice(0, 200); }
  N('END', key, JSON.stringify(r)); N('JOB', key, Object.entries(T).filter(([, t]) => t.s > 1).map(([k, t]) => k + ' ' + t.s.toFixed(0) + 's back ' + t.back.toFixed(1) + ' hid ' + t.hid.toFixed(1) + ' head ' + t.head.toFixed(1)).join(' | ')); }
window.__over = true; return 1;
`);
