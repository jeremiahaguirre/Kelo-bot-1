try { return await (async () => {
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

const SKIN = 'classic', WANT = 'st-jacket-denim', KEEP = false;
// 1d: Sunset Threads: SKIN, WANT (a garment's id), KEEP (bought and worn on the street, or hung back). Then a stop on the pavement, seen from the front and the back
const def = KELO_SKINS.find(s => s.id === SKIN); if (!def) return 'no skin ' + SKIN; if (KELO_SKIN_BY_ID[SKIN].model) await loadKeloSkinFile(SKIN); equipKeloSkinLook(SKIN, true); state.skins = { owned: [SKIN], equipped: SKIN, purchases: [] };
await enter(false); await near('sunsetThreads'); state.wallet.balance = 400; const m0 = state.wallet.balance; let R = Math.random; const jl = laJobLeft; laJobLeft = (k, t) => (k === 'la.shop.tryon' ? Math.min(jl(k, t), Math.max(0, 12000 - (Date.now() - t))) : jl(k, t));   // (a shorter look in the mirror, for the check only)
const M = new THREE.Vector3(); const rw = Math.random; Math.random = () => { const v = rw(); return /shoulders|side|length|see/.test(state.speechBubble || '') ? (KEEP ? v * 0.6 : 0.7 + v * 0.3) : v; };
const r = await laShopVisit('sunsetThreads', WANT); Math.random = rw; N('NOTE', SKIN, WANT, 'bought', r, 'paid', (m0 - state.wallet.balance).toFixed(2), 'wearing', JSON.stringify(laState().wearing || {}).slice(0, 160), 'bag', laState().bag.map(b => b.id).join(','));
const W0 = renderWorld; let side = 1; renderWorld = () => { const p = camera.position.clone(), q = camera.quaternion.clone(), k = keloGroup.position, a = keloGroup.rotation.y; camera.position.set(k.x + Math.sin(a + (side > 0 ? 0.5 : Math.PI + 0.5)) * 4, k.y + 1.9, k.z + Math.cos(a + (side > 0 ? 0.5 : Math.PI + 0.5)) * 4); camera.lookAt(k.x, k.y + 1.2, k.z); camera.updateMatrixWorld(true); W0(); camera.position.copy(p); camera.quaternion.copy(q); camera.updateMatrixWorld(true); };
await wait(4500); side = -1; await wait(4500); laErrand('brightByte', false, true); side = 1; await wait(4500); window.__over = true; return r;

})(); } catch (e) { window.__notes.push('SUM ERROR ' + (e && e.stack || e)); await new Promise(r => setTimeout(r, 4000)); window.__over = true; return 'failed'; }
