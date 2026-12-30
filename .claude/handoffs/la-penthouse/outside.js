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
// his terrace: the pool, a lounger, the fire (the plan given one after the other), up by the lift first
await ensureLaLoaded(); await laKitsReady(); laPenthouseOwned = () => true; await enter(false); state.unlockedFeatures.swimming = { ...(state.unlockedFeatures.swimming || {}), unlocked: true, lessons: true }; N('NOTE kit', laPhReady(), 'canSwim', canSwim());
await near('penthouse'); laLifeNow.at = 'penthouse'; const ph = laWorld.penthouse; await laPenthouseUp(ph);
let lift = ''; setInterval(() => { const p = indoorTrip.pos, s = Number.isFinite(indoorTrip.pool) ? 'pool k ' + keloSwimState().k.toFixed(2) + ' head over water ' + ((keloHead.getWorldPosition(new THREE.Vector3()).y - indoorTrip.pool) / LA_U).toFixed(2) + ' m' : ''; if (s && s !== lift) { lift = s; N('SWIM', rnd(), s); } }, 2000);
{ // his hand on the rail: how far the palm is from it while he holds it (cm), and every jump with its place
  const v = new THREE.Vector3(); let at = null, best = 1e9, n = 0, near = 0, was = null; setInterval(() => { const g = keloReach.fn && keloReach.walk ? keloReach.fn() : null, q = g && (g.l || g.r); if (q) { const d = Math.min(...[keloLeftHand, keloRightHand].map(h => { keloGroup.updateWorldMatrix(true, true); return keloGroup.localToWorld(keloPalmLocal(h, v)).distanceTo(q); })) / LA_U * 100; n++; if (d < 8) near++; best = Math.min(best, d); at = rnd(); } else if (n) { N('HAND', at, 'nearest', best.toFixed(1), 'cm; within 8 cm', near, 'of', n); n = near = 0; best = 1e9; }
    const p = indoorTrip.pos; if (was && Math.hypot(p.x - was.x, p.z - was.z) > 1.2) N('JUMP', rnd(), Math.hypot(p.x - was.x, p.z - was.z).toFixed(2), state.moodTitle); was = { x: p.x, z: p.z }; }, 100); }
for (const w of (window.__plans || ['swim', 'lounger', 'fire'])) { laPhOutdoorsPlan = () => w; N('NOTE plan', w, 'doors', laWorld.phDoors.map(d => d.open.toFixed(2)).join(' ')); await laPhOutside(laWorld, ph); N('NOTE done', w, rnd()); }
window.__over = true; return 'done';
