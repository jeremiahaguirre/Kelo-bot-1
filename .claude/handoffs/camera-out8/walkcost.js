await enter(false); const P9 = (x, z) => Object.assign(indoorTrip.pos, { x: x + LA_ORIGIN.x, z: z + LA_ORIGIN.z, y: 0.2 }); laLifeNow.at = 'penthouse'; P9(243, -10); await wait(3000); window.__cost('enter');
await Promise.race([laGoTo('pacificSurf', laWorld, { walkOnly: true }), wait(24000)]); window.__cost('walk'); window.__over = true; return 'done';
