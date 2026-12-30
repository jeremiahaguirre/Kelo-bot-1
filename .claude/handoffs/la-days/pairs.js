// The same spots on any build (nothing in here that only one has): the nine crossings straight from above, then the pairs for the sheet
if (!await enter(false)) return 'never in LA'; await wait(2500); const W = laWorld, RW9 = renderWorld, k9 = { p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 45 };
renderWorld = () => { const v = window.__spot; if (!v || !window.__pic) return RW9(); k9.p.copy(camera.position); k9.q.copy(camera.quaternion); k9.f = camera.fov; camera.fov = 45; camera.updateProjectionMatrix(); camera.position.set(v[0] + LA_ORIGIN.x, v[1], v[2] + LA_ORIGIN.z); camera.lookAt(v[3] + LA_ORIGIN.x, v[4], v[5] + LA_ORIGIN.z); camera.updateMatrixWorld(true); RW9(); camera.position.copy(k9.p); camera.quaternion.copy(k9.q); camera.fov = k9.f; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); };
const see = async (n, v, at) => { state.moodTitle = n; if (at) { Object.assign(indoorTrip.pos, { x: at[0] + LA_ORIGIN.x, z: at[1] + LA_ORIGIN.z, y: at[2] ?? LA_CURB }); if (at.length > 3) laFace(at[3]); } window.__spot = v; await wait(4300); }, cs = W.streets.crossings, L = laLot('cafe'), pe = (x, z) => laPierPt({ x, z }), pv = W.pierEnd.pav, zc = (pv.z0 + pv.z1) / 2;
for (const c of cs) await see(`above ${Math.round(c.x)},${Math.round(c.z)}`, [c.x, 66, c.z + 0.1, c.x, 0, c.z]);
const t = cs.find(c => Math.round(c.x) === 258 && Math.round(c.z) === 191), k = cs.find(c => Math.round(c.x) === 96 && Math.round(c.z) === 41);
await see('Station Street at Ocean Avenue', [t.x - 5.6, 5, t.z - 48, t.x - 4, 0, t.z], [t.x - 40, t.z - 20]);
await see('a corner on Studio Way', [k.x + 24, 6, k.z + 22, k.x + 11, 0, k.z + 10], [k.x + 12.8, k.z + 12.8, LA_CURB, -2.3]);
await see('Cafe Solana', [L.x0 - 5.5, 3.6, L.cz + 3.2, L.x0 + 6, 2.3, L.cz - 0.6], [L.x0 + 4.9, L.cz, LA_CURB + 0.05, Math.PI / 2]);
const a = pe(pv.x1 + 15, zc + 4), b = pe(pv.x1, zc); await see('the old carousel at the end of the pier', [a.x, W.pierEnd.Y + 3.2, a.z, b.x, W.pierEnd.Y + 2.6, b.z], [a.x + 6, a.z, W.pierEnd.Y]);
const wc = W.wheel.c; await see('the Ferris wheel', [wc.x + 8, W.pierEnd.Y + 3.4, wc.z + 11, wc.x, W.pierEnd.Y + 3.2, wc.z], [wc.x + 14, wc.z + 14, W.pierEnd.Y]);
window.__spot = null; await near('park'); laParkVisit(W); if (await until(() => /Sitting in/.test(state.moodTitle), 90)) { await wait(5000); const p = laHere(); window.__spot = [p.x + 4.2, 1.5, p.z - 3.6, p.x, 1.0, p.z]; state.moodTitle = 'Sitting in the park, near'; await wait(9000); }
window.__over = true; return 'seen';
