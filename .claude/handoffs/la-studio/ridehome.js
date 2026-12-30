// The train home from the station, seen by his own camera (HOUR 22 of run.sh), nothing changed
if (!await enter(false)) return 'never in LA'; await wait(1500); await near('station'); laTripReturn(); await until(() => laTrip.phase === 'home' && !laTrip.busy, 900); window.__over = true; return 'home';
