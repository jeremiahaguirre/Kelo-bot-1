await ensureLaLoaded(); laSetUnlocked(true, "test"); laSurfDay = () => 2.3; const st0 = solidTripEnd;
solidTripEnd = (t, there) => { if (!there) window.__notes.push('HELD at ' + [t.pos.x - LA_ORIGIN.x, t.pos.z - LA_ORIGIN.z].map(v => v.toFixed(2)) + ' | ' + state.moodTitle); return st0(t, there); };
laPickActivity = (f => W => { const a = f(W); window.__notes.push('PICK ' + (a && a.key)); return a; })(laPickActivity);
{ const w0 = console.warn; console.warn = (...a) => { window.__notes.push('WARN ' + a.map(String).join(' ').slice(0, 220)); w0(...a); }; } walletState().balance = 500; window._laWantActivity = 'coast:pacificSurf';
if (laTripTeleport() === false) return 'no way in';
laSurfNow.day = 2.3; laSurfNow.heights.clear(); laSurfDay = () => 2.3; laJobLeft = () => 0;
if (true) { const s = () => laWorld.shops.pacificSurf; for (let i = 0; i < 3000; i++) { await wait(100); if (!laWorld || !s() || laWorld.inside !== 'pacificSurf') continue; const l = s().g.worldToLocal(new THREE.Vector3(indoorTrip.pos.x, indoorTrip.pos.y, indoorTrip.pos.z)); if (l.z < -6) break; }
 const b = new THREE.Mesh(new THREE.BoxGeometry(8, 3, 0.6), new THREE.MeshStandardMaterial({ color: 0xff0000 })); b.name = 'test-wall'; b.position.set(0, 1.5, -0.95); s().g.add(b); laOnLayers(b); b.updateMatrixWorld(true); window.__notes.push('WALL up'); }
for (let i = 0; i < 60000; i++) { await wait(500); if (!laLifeNow.did.length || laLifeNow.did[laLifeNow.did.length - 1] !== 'coast:pacificSurf') { if (!true) continue; } if (!true || laLifeNow.did.length) break; } return 'did ' + laLifeNow.did.join(', ') + ' board ' + !!carriedObject + ' paid ' + laState().surfPaid;
