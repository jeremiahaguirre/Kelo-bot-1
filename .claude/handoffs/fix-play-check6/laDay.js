(async () => { walletEarn(3000, 'test', 'test'); await ensureLaLoaded(); laSetUnlocked(true, 'test'); await wait(5000); const C = window.__clock, t0 = C.now, tm = () => ((C.now - t0) / 1000).toFixed(0);
 let ph = '', did = []; const iv = setInterval(() => { if (laTrip.phase !== ph) { ph = laTrip.phase; console.log('TRK PH ' + tm() + ' ' + ph + ' hour ' + worldNow().hour.toFixed(1)); } const t = state.moodTitle; if (did[did.length - 1] !== t) { did.push(t); console.log('TRK DO ' + tm() + ' ' + laTrip.phase + ' ' + t); } }, 500);
 const st = await laTripStart('Felt like a day in LA'); console.log('TRK START ' + st);
 for (let i = 0; i < 40000 && (laTrip.phase !== 'home' || laTrip.busy); i++) await wait(200);
 const home = laTrip.phase, at = tm(); let free = false; for (let i = 0; i < 300 && !(free = keloIsFree()); i++) await wait(200); console.log('TRK FREE ' + tm() + ' ' + free + ' indoor ' + indoorTrip.active);
 const n = did.length; [decideNextAction, runAutonomousLifeTick] = window.__own; for (let i = 0; i < 900 && (did.length - n < 2 || keloIsFree()); i++) await wait(200); clearInterval(iv);
 return 'phase ' + home + ' at ' + at + 's free ' + free + ' then ' + did.slice(n).join(' / ') + ' free now ' + keloIsFree(); })()
