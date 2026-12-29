// what stands where in LA, in LA's own frame: the lots' boxes, every place's door, palms and lamp posts (from the drawn meshes by name)
await enter(false); await wait(1500);
laCamBuildingBoxes().forEach((b, i) => N('SUM box', LA_LOTS.filter(l => l.h && laLotLocal(l) && laLotLocal(l).w > 0)[i]?.name || 'hall', (b.x - LA_ORIGIN.x).toFixed(0), (b.z - LA_ORIGIN.z).toFixed(0), 'half', b.hw.toFixed(0), b.hd.toFixed(0), 'top', b.roof));
Object.values(laWorld.places).forEach(p => N('SUM place', p.id, p.name, 'door', p.door && [p.door.x, p.door.z].map(v => v.toFixed(1)).join(','), 'node', p.node && [p.node.x, p.node.z].map(v => v.toFixed(1)).join(','), laWorld.shops[p.id] ? 'shop' : '', (g => g ? 'yaw ' + g.rotation.y.toFixed(2) : '')(laWorld.shops[p.id] && (laWorld.shops[p.id].g || laWorld.shops[p.id].frame))));
await wait(500); window.__over = true;
