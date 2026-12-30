// One whole shoot at SET ('kitchen', 'cafe', 'diner' ... of LA_ROLES; none: his own pick), from the casting office on
if (!await enter(false)) return 'never in LA'; await wait(1500); N('SUM stage2', Boolean(laWorld.studio && laWorld.studio.stage2 || laWorld.done.stage2), Object.keys(laWorld.done || {}).join(' '));
if (typeof ST2 !== 'undefined') { const k = LA_ROLES.filter(q => q.location === 'stage2'); LA_ROLES.splice(0, LA_ROLES.length, ...k); }
await near('casting'); const r = await LA_ACTIVITIES.find(a => a.key === 'studio:act').run(laWorld); N('SUM shoot', r, state.wallet.balance); window.__over = true; return 'over';
