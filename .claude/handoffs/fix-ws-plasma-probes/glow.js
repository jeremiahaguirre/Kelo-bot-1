// The plates beside the bead: laid on the joint's place, a bead run along the seam in 6 s, then cooling. Shots at 6, 11 and 30 s.
wsShowFloor1(true); await wait(2500); const j = weldRig.joint; weldLocal(j.userData.cx, WELD_JOINT.y - 0.008, WELD_JOINT.z, j.position); j.visible = true; j.updateMatrixWorld(true); weldRig.beadFrame = j;
const a = weldLocal(WELD_JOINT.x0, WELD_JOINT.y, WELD_JOINT.z), c = weldLocal(WELD_JOINT.x1, WELD_JOINT.y, WELD_JOINT.z), eye = V(a.x - 0.05, a.y + 0.55, a.z + 0.45), at = V((a.x + c.x) / 2, a.y, a.z);
const t0 = performance.now(); let n = 0; const N = 45, fr = [];
while (n < N) { await keloNextFrame(); const k = Math.min(N, Math.floor((performance.now() - t0) / 6000 * N)); for (; n < k; n++) addWeldRipple(a.x + (c.x - a.x) * n / N, a.z); }
const pic = async nm => { await shootW(nm, eye, at, 45); return weldHotSpots.map(h => r2(h.heat)); }; const R = { hot: await pic('glow-0s') }; await wait(5000); R.five = await pic('glow-5s'); await wait(18000); R.cold = await pic('glow-23s'); return R;
