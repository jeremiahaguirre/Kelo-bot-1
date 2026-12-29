// a Kuber ride, out at the carousel
await enter(); await at('skyLounge'); watch(); N('NOTE places', Object.keys(laWorld.places).join(' '));
for (const to of ['carousel']) { if (!laWorld.places[to]) continue; N('NOTE ride to', to); laKuberRide(to); await until(() => laTrip.kuber, 90); await until(() => !laTrip.kuber, 90); N('NOTE getting out'); await wait(12000); }
window.__over = true; return 1;
