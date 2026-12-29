// tries looks at LA places side by side: VIEWS = [[name, { x, z, y, yaw, pitch, dist }], ...] in LA's own frame, two seconds each (--every 2)
await enter(false); await wait(1000); const sec = () => (window.__clock.now - window.__from) / 1000; let k = Math.ceil(sec() / 2);
for (const [n, v] of VIEWS) { while (sec() < k * 2 + 0.1) await wait(30); k++; const s = { target: new THREE.Vector3(LA_ORIGIN.x + v.x, v.y, LA_ORIGIN.z + v.z), yaw: v.yaw, pitch: v.pitch, dist: v.dist };
  state.cameraMode = 'explore'; state.followCam = false; exploreCam.fly = null; exploreCam.driving = true; exploreCam.cur = exploreCopy(s); exploreCam.goal = exploreCopy(s); exploreCam.high = s.target.clone(); exploreCam.adj = null; state.moodTitle = n + ' ' + JSON.stringify(v); }
while (sec() < k * 2 + 0.1) await wait(30); window.__over = true;
