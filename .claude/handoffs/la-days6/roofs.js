// Rain in LA looked at under every roof: he stands in each place, a picture from his own camera each. RAINFORCED
rainOverride = false; await enter(false); laLifeNow.autoHome = false; rainOverride = true; await wait(25000);
N('NOTE wet', wetShown.toFixed(2), rainShown.toFixed(2)); const W = laWorld; const rooms = {}; W.group.traverse(o => { if (o.name) rooms[o.name] = 1; });
N('NOTE places', JSON.stringify(Object.fromEntries(Object.entries(W.places).map(([k, p]) => [k, [p.door.x, p.door.z].map(v => +v.toFixed(1))])))); N('NOTE shops', Object.keys(W.shops || {}).join(' '), '| glass', (W.glassRooms || []).map(r => r.key + JSON.stringify(r.box)).join(' '), '| roofs', (W.roofs || []).length);
for (const id of WALK) { try { if (/:/.test(id)) { const a = LA_ACTIVITIES.find(q => q.key === id); laLifeNow.inAct = true; await Promise.race([a.run(W), wait(75000)]); } else { await near(id); await wait(3000); } } catch (e) { N('ERR', id, e && e.message); } N('NOTE did', id); }
window.__over = true; return 'done';
