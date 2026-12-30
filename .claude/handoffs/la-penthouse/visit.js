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
// 3: a night in his penthouse: the way to the bed, down on it, up again
const own = () => true; await ensureLaLoaded(); laPenthouseOwned = own; await laKitsReady(); N('NOTE kit', laPhReady()); await enter(false); state.health = 50; await near('penthouse'); laLifeNow.at = 'penthouse'; const ph = laWorld.penthouse; N('NOTE spots', JSON.stringify(ph.spots, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v), 'half', (ph.half / LA_U).toFixed(2), 'D', (ph.D / LA_U).toFixed(2));
setInterval(() => { if (indoorTrip.inBed) { window.__h = window.__h || 0; if (window.__h++ === 8) { const b = new THREE.Box3().setFromObject(keloGroup), g = ph.g.position; N('NOTE lies', [b.min.x - LA_ORIGIN.x - g.x, b.min.y - g.y, b.min.z - g.z, b.max.x - LA_ORIGIN.x - g.x, b.max.y - g.y, b.max.z - g.z].map(v => (v / LA_U).toFixed(2)).join(' ')); } } }, 1000);
await laVisitPenthouse(laWorld); N('NOTE after', state.moodTitle, 'health', state.health.toFixed(0), 'sit', JSON.stringify(laState().sit)); window.__over = true; return 'done';
