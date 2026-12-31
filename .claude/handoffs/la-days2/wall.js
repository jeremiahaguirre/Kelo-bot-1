// The big shops from inside behind him, the roof on: no slanted sun on the walls (js/lashops.js laShadowRoom)
if (!await enter(false)) return 'never in LA'; await wait(300); const W = laWorld; if (typeof laStreetRooms === 'function') await laStreetRooms(W);
for (const id of ['sunsetThreads', 'brightByte', 'casaLuz', 'starLane']) { const s = W.shops[id], S = (x, z, y) => { const p = laShopToLocal(s, x, z); return { x: p.x, z: p.z, y: y === undefined ? LA_CURB + 0.05 : y }; }; await near(id); state.moodTitle = id; laShowRoomOf(s, true); await laWalkLocal([S(s.entryIn ? s.entryIn.x : 0, 2, LA_CURB), S(s.entryIn ? s.entryIn.x : 0, -5)]); await wait(4500); N('SUM', id, 'range', sunLight.shadow.camera.right); laShowRoomOf(s, false); }
window.__over = true; return 'seen';
