// (put before a scene for --do of play-check: cat lib.js scene.js > x.js) Into LA; say(text) types in the Talk tab as Jeremiah does; every card, answer and hand is noted
const N = (...a) => window.__notes.push(a.join(' ')), rnd = () => { const p = laHere(); return p.x.toFixed(1) + ',' + p.y.toFixed(2) + ',' + p.z.toFixed(1); };
const until = async (f, s) => { for (let i = 0; i < s * 5; i++) { if (f()) return true; await wait(200); } return false; };
let lastCard = '', lastBot = (state.chatLog || []).length; window.addEventListener('unhandledrejection', e => N('ERR', String(e.reason && e.reason.stack || e.reason).slice(0, 200)));
setInterval(() => {
  const s = state.moodTitle + ' | ' + (typeof carriedObject !== 'undefined' && carriedObject ? 'holds ' + (carriedObject.userData.itemName || 'a thing') : 'empty') + ' | "' + String(state.speechBubble || '').slice(0, 80) + '"';
  const k = s.replace(/about \d+s/, ''); if (k !== lastCard) { lastCard = k; if (laWorld) N('CARD', rnd(), s); }
  const L = state.chatLog || []; if (L.length < lastBot) lastBot = L.length; while (lastBot < L.length) { const m = L[lastBot++]; if (m) N(m.isBot ? 'KELO SAYS' : 'JEREMIAH', String(m.text).slice(0, 220)); }
}, 250);
const say = async text => { document.querySelector('[data-tab="talk"]').click(); await wait(300); const i = document.getElementById('chatInput'); i.focus(); i.value = text; i.dispatchEvent(new Event('input', { bubbles: true })); await wait(200); N('TYPED', text, '| at', rnd(), '|', state.moodTitle); document.getElementById('chatForm').requestSubmit(); await wait(2500); };
const enter = async (life = true) => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); const L = laLife; if (!life) laLife = async () => {}; let g = false; for (let i = 0; i < 400 && !(g = laTripTeleport()); i++) await wait(500); await until(() => laWorld && laTrip.phase === 'la', 60); if (!life) laLife = L; return g; };
const near = async id => { const n = laWorld.places[id].node || laWorld.places[id].door; Object.assign(indoorTrip.pos, { x: n.x + LA_ORIGIN.x, z: n.z + LA_ORIGIN.z, y: n.y ?? LA_CURB }); await wait(400); };
const rode = async (id, s = 260) => { const ok = await until(() => laLifeNow.at === id && !laLifeNow.kuberRiding, s); N(ok ? 'THERE' : 'NOT THERE', id, rnd(), state.moodTitle, 'kubers', laState().kubers || 0); return ok; };
const VIEWS = []; await ensureLaLoaded(); laSetUnlocked(true,'t');
const V = (n, x, y, z, yaw, d) => VIEWS.push([n, { x, y, z, yaw, pitch: 0.05, dist: d }]);
await enter(false); await wait(1000);
const want = [['LA STATION', 7], ['TRACK 1', 7], ['BEACH PARKING', 7], ['STATION PARKING', 9], ['TAXI', 5], ['STATION ↔', 6], ['CASA', 9], ['WHEEL', 7]];
const found = []; laWorld.group.updateMatrixWorld(true); laWorld.group.traverse(m => { const mt = m.material, i = mt && mt.map && mt.map.image; if (!i || !i.__words) return; const w = i.__words.join(' '); const k = want.find(q => w.includes(q[0]) || (q[0] === 'CASA' && w.startsWith('C A S A'))); if (k && !found.some(f => f[0] === k[0])) { const g = m.geometry; g.computeBoundingSphere(); const c = g.boundingSphere.center.clone().applyMatrix4(m.matrixWorld), n = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld); found.push([k[0], c, n, k[1]]); } });
let k = Math.ceil(((window.__clock.now - window.__from) / 1000) / 2); const sec = () => (window.__clock.now - window.__from) / 1000;
for (const [n, c, d, r] of found) for (const s of [1, -1]) { while (sec() < k * 2 + 0.1) await wait(30); k++; window.__cam2 = [c.x + d.x * r * s, c.y + 0.5, c.z + d.z * r * s, c.x, c.y, c.z]; state.moodTitle = n + (s > 0 ? ' front' : ' BACK'); }
while (sec() < k * 2 + 0.1) await wait(30); window.__over = true;
