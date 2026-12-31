// (behind the helpers of flight.js: sed '/^\/\/ A flight from/,$d' flight.js > x.js; cat visit.js >> x.js) From the tower's foot up through the penthouse to the pad, the flight, and back down, by his own routine laVisitHelicopter.
// window.INSIDE: the view Inside from 6 s after he is belted, by its own button's function; back to the view before for 8 s in the air; window.TOUR
const own = () => true; await ensureLaLoaded(); laPenthouseOwned = own; await laKitsReady(); await enter(false); await near('penthouse'); laLifeNow.at = 'penthouse';
const H = laWorld.heli; let was = null, most = 0;
setInterval(() => { if (laTrip.heli) N('H', H.at.x.toFixed(0), H.at.y.toFixed(1), H.at.z.toFixed(0), 'rpm', H.rpm.toFixed(2), 'door', H.door.toFixed(2), 'him', rnd(), 'view', state.cameraMode, 'fine', H.fine, 'rooms', !laWorld.phLate || Boolean(laWorld.phLate.done)); }, 5000);
if (window.INSIDE) (async () => {
  const shown = () => !document.querySelector('[data-explore-mode="inside"]').classList.contains('hidden');
  await until(() => laHeliRide.on, 400); await wait(6000); N('NOTE button', shown(), 'started', insideCamStart(), state.cameraMode);
  await until(() => H.flying, 60); await wait(14000); insideCamToggle(); N('NOTE back to', state.cameraMode); await wait(8000); N('NOTE again', insideCamToggle(), state.cameraMode);
  await until(() => !laHeliRide.on, 400); N('NOTE he gets out', state.cameraMode); await until(() => state.cameraMode !== 'inside', 20); N('NOTE then', state.cameraMode, 'button', shown());
})().catch(e => N('ERR', e && e.stack));
const n0 = laState().heliFlights || 0; if (window.TOUR) laHeliRide.asked = window.TOUR;
try { const r = await laVisitHelicopter(laWorld); await wait(2000); N('NOTE flown', r, (laState().heliFlights || 0) - n0, 'down at', rnd(), state.moodTitle, 'view', state.cameraMode); } catch (e) { N('ERR', e && e.stack); } window.__over = true; return 'done';
