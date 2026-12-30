// (put flight.js's helpers before it: sed '/^\/\/ A flight from/,$d' flight.js > x.js; cat wish.js >> x.js) His whole wish, asked for in the chat as Jeremiah would: from the tower's lobby up through the penthouse, the flight, and back down.
// window.SAY: what is typed; window.CAB as in flight.js
const own = () => true; await ensureLaLoaded(); laPenthouseOwned = own; await laKitsReady(); N('NOTE kits', laPhReady(), Boolean(LA_HELI_KIT.parts)); await enter(true); await near('penthouse'); laLifeNow.at = 'penthouse';
const H = laWorld.heli, v = new THREE.Vector3(), hand = h => { h.getWorldPosition(v); return v.clone(); };
setInterval(() => { if (laTrip.heli) N('H', H.at.x.toFixed(0), H.at.y.toFixed(1), H.at.z.toFixed(0), 'rpm', H.rpm.toFixed(2), 'door', H.door.toFixed(2), 'gear', H.gear.toFixed(2), 'near', H.near.visible, 'him', rnd()); }, 5000);
if (window.CAB) { const f = laHeliCamFrame; laHeliCamFrame = dt => { if (!H.aboard) return f(dt); camera.position.copy(laHeliWorld(H, ...window.CAB[0])); controls.target.copy(laHeliWorld(H, ...window.CAB[1])); controls.minDistance = 0; if (camera.fov !== 62) { camera.fov = 62; camera.near = 0.05; camera.updateProjectionMatrix(); } return true; }; }
await say(window.SAY || 'take your helicopter up over downtown');
const n0 = laState().heliFlights || 0, went = await until(() => laTrip.heli, 260); N('NOTE he goes', went); const flew = went && await until(() => !laTrip.heli, 260); N('NOTE flown', flew, (laState().heliFlights || 0) - n0, JSON.stringify(laState().heliSeen));
await until(() => laHere().y < 10 && !/lift|Leaving/i.test(state.moodTitle), 160); N('NOTE down', rnd(), state.moodTitle); window.__over = true; return 'done';
