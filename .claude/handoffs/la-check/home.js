// the train home from the platform in LA, his lens on the way
await enter(false); await near('station'); laLifeNow.at = 'station'; N('NOTE off'); laTripReturn(); await until(() => laTrip.phase === 'home' && !laTrip.busy, 600); N('NOTE home'); window.__over = true; return 'home';
