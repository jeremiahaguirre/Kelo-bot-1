// 1a: "call an Uber" while the train is still coming in
await ensureLaLoaded(); laSetUnlocked(true, 'test'); laTripStart('LA check'); await until(() => LA_INBOUND_PHASES.includes(laTrip.phase), 400); N('NOTE PHASE', laTrip.phase); await until(() => laTrip.phase === 'riding-out', 200); await wait(4000);
await say('call an Uber'); await say('call an Uber to the pier'); await until(() => laTrip.phase === 'la', 500); N('NOTE PHASE', laTrip.phase); await rode('pierObs', 400); await wait(1000); window.__over = true; return laLifeNow.at;
