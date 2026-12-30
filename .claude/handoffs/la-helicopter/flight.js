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
// A flight from the pad's stair and back (put him on the landing; the way up through the house is the penthouse's): node scripts/play-check.cjs --out <dir> --game 260 --every 5 --hour 11 --do .claude/handoffs/la-helicopter/flight.js
const own = () => true; await ensureLaLoaded(); laPenthouseOwned = own; await laKitsReady(); N('NOTE kits', laPhReady(), Boolean(LA_HELI_KIT.parts)); await enter(false);
const H = laWorld.heli, q = laHeliLocal(H, [LA_HELI.way[0][0], 0, -5.4]); laLifeNow.at = 'penthouse'; Object.assign(indoorTrip.pos, { x: q.x + LA_ORIGIN.x, y: q.y, z: q.z }); await wait(1500);
setInterval(() => { if (laTrip.heli) N('H', H.at.x.toFixed(0), H.at.y.toFixed(1), H.at.z.toFixed(0), 'rpm', H.rpm.toFixed(2), 'door', H.door.toFixed(2), 'gear', H.gear.toFixed(2)); }, 5000);
// (window.CAB: [camera, aim] in the machine's metres, a lens in the cabin with him)
if (window.CAB) laHeliCamFrame = () => { const H = laWorld.heli; camera.position.copy(laHeliWorld(H, ...window.CAB[0])); controls.target.copy(laHeliWorld(H, ...window.CAB[1])); controls.minDistance = 0; if (camera.fov !== 62) { camera.fov = 62; camera.near = 0.05; camera.updateProjectionMatrix(); } return true; };
try { const r = await laHeliFlight(laWorld, window.TOUR || 'downtown'); N('NOTE flown', r, state.moodTitle, JSON.stringify(laState().heliSeen)); } catch (e) { N('ERR', e && e.stack); } window.__over = true; return 'done';
