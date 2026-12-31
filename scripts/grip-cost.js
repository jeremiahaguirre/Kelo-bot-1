// What his self-shutting fist (js/kelo-grip.js) costs, in a page of scripts/perf-same.cjs: both hands sent round over whatever is before him, so that it looks again and
// again (the worst case; a hand that stays asks once). Frames with it and without it in turn, and its own calls by themselves.
//   SEE="$(cat scripts/grip-cost.js)" LOG=1 node scripts/perf-same.cjs <site> <site> high town,hall,kitchen 1 1
(async () => {
  const f = keloGrabFor, C = window.__clock, own = []; let on = true, now = 0, asked = 0, n = 0; scene.traverse(o => { if (o.isMesh) n++; });
  keloGrabFor = function (...a) { if (!on) return null; const t = C.real(); try { return f.apply(this, a); } finally { now += C.real() - t; asked++; } };
  const V = (s, t) => { const q = keloGroup.rotation.y, x = s * 0.5 + 0.2 * Math.sin(t * 3), z = 1 + 0.2 * Math.cos(t * 3); return new THREE.Vector3(keloGroup.position.x + x * Math.cos(q) + z * Math.sin(q), keloGroup.position.y + 1.5 + 0.2 * Math.sin(t * 2), keloGroup.position.z - x * Math.sin(q) + z * Math.cos(q)); };
  setKeloReach(() => { const t = C.now / 1000; return { l: V(-1, t), r: V(1, t) }; }, 9e6, { held: true });
  await __frames(60, 1000 / 60); own.length = asked = 0;
  const r = [[], []]; for (let k = 0; k < 24; k++) { on = k % 2 === 0; for (let i = 0; i < 20; i++) { now = 0; const w = (await __frames(1, 1000 / 60))[0][0]; if (i > 1) r[on ? 0 : 1].push(w); if (on) own.push(now); } }
  const s = v => v.slice().sort((a, b) => a - b), q = (v, p) => +(s(v)[Math.floor((v.length - 1) * p)] || 0).toFixed(2), mean = v => +(v.reduce((a, b) => a + b, 0) / (v.length || 1)).toFixed(3);
  keloGrabFor = f; setKeloReach(null);
  return { meshes: n, asked, frameWith: [mean(r[0]), q(r[0], .5), q(r[0], .95), q(r[0], 1)], frameWithout: [mean(r[1]), q(r[1], .5), q(r[1], .95), q(r[1], 1)], answers: [keloGrab.L.kind, keloGrab.R.kind], own: [mean(own), q(own, .5), q(own, .95), q(own, 1)] };
})()
