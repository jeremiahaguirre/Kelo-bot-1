// what he does in the rooms, one after the other (window.__uses: which), each cut to 9 s: his hands' distance from what they are on, jumps
await ensureLaLoaded(); await laKitsReady(); laPenthouseOwned = () => true; await enter(false);
await near('penthouse'); laLifeNow.at = 'penthouse'; const ph = laWorld.penthouse; await laPenthouseUp(ph); { const j = jobMs; jobMs = (k, ...a) => k === 'la.penthouse.room' ? 9000 : j(k, ...a); }
{ const v = new THREE.Vector3(); let D = [], was = null, cur = ''; setInterval(() => { const g = keloReach.fn ? keloReach.fn() : null, q = g && [g.l, g.r].filter(Boolean); if (state.moodTitle !== cur) { if (D.length > 5) { D.sort((a, b) => a - b); N('HANDS', cur, 'median', D[D.length >> 1].toFixed(1), 'worst tenth', D[Math.floor(D.length * 0.9)].toFixed(1), 'cm, n', D.length); } D = []; cur = state.moodTitle; }
  if (q && q.length) { keloGroup.updateWorldMatrix(true, true); const H = [keloLeftHand, keloRightHand].map(h => h.getWorldPosition(new THREE.Vector3())); for (const p of q) D.push(Math.min(...H.map(h => h.distanceTo(p))) / LA_U * 100); }
  const p = indoorTrip.pos; if (was && Math.hypot(p.x - was.x, p.z - was.z) > 1.7) N('JUMP', rnd(), Math.hypot(p.x - was.x, p.z - was.z).toFixed(2), state.moodTitle); was = { x: p.x, z: p.z }; }, 100); }
const list = __USES__; await laWalkLocal([laPhAt(ph, ph.spots.hall)], 1.4); let at = 'hall'; for (const id of list) { at = await laPhUse(laWorld, ph, LA_PH_USES.find(u => u.id === id), at); N('NOTE did', id, 'at', at); }
window.__over = true; return 'done';
