// over the freight platform by the rails and back; FADED: what is see-through, by name
const nm = o => { const a = []; for (let p = o; p && p !== scene; p = p.parent) a.unshift(p.name || p.type); const b = fcamMeshes.get(o); return a.slice(-3).join('/') + ' ' + [].concat(o.material).map(m => m.name || m.color && m.color.getHexString()).join('+') + (b ? ' ' + [b.box[3] - b.box[0], b.box[4] - b.box[1], b.box[5] - b.box[2]].map(v => v.toFixed(1)).join('x') : ''); };
let was = ''; setInterval(() => { const s = [...fcamFades].filter(([o, f]) => f.k > 0.3).map(([o]) => nm(o)).sort().join(' ; '); if (s !== was) { was = s; N('FADED', keloGroup.position.x.toFixed(1), keloGroup.position.z.toFixed(1), '|', s || 'nothing'); } }, 150);
await ensureLaLoaded(); laSetUnlocked(true, 'test'); await wait(1500);
watch(); state.moodTitle = 'Walking to the east fields';
for (const [a, b] of [[[112.5, -104.5], [128, -103]], [[131, -107.5], [105, -106.5]], [[98.9, -63.6], [125.4, -105.9]]]) { put(...a); await wait(600); N('NOTE from', a, 'to', b); if (typeof keloGoTo === 'function') await Promise.race([keloGoTo({ x: b[0], z: b[1] }), wait(16000)]); else { state.targetPos = { x: b[0], z: b[1] }; await wait(9000); } }
window.__over = true; return 1;
