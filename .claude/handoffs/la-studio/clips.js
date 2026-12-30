// All eleven films played back as from their posters in the Museum: each opened, taken to its middle line and its last, a picture of each; what is said, errors, and that it ends
if (!await enter(false)) return 'never in LA'; await wait(800); const out = (t, c) => { const u = c.toDataURL('image/jpeg', 0.7); for (let i = 0; i < u.length; i += 150) N('PIC ' + t + ' ' + u.slice(i, i + 150)); };
for (const role of LA_ROLES.filter(r => (typeof ONLY === "undefined" || ONLY.includes(r.id)))) {
  let ok = false, err = ''; try { ok = laClipOpen({ id: role.id, clip: { v: 2, role: role.id, beats: role.scripts[typeof SCRIPT !== 'undefined' ? Math.min(SCRIPT, role.scripts.length - 1) : 0], costume: role.costumes[0], skin: 'classic' } }); } catch (e) { err = String(e); }
  const C = laClip.open; if (!C) { N('SUM', role.id, 'does NOT open', err); continue; } await wait(1600); const real = C.scene.children.some(o => o.children.some(q => /^film-set/.test(q.name)));
  const B = C.tl.parts.filter(p => p.kind === 'beat'); for (const i of [0, 1, 2]) { C.t = B[i].t0 + 0.05; C.dirty = true; C.paused = false; await wait(1900); out(role.id + i, document.getElementById('laClipCanvas')); }
  C.t = C.tl.len - 0.1; C.paused = false; await wait(400); N('SUM', role.id, 'plays', ok, 'set from Blender', real, 'length', C.tl.len.toFixed(0) + ' s', 'ends', C.t >= C.tl.len); laClipClose();
}
window.__over = true; return 'over';
