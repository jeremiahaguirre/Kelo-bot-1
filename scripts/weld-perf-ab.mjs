// What a frame costs while he welds, one built site against another: two scenes of scripts/weld-look.cjs held open (HOT=), 40 frames of the one, then 40 of
// the other, the one not measured standing still; nothing else may run. Script time (nothing drawn) and the time of a drawn picture, medians of all turns.
//   PERFAB=1 SEAM=1 HOT=7001 SITE=<A> node scripts/weld-look.cjs <out> mig 13 high eyes &   the same with 7002 and <B>; when both say "hot":
//   node scripts/weld-perf-ab.mjs 7001 7002 [turns=14]
const [a, b, turns = '14'] = process.argv.slice(2), ask = async (p, body) => { const t = await (await fetch('http://localhost:' + p, { method: 'POST', body })).text(); if (t.startsWith('ERR')) throw new Error(t); return JSON.parse(t); };
const PRE = `(()=>{ if (window.__ab) return 1; const raf = window.requestAnimationFrame, W = [], an = animateDiorama; window.__ab = { on: false, js: [] }; state.cameraMode = 'follow';
  window.requestAnimationFrame = f => { if (__ab.on) raf(f); else W.push(f); }; __ab.go = v => { __ab.on = v; if (v) W.splice(0).forEach(f => raf(f)); };
  const real = Performance.prototype.now.bind(performance); __ab.real = real; animateDiorama = function (...q) { const t = real(); try { return an.apply(this, q); } finally { __ab.js.push(real() - t); } }; return 1; })()`;
const RUN = `(async()=>{ const A = __ab; A.js.length = 0; __nodraw = true; A.go(true); while (A.js.length < 44) await __step(); const js = A.js.slice(4); const gl = renderer.getContext(), px = new Uint8Array(4), d = []; A.go(false); const q = weldRig.arcAt; camera.position.set(q.x + 0.95, q.y + 0.64, q.z + 4.3); camera.lookAt(q.x, q.y + 0.1, q.z); camera.updateMatrixWorld();   // (both from the very same spot: two follow cameras 20 cm apart see another picture)
  for (let i = 0; i < 4; i++) { __nodraw = false; const t = A.real(); postComposer ? postComposer.render() : renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); d.push(A.real() - t); __nodraw = true; } return { js, d: d.slice(1), u: __u }; })()`;
const med = v => { v = v.slice().sort((x, y) => x - y); return v[v.length >> 1]; }, out = { [a]: { js: [], d: [] }, [b]: { js: [], d: [] } };
await ask(a, PRE); await ask(b, PRE); for (const p of [a, b]) await ask(p, RUN);
for (let i = 0; i < +turns; i++) for (const p of i % 2 ? [b, a] : [a, b]) { const r = await ask(p, RUN); out[p].js.push(...r.js); out[p].d.push(...r.d); if (r.u > 1.5) throw new Error('the bead is over'); }
for (const k of ['js', 'd']) console.log(k === 'js' ? 'script ms a frame' : 'a drawn picture ms', med(out[a][k]).toFixed(2), med(out[b][k]).toFixed(2), ((med(out[b][k]) / med(out[a][k]) - 1) * 100).toFixed(1) + ' %');
