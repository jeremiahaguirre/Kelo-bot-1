const PICK = ["pierLemonade", "pierPretzels", "pierTackle", "foodStalls"];
// 1b: the Places list in LA, through its own button; every LA place pressed; a picture 0.2 s before each 4th second, 3.5 s after the press (--every 4)
await enter(false); await wait(1000); const btn = document.getElementById('btnPlaces'), list = document.getElementById('explorePlacesList'), sec = () => (window.__clock.now - window.__from) / 1000; if (window.EDGE) state.weather = state.weather;
btn.click(); await wait(400); const txt = [...list.querySelectorAll('button')].map(b => b.textContent.trim());
const missing = Object.values(laWorld.places).filter(p => p.id !== 'stationBridge' && !txt.some(t => t.toLowerCase().includes(String(p.name).replace(/^the /i, '').toLowerCase()))).map(p => p.name); N('NOTE missing', missing.length, missing.join(', '));
const V = new THREE.Vector3(), labels = explorePlaces().filter(p => p.world === 'la' && (typeof PICK === 'undefined' || PICK.includes(p.laId || 'overview'))); let k = Math.ceil(sec() / 4);
for (const p of labels) { while (sec() < k * 4 + 0.15) await wait(30); if (list.closest('.hidden')) { btn.click(); await wait(100); } const b = [...list.querySelectorAll('button')].find(x => x.textContent.includes(p.name)); if (!b) { N('NOTE', p.name, 'NO BUTTON'); continue; } b.click(); state.moodTitle = p.name; k++;
  while (sec() < k * 4 - 0.3) await wait(30); V.set(p.x, p.y || LA_CURB + 1, p.z).project(camera); N('PLACE', p.name, V.x.toFixed(2), V.y.toFixed(2), Math.abs(V.x) > 1 || Math.abs(V.y) > 1 || V.z > 1 ? 'NOTE NOT IN PICTURE' : 'in'); }
await wait(400); window.__over = true; return labels.length;
