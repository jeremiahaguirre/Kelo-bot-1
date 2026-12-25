const C = require('./solid-cabs.cjs'), base = C.one || C.cab0;
const src = base.play.toString()
  .replace('for (const name of arg.names) {', `const EV = [], T0 = performance.now(), say = s => EV.push(((performance.now() - T0) / 1000).toFixed(1) + ' ' + s);
   const _s = vehClimbStart; vehClimbStart = function (v, d, f, t) { say('climb ' + d + ' ' + v.name.slice(0, 16) + ' from ' + [f.x, f.z].map(q => (+q).toFixed(1)) + ' to ' + [t.x, t.z].map(q => (+q).toFixed(1)) + ' riding ' + state.riding + ' by ' + new Error().stack.split('\\n').slice(2, 7).map(l => (l.match(/at (async )?([\\w.<>]+)/) || [])[2]).join('<')); return _s.apply(this, arguments); };
   for (const name of arg.names) {`)
  .replace('S.cabStart(v);', "say('MEASURE ' + name.slice(0,16) + ' he ' + [state.botPos.x, state.botPos.z].map(q => q.toFixed(1)) + ' spot ' + [b0.x, b0.z].map(q => q.toFixed(1)) + ' climb ' + (vehClimb ? vehClimb.dir : '-') + ' mood ' + state.moodTitle); S.cabStart(v);")
  .replace('state.riding = null; const b0', "say('READY ' + name.slice(0,16) + ' riding ' + state.riding + ' climb ' + (vehClimb ? vehClimb.dir : '-') + ' he ' + [state.botPos.x, state.botPos.z].map(q => q.toFixed(1))); state.riding = null; const b0")
  .replace("'CAB' + JSON.stringify(r) + 'BAC'", "'TR' + JSON.stringify(EV.splice(0)) + 'RT'");
exports.tr = { ...base, play: eval('(' + src + ')') };
