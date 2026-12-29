// (for --do of play-check: his tricks with the yo-yo at the lake's edge)
freeQueue.length = 0; for (let i = 0; i < 400 && !(keloIsFree() && !state.isBusy); i++) { await wait(500); freeQueue.length = 0; } put(8, 9); await wait(500);
const hb = { name: 'Tricks', emoji: '🤹', style: 'tricks', skill: 10, practiced: 1, tool: 'A yo-yo' }; if (!state.toys.some(t => t.name === 'A yo-yo')) state.toys.unshift({ name: 'A yo-yo', emoji: '🪀' }); hobbyGearCheck = () => ({ ok: true });
const mr = Math.random; Math.random = () => 0.4; setTimeout(() => { Math.random = mr; }, 4000); fetchFromStorehouse = async n => { setCarriedObject(buildItemModel3D(n, { label: false })); return { name: n }; };
setTimeout(async () => { for (let i = 0; i < 60; i++) { await wait(4000); if (/Tricks/.test(state.moodTitle)) { const p = keloGroup.position; window.__notes.push('AT ' + [p.x, p.y, p.z].map(v => v.toFixed(2)) + ' ground ' + getAnalyticalGroundHeight(p.x, p.z).toFixed(2) + ' water ' + WATER_LEVEL + ' hand ' + (carriedObject || {}).name); return; } } }, 10);
const r = await practiceHobby(hb, 'x'); window.__over = true; return r;
