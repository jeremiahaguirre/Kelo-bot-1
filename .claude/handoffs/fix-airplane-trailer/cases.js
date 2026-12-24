// The small cases, played: DBG=.../cases.js node haul.cjs (with FROM=north TO=ws SET='<north, wings on>'): the choice of hangar, a visitor's ask, home after a flight, a half-built one
{ const T = () => JSON.stringify({ to: state.planeTrip.to || null, stage: state.planeTrip.stage || null, said: state.speechBubble.slice(0, 90) }), stop = async () => { throw new Error('until enough'); };
  const real = planeHaul, went = []; planeHaul = async (to) => { went.push(to); return true; };
  Object.assign(v, planeSite('north')); p.site = planeSite('north'); state.planeTrip = {}; planeTripNow(); renderVehicles3D(); await wait(500);
  say('hall', planeBodyHall(), 'free', planeBayFree('north'), planeBayFree('ws'), 'gear', planeGear(), 'in bay 1', state.buildProjects.map(q => [q.id, q.status, q.vehicleId, q.site && q.site.bay]), state.vehicles.map(q => [q.id, q.name.slice(0, 26), Math.round(q.x), Math.round(q.z)]));
  say('choice, nothing special', planeParkChoice()); v.wear = 70; say('choice, worn', planeParkChoice());
  state.isPracticing = true; const r = await planeParkAfterFlight(); state.isPracticing = false; say('after a flight, worn:', r, went.splice(0), T()); v.wear = 0;
  state.isPracticing = true; await planeParkAfterFlight(); state.isPracticing = false; say('after a flight, not worn:', went.splice(0), T());
  const other = { id: 'half', name: 'A half canoe', status: 'building', bom: { subs: [] }, site: { inWorkshop: true, bay: 3 } }; state.buildProjects.push(other); say('choice, bay 3 in use', planeParkChoice()); other.site.bay = 1; say('choice, bay 1 in use', planeParkChoice()); state.buildProjects.pop();
  for (const m of ['Please park your airplane in the north yard', 'Bring your plane back to the workshop', 'What a nice plane', 'Can you tow the plane home?']) say('ask', m, planeParkAsk(m));
  for (let i = 0; i < 300 && !free(); i++) await wait(100);
  planeParkAnswer('north', 'Ann'); say('ask for where it is', T()); await wait(1500); say('went', went.splice(0));
  planeParkAnswer('ws', 'Ann'); for (let i = 0; i < 200 && !went.length; i++) await wait(100); say('ask for the other', went.splice(0), T());
  const keep = state.vehicles.slice(); state.vehicles = keep.filter(q => q !== tr); planeParkAnswer('ws', 'Ann'); await wait(500); say('ask without a trailer', went.splice(0), T(), 'asked', planeGear.asked, state.requestsToUser.map(q => q.requestedGear).filter(q => /aircraft trailer/i.test(q))); state.vehicles = keep;
  state.vehicles = keep.filter(q => q !== v); p.status = 'building'; p.vehicleId = null; say('half-built', 'built', Boolean(builtAirplane()), 'ask', planeParkAsk('park your airplane in the north yard')); await wait(1000); state.vehicles = keep; planeHaul = real; say('END cases'); return; }
