// His quarter of an hour in the car dealer's lounge, by night (its floor was burnt white)
if (!await enter(false)) return 'never in LA'; await near('motors'); laLifeNow.inAct = true; const a = LA_ACTIVITIES.find(q => q.key === 'motors:lounge');
const iv = setInterval(() => { const L = laWorld.roomLight; N('LIGHT', L.intensity.toFixed(1), rnd(), 'exposure', renderer.toneMappingExposure.toFixed(2), 'at', L.position.toArray().map(v => v.toFixed(1)).join()); }, 6000); await Promise.race([a.run(laWorld), wait(60000)]); clearInterval(iv); window.__over = true; return 'sat';
