// what he carries, from the first second on: a HELD line at every change (seed 23: where the 3D printer began, BUG-699)
let was; setInterval(() => { const c = typeof carriedObject !== 'undefined' ? carriedObject : null, s = c ? String(c.userData.itemName || c.name || 'a thing') + (c.visible ? '' : ' (hidden)') : 'nothing'; if (s !== was) { was = s; window.__notes.push('HELD ' + s + ' | ' + state.moodTitle + ' | ' + state.botPos.x.toFixed(0) + ',' + state.botPos.z.toFixed(0)); } }, 100);
await ensureLaLoaded(); laSetUnlocked(true, 'test'); return 'la on';
