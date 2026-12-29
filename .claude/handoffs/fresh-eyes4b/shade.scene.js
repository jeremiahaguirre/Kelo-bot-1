// he stands at the places where a wall in shade was black, turned four ways (garden, NetNode's front, the Storehouse's front), a picture each
const turn = (x, z, a) => { put(x, z); state.botRotY = a; keloGroup.rotation.y = a; };
const spots = [[-10.6, 0, 'garden'], [2.5, 6.7, 'netnode'], [8.4, -10.5, 'storehouse']], A = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
for (const [x, z, n] of spots) for (const a of A) { const t = setInterval(() => turn(x, z, a), 30); await wait(100); state.moodTitle = n + ' ' + a.toFixed(1); exploreCam.goal.yaw = exploreCam.cur.yaw = a + Math.PI; fcamJumpToKelo && 0; await wait(3900); clearInterval(t); }
window.__over = true; return 1;
