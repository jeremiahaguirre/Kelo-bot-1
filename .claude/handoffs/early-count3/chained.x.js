// BUG-817: the bulldozer still chained on the low-loader's deck (the save of the frozen evening), wanted by three who drive it: the quarry's way (on its own tracks, near), the pump, home to its bay
const v = state.vehicles.find(q => q.kind === 'dozer'), ll = state.vehicles.find(q => q.kind === 'lowloader'), N = window.__notes, t0 = window.__clock.now, T = () => ((window.__clock.now - t0) / 1000).toFixed(0), at = q => q.x.toFixed(0) + ',' + q.z.toFixed(0);
const on = () => Boolean(v.llHaul && v.llHaul.onLowloader), say = w => N.push('CHAINED ' + T() + ' ' + w + ' | bulldozer ' + at(v) + (on() ? ' on the deck' : ' on the ground') + ', rig ' + at(ll) + ', he ' + at(state.botPos) + ' | ' + state.speechBubble.slice(0, 110));
let drove = 0, was = ''; const seen = new WeakSet([...maintLog, ...drvLog]);
const t = setInterval(() => { for (const e of [...maintLog, ...drvLog]) if (!seen.has(e)) { seen.add(e); N.push('NOTE ' + T() + ' ' + JSON.stringify(e).slice(0, 240)); } if (state.riding === v.id && on() && llHauling !== v.id) drove++; const k = state.moodTitle; if (k !== was) { was = k; say('CARD ' + k.slice(0, 70)); } }, 100);
const chained = JSON.stringify({ llHaul: v.llHaul, x: v.x, z: v.z, rotY: v.rotY }), rig = JSON.stringify({ load: ll.load, x: ll.x, z: ll.z, rotY: ll.rotY, trailerYaw: ll.trailerYaw }); say('start');
const go = __WHO__; const r = await Promise.race([go(), wait(1100000).then(() => 'still at it')]); clearInterval(t); say('END ' + JSON.stringify(r));
return JSON.stringify(r) + ', at its wheel while chained ' + drove + ' looks, riding ' + Boolean(state.riding);
