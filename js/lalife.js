// Kelo-bot-1 — js/lalife.js
// What Kelo-1 does while he is in LA: he walks the sidewalks (the walking network, js/lacity.js) from
// place to place and does what each place is for (the shops, the studio, the pier...). Each place
// registers itself while LA is built (laPlace) and offers activities (LA_ACTIVITIES). Everything he
// does here is a scripted walk (indoorTrip), so he never leaves the paths, doors and floors laid out
// for him.
//
// laLife() runs from his arrival until laLifeStop() (going home). laGoTo(id) walks him to a place's door.

const LA_ACTIVITIES = [];        // { key, place, weight(W) -> number, run(W) -> Promise }
// Adds one, once. LA's builders add theirs through this and never with a function written inside the builder: that
// would hold the whole LA of the first trip in memory for good (weight: a number, or a function that stands outside)
// (seek: a function that stands outside too: true, and he goes there though he has not found the place yet)
function laAddActivity(key, place, weight, run, seek = null) {
      if (!LA_ACTIVITIES.some(a => a.key === key)) LA_ACTIVITIES.push({ key, place, weight: typeof weight === 'function' ? weight : () => weight, run, seek });
    }
// What he had today counts, not only his last three deeds: six coffees at one cafe in a morning, the beach shop five times (LA days #1). Three hours of
// his day it rests, the rest of the day it comes seldom; food and drink not on a full stomach. Work and a stroll are not rested; his penthouse only when
// he is worn out, it is time for his bed or he was cut off sitting there (weight 20): never rested, he went up 16 times in a day for a coffee and the couch. Kept: state.la.last
const LA_REST_MS = 90 * 60000, LA_SAME_DAY_MS = 7 * 3600000, LA_NO_REST = /^(stroll$|studio:|city:officeTower$)/;
const LA_FILLS = { 'city:cafe': 'hydration', 'coast:pierLemonade': 'hydration', 'city:parkTrucks': 'fullness', 'coast:foodStalls': 'fullness', 'coast:pierPretzels': 'fullness', 'coast:iceCream': 'fullness' };
function laLastOf() { const s = typeof laState === 'function' ? laState() : null; return s ? s.last && typeof s.last === 'object' ? s.last : (s.last = {}) : {}; }
function laNoteDid(key) {
      laLifeNow.did.unshift(key);
      if (laLifeNow.did.length > 12) laLifeNow.did.length = 12;
      laLastOf()[key] = Date.now();
      const a = LA_ACTIVITIES.find(a => a.key === key); if (a && a.place) laNoteBeen(a.place);
    }
// The whole place rests, not only what he did there: its shop, its lounge and its ride each rested by themselves, and he was back at the car dealer, the bike
// shop, the surf shop and the Ferris wheel within the hour, fourteen times in a day (BUG-769). What he wants there he does in one visit (laMoreHere). His
// work and his own penthouse go by their own rules. Kept with the rest: '@' and the place
const LA_PLACE_FREE = /^(stroll$|studio:|city:officeTower$)|penthouse/;
function laNoteBeen(...ids) { const L = laLastOf(), now = Date.now(); ids.forEach(id => { if (id) L['@' + id] = now; }); }
function laBeenAt(id) { const L = laLastOf(); return LA_ACTIVITIES.reduce((t, a) => (a.place === id ? Math.max(t, Number(L[a.key]) || -Infinity) : t), Number(L['@' + id]) || -Infinity); }
function laPlaceRests(id, now = Date.now()) { const d = now - laBeenAt(id); return d >= 0 && d < LA_REST_MS; }
// Thirsty or hungry he goes for a drink or a bite before anything else: his water fell from 29 to 5 of an evening while he ate four times
function laWants(a) { const need = LA_FILLS[a.key]; return need && state[need] < 40 ? (state[need] < 25 ? 30 : 10) : 1; }
// Worn out, or late in the evening, he takes the train home; with the penthouse his he sleeps there (js/ladowntown.js laPenthouseWeight)
function laNightNow() { const h = typeof worldNow === 'function' ? worldNow().hour : 12; return h >= 21.5 || h < 5; }
function laTimeForHome() { return !(typeof laPenthouseOwned === 'function' && laPenthouseOwned()) && (state.health < 30 || laNightNow()); }
// In the rain he does not go for what is only fun under an open sky (he stood on the observation deck looking out while it poured): what has a roof first. Asked to, he goes
const LA_OPEN_AIR = /^(stroll$|pier:|city:park$|shop:bikeRental$|coast:(wheel|coaster|bikeRental|pierPretzels|pierLemonade)$)/;   // (surfing he likes in the wet too)
// (shut: the table of opening hours, js/lafronts.js laHours; the same he goes by when he is asked)
function laOpenNow(a) { return typeof laFrOpen === 'function' && !laFrOpen(a.place) ? 0 : typeof isRaining === 'function' && isRaining() && LA_OPEN_AIR.test(a.key) ? 0.1 : 1; }
function laFresh(a, now = Date.now()) {
      const own = laFreshOwn(a, now);
      return own > 0.02 && a.place && !LA_PLACE_FREE.test(a.key) && laWants(a) <= 1 && laPlaceRests(a.place, now) ? 0.02 : own;
    }
// There is something for him there and he has not been there for an hour of his day
const LA_ELSE_MS = 30 * 60000, LA_ELSE_OF = 2;
function laElsewhere(a, now = Date.now()) { const d = now - Math.max(laBeenAt(a.place), Number(laLastOf()[a.key]) || -Infinity); return !LA_PLACE_FREE.test(a.key) && !laActShut(a) && !laCameToNothing(a, now) && !(LA_FILLS[a.key] && state[LA_FILLS[a.key]] > 75) && (d < 0 || d >= LA_ELSE_MS); }
// What else he would like where he is, before he goes on: he does it now, for after this visit the place rests. null: nothing more
const LA_MORE = 0.75;
function laWantsToo(a, W = laWorld) {
      const w = a && a.weight ? a.weight(W) : 1;
      return Boolean(a) && !LA_PLACE_FREE.test(a.key) && !laActShut(a) && !laCameToNothing(a) && laFreshOwn(a) >= 0.2 && (typeof laOpenNow !== 'function' || laOpenNow(a) >= 1) && w >= 0.3 && Math.random() < LA_MORE;
    }
function laMoreHere(id, W = laWorld) { return LA_ACTIVITIES.find(a => a.place === id && laWantsToo(a, W)) || null; }
function laFreshOwn(a, now = Date.now()) {
      // (a part played: the next one three hours of his day later, sooner only when he is short of money. In a full day he was back at casting every 45 minutes, ten times)
      if (a.key === 'studio:act' && !laShortOfMoney() && now - (Number(laLastOf()[a.key]) || -Infinity) < LA_REST_MS) return 0.02;
      if (LA_NO_REST.test(a.key)) return 1;
      if (a.key === 'downtown:penthouse' && laPenthouseWeight() >= 20) return 1;
      if (laWants(a) > 1) return 1;
      const since = now - (Number(laLastOf()[a.key]) || -Infinity), rest = since < 0 || since >= LA_SAME_DAY_MS ? 1 : since < LA_REST_MS ? 0.02 : 0.2;
      return LA_FILLS[a.key] && state[LA_FILLS[a.key]] > 75 ? Math.min(rest, 0.02) : rest;
    }
const laLifeNow = { running: false, stop: false, at: null, did: [], idleSince: 0, kuberTo: null, kuberRiding: false,
  // errand: a place he was asked to go to (Talk tab, Places list): { id, kuber, resolve }. streetWalk: he is on the
  // street walk to the place of what he is doing and nothing has started there yet, so it can be dropped for the
  // errand (redirect). arrivedInAct: the walk of the current activity has reached its place.
  errand: null, errandRunning: false, inAct: false, streetWalk: false, redirect: false, arrivedInAct: false, goingTo: null };
// Thrown out of a street walk he dropped for an errand (caught by laLife / laErrandRun)
function laRedirectError() { const e = new Error('la-redirect'); e.laRedirect = true; return e; }
// He stops where he is, mid-walk (the scripted walk in js/basements.js ends at his current position)
function laStopWalkNow() {
      if (typeof indoorTrip === 'undefined' || !indoorTrip.path) return;
      indoorTrip.path = null;
      const done = indoorTrip.resolve;
      indoorTrip.resolve = null;
      if (done) done();
    }

// A place: { id, name, door: { x, z, y } LA-local (on the sidewalk side of its entrance), via: [] points
// from the sidewalk to the door, inside: anything the place's own code keeps }
// (extra.joinAt: where its way in meets the walking network, if not beside the door; see laNavPlace)
function laPlace(W, id, name, door, via = [], extra = {}) {
      W.places = W.places || {};
      const { joinAt, ...rest } = extra;
      const node = laNavPlace(W, id, door, via, joinAt || door);
      W.places[id] = { id, name, door, node, ...rest };
      return W.places[id];
    }

// Where he is now, LA-local
function laHere() {
      const p = indoorTrip.pos;
      return { x: p.x - LA_ORIGIN.x, z: p.z - LA_ORIGIN.z, y: p.y };
    }
// LA-local points to a world walk. At the kerb of a signalled crossing he waits for the green going his way
// (js/latraffic.js laWalkSignalOk) before he steps out.
async function laWalkLocal(pts, speed) {
      const W = laWorld, world = p => ({ x: p.x + LA_ORIGIN.x, z: p.z + LA_ORIGIN.z, y: p.y !== undefined ? p.y : LA_CURB });
      let chunk = [], from = laHere();
      const check = () => { if (laLifeNow.redirect && laLifeNow.streetWalk) throw laRedirectError(); };
      check();
      for (const p of pts) {
        if (typeof laWalkSignalOk === 'function' && !laWalkSignalOk(W, from.x, from.z, p.x, p.z)) {
          if (chunk.length) { await laWalk(chunk.map(world), speed); chunk = []; check(); }
          const title = state.moodTitle;
          state.moodTitle = 'Waiting for the walk signal';
          try {
            for (let i = 0; !laWalkSignalOk(W, from.x, from.z, p.x, p.z); i++) {
              if (i >= 600) return false;
              await laWait(100);
              check();
            }
          } finally { state.moodTitle = title; }
        }
        chunk.push(p);
        from = p;
      }
      if (chunk.length) await laWalk(chunk.map(world), speed);
      check();
    }

// The bridge ends on the concourse. Check height as well as the map position
// so a passenger still on the stairs cannot skip the station entrance.
function laAtWalkPoint(point) {
      if (!point) return false;
      const here = laHere();
      return Math.hypot(here.x - point.x, here.y - (point.y ?? LA_CURB), here.z - point.z) < 1;
    }

// A place by the word he was asked for ("the pier", not "the observation deck"), until he is on his way to another
function laPlaceSaid(W, id) { const q = laLifeNow.said; return q && q.id === id ? q.word : W.places[id].name; }
function laSay(text, id) {
      const s = String(text || '').toLowerCase(), m = id === 'pierObs' && !/observation|deck/.test(s) ? s.match(/\b(?:end of the )?pier\b/) : id === 'plaza' ? s.match(/\bdowntown\b/) : id === 'beach' ? s.match(/\b(?:ocean|sea)\b/) : null;
      return m ? (m[0] === 'downtown' ? m[0] : 'the ' + m[0]) : null;
    }
// Walk (or take a free Kuber) to a place's door the shortest way along the sidewalks and crossings
// The way there shut: back to the streets and by another way to the same place, again and again, until he is there (js/findaway.js)
async function laGoTo(id, W = laWorld, opts = null) {
      const H = { title: '', card: '' }; let was = null;
      for (const t0 = performance.now(); ;) {
        wayOther++;
        try { return await laGoToOnce(id, W, opts); }
        catch (e) {
          if (!e || !e.solid || performance.now() - t0 > WAY.LONG_MS) throw e;
          console.warn('LA: another way to', id);
          const p = indoorTrip.pos, n = laPlaceSaid(W, id), stays = was && Math.hypot(was.x - p.x, was.z - p.z) < 3;   // (shut at the same place again: there is no other way, he waits)
          was = { x: p.x, z: p.z }; state.moodTitle = `Walking to ${n}`; H.card = ''; wayCard(H, stays ? 'wait' : 'other');
          if (stays) await laWait(WAY.AGAIN_MS);
        } finally { wayOther--; }
        await laBackToStreet();
        if (id === 'station') laLifeNow.bridge = !laLifeNow.bridgeTried;
        await laWait(1500);
      }
    }
async function laGoToOnce(id, W = laWorld, opts = null) {
      if (!W || !W.places || !W.places[id]) return false;
      const here = laHere();
      if (laLifeNow.said && laLifeNow.said.id !== id) laLifeNow.said = null;
      laTrip.inHall = false;
      // to the station from the downtown side of Station Street: mostly over the footbridge, into the hall
      // (js/labridge.js), not across the street
      const SB = W.stationBridge;
      // (held up on one of the two ways, he takes the other: laLifeStop)
      // (asked for a Kuber, he takes one, to the street door: 7 times in 10 he walked over the bridge instead)
      const bridge = id === 'station' && SB && here.x < SB.plan.sx - LA_ROAD_HALF && W.places.stationBridge && (laLifeNow.bridge !== undefined ? laLifeNow.bridge : !(opts && opts.kuber) && Math.random() < 0.7);
      if (id === 'station') laLifeNow.bridgeTried = Boolean(bridge);
      if (bridge) {
        if (!await laGoTo('stationBridge', W, { walkOnly: true })) return false;
        state.moodTitle = 'Taking the footbridge to the station';
        await laWalkLocal(SB.up, 1.4);
        if (!laAtWalkPoint(SB.plan.foot)) return false;
        laLifeNow.at = 'station';
        laTrip.inHall = true;
        return true;
      }
      const cached = laLifeNow.at && W.places[laLifeNow.at];
      const nearCached = cached && Math.hypot(cached.door.x - here.x, cached.door.z - here.z) < 6;
      const from = nearCached ? cached.node : (typeof laNavFrom === 'function' ? laNavFrom : laNavNearest)(W, here.x, here.z);
      const to = W.places[id].node;
      const path = laNavPath(W, from, to);
      if (!path) return false;
      // (off the network to its first point, then along it; on the streets' ground he finds his own way, js/lacity.js)
      const pts = typeof laWalkWayAsync === 'function' && W.streets ? await laWalkWayAsync(W, here, path) : path.map(n => ({ x: n.x, z: n.z, y: n.y }));
      if (!pts.length) return false;
      if (Math.hypot(pts[0].x - here.x, pts[0].z - here.z) < 0.3) pts.shift();
      let dist = 0;
      for (let i = 1; i < pts.length; i++) dist += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      const wantKuber = (opts && opts.kuber) || (laTrip.phase === 'la' && !(opts && opts.walkOnly) && laKuberWorth(W, here, W.places[id].door, dist));
      if (wantKuber && typeof laKuberRide === 'function') {
        const rode = await laKuberRide(id, W);
        if (rode === null) return false;
        if (!rode && opts && opts.kuber) state.speechBubble = `No Kuber can take me to ${laPlaceSaid(W, id)} from here, so I'll walk.`;
        if (rode && !laAtWalkPoint(W.places[id].door)) return false;
        if (rode) {
          laLifeNow.at = id;
          // (called home on the way to it: he gets out there, but doesn't start)
          if (!laLifeNow.arrivedInAct && id !== 'station' && typeof laCalledHome === 'function' && laCalledHome()) return false;
          laLifeNow.arrivedInAct = true;
          laHereTitle(W, id);
          return true;
        }
      }
      state.moodTitle = `Walking to ${laPlaceSaid(W, id)}`;
      // (the street walk to what he is about to do can be dropped for an errand he is asked for; once he is
      // there, or inside something, it can't)
      laLifeNow.streetWalk = !laLifeNow.arrivedInAct && !laLifeNow.kuberRiding;
      laLifeNow.goingTo = id;
      try { await laWalkLocal(pts, LA_GAIT); } finally { laLifeNow.streetWalk = false; laLifeNow.goingTo = null; }
      // (there: a run he was asked for is done; a walk dropped for an errand keeps it for the errand's walk)
      if (typeof laGait !== 'undefined') laGait.hurry = false;
      if (!laAtWalkPoint(W.places[id].door)) return false;
      laLifeNow.at = id;
      laLifeNow.arrivedInAct = true;
      laHereTitle(W, id);
      return true;
    }
// He is there: the card says so, until what he does there says more (it went on saying "Walking to the bank" for the
// minute he stood at its machine, and all through his coffee and the park)
// (and once he is done there and walks off: "Riding the carousel" stood on the card down the whole pier)
function laLeaving(W, id) { state.moodTitle = `Leaving ${laPlaceSaid(W, id)}`; }
function laHereTitle(W, id, now = false) { if (now || /^(Walking to |(Calling|In) a Kuber to |Getting out of the Kuber at )/.test(state.moodTitle || '')) state.moodTitle = `At ${laPlaceSaid(W, id)}`; }

// What he eats by the hour, and how he asks for it ("One fish tacos, please", he said)
function laMealNow(h = worldNow().hour) { return h >= 5 && h < 10.5 ? 'breakfast' : h >= 10.5 && h < 15 ? 'lunch' : h >= 17 && h < 23 ? 'dinner' : 'snack'; }
function laOneFood(food) { const f = String(food).toLowerCase(); return /s$/.test(f) ? `${f.replace(/^./, c => c.toUpperCase())}, please.` : `One ${f}, please.`; }

// Something solid stopped him (js/solid.js solidTripEnd). He turns back over free ground to the nearest point of the streets and takes another way to the
// same place (laGoTo, BUG-656). Only shut for minutes, js/findaway.js, is it left alone for a little and he does something else; what he was at is kept
// (laLifeNow.kept) and comes first again. Never through the thing: only shut in on every side, twice looked at, is he let out (BUG-650)
const LA_SHUT_MS = 2 * 60000;
function laShutNow(id) { const t = id && laLifeNow.shut && laLifeNow.shut[id]; return Boolean(t && Date.now() - t < LA_SHUT_MS); }
// What came to nothing before he had set out (no money for it): left alone for ten minutes of the clock while there is anything else, a stroll too. With no money and the food stalls the only place he knew
// he picked a snack there again every second and a half and stood beside them for ten hours of his day, for a stroll was what he had done last (BUG-749)
const LA_NOTHING_MS = 10 * 60000;
function laCameToNothing(a, now = Date.now()) { const t = laLifeNow.nothing && laLifeNow.nothing[a.key]; return Boolean(t && now >= t && now - t < LA_NOTHING_MS); }
function laActShut(a) { return laShutNow(a.key) || laShutNow(a.place) || laShutNow(String(a.key).split(':')[1]); }
async function laTurnBack(e, ...ids) {
      if (!e || !e.solid) return false;
      const S = laLifeNow.shut = laLifeNow.shut || {};
      ids.filter(Boolean).forEach(id => { S[id] = Date.now(); });
      state.moodTitle = 'Turning back: the way is shut';
      state.speechBubble = 'It is still shut. I\'ll come back to this first, as soon as there is a way.';
      if (typeof renderAllUI === 'function') renderAllUI();
      const ok = await laBackToStreet();
      state.moodTitle = 'Thinking of something else to do in LA';
      return ok;
    }
async function laBackToStreet() {
      const W = laWorld, p = indoorTrip.pos;
      (laLifeNow.shutAt = (laLifeNow.shutAt || []).filter(q => Date.now() - q.t < LA_SHUT_MS)).push({ x: p.x - LA_ORIGIN.x, z: p.z - LA_ORIGIN.z, t: Date.now() });
      if (typeof solidWayOutSteps !== 'function' || !W || !W.nav) return false;
      const search = async () => {
        solidLookAnew(p.x, p.z); await laWait(900);   // (the look round everything goes a little every frame)
        const nodes = W.nav.nodes.filter(n => Math.abs((n.y !== undefined ? n.y : LA_CURB) - p.y) < 0.4 && Math.hypot(n.x + LA_ORIGIN.x - p.x, n.z + LA_ORIGIN.z - p.z) < SOLID_OUT.FAR).map(n => ({ x: n.x + LA_ORIGIN.x, z: n.z + LA_ORIGIN.z }));
        for (const steps = solidWayOutSteps({ x: p.x, z: p.z }, p.y, nodes); ;) { let r; const t0 = performance.now(); do r = steps.next(); while (!r.done && performance.now() - t0 < 4); if (r.done) return r.value; await laWait(16); if (laTrip.abort) return null; }
      };
      let O = await search();
      if (O && O.through) { await laWait(5000); O = await search(); }   // (somebody or something that goes away again)
      const walk = async pts => { if (pts.length) await laWalk(pts.map(q => ({ x: q.x, z: q.z, y: p.y }))); };
      try {
        if (O && O.through) { await walk(O.inside); solidLetThrough(O.through); await walk([O.through]); }
        if (O) await walk(O.way);
      } catch (x) { if (!x || !x.solid) throw x; }
      return Boolean(O);
    }

// What the way was shut to comes first again as soon as there is one. But when he had got there, and something inside stopped him, a second time is
// enough: with a bench in his way at the pretzel stand he came back 45 times in a day and bought a new one each time
function laKeepAct(act) {
      const T = laLifeNow.keptAt = laLifeNow.keptAt || {};
      if (laLifeNow.arrivedInAct && (T[act.key] = (T[act.key] || 0) + 1) > 1) { delete T[act.key]; if (laLifeNow.kept === act) laLifeNow.kept = null; (laLifeNow.nothing = laLifeNow.nothing || {})[act.key] = Date.now(); return; }
      laLifeNow.kept = act;
    }

// --- The day in LA ----------------------------------------------------------------------------------
async function laLife(resume = false) {
      // A cancelled departure may still have a visit finishing. Keep that loop.
      if (resume && laLifeNow.running) { laLifeNow.stop = false; return; }
      if (laLifeNow.running) return;
      laLifeNow.running = true;
      laLifeNow.stop = false;
      if (typeof penthouseRegisterActivity === 'function') penthouseRegisterActivity();
      // (where he came out: the station's door, or over the footbridge at the foot of its tower across the street)
      if (!resume) laLifeNow.at = laTrip.overBridge ? 'stationBridge' : 'station';
      laTrip.overBridge = false;
      if (!resume && typeof laWorld !== 'undefined' && laWorld && typeof keloDiscover === 'function' && !(typeof keloHasDiscovered === 'function' && keloHasDiscovered('la', 'station'))) keloDiscover('la', 'station', 'LA Station', false);   // (he came out of it: half an hour later he "found" it)
      // (nothing waited for him at home: he makes a full day of it, home between half past seven and nine in the evening. Seven things and home in an hour, and with
      // fourteen in two and a half, he sat by the lake till night. What comes in the post meanwhile, or nothing new left to do here, ends it earlier)
      const goHomeAfter = 6 + Math.floor(Math.random() * 4), homeAt = laLifeNow.longDay ? 19.5 + Math.random() * 1.5 : 0;
      laLifeNow.longDay = false;
      let done = 0;
      const dayOver = () => done >= goHomeAfter && !(homeAt && worldNow().hour < homeAt && worldNow().hour > 5 && !(typeof agendaMailWaiting === 'function' && agendaMailWaiting())
        && LA_ACTIVITIES.some(a => (laFresh(a) >= 0.2 && !LA_NO_REST.test(a.key) && !laActShut(a) || laElsewhere(a)) && (a.weight ? a.weight(laWorld) : 1) > 0));
      try {
        for (let visit = null; !laLifeNow.stop && laTrip.phase === 'la' && laWorld;) {
          // somewhere he was asked to go (a Kuber, the Places list): first, before anything else
          if (laLifeNow.errand) { visit = laLifeNow.errand.id; await laErrandRunOne(); await laWait(1500); continue; }
          // a full day out: after a handful of things he takes the train home by himself
          if ((dayOver() || laTimeForHome()) && laLifeNow.autoHome !== false) {
            laLifeNow.running = false;
            state.speechBubble = dayOver() ? 'What a day. Time to catch the train home.' : state.health < 30 ? 'I can hardly keep my eyes open. Home, to bed.' : 'It got late. Time to catch the train home.';
            setTimeout(() => { if (typeof laTripReturn === 'function') laTripReturn(); }, 0);
            return;
          }
          // (what he had to leave because the way was shut comes first, as soon as its rest is over)
          const K = laLifeNow.kept, back = K && !laActShut(K);
          if (back) laLifeNow.kept = null;
          // (and what else he wants where he is, before he goes on to another place)
          const here = visit; visit = null;
          const act = back ? K : here && here === laLifeNow.at && laMoreHere(here) || laPickActivity(laWorld);
          if (!act) { await laWait(3000); continue; }
          if (typeof laState === 'function') {
            laState().resume = { at: Date.now(), wantActivity: act.key, place: laLifeNow.at };
            if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
          }
          let said = '';
          laLifeNow.arrivedInAct = false;
          laLifeNow.inAct = true;
          try {
            const outcome = await act.run(laWorld);
            said = state.speechBubble;
            // Multi-stop activities can decline credit after reaching an intermediate stop.
            if (laLifeNow.arrivedInAct && outcome !== false) {
              done++;
              if (outcome !== 'noted') laNoteDid(act.key);
              visit = laLifeNow.at;
              if (laLifeNow.keptAt) delete laLifeNow.keptAt[act.key];
            } else if (!laLifeNow.arrivedInAct && !laLifeNow.errand && !laLifeNow.stop && act.key !== 'stroll') (laLifeNow.nothing = laLifeNow.nothing || {})[act.key] = Date.now();
          } catch (e) {
            if (e && e.laRedirect) { laLifeNow.redirect = false; laLifeNow.meant = act.key; }
            else { console.warn('LA activity', act.key, e); if (e && e.solid) laKeepAct(act); await laTurnBack(e, act.key, act.place || (laLifeNow.at !== 'station' && laLifeNow.at)); }
          } finally { laLifeNow.inAct = false; }
          if (laLifeNow.stop) break;
          // (what he said there is not said on, all the way to the next place)
          if (!laLifeNow.errand) await laWait(1500);
          if (said && state.speechBubble === said) state.speechBubble = '';
        }
      } finally {
        laLifeNow.running = false;
      }
    }
// How long a trip home waits at most for what he is doing to end. He ends it early himself (js/latrip.js laCalledHome):
// this is only the backstop
const LA_STOP_WAIT_MS = 15 * 60000;
async function laLifeStop() {
      laLifeNow.stop = true;
      // Once departure takes over, an earlier city errand cannot redirect the trip.
      if (laTrip.phase === 'leaving-la' && laLifeNow.errand && laLifeNow.errand.id !== 'station') {
        laLifeNow.errand.resolve(false);
        laLifeNow.errand = null;
      }
      const t0 = Date.now();
      // (a Kuber ride under way runs to its drop-off, a few minutes at most: he never gets out in the road)
      // Nor does he leave a ride, a room or a shoot half way: it would go on moving him while he walks to the station.
      // Only on his way there on foot, he turns round at once.
      if (laLifeNow.running && laLifeNow.streetWalk) { laLifeNow.redirect = true; laStopWalkNow(); }
      else if (laLifeNow.running && laLifeNow.inAct && laTrip.phase === 'leaving-la') state.speechBubble = 'Coming! I\'ll just finish up here.';
      while (laLifeNow.running && Date.now() - t0 < LA_STOP_WAIT_MS) await new Promise(r => setTimeout(r, 200));
      if (laLifeNow.running || !laWorld || laTrip.phase !== 'leaving-la') return false;
      // A cached place can outlive an interrupted walk. Check the street door
      // itself, or the hall reached by crossing the footbridge.
      const atStation = () => {
        if (laLifeNow.at !== 'station') return false;
        if (laTrip.inHall && laAtWalkPoint(laWorld?.stationBridge?.plan?.foot)) return true;
        laTrip.inHall = false;
        return laAtWalkPoint(laWorld?.places?.station?.door);
      };
      for (let attempt = 0, held = 0; attempt < 2 + held && laTrip.phase === 'leaving-la' && !atStation(); attempt++) {
        laLifeNow.arrivedInAct = false;
        // (something solid in the way: once more, and then once more let through it)
        try { await laGoTo('station'); } catch (e) { if (e && e.solid && held < 2) { held++; await laTurnBack(e); laLifeNow.bridge = !laLifeNow.bridgeTried; } else if (!e || !e.laRedirect) throw e; laLifeNow.redirect = false; }
        while (!atStation() && laLifeNow.errand && laTrip.phase === 'leaving-la') await laErrandRunOne();
      }
      laLifeNow.bridge = undefined;
      const ready = laTrip.phase === 'leaving-la' && atStation();
      // The station walk itself can fulfill a request, including a zero-length walk.
      if (ready && laLifeNow.errand?.id === 'station') {
        laLifeNow.errand.resolve(true);
        laLifeNow.errand = null;
      }
      return ready;
    }

// Something he hasn't just done, by weight (places in LA are discovered by strolling past or visiting them)
function laPickActivity(W) {
      if (typeof window !== 'undefined' && window._laWantActivity) {
        const want = window._laWantActivity;
        window._laWantActivity = null;
        const forced = LA_ACTIVITIES.find(a => a.key === want);
        if (forced) return forced;
      }
      const hasLa = id => !id || typeof keloHasDiscovered !== 'function' || keloHasDiscovered('la', id);
      const short = laShortOfMoney(), work = a => /^(studio:act|city:officeTower)$/.test(a.key);   // (work first, and he goes and looks for it where he has not been yet)
      const list = LA_ACTIVITIES.map(a => ({ a, w: Math.max(0, (a.weight ? a.weight(W) : 1)) * laFresh(a) * laWants(a) * laOpenNow(a) * (short && work(a) ? 6 : 1) * (laLifeNow.did.slice(0, 3).includes(a.key) ? 0.1 : 1) }))
        .filter(x => x.w > 0 && !laActShut(x.a) && (!x.a.place || (W.places && W.places[x.a.place] && (hasLa(x.a.place) || (short && work(x.a)) || (x.a.seek && x.a.seek())))));
      const goes = list.filter(x => !laCameToNothing(x.a)); if (goes.length) list.splice(0, list.length, ...goes);
      // (hungry or thirsty: not to the stand he has just been at while another one has it too)
      const again = list.filter(x => laWants(x.a) > 1 && laPlaceRests(x.a.place)), more = list.filter(x => !again.includes(x)); if (again.length && more.some(x => laWants(x.a) > 1)) list.splice(0, list.length, ...more);
      // (what rests is left alone while there is anything else to go to but work and a stroll. With all of it at rest, he had been everywhere by ten in the
      // morning: where he was longest ago, never where he was within the last hour of his day. He goes on with his day by that: laElsewhere)
      const free = x => LA_NO_REST.test(x.a.key), rested = list.filter(x => laFresh(x.a) >= 0.2);
      if (rested.some(x => !free(x))) list.splice(0, list.length, ...rested);
      else {
        // (while there are places he has not found yet he goes looking for those instead)
        const finds = typeof keloHasDiscovered === 'function' && Object.keys(W.places || {}).some(id => !keloHasDiscovered('la', id) && !laShutNow(id));
        const old = list.filter(x => !free(x) && !finds && laElsewhere(x.a)).sort((p, q) => laBeenAt(p.a.place) - laBeenAt(q.a.place)).slice(0, LA_ELSE_OF).map(x => ({ a: x.a, w: x.w / laFresh(x.a) })), work = rested;   // (a casting at rest is no work: back for one ten minutes after a paid part, when the rest was a stroll and he had just had one)
        if (old.length || work.length) list.splice(0, list.length, ...work, ...old);
      }
      // (never the same thing twice running while there is anything else, nor another thing at the same place)
      const last = LA_ACTIVITIES.find(a => a.key === laLifeNow.did[0]), other = last ? list.filter(x => x.a !== last && (!last.place || x.a.place !== last.place)) : list;
      if (other.length) list.splice(0, list.length, ...other);
      const total = list.reduce((t, x) => t + x.w, 0);
      if (!total) return null;
      let r = Math.random() * total;
      for (const x of list) { r -= x.w; if (r <= 0) return x.a; }
      return list[list.length - 1].a;
    }

// Somewhere new in LA: noted, and he jumps for joy (the hop with his arms up he does at home, js/animations.js)
function laDiscoverHere(id, W = laWorld) {
      const fresh = typeof keloHasDiscovered === 'function' && !keloHasDiscovered('la', id);
      if (typeof keloDiscover === 'function') keloDiscover('la', id, W.places[id].name, false);
      if (fresh && typeof playEmote === 'function') playEmote('jump', 2200);
    }
// A stroll: to a place he likes the look of (preferring undiscovered spots), a look around, and then what one does there
// (he found the arcade, said its name and walked off again)
async function laLookRound(W, id) {
      const L = laLot(id), p = W.places[id], here = laHere(), n = p.node, x = L ? (L.x0 + L.x1) / 2 - here.x : n ? p.door.x - n.x : 0, z = L ? (L.z0 + L.z1) / 2 - here.z : n ? p.door.z - n.z : 0, yaw = Math.hypot(x, z) > 0.3 ? Math.atan2(x, z) : keloGroup.rotation.y;   // (to the place itself)
      state.moodTitle = `Looking round at ${laPlaceSaid(W, id)}`;
      try {
        indoorTrip.pose = () => keloAction('inspect');
        for (const d of [0, 0.7, -0.7]) { laFace(yaw + d); await laWait(1900); }
      } finally { indoorTrip.pose = null; }
      laLeaving(W, id);
    }
LA_ACTIVITIES.push({
  key: 'stroll',
  weight: W => {
    const ids = Object.keys((W && W.places) || {});
    const unseen = typeof keloHasDiscovered === 'function' ? ids.filter(id => !keloHasDiscovered('la', id)).length : 0;
    return unseen > 0 ? 2.2 : 1;
  },
  async run(W) {
    const ids = Object.keys(W.places || {}).filter(id => id !== laLifeNow.at && !laShutNow(id));
    if (!ids.length) return;
    const unseen = typeof keloHasDiscovered === 'function' ? ids.filter(id => !keloHasDiscovered('la', id)) : [];
    // (nothing new left: rather where there is something he has not had just now)
    const fresh = unseen.length ? [] : ids.filter(id => !laPlaceRests(id) && LA_ACTIVITIES.some(a => a.place === id && laFresh(a) >= 0.2 && a.weight(W) > 0));
    // (nor that: where he has not been for hours, or where he was longest ago)
    const other = ids.filter(id => !laPlaceRests(id) && (typeof laFrOpen !== 'function' || laFrOpen(id))), pool = unseen.length ? unseen : fresh.length ? fresh : other.length ? other : ids.sort((a, b) => laBeenAt(a) - laBeenAt(b)).slice(0, 3);
    const id = pool[Math.floor(Math.random() * pool.length)];
    if (!(await laGoTo(id, W))) return;
    laDiscoverHere(id, W);
    state.speechBubble = `${W.places[id].name}!`;
    await laWait(2500);
    laLifeNow.did.unshift('stroll');
    if (!laLifeNow.errand && !laLifeNow.stop && laTrip.phase === 'la' && !(await laDoHere(id, W, false))) { laLifeNow.inAct = true; if (!laLifeNow.errand && !laLifeNow.stop) await laLookRound(W, id); }
    laNoteBeen(id);
    laLifeNow.arrivedInAct = true;
    return 'noted';
  }
});

// The station joins the network (its street door), as soon as the streets are built
LA_BUILDERS.push(function laLifePlaces(W) {
      const st = W.station;
      const street = { x: st.street.x - LA_ORIGIN.x, z: st.street.z - LA_ORIGIN.z, y: 0 };
      laPlace(W, 'station', 'LA Station', street);
    });

// --- Kubers: free ride-share cars in LA ($0.00) ---------------------------------------------------
// A Kuber is a real-size two-door sports coupe with a driver. It drives in from up the street (out of sight),
// pulls over to the kerb on his side and opens its kerb-side door for him, and drives him there along the
// streets: in its lane, round the corners on a curve, at city speeds with real acceleration and braking, stopping
// for red lights (going through only if it was too close to stop when they changed), for the car ahead, for a
// car in the crossing and for anyone on it. At the other end it pulls over to the kerb on that side, he gets out
// on to the sidewalk, and it drives on until it is out of sight.
// Sizes at LA_U 1.6 units a metre: a coupe of the Challenger class (LA_CAR_SPECS.coupe, js/lamotors.js:
// 4.80 x 1.92 x 1.45 m) with its front seats sized to Kelo-1 (2.59 units tall, 1.03 across his arms), as measured
// in the game: in the bucket seat (js/kelo-clips.js KP.coupe, reclined 36 degrees) the top of his antenna is 1.52
// units over the cushion, 0.10 under the roof lining; his soles rest on the floor 0.34 below the cushion, his
// feet 1.02 ahead of his hips.
// The kerb-side door is 1.28 m long, hinged at its front edge, and swings out 63 degrees over the sidewalk.
const LA_KUBER = {
  len: 7.68, w: 3.07, wheelR: 0.55, axle: 2.18,
  vMax: 20.8,        // 13 m/s in town
  vTurn: 6.4,        // 4 m/s round a corner: 2.9 m/s² sideways on its 5.5 m arc
  accel: 4.0,        // 2.5 m/s²
  brake: 4.8,        // 3 m/s², planned stops
  brakeLight: 6.4,   // 4 m/s², the most it brakes for an amber light (more than that, it goes on through)
  brakeHard: 9.6,    // 6 m/s², the most it will do (someone stepping out in front)
  turnR: 8.8,        // corner arc radius (centre path), 5.5 m (a Mustang's turning circle is 12.2 m)
  kerbOff: 9.585,    // its middle from the street's centre line when pulled over: 0.3 m from the kerb
  seat: { x: -0.35, z: 0.68, top: 0.60 },  // the kerb-side front seat: his hips over x (car frame: +x ahead, +z the kerb side), the cushion's top
  recline: 0.62,     // the seat backs, from upright (36 degrees)
  door: { x0: -1.05, x1: 1.0, open: 1.1 }, // the door's opening; it swings out on its front hinge (x1) to 63 degrees
  reach: 160         // it comes from and drives off to a street's end at least this far away (100 m)
};
let laKuberMats = null, laKuberSignTex = null;
function laKuberMaterials() {
      if (laKuberMats) return laKuberMats;
      laKuberMats = {
        glass: new THREE.MeshStandardMaterial({ color: 0x9fb7c9, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
        seat: new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.8 }),
        stitch: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.6 }),
        skin: new THREE.MeshStandardMaterial({ color: 0xc68e63, roughness: 0.7 }),
        shirt: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }),
        hair: new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.9 }),
        sign: new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 1.2, roughness: 0.3 })
      };
      return laKuberMats;
    }
// The coupe: the town's body parts (js/lamotors.js laCarBody, LA_CAR_SPECS.coupe) left hollow, with clear glass,
// two bucket seats and a 2+2 bench, the dash and wheel, a driver, and the kerb-side door on its hinge. Its paint
// (weathered like the other cars) and brake-light material are its own; everything else is shared.
function laKuberCar() {
      const K = LA_KUBER, S = LA_CAR_SPECS.coupe, Mk = laKuberMaterials(), g = new THREE.Group();
      g.name = 'la-kuber'; g.userData.solidMover = true;   // (solid to him while it drives, js/solid.js)
      const mats = { ...laCarMats(), glass: Mk.glass, body: laCarPaint(0x0ea5e9) };
      const hw = S.W / 2, belt = S.belt, roof = S.roof, d0 = K.door.x0, d1 = K.door.x1, rec = K.recline, sx = K.seat.x, top = K.seat.top;
      const box = (w, h, d, mat, x, y, z, o) => laBox(g, w, h, d, mat, x, y, z, o);
      laCarBody(g, mats, S, { hollow: true, doorCut: [d0, d1] });
      laCarCabin(g, mats, S, { doorCut: [d0, d1], bPillar: d0 - 0.12 });
      // bucket seats: the cushion under his thighs, its base on the floor, the back (and its head rest) along his
      // reclined back, bolsters each side
      const along = (l, back) => [sx - 0.36 - l * Math.sin(rec) - back * Math.cos(rec), top + l * Math.cos(rec) - back * Math.sin(rec)];
      [-K.seat.z, K.seat.z].forEach(z => {
        box(0.8, 0.16, 0.9, Mk.seat, sx + 0.05, top - 0.08, z);
        box(0.6, top - 0.16 - S.fl, 0.66, mats.trim, sx, (top - 0.16 + S.fl) / 2, z);
        const [bx, by] = along(0.72, 0.09);
        box(0.18, 1.44, 0.9, Mk.seat, bx, by, z, { rz: rec });
        [-1, 1].forEach(sd => { box(0.8, 0.12, 0.1, Mk.seat, sx + 0.05, top + 0.02, z + sd * 0.42); const [ox, oy] = along(0.45, 0.04); box(0.1, 0.8, 0.1, Mk.seat, ox, oy, z + sd * 0.42, { rz: rec }); });
        const [sx2, sy2] = along(0.72, 0.005); box(0.01, 1.3, 0.05, Mk.stitch, sx2, sy2, z, { rz: rec, shadow: false });
      });
      // the 2+2 bench behind them, under the rear window
      box(0.55, 0.14, S.W - 1.0, Mk.seat, -1.75, S.fl + 0.3, 0);
      box(0.14, 0.55, S.W - 1.0, Mk.seat, -2.05, S.fl + 0.62, 0, { rz: 0.3 });
      // the centre console, the dash under the windscreen, the wheel on its column in front of the driver
      box(1.3, 0.4, 0.3, mats.trim, 0.05, S.fl + 0.2, 0);
      box(0.55, 0.45, S.W - 0.3, mats.trim, 1.25, belt - 0.1, 0);
      const wy = top + 0.62, wx = 0.5;
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.028, 6, 18), mats.trim); wheel.position.set(wx, wy, -K.seat.z); wheel.rotation.y = Math.PI / 2; wheel.rotation.x = 0.45; g.add(wheel);
      box(0.5, 0.06, 0.06, mats.trim, wx + 0.25, wy + 0.08, -K.seat.z, { rz: 0.3 });
      // the driver (left front): a seated person reclined in his bucket, his hands on the wheel, feet to the pedals
      // (drawn in its own group: one of the LA people takes his place once their file is in, js/lacrowd.js laKuberDriverModel)
      const dg = new THREE.Group(); g.add(dg);
      const [tx, ty] = along(0.36, -0.2), [hx, hy] = along(0.95, -0.22), [shx, shy] = along(0.66, -0.2), dz = -K.seat.z;
      laBox(dg, 0.28, 0.72, 0.44, Mk.shirt, tx, ty + 0.1, dz, { rz: rec });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), Mk.skin); head.position.set(hx, hy + 0.12, dz); dg.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), Mk.hair); hair.position.set(hx - 0.02, hy + 0.15, dz); dg.add(hair);
      [-0.17, 0.17].forEach(o => { const ax = wx - 0.04 - shx, ay = wy - (shy + 0.1), l = Math.hypot(ax, ay); laBox(dg, l, 0.09, 0.09, Mk.shirt, (shx + wx - 0.04) / 2, (shy + 0.1 + wy) / 2, dz + o * 0.9, { rz: Math.atan2(ay, ax) }); });
      laBox(dg, 0.75, 0.16, 0.4, mats.trim, sx + 0.38, top + 0.14, dz, { rz: 0.1 });
      laBox(dg, 0.5, 0.14, 0.36, mats.trim, sx + 0.92, top - 0.05, dz, { rz: -0.9 });
      if (typeof laKuberDriverModel === 'function') laKuberDriverModel(g, dg, { x: sx, y: S.fl, z: dz });
      // the roof sign
      box(0.7, 0.24, 1.0, Mk.sign, -0.45, roof + 0.12, 0);
      if (!laKuberSignTex && typeof laSignTexture === 'function') laKuberSignTex = laSignTexture('KUBER · FREE', { bg: '#0f172a', fg: '#38bdf8', w: 256, h: 64, font: 'bold 34px Inter, Arial, sans-serif' });
      if (laKuberSignTex) {
        Mk.signFace = Mk.signFace || new THREE.MeshBasicMaterial({ map: laKuberSignTex });
        [-1, 1].forEach(sd => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.22), Mk.signFace); pl.position.set(-0.45, roof + 0.12, sd * 0.505); if (sd < 0) pl.rotation.y = Math.PI; g.add(pl); });
      }
      // a sports car's bits: mirrors on the doors' front corners, a grille, twin exhausts, a boot-lid spoiler,
      // bonnet vents
      [-1, 1].forEach(sd => { box(0.2, 0.14, 0.24, mats.body, 1.3, belt + 0.12, sd * (hw + 0.14)); box(0.12, 0.05, 0.16, mats.trim, 1.33, belt + 0.06, sd * (hw + 0.04)); });
      box(0.05, 0.3, 1.6, mats.trim, S.L / 2 + 0.01, S.cl + 0.5, 0);
      [-0.62, 0.62].forEach(z => box(0.16, 0.11, 0.13, mats.rim, -S.L / 2 - 0.04, S.cl + 0.18, z));
      box(0.28, 0.05, S.W - 0.5, mats.body, -S.L / 2 + 0.35, S.boot + 0.14, 0);
      [-0.9, 0.9].forEach(z => box(0.06, 0.12, 0.06, mats.trim, -S.L / 2 + 0.38, S.boot + 0.06, z));
      [-0.45, 0.45].forEach(z => box(0.55, 0.03, 0.22, mats.trim, 2.2, S.bonnet + 0.015, z));
      // the kerb-side door, closed in its opening on its front hinge: the panel up to the belt, and its window up
      // the A pillar's rake (laCarCabin's windscreen: bonnetX + 0.5 at the belt, bonnetX - 0.5 at the roof) to the roof
      const door = new THREE.Group(), dl = d1 - d0, sill = S.cl + 0.08, h = roof - belt;
      door.position.set(d1, 0, hw - 0.04);
      laBox(door, dl, belt - sill, 0.08, mats.body, -dl / 2, (sill + belt) / 2, 0);
      const aX = y => S.bonnetX + 0.5 - (y - belt) / h, top1 = roof - 0.09, yA = belt + (S.bonnetX + 0.5 - (d1 - 0.05)) * h;
      const shape = new THREE.Shape();
      shape.moveTo(d0 + 0.06 - d1, belt); shape.lineTo(-0.05, belt); shape.lineTo(-0.05, Math.min(yA, top1)); shape.lineTo(aX(top1) - d1, top1); shape.lineTo(d0 + 0.06 - d1, top1);
      const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape), Mk.glass); glass.position.z = 0.01; door.add(glass);
      laBox(door, 0.05, top1 - belt, 0.07, mats.trim, d0 + 0.03 - d1, (belt + top1) / 2, 0);
      laBox(door, 0.05, belt - sill - 0.1, 0.02, mats.trim, -dl / 2, belt - 0.3, -0.05);
      laBox(door, 0.22, 0.04, 0.04, mats.rim, d0 + 0.35 - d1, belt - 0.12, 0.06);
      g.add(door);
      const brakeMat = new THREE.MeshStandardMaterial({ color: 0xc81414, emissive: 0xff0000, emissiveIntensity: 0.3, roughness: 0.3 });
      const lamps = laCarLamps(g, mats, S, brakeMat), wh = laCarWheels(g, mats, S);
      g.userData.kuber = { door, wheels: wh.wheels, steer: wh.steer, brakeMat, sigL: lamps.sigL, sigR: lamps.sigR, geos: wh.geos, paint: mats.body, made: [] };
      laOnLayers(g);
      laKuberDress(g, lamps, { body: mats.body, glass: Mk.glass, sign: Mk.sign });
      return g;
    }
// The Blender coupe (assets/models/la-vehicles/coupe.glb, tools/blender/la-vehicles/coupe.py) takes the drawn one's place: body with its seats, the door
// on the same hinge, wheels, lamps, indicators; the driver stays where he sits. Loaded with the town, so it is there before the first Kuber is called.
function laKuberDress(g, lamps, M) {
      const drawn = g.children.filter(o => o.isMesh), K = g.userData.kuber, doorDrawn = K.door.children.slice();
      if (typeof laLoadVehicleGlb !== 'function') return;
      laLoadVehicleGlb('coupe.glb').then(root => {
        if (!root || !laIsLive(g) || !drawn[0].parent) return;
        const U = typeof LA_U === 'number' ? LA_U : 1.6, own = new Map(), as = { CarPaint: M.body, KuberGlass: M.glass, KuberSign: M.sign, HeadLamp: laCarMats().head, BrakeLamp: K.brakeMat };
        const parts = ['Body', 'Door'].map(n => { const m = laCloneVehicleGlb(root, n, U, as, own), j = m && laJoinRest(m, root, n, [M.body, M.glass, M.sign], K.brakeMat); if (j) K.made.push(j.material); return m; });
        if (!parts[0] || !parts[1]) return;
        [...drawn, ...doorDrawn, ...lamps.boxes].forEach(o => { if (o.parent) o.parent.remove(o); o.geometry.dispose(); });
        g.add(parts[0]); K.door.add(parts[1]);
        laGlbWheels(g, root, U, own, K.wheels.map((spin, i) => ({ to: spin, side: i % 2 ? 1 : -1, gone: spin.children.slice() })));
        // (the sign on the roof: FREE, or HIRED while he rides)
        const sign = ['FREE', 'HIRED'].map(n => { const m = laCloneVehicleGlb(root, 'Sign_' + n, U, {}, own); if (m) g.add(m); return m; });
        K.showHired = hired => { K.hired = hired; sign.forEach((m, i) => { if (m) m.visible = (i === 1) === hired; }); }; K.showHired(Boolean(K.hired));
        ['Sig_L', 'Sig_R'].forEach((n, i) => { const list = [K.sigL, K.sigR][i], on = list.length > 0 && list[0].visible, m = laCloneVehicleGlb(root, n, U, { SigLamp: laCarSigMat }, own); list.length = 0; if (m) { list.push(m); m.visible = on; g.add(m); } });
        g.traverse(o => { if (o.isMesh) o.userData.fcamKeep = true; });
        g.userData.blenderModel = 'coupe.glb';
      });
    }
LA_BUILDERS.push(function laKuberFile() { if (typeof laLoadVehicleGlb === 'function') laLoadVehicleGlb('coupe.glb'); });
function laKuberDispose(car) {
      if (car.parent) car.parent.remove(car);
      if (typeof laKuberDriverDrop === 'function') laKuberDriverDrop(car);
      const shared = new Set(car.userData.kuber.geos);
      car.traverse(o => { if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); });
      car.userData.kuber.geos.forEach(gm => gm.dispose());
      car.userData.kuber.brakeMat.dispose();
      (car.userData.kuber.made || []).forEach(m => m.dispose());
      car.userData.kuber.paint.dispose();
    }

// The streets as a network (built once per LA world): nodes at the crossings and the streets' ends, edges along
// the streets both ways
function laKuberNet(W) {
      if (W.kuberNet) return W.kuberNet;
      const { hs, vs, crossings = [] } = W.streets, nodes = [];
      const node = (x, z) => { let n = nodes.find(q => Math.hypot(q.x - x, q.z - z) < 0.8); if (!n) { n = { x, z, out: [] }; nodes.push(n); } return n; };
      const line = list => { for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i], l = Math.hypot(b.x - a.x, b.z - a.z); a.out.push({ to: b, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l, len: l }); b.out.push({ to: a, dx: (a.x - b.x) / l, dz: (a.z - b.z) / l, len: l }); } };
      hs.forEach(st => { const row = [node(st.a, st.z), node(st.b, st.z)]; crossings.forEach(c => { if (Math.abs(c.z - st.z) < 0.8 && c.x > st.a + 0.8 && c.x < st.b - 0.8) row.push(node(c.x, st.z)); }); line([...new Set(row)].sort((p, q) => p.x - q.x)); });
      vs.forEach(st => { const col = [node(st.x, st.a), node(st.x, st.b)]; crossings.forEach(c => { if (Math.abs(c.x - st.x) < 0.8 && c.z > st.a + 0.8 && c.z < st.b - 0.8) col.push(node(st.x, c.z)); }); line([...new Set(col)].sort((p, q) => p.z - q.z)); });
      W.kuberNet = { nodes, hs, vs };
      return W.kuberNet;
    }
// The street point nearest a spot, the way a car goes there with the kerb on the spot's side, and the street's
// extent along that way
// (open: only where it can come and drive on again. It cannot turn round in a dead end, as at the beach: it stops before the last crossing)
function laKuberOpen(W, st, h) {
      const c0 = st.z !== undefined && h ? st.z : st.x, at = v => (h ? { x: v, z: c0 } : { x: c0, z: v }), ends = laKuberEnds(W), row = (W.streets.crossings || []).filter(c => Math.abs((h ? c.z : c.x) - c0) < 0.8).map(c => (h ? c.x : c.z));
      const shut = v => { const q = at(v); return !row.some(x => Math.abs(x - v) < 0.8) && !ends.some(e => Math.hypot(e.x - q.x, e.z - q.z) < 1); };
      return row.length ? { ...st, a: shut(st.a) ? Math.min(...row) : st.a, b: shut(st.b) ? Math.max(...row) : st.b } : st;
    }
function laKuberStreetSpot(W, pt, open = false) {
      let N = laKuberNet(W);
      if (open) N = W.kuberOpen = W.kuberOpen || { hs: N.hs.map(s => laKuberOpen(W, s, true)), vs: N.vs.map(s => laKuberOpen(W, s, false)) };
      let best = null, bd = Infinity;
      N.hs.forEach(st => { const x = Math.max(st.a, Math.min(st.b, pt.x)), d = Math.hypot(pt.x - x, pt.z - st.z); if (d < bd) { bd = d; best = { x, z: st.z, side: Math.sign(pt.z - st.z) || 1, h: true, a: st.a, b: st.b }; } });
      N.vs.forEach(st => { const z = Math.max(st.a, Math.min(st.b, pt.z)), d = Math.hypot(pt.x - st.x, pt.z - z); if (d < bd) { bd = d; best = { x: st.x, z, side: Math.sign(pt.x - st.x) || 1, h: false, a: st.a, b: st.b }; } });
      if (!best) return null;
      // (not right at a street's end: it stops a little way along, where it can drive on; and not in or by a
      // crossing: at least 26 units, a car's length and the zebra, from the middle of any on its street)
      const at = best.h ? 'x' : 'z';
      best[at] = Math.max(best.a + 25, Math.min(best.b - 25, best[at]));
      (W.streets.crossings || []).forEach(c => {
        const on = best.h ? Math.abs(c.z - best.z) < 0.8 : Math.abs(c.x - best.x) < 0.8, cv = best.h ? c.x : c.z;
        if (on && Math.abs(best[at] - cv) < 26) best[at] = cv + (best[at] >= cv ? 26 : -26);
      });
      best[at] = Math.max(best.a + 25, Math.min(best.b - 25, best[at]));
      // right of travel (dx, dz) is (-dz, dx): for the kerb to be on that side
      if (best.h) { best.dx = best.side > 0 ? 1 : -1; best.dz = 0; } else { best.dx = 0; best.dz = best.side > 0 ? -1 : 1; }
      return best;
    }
// Is the sidewalk beside its door free: where he waits, where he steps in and out, and where the door swings? No palm, lamp, post, bench or bin
function laKuberSpotFree(W, sp) {
      const K = LA_KUBER, R = LA_ROAD_HALF, at = (a, l) => ({ x: sp.x + sp.dx * a - sp.dz * l, z: sp.z + sp.dz * a + sp.dx * l });
      for (const list of [W.palmSpots, W.lampSpots, W.postSpots]) for (const q of list || []) {
        const x = q.x - sp.x, z = q.z - sp.z, a = x * sp.dx + z * sp.dz, l = z * sp.dx - x * sp.dz;
        if (a > K.door.x0 - 2.5 && a < K.door.x1 + 1 && l > R - 1 && l < R + 3.2) return false;
      }
      // (what else stands there, by the one index of solid things: once that has been round the town)
      if (typeof solidRoom !== 'function' || window.KELO_SOLID_OFF || !W.solidFrom || solid.pass < W.solidFrom + 2) return true;
      return [[K.door.x0 - 0.9, 1.3], [K.seat.x, 0.35], [K.door.x0 - 0.5, 0.8], [K.door.x1 - 0.4, 1.3]].every(([a, l]) => { const q = at(a, R + l), x = q.x + LA_ORIGIN.x, z = q.z + LA_ORIGIN.z, r = SOLID.R + 0.08; return solidRoom(solidStill(x, z, LA_CURB, r + 0.02), x, z, LA_CURB, r).d >= r - 1e-3; });
    }
// The spot, moved along its street to the nearest one with that free (a palm stood between him and the open door: he gave the ride up)
function laKuberSpotClear(W, sp) {
      const at = sp.h ? 'x' : 'z', v0 = sp[at], row = (W.streets.crossings || []).filter(c => (sp.h ? Math.abs(c.z - sp.z) : Math.abs(c.x - sp.x)) < 0.8).map(c => (sp.h ? c.x : c.z));
      for (let d = 0; d <= 40; d += 0.5) for (const sg of d ? [1, -1] : [1]) {
        const v = v0 + d * sg, q = { ...sp, [at]: v };
        if (d && (v < sp.a + 25 || v > sp.b - 25 || row.some(c => Math.abs(v - c) < 26))) continue;
        if (laKuberSpotFree(W, q)) return q;
      }
      return sp;
    }
// From a spot along its street in its way to the next node, and back to the node behind
function laKuberNodeAhead(W, sp, ahead) {
      const N = laKuberNet(W), sgn = ahead ? 1 : -1;
      let best = null, bd = Infinity;
      N.nodes.forEach(n => {
        const along = ((n.x - sp.x) * sp.dx + (n.z - sp.z) * sp.dz) * sgn, off = Math.abs((n.x - sp.x) * sp.dz - (n.z - sp.z) * sp.dx);
        if (off < 0.8 && along > 0.5 && along < bd) { bd = along; best = n; }
      });
      return best;
    }
// The way from a pickup spot to a drop-off spot along the streets, never turning back on itself: a list of
// centre-line points, or null
function laKuberRoute(W, P, E) {
      // the same street, the same way, the drop-off ahead: straight there
      if (P.dx === E.dx && P.dz === E.dz && Math.abs((E.x - P.x) * P.dz - (E.z - P.z) * P.dx) < 0.8 && (E.x - P.x) * P.dx + (E.z - P.z) * P.dz > 30) return [P, E];
      const n0 = laKuberNodeAhead(W, P, true), n1 = laKuberNodeAhead(W, E, false);
      if (!n0 || !n1) return null;
      // shortest way over (node, way in) with no U-turns; a turn costs a little extra
      const key = (n, dx, dz) => n.x.toFixed(1) + ',' + n.z.toFixed(1) + ',' + dx + ',' + dz;
      const dist = new Map(), prev = new Map(), open = [];
      const start = { n: n0, dx: P.dx, dz: P.dz, d: Math.hypot(n0.x - P.x, n0.z - P.z) };
      dist.set(key(n0, P.dx, P.dz), start.d); open.push(start);
      let goal = null;
      while (open.length) {
        let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].d < open[bi].d) bi = i;
        const u = open.splice(bi, 1)[0];
        if (u.d > dist.get(key(u.n, u.dx, u.dz))) continue;
        if (u.n === n1 && !(u.dx === -E.dx && u.dz === -E.dz)) { goal = u; break; }
        u.n.out.forEach(e => {
          const dx = Math.round(e.dx), dz = Math.round(e.dz);
          if (dx === -u.dx && dz === -u.dz) return;
          const nd = u.d + e.len + (dx !== u.dx || dz !== u.dz ? 15 : 0), k = key(e.to, dx, dz);
          if (nd < (dist.has(k) ? dist.get(k) : Infinity)) { dist.set(k, nd); const st = { n: e.to, dx, dz, d: nd }; prev.set(st, u); open.push(st); }
        });
      }
      if (!goal) return null;
      const pts = [E];
      for (let st = goal; st; st = prev.get(st)) pts.unshift({ x: st.n.x, z: st.n.z });
      pts.unshift(P);
      // straight-through nodes out
      const out = [pts[0]];
      for (let i = 1; i < pts.length - 1; i++) {
        const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
        if (Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) > 0.5) out.push(b);
      }
      out.push(pts[pts.length - 1]);
      return out;
    }
// The streets' ends at the edge of the map, each the way into its street: where a Kuber comes from and goes to,
// out of sight (not the ends at a T-junction, a short stub or the beach promenade, which are in view)
function laKuberEnds(W) {
      const N = laKuberNet(W), out = [], b = W.bounds, O = LA_ORIGIN;
      const atEdge = (x, z) => !b || Math.abs(x - (b.minX - O.x)) < 3 || Math.abs(x - (b.maxX - O.x)) < 3 || Math.abs(z - (b.minZ - O.z)) < 3 || Math.abs(z - (b.maxZ - O.z)) < 3;
      const add = e => { if (atEdge(e.x, e.z)) out.push(e); };
      N.hs.forEach(st => { add({ x: st.a, z: st.z, dx: 1, dz: 0 }); add({ x: st.b, z: st.z, dx: -1, dz: 0 }); });
      N.vs.forEach(st => { add({ x: st.x, z: st.a, dx: 0, dz: 1 }); add({ x: st.x, z: st.b, dx: 0, dz: -1 }); });
      return out;
    }
// The way to a spot from a street's end (inbound), or from it to one (outbound): the shortest at least
// LA_KUBER.reach long, or the longest there is
function laKuberFar(W, spot, inbound) {
      const len = poly => { let l = 0; for (let i = 1; i < poly.length; i++) l += Math.hypot(poly[i].x - poly[i - 1].x, poly[i].z - poly[i - 1].z); return l; };
      let best = null, bl = 0;
      laKuberEnds(W).forEach(end => {
        const r = inbound ? laKuberRoute(W, end, spot) : laKuberRoute(W, spot, { ...end, dx: -end.dx, dz: -end.dz });
        if (!r) return;
        const l = len(r), better = !best || (l >= LA_KUBER.reach ? (bl < LA_KUBER.reach || l < bl) : (bl < LA_KUBER.reach && l > bl));
        if (better) { best = r; bl = l; }
      });
      return best && bl >= 20 ? best : null;
    }
// Him in the Kuber's kerb-side rear seat, as the car moves (js/latraffic.js laDrivePose calls this)
// (LA's frame updates run after his body was placed for this frame (js/scene.js): his body moves with the seat
// here too, or it is drawn where the seat was a frame ago, 21 cm back at 13 m/s)
function laKuberSeat(d, yaw) {
      const K = LA_KUBER, car = d.car, c = Math.cos(yaw), sn = Math.sin(yaw), lx = K.seat.x, lz = K.seat.z, P = indoorTrip.pos;
      const x0 = P.x, y0 = P.y, z0 = P.z, r0 = indoorTrip.rotY;
      P.x = car.position.x + c * lx + sn * lz;
      P.z = car.position.z - sn * lx + c * lz;
      P.y = car.position.y + K.seat.top - (KELO_LEG_Y - KELO_THIGH_R);
      indoorTrip.rotY = yaw + Math.PI / 2;
      if (d.rider && typeof keloGroup !== 'undefined' && keloGroup) {
        keloGroup.position.x += P.x - x0; keloGroup.position.y += P.y - y0; keloGroup.position.z += P.z - z0;
        keloGroup.rotation.y += indoorTrip.rotY - r0;
      }
    }
// Drive a route to its end: frame by frame (W.ticks); with no frames for half a second (a hidden tab), ten
// times a second from a timer instead
function laKuberGo(W, d, route) {
      d.route = route; d.s = 0; d.v = 0; d.done = false; d.lastS = undefined;
      d.light = d.light || { on: false, s: 0, red: false, hold: false, line: 0 };
      W.kuberDrives = W.kuberDrives || [];
      if (!W.kuberDrives.includes(d)) W.kuberDrives.push(d);
      laDrivePose(d);
      return new Promise((res, rej) => {
        const timer = setInterval(() => {
          if (laTrip.abort || (d.leaves && laTrip.walkRoot !== d.leaves)) { clearInterval(timer); rej(new Error('aborted')); return; }
          // no frames for half a second (a hidden tab): LA's per-frame updates (the lights, the traffic, this
          // car, the crowd) run from here on the clock, a tenth of a second at a time
          const now = performance.now();
          if (!d.done && now - (W.frameAt || 0) > 500) for (const f of W.ticks) { try { f(now / 1000, 0.1); } catch (e) {} }
          if (d.done) { clearInterval(timer); res(); }
        }, 100);
      });
    }
// The way a car stands at a spot: its frame (ahead, right), for placing things beside it
function laKuberAt(car, lx, lz, y) {
      const c = Math.cos(car.rotation.y), sn = Math.sin(car.rotation.y);
      return { x: car.position.x + c * lx + sn * lz - LA_ORIGIN.x, z: car.position.z - sn * lx + c * lz - LA_ORIGIN.z, y };
    }
// The door on its front hinge: swung out (or shut) over most of a second
async function laKuberDoor(car, open) {
      const dr = car.userData.kuber.door, a0 = dr.rotation.y, a1 = open ? LA_KUBER.door.open : 0;
      await laTween(900, k => { const e = k * k * (3 - 2 * k); dr.rotation.y = a0 + (a1 - a0) * e; });
    }
// Him turning on the spot to face a way (a yaw), at a walker's turning pace
async function laKuberTurn(yaw) {
      const r0 = indoorTrip.rotY, d = Math.atan2(Math.sin(yaw - r0), Math.cos(yaw - r0));
      await laTween(Math.max(200, Math.abs(d) * 420), k => { indoorTrip.rotY = r0 + d * k * k * (3 - 2 * k); });
    }
// Until his getting in (or out) of the seat has played through (js/kelo-clips.js), at most a few seconds
async function laKuberSeatClip(phase) {
      await laWait(150);
      for (let i = 0; i < 60 && typeof keloClip !== 'undefined' && keloClip.cur && keloClip.cur.phase === phase; i++) await laWait(100);
    }
// Walk along the sidewalks (the walking network) from where he is to a spot beside the street, then to it
// Nothing solid between two spots of LA close together? (not known yet: no)
// (the casting office's door stands 3.4 u from the street's pavement, the studio's wall between: he was sent along the pavement and straight at the wall, three
// rides round the town one after the other, and then he gave up, BUG-750. By the network he goes in at the gate)
function laPlainWay(W, a, b) {
      if (typeof solidClear !== 'function' || typeof solid === 'undefined' || !W.solidFrom || solid.pass < W.solidFrom + 2) return false;
      const y = b.y !== undefined ? b.y : LA_CURB, O = LA_ORIGIN, p = { x: a.x + O.x, z: a.z + O.z }, q = { x: b.x + O.x, z: b.z + O.z };
      return solidClear(solidStill((p.x + q.x) / 2, (p.z + q.z) / 2, y, Math.hypot(p.x - q.x, p.z - q.z) / 2 + 1).filter(r => !solidDoor(r.o)), p, q, y);
    }
async function laKuberWalkTo(W, spot) {
      const near = typeof laNavFrom === 'function' ? laNavFrom : laNavNearest, here = laHere(), a = near(W, here.x, here.z), b = near(W, spot.x, spot.z);
      // (to the kerb too: from the pier to the Kuber's kerb before the Arcade Hall the nearest point lay in the studio lot, behind its wall, BUG-750)
      // (both on the sidewalks: straight there. By the network's node nearest the spot he went past it to the pavement's end, and 40 m back)
      // (from a forecourt or the pier first to the sidewalk, and from there over the map: by the network alone he came to the kerb and went straight over the
      // avenue to a Kuber on its other side, 70 u from the crossing)
      let pts = null, from = here, head = [];
      if (typeof laWalkKind === 'function' && W.walkMap && laWalkKind(W, here.x, here.z) !== 1 && a && b) {
        const w = laNavPath(W, a, b) || [], i = w.findIndex(n => laWalkKind(W, n.x, n.z) === 1);   // (the first of the sidewalk on his way: off the pier it is far)
        if (i >= 0) { head = w.slice(0, i + 1).map(n => ({ x: n.x, z: n.z, y: n.y })); from = w[i]; }
      }
      if (typeof laWalkKind === 'function' && W.walkMap && laWalkKind(W, from.x, from.z) === 1) {
        let q = null; for (let r = 0; r <= 4 && !q; r += 0.5) for (let k = 0; k < 8 && !q; k++) { const x = spot.x + Math.cos(k * Math.PI / 4) * r, z = spot.z + Math.sin(k * Math.PI / 4) * r; if (laWalkKind(W, x, z) === 1 && (!r || laPlainWay(W, { x, z }, spot))) q = { x, z }; }
        const r = q && await laWalkRunAsync(laWalkRouteGen(W, from.x, from.z, q.x, q.z)); if (r && r.length) pts = head.concat(r.map(n => ({ x: n.x, z: n.z, y: n.y !== undefined ? n.y : LA_CURB })));
      }
      const way = !pts && a && b ? laNavPath(W, a, b) : null;
      if (!pts && !way) return false;
      if (!pts) pts = typeof laWalkWayAsync === 'function' && W.streets ? await laWalkWayAsync(W, here, way) : way.map(n => ({ x: n.x, z: n.z, y: n.y }));
      if (!pts.length) return false;
      if (Math.hypot(pts[0].x - here.x, pts[0].z - here.z) < 0.3) pts.shift();
      pts.push({ x: spot.x, z: spot.z, y: spot.y !== undefined ? spot.y : LA_CURB });
      await laWalkLocal(pts, LA_GAIT);
      return laAtWalkPoint(spot);
    }

// False means no ride was available and walking is still possible from the start.
// Null means a required walk failed after dispatch. Discard the original route.
// Where it stops for him, where it lets him out and the way between, both kerbs tried at both ends: the shortest ride counts, the far kerb as LA_KUBER_OVER more
// (he walks over the crossing). It took the kerb beside each door first and drove round the whole town, 100 s and more, for a place 190 m up the street.
// It comes from a street's end at least LA_KUBER.reach away along the streets and drives off to one after the drop-off (out of sight)
const LA_KUBER_OVER = 90;
function laKuberPlan(W, here, door) {
      const P0 = laKuberStreetSpot(W, here, true), E0 = laKuberStreetSpot(W, door, true); if (!P0 || !E0) return null;
      const flip = q => ({ ...q, side: -q.side, dx: -q.dx, dz: -q.dz }), near = [P0, flip(P0)].map(q => laKuberSpotClear(W, q)), far = [E0, flip(E0)].map(q => laKuberSpotClear(W, q));
      let best = null;
      near.forEach((P, i) => far.forEach((E, k) => {
        const poly = laKuberRoute(W, P, E); if (!poly) return;
        const len = poly.reduce((t, q, j) => t + (j ? Math.hypot(q.x - poly[j - 1].x, q.z - poly[j - 1].z) : 0), 0), cost = len + (i + k) * LA_KUBER_OVER;
        if (best && cost >= best.cost) return;
        const inPoly = laKuberFar(W, P, true), outPoly = inPoly && laKuberFar(W, E, false); if (outPoly) best = { P, E, poly, inPoly, outPoly, len, cost };
      }));
      return best;
    }
// Would he take one by himself: a real way to go (200 m and more), and only where it is not clearly slower than his own feet. In seconds, as played and
// measured: the car's way to him and his getting in, the ride, the lights on both, getting out and the walk at the end. (He called one for every such way: to
// the park 142 s, 81 m on foot to the car and 41 s of waiting for it, for a way of 66 s; to the ice cream 133 s for 81. BUG-800)
const LA_KUBER_WISH = { from: 320, slower: 1.2, often: 0.6, feet: 7.9, light: 10, lightIn: 6, getIn: 8, getOut: 5.5 };
function laKuberSeconds(W, here, door, Q) {
      const K = LA_KUBER_WISH, way = laDriveLane(W, Q.inPoly, false, true, LA_KUBER), ride = laDriveLane(W, Q.poly, true, true, LA_KUBER), feet = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) / K.feet;
      return Math.max(feet(here, Q.P), way.plan.t[0] + way.cross.length * K.lightIn) + K.getIn + ride.plan.t[0] + ride.cross.length * K.light + K.getOut + feet(Q.E, door);
    }
function laKuberWorth(W, here, door, dist) {
      const K = LA_KUBER_WISH; if (dist < K.from || Math.random() >= K.often) return false;
      const Q = laKuberPlan(W, here, door); if (!Q) return false;
      return laKuberSeconds(W, here, door, Q) <= dist / K.feet * K.slower;
    }
async function laKuberRide(id, W = laWorld) {
      if (!W || !W.places || !W.places[id] || !laTrip.walkRoot || !W.streets) return false;
      const K = LA_KUBER, dest = W.places[id], called = laPlaceSaid(W, id), here = laHere();
      const Q = laKuberPlan(W, here, dest.door);
      if (!Q) return false;
      const { P, E, poly, inPoly, outPoly } = Q;
      const approach = laDriveLane(W, inPoly, false, true, LA_KUBER), ride = laDriveLane(W, poly, true, true, LA_KUBER), away = laDriveLane(W, outPoly, true, false, LA_KUBER);
      const car = laKuberCar();
      laTrip.walkRoot.add(car);
      laKuberSpotMount(W, car);
      const d = { car, rig: car.userData.kuber, spec: K, len: K.len, rider: false, pos: { x: 0, z: 0 }, ox: LA_ORIGIN.x, oz: LA_ORIGIN.z };
      if (W.traffic) { W.traffic.others = W.traffic.others || []; W.traffic.others.push(d); }
      // he waits on the sidewalk just behind the door, clear of its swing; he gets in from the kerb's edge beside
      // the seat, and out on to it (car frame: kerbEdge is 0.35 units in from the kerb, across from the car's middle)
      const sideOff = LA_ROAD_HALF + 1.3, behind = K.door.x0 - 0.9, kerbEdge = LA_ROAD_HALF + 0.35 - K.kerbOff;
      const wait = { x: P.x + P.dx * behind + (-P.dz) * sideOff, z: P.z + P.dz * behind + P.dx * sideOff };
      laLifeNow.kuberRiding = true;
      laLifeNow.kuberTo = id;
      const sign = hired => { const k = car.userData.kuber; k.hired = hired; if (k.showHired) k.showHired(hired); };   // (its file may still be loading: laKuberDress asks k.hired then)
      const carGone = () => {
        d.rider = false;
        const di = W.kuberDrives ? W.kuberDrives.indexOf(d) : -1;
        if (di >= 0) W.kuberDrives.splice(di, 1);
        if (W.traffic && W.traffic.others) { const i = W.traffic.others.indexOf(d); if (i >= 0) W.traffic.others.splice(i, 1); }
        if (W.kuberSpot && W.kuberSpot.car === car) laKuberSpotPark(W);
        laKuberDispose(car);
      };
      try {
        state.moodTitle = `Calling a Kuber to ${called}`;
        state.speechBubble = `Calling a free Kuber to ${called}!`;
        if (typeof laCaption === 'function') laCaption(`Kuber: free ride ($0.00) to ${called}, the car is on its way`, 2400);
        // he walks to the kerb while it drives in
        const [, atCar] = await Promise.all([laKuberGo(W, d, approach), laKuberWalkTo(W, wait)]);
        if (!atCar) return null;
        indoorTrip.pose = () => keloAction('greet');
        await laWait(600);
        indoorTrip.pose = null;
        // in: the door swings open; he steps to the kerb's edge beside the seat, turns his back to it, ducks under
        // the roof's edge and lowers himself in, swings his legs in and sits back (js/kelo-clips.js 'coupe': it
        // glides him from where he stands to the seat); the door shuts
        await laKuberDoor(car, true);
        sign(true);   // (HIRED on its roof from here until he is out and the door is shut)
        indoorTrip.into = car;   // (js/solid.js: from the step in to the walk clear of its door)
        const step = laKuberAt(car, K.seat.x, kerbEdge, LA_CURB), seat = laKuberAt(car, K.seat.x, K.seat.z, 0);
        await laWalkLocal([step], 1.0);
        await laKuberTurn(car.rotation.y);
        indoorTrip.pos.x = seat.x + LA_ORIGIN.x; indoorTrip.pos.z = seat.z + LA_ORIGIN.z;
        indoorTrip.pos.y = car.position.y + K.seat.top - (KELO_LEG_Y - KELO_THIGH_R);
        indoorTrip.rotY = car.rotation.y + Math.PI / 2;
        indoorTrip.pose = () => keloAction('coupe');
        d.rider = true;
        await laKuberSeatClip('in');
        await laKuberDoor(car, false);
        // the ride
        laTrip.kuber = car;
        laTrip.kuberRoute = { dest: called };
        const showEta = () => {
          const pl = ride.plan, i = Math.min(pl.t.length - 1, Math.max(0, Math.round(d.s / pl.step))), eta = Math.max(1, Math.ceil(pl.t[i]));
          if (laTrip.kuberRoute.eta !== eta) { laTrip.kuberRoute.eta = eta; state.moodTitle = `In a Kuber to ${called} (about ${eta}s)`; }
        };
        state.speechBubble = `Free Kuber ride to ${called}!`;
        d.s = 0; const etaTimer = setInterval(showEta, 250); showEta();   // (from the ride's beginning: d.s still held its way here, and the card said "about 1s")
        try { await laKuberGo(W, d, ride); } finally { clearInterval(etaTimer); }
        laTrip.kuber = null;
        laTrip.kuberRoute = null;
        // out: the door swings open, he swings his legs out and climbs up out of the seat on to the kerb's edge
        // (the clip glides him from the seat to there), walks clear of the door, the door shuts, the car drives on
        state.moodTitle = `Getting out of the Kuber at ${called}`;
        await laKuberDoor(car, true);
        d.rider = false;
        const step1 = laKuberAt(car, K.seat.x, kerbEdge, LA_CURB), kerb = laKuberAt(car, K.door.x0 - 0.9, kerbEdge + 1.0, LA_CURB);
        indoorTrip.pose = null;
        indoorTrip.pos.x = step1.x + LA_ORIGIN.x; indoorTrip.pos.z = step1.z + LA_ORIGIN.z; indoorTrip.pos.y = step1.y;
        indoorTrip.rotY = car.rotation.y;
        await laKuberSeatClip('out');
        await laWalkLocal([kerb], 1.0);
        indoorTrip.into = null;
        await laKuberDoor(car, false);
        sign(false);
        const L = laState(); L.kubers = (L.kubers || 0) + 1;
        state.moodTitle = `Walking to ${called}`;
        state.speechBubble = `Thanks, Kuber!`;
        // (the car drives off by itself: he stood at the door until it was out of town, 51 s at the bank, BUG-326)
        d.leaves = laTrip.walkRoot;
        laKuberGo(W, d, away).catch(() => {}).then(carGone);
        if (!await laKuberWalkTo(W, dest.door)) return null;
        if (typeof laGait !== 'undefined') laGait.hurry = false;   // (at the door: a run he was asked for is done)
        return true;
      } finally {
        laLifeNow.kuberRiding = false;
        laLifeNow.kuberTo = null;
        // (stopped part way: no Kuber title left behind)
        if (/Kuber/.test(state.moodTitle || '')) state.moodTitle = '';
        laTrip.kuber = null;
        laTrip.kuberRoute = null;
        indoorTrip.pose = null; indoorTrip.into = null;
        if (!d.leaves) carGone();
      }
    }
// The Kuber's headlamps light the road like the town's cars (a real SpotLight, no solid beam). The light is made
// once with the town and parked dark, so the number of lights (and so the shaders) never changes when a Kuber
// comes; it rides on the Kuber at its headlamps while it drives, fading in at dusk and out when it goes.
const LA_KUBER_SPOT = { color: 0xfff1d6, power: 900, range: 64, angle: 0.5, penumbra: 0.65, decay: 2, fade: 0.4, ahead: 0.25 };
function laKuberSpotMake(W) {
      const C = LA_KUBER_SPOT, sp = new THREE.SpotLight(C.color, 0, C.range, C.angle, C.penumbra, C.decay);
      sp.name = 'la-kuber-headlamps';
      sp.castShadow = false;
      if (sp.layers && typeof LA_LAYER !== 'undefined') sp.layers.enable(LA_LAYER);
      if (sp.target && sp.target.layers && typeof LA_LAYER !== 'undefined') sp.target.layers.enable(LA_LAYER);
      W.kuberSpot = { light: sp, car: null, level: 0 };
      laKuberSpotPark(W);
      return W.kuberSpot;
    }
// dark and parked with the town (never removed from the scene)
function laKuberSpotPark(W) {
      const K = W.kuberSpot; if (!K) return;
      K.car = null; K.level = 0; K.light.intensity = 0;
      W.group.add(K.light); K.light.position.set(0, -50, 0);
      if (K.light.target) { W.group.add(K.light.target); K.light.target.position.set(0, -60, 0); }
    }
// on the car: at the headlamps (its front, lamp height), aimed down the road ahead
function laKuberSpotMount(W, car) {
      const K = W.kuberSpot; if (!K || !car) return;
      const S = LA_CAR_SPECS.coupe, y = (S.belt + S.cl) / 2 + 0.25;
      K.car = car; K.level = 0; K.light.intensity = 0;
      car.add(K.light); K.light.position.set(S.L / 2 + LA_KUBER_SPOT.ahead, y, 0);
      if (K.light.target) { car.add(K.light.target); K.light.target.position.set(S.L / 2 + 22, 0, 0); }
    }
function laKuberSpotTick(W, dt, dark) {
      const K = W.kuberSpot; if (!K) return;
      const step = Math.min(0.1, Math.max(0, dt)) / LA_KUBER_SPOT.fade;
      K.level = K.car ? Math.min(1, K.level + step) : 0;
      K.light.intensity = LA_KUBER_SPOT.power * Math.max(0, Math.min(1, dark)) * K.level;
    }
LA_BUILDERS.push(function laKuberTicks(W) {
      W.kuberDrives = [];
      laKuberSpotMake(W);
      W.ticks.push((t, dt) => {
        const list = W.kuberDrives; for (let i = 0; i < list.length; i++) laDrive(W, list[i], dt);
        const dark = typeof skyDarkness === 'function' ? skyDarkness() : (typeof worldNow === 'function' && worldNow().isNight ? 1 : 0);
        laKuberSpotTick(W, dt, dark);
      });
    });

// --- Errands: somewhere he is asked to go (a Kuber from the Talk tab, a place from the Places list) --------
// On the street walk to what he was about to do, he stops where he is and goes (the walk is dropped, not queued).
// Once he is at a place or inside something (a shop, a ride he paid for, the studio) he finishes it first and says
// so. The phases in which he is in the city: 'la' and, on his way back to the station, 'leaving-la' (only the
// station then). On the train in he takes it as soon as he steps off.
const LA_CITY_PHASES = ['la', 'leaving-la'];
const LA_INBOUND_PHASES = ['boarding', 'riding-out', 'tunnel-out', 'arriving-la'];
function laErrandWhere(id) {
      const ph = laTrip.phase;
      if (ph === 'leaving-la') return id === 'station' ? 'now' : 'leaving';
      if (ph === 'la') {
        if (laLifeNow.kuberRiding) return 'riding';
        return laLifeNow.inAct && laLifeNow.arrivedInAct && !laLifeNow.streetWalk ? 'after' : 'now';
      }
      return LA_INBOUND_PHASES.includes(ph) ? 'arrival' : 'away';
    }
// Book an errand. Resolves true once he is there, false if it could not be done (or was replaced by another)
// (foot: asked to run there: on foot, never by chance in a Kuber; act: what he was asked to do there. It goes with the errand: what he broke off to go left its own name in laLifeNow.meant)
function laErrand(id, kuber = false, foot = false, word = null, act = null) {
      const ph = laTrip.phase;
      if (!LA_CITY_PHASES.includes(ph) && !LA_INBOUND_PHASES.includes(ph)) return Promise.resolve(false);
      if (ph === 'leaving-la' && id !== 'station') return Promise.resolve(false);
      return new Promise(resolve => {
        if (laLifeNow.errand) laLifeNow.errand.resolve(false);
        laLifeNow.errand = { id, kuber: Boolean(kuber), foot: Boolean(foot), word, act, resolve };
        // walking somewhere for what he was doing: he stops and goes
        if (laLifeNow.streetWalk) { laLifeNow.redirect = true; laStopWalkNow(); }
        // nothing running his day (he is standing about): he goes now
        else if (ph === 'la' && !laLifeNow.running && !laLifeNow.errandRunning) laErrandRunAll();
      });
    }
async function laErrandRunOne() {
      const e = laLifeNow.errand;
      if (!e) return;
      laLifeNow.errand = null;
      const W = laWorld;
      if (!W || !W.places || !W.places[e.id] || !LA_CITY_PHASES.includes(laTrip.phase)) { e.resolve(false); return; }
      let ok = false;
      laLifeNow.arrivedInAct = false;
      laLifeNow.redirect = false;
      laLifeNow.said = e.word ? { id: e.id, word: e.word } : null;
      try {
        ok = await laGoTo(e.id, W, e.kuber ? { kuber: true } : e.foot ? { walkOnly: true } : null);
        laLifeNow.arrivedInAct = false;
      } catch (err) {
        if (err && err.laRedirect) { laLifeNow.redirect = false; e.resolve(false); return; }
        e.resolve(false);
        if (laTrip.abort) throw err;
        console.warn('LA errand', e.id, err); await laTurnBack(err, e.id);
        return;
      }
      if (ok) { laDiscoverHere(e.id, W); laNoteBeen(e.id); }
      e.resolve(Boolean(ok));
      if (e.act) laLifeNow.meant = e.act;
      if (ok) await laDoHere(e.id, W);
    }
// There, he does what one does there: what he was walking there for when he was asked to take a car, or something of the place's own. (He got out at
// the bank and walked on to somewhere else)
async function laDoHere(id, W, say = true) {
      const meant = laLifeNow.meant; laLifeNow.meant = null;
      if (id === 'station' || laTrip.phase !== 'la' || laLifeNow.errand || laLifeNow.stop) return false;
      const list = LA_ACTIVITIES.filter(a => a.place === id && !laActShut(a) && a.weight(W) > 0 && (say || a.key === meant || laFresh(a) >= 0.2 || laElsewhere(a)));
      const act = list.find(a => a.key === meant) || list[Math.floor(Math.random() * list.length)];
      if (!act) { if (!say) return false; const shut = typeof laFrOpen === 'function' && !laFrOpen(id), at = laPlaceSaid(W, id); state.speechBubble = shut ? `${at.replace(/^./, c => c.toUpperCase())} is shut. It opens at ${laHours(id)[0]} in the morning.` : `Here I am, at ${at}!`; await laWait(4000); return true; }
      laLifeNow.arrivedInAct = false; laLifeNow.inAct = true;
      try {
        const r = await act.run(W);
        if (!say && !laLifeNow.arrivedInAct) return false;   // (nothing came of it)
        if (r !== false && laLifeNow.arrivedInAct) laNoteDid(act.key);
      } catch (e) {
        if (e && e.laRedirect) laLifeNow.redirect = false;
        else { if (laTrip.abort) throw e; console.warn('LA activity', act.key, e); if (e && e.solid && !say) laKeepAct(act); await laTurnBack(e, act.key, act.place); }
      } finally { laLifeNow.inAct = false; }
      return true;
    }
async function laErrandRunAll() {
      if (laLifeNow.errandRunning) return;
      laLifeNow.errandRunning = true;
      // (there: a run he was asked for ends with the errand, walked or not)
      try { while (laLifeNow.errand && laTrip.phase === 'la') await laErrandRunOne(); if (typeof laGait !== 'undefined') laGait.hurry = false; }
      catch (e) { if (!laTrip.abort) console.warn('LA errand', e); }
      finally { laLifeNow.errandRunning = false; }
    }

// Which LA place a sentence names ("call an Uber to the bank", "take a Kuber to the pier"): the words he knows for
// the places, then the places' own names. null when it names none.
const LA_PLACE_WORDS = [
  [/\bbank\b/, 'bank'], [/\b(train|station)\b/, 'station'], [/\bpenthouse\b/, 'penthouse'],
  [/\b(sky ?lounge|observatory)\b/, 'skyLounge'], [/\b(observation deck|end of the pier)\b/, 'pierObs'],
  [/\b(ferris )?wheel\b/, 'wheel'], [/\b(roller ?)?coaster\b/, 'coaster'], [/\bcarousel\b/, 'carousel'],
  [/\barcade\b/, 'arcade'], [/\b(ice ?cream)\b/, 'iceCream'], [/\bfood stalls?\b/, 'foodStalls'], [/\b(food trucks?|taco truck|picnic)\b/, 'parkTrucks'],
  [/\bsurf/, 'pacificSurf'], [/\bbikes?\b/, 'bikeRental'], [/\bpier\b/, 'pierObs'],
  [/\b(walk of fame|his star|my star|your star)\b/, 'keloStar'], [/\b(casting|audition)\b/, 'casting'],
  [/\b(studios?|film lot|movie lot)\b/, 'studioGate'], [/\b(sound ?stage)\b/, 'stage2'], [/\bbacklot\b/, 'backlot'],
  [/\b(motors|car dealer|dealership|car lot)\b/, 'motors'], [/\b(cafe|café|coffee)\b/, 'cafe'],
  [/\b(beach|ocean|sea)\b/, 'beach'], [/\bpark\b/, 'park'], [/\b(downtown|plaza)\b/, 'plaza'],
  [/\b(office tower|office)\b/, 'officeTower']
];
function laPlaceInText(text, W = laWorld) {
      const s = String(text || '').toLowerCase();
      const places = (W && W.places) || {};
      for (const [re, id] of LA_PLACE_WORDS) if (re.test(s) && (places[id] || !Object.keys(places).length)) return id;
      // a place's own name ("Sunset Threads", "Café Solana", "Hollywood"): the most of its longer words said
      let best = null, bestN = 0;
      Object.values(places).forEach(pl => {
        const words = String(pl.name || '').toLowerCase().replace(/[^a-z0-9é' ]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && w !== 'the');
        const n = words.filter(w => new RegExp(`\\b${w.replace(/[^a-z0-9é]/g, '')}`).test(s)).length;
        if (n > bestN) { best = pl.id; bestN = n; }
      });
      return best;
    }

// What he is asked to do there, where a place has more than one thing: to surf or to shop at the surf shop, to ride a bike or to buy a helmet. null: the place alone was named
const LA_ASKED_ACTS = [['pacificSurf', /\bsurf(ing)?\b(?! ?-?(shop|store|board))|\brent\b/, 'coast:pacificSurf'], ['bikeRental', /\b(ride a|rent|cycl\w*|cruise)\b/, 'coast:bikeRental']];
function laAskedAct(text, id) {
      const t = String(text || '').toLowerCase(), shop = 'shop:' + id;
      if (/\b(buy|shop|shopping|browse)\b/.test(t) && LA_ACTIVITIES.some(a => a.key === shop)) return shop;
      const hit = LA_ASKED_ACTS.find(([at, re]) => at === id && re.test(t)); return hit ? hit[2] : null;
    }

// Asked in LA, or on the train there: the sentence means LA, whether it says so or not ("go surfing", "get a pretzel", "go to the beach"). Everything he
// can go to or do there, the most particular words first: what is said, the place, what he does there (null: whatever one does there), what he calls it
const LA_ASK_THINGS = [
  [/\b(swim|swimming|dip|body ?surf(ing)?)\b/, 'beach', 'coast:beach', 'the beach'],
  [/\bsurf ?(shop|store)\b|\b(buy|shop for|look at|browse)\b.*\bsurf ?boards?\b|\bpacific surf\b/, 'pacificSurf', 'shop:pacificSurf', 'the surf shop'],
  [/\b(surf|surfing|surfboards?)\b|\b(catch|ride) (a |some |the )?(big )?waves?\b/, 'pacificSurf', 'coast:pacificSurf', 'the surf'],
  [/\bpretzels?\b/, 'pierPretzels', 'coast:pierPretzels', 'the pretzel stand'], [/\blemonades?\b/, 'pierLemonade', 'coast:pierLemonade', 'the lemonade stand'],
  [/\b(tackle|bait)\b/, 'pierTackle', 'coast:pierTackle', 'the tackle shop'], [/\bice[ -]?creams?\b|\broot beer\b|\bmint chip\b/, 'iceCream', 'coast:iceCream', 'the ice cream shop'],
  [/\bfood trucks?\b|\btacos?\b|\bpicnic\b|\b(eat|lunch|snack|bite)\b.*\bpark\b/, 'parkTrucks', 'city:parkTrucks', 'the food trucks'], [/\bfood (stalls?|stands?)\b|\bstreet food\b/, 'foodStalls', 'coast:foodStalls', 'the food stalls'],
  [/\bhelmets?\b|\b(buy|shop for)\b.*\b(bikes?|bicycles?|skates?|skateboards?)\b/, 'bikeRental', 'shop:bikeRental', 'the bike shop'],
  [/\b(bikes?|bicycles?|biking|cycling|cycle|bike rental)\b/, 'bikeRental', 'coast:bikeRental', 'the bike rental'],
  [/\b(ferris )?wheel\b/, 'wheel', 'coast:wheel', 'the Ferris wheel'], [/\b(roller ?)?coaster\b/, 'coaster', 'coast:coaster', 'the roller coaster'],
  [/\b(carousel|carrousel|merry[ -]go[ -]round)\b/, 'carousel', 'coast:carousel', 'the carousel'], [/\barcade\b|\bvideo games?\b/, 'arcade', 'coast:arcade', 'the arcade'],
  [/\bobservation deck\b/, 'pierObs', 'pier:obs', 'the observation deck'], [/\bend of the pier\b|\bbinoculars\b/, 'wheel', 'pier:end', 'the end of the pier'],
  [/\bsunset threads\b|\bthreads\b|\b(clothes|clothing|shopping$)/, 'sunsetThreads', 'shop:sunsetThreads', 'Sunset Threads'], [/\bbright ?byte\b|\bgadgets?\b|\belectronics (shop|store)\b/, 'brightByte', 'shop:brightByte', 'Bright Byte'],
  [/\bcasa luz\b|\b(decor|homeware)\b/, 'casaLuz', 'shop:casaLuz', 'Casa Luz'], [/\bbeach (gear|shop|store)\b/, 'beachGear', 'shop:beachGear', 'the beach shop'],
  [/\bstar lane\b|\bsouvenirs?\b/, 'starLane', 'shop:starLane', 'Star Lane Souvenirs'],
  [/\b(buy|shop|shopping|browse)\b.*\b(motors|dealer|dealership)\b/, 'motors', 'shop:motors', 'Pacific Motors'], [/\b(pacific motors|motors|car dealer|dealership|car lot|dealer's lounge)\b/, 'motors', 'motors:lounge', 'Pacific Motors'],
  [/\b(walk of fame|(his|my|your) (own )?star)\b/, 'keloStar', 'studio:star', 'the Walk of Fame'],
  [/\b(casting( office)?|audition|acting)\b|\bact in\b|\b(be|star) in an? (movie|film)\b|\b(make|shoot) an? (movie|film)\b/, 'casting', 'studio:act', 'the casting office'],
  [/\bcostumes?\b|\bmake-?up\b/, 'costume', null, 'Costume & Make-up'], [/\bback ?lot\b/, 'backlot', null, 'the backlot'], [/\bsound ?stage\b|\bstage (2|two)\b/, 'stage2', null, 'the sound stage'],
  [/\b(studios?|film lot|movie lot)\b/, 'studioGate', null, 'the studios'],
  [/\b(buy|get)\b.*\bpenthouse\b/, 'penthouse', 'penthouse:buy', 'the penthouse'], [/\bpenthouse\b/, 'penthouse', 'downtown:penthouse', 'the penthouse'],
  [/\b(sky ?lounge|observatory)\b/, 'skyLounge', 'downtown:skyLounge', 'the Sky Lounge'], [/\b(office tower|office)\b/, 'officeTower', 'city:officeTower', 'the office tower'],
  [/\b(bank|atm|cash)\b/, 'bank', 'city:bank', 'the bank'], [/\b(cafe|café|coffee|espresso|latte|cappuccino)\b|\bsolana\b/, 'cafe', 'city:cafe', 'Café Solana'],
  [/\b(something to eat|eat something|(a |some )?(bite|snack|meal|lunch|dinner|breakfast))\b/, 'foodStalls', 'coast:foodStalls', 'the food stalls'], [/\b(something to drink|a drink)\b/, 'pierLemonade', 'coast:pierLemonade', 'the lemonade stand'],
  [/\boceanfront\b|(?<!^)\bpark\b/, 'park', 'city:park', 'the park'], [/\b(beach|ocean|sea|seaside)\b/, 'beach', null, 'the beach'], [/\bpier\b/, 'wheel', 'coast:wheel', 'the pier'],
  [/\b(downtown|plaza|city cent(er|re))\b/, 'plaza', null, 'downtown'], [/\b(train station|la station|station)\b/, 'station', null, 'the station']
];
const LA_ASK_HOME = /^(?:(?:go|come|head|get|travel|ride|walk|run)(?: on)?(?: back)? home\b|(?:go|come|head|get) back to the valley\b|(?:take|catch|get|ride)(?: on)? (?:the |a |your )?(?:next )?train(?: back)?(?: home| to the valley)?$)/;
// {id, act, say} of a request's words, {home: true} for the way home, null: nothing LA has
function laAskThing(s) {
      if (LA_ASK_HOME.test(s)) return { home: true };
      const hit = LA_ASK_THINGS.find(([re]) => re.test(s));
      return hit ? { id: hit[1], act: hit[2], say: hit[3] } : null;
    }
// The request, answered and run (js/conversation.js chatLaAsk). null: not in LA nor on the train there, or nothing of LA's
function laAskHere(s, raw) {
      const ph = laTrip.phase, inbound = LA_INBOUND_PHASES.includes(ph);
      if (!inbound && !LA_CITY_PHASES.includes(ph)) return null;
      const T = laAskThing(s); if (!T) return null;
      if (T.home) {
        if (ph === 'leaving-la') return { label: 'Going home', reply: "I'm on my way to the station already!", run: () => true };
        // (still on the train there, or it cannot leave yet: as soon as it can)
        return { label: 'Going home', reply: inbound ? "I'm still on the train to LA. I'll take the next one home as soon as I'm there." : "Okay, I'll take the train home.", run: async () => {
          for (const t0 = Date.now(); Date.now() - t0 < 600000; await new Promise(r => setTimeout(r, 500))) {
            if (laTrip.phase === 'la' && !laTrip.busy && laWorld) { laTripReturn(); return true; }
            if (laTrip.phase === 'leaving-la') return true;
            if (laTrip.phase !== 'la' && !LA_INBOUND_PHASES.includes(laTrip.phase)) return 'on the way home';
          }
          return 'no train home yet';
        } };
      }
      const say = laSay(raw, T.id) || T.say, where = laErrandWhere(T.id), label = `Going to ${say}`.slice(0, 60), go = () => laErrand(T.id, false, false, say, T.act), W = laWorld;
      if (where === 'leaving') return { label, reply: "I'm already on my way back to the station to catch the train home.", run: () => 'leaving' };
      if (W && W.places && Object.keys(W.places).length && !W.places[T.id]) return { label, reply: T.id === 'keloStar' ? "I have no star on the Walk of Fame yet." : `I can't get to ${say} yet.`, run: () => "can't go there yet" };
      // (dark, a storm, a flat sea: he says so, and does not walk there for nothing)
      const wet = T.act === 'coast:pacificSurf' || T.act === 'coast:beach', no = wet && ph === 'la' && typeof laSurferNo === 'function' ? laSurferNo() : '';
      if (no) return { label, reply: T.id === 'beach' ? no.replace('to surf', 'to swim').replace('No surfing.', 'There are no waves to swim out to.') : no, run: () => 'not now' };
      // (a shop that is shut: he stood at its door, said "Here I am" and left. Before it opens he says when, goes on with his day and goes there then; after it has shut he says so)
      const R = typeof laFrOpen === 'function' && !laFrOpen(T.id) ? laHours(T.id) : null, Say = say.replace(/^./, c => c.toUpperCase());
      if (R && laFrHour() >= R[1]) return { label, reply: `${Say} is shut for today. It opens at ${R[0]} in the morning.`, run: () => 'shut' };
      if (R) return { label, reply: `${Say} doesn't open until ${R[0]}. I'll go as soon as it does.`, run: () => { laAskWhenOpen(T.id, go); return 'when it opens'; } };
      return { label, reply: where === 'arrival' ? `I'm still coming in on the train. I'll go to ${say} as soon as I'm out of the station.` : where === 'riding' ? `I'm in a Kuber right now. I'll go to ${say} when I get out.`
        : where === 'after' ? `${laDoingNow()} I'll go to ${say} right after.` : `On my way to ${say}!`, run: go };
    }

// As soon as the shop he was asked to go to opens, if he is still in LA (the last one asked for counts)
function laAskWhenOpen(id, go) {
      const T = laLifeNow.whenOpen = { id }, look = () => {
        if (laLifeNow.whenOpen !== T || (laTrip.phase !== 'la' && !LA_INBOUND_PHASES.includes(laTrip.phase))) return;
        if (laTrip.phase === 'la' && laWorld && laFrOpen(id)) { laLifeNow.whenOpen = null; go(); return; }
        setTimeout(look, 1000);
      };
      look();
    }

// What he is at, for an answer: "I'm on the observation deck." or "I'm in the middle of reading the casting notices."
function laDoingNow() {
      const doing = String(state.moodTitle || 'something').replace(/^./, c => c.toLowerCase());
      return /^(at|in|on) /.test(doing) ? `I'm ${doing}.` : `I'm in the middle of ${doing}.`;
    }
// Asked for a Kuber (js/conversation.js): what he says and what he does. dest: a place id or null.
// The ride goes where he was asked; with no place named, where he was walking to, or (standing about) a place he
// hasn't been to yet.
function laKuberAsk(text) {
      const W = laWorld, ph = laTrip.phase;
      const named = laPlaceInText(text, W);
      let dest = named;
      if (!dest && ph === 'leaving-la') dest = 'station';
      if (!dest && laLifeNow.goingTo) dest = laLifeNow.goingTo;
      if (!dest && W && W.places) {
        const ids = Object.keys(W.places).filter(id => id !== laLifeNow.at && id !== 'stationBridge');
        const unseen = typeof keloHasDiscovered === 'function' ? ids.filter(id => !keloHasDiscovered('la', id)) : [];
        const pool = unseen.length ? unseen : ids;
        dest = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
      }
      const place = dest && W && W.places && W.places[dest];
      const word = laSay(text, named), name = word || (place ? place.name : 'there');
      const where = laErrandWhere(dest);
      if (where === 'away') return { reply: "I can only call a Kuber in Los Angeles, and I'm not there right now.", run: () => false };
      if (where === 'leaving') return { reply: "I'm already on my way back to the station to catch the train home.", run: () => 'leaving' };
      if (!place && where !== 'arrival') return { reply: "I'd call a Kuber, but I don't know that place in LA. Where should it take me?", run: () => false };
      if (place && dest === laLifeNow.at && !laLifeNow.streetWalk && !laLifeNow.kuberRiding) return { reply: `I'm already at ${name}!`, run: () => 'here' };
      if (where === 'riding') {
        const to = laLifeNow.kuberTo, there = to && W.places[to] ? laPlaceSaid(W, to) : 'where I\'m going', on = laTrip.kuber ? `I'm in a Kuber to ${there} right now` : `My Kuber to ${there} is already on its way`;
        // (no place named, or the one it goes to: that ride is what he was asked for)
        if (!named || named === to) return { reply: `${on}!`, run: () => 'here' };
        return { reply: `${on}. I'll call another one to ${name} when I get out.`, run: () => laErrand(dest, true, false, word, laAskedAct(text, dest)) };
      }
      if (where === 'arrival') {
        const id = named;
        if (!id) return { reply: "I'm not out in LA yet, I'm still coming in on the train. Tell me where to go once I'm there and I'll call a Kuber.", run: () => false };
        return { reply: `I'm still coming in on the train. I'll call a free Kuber to ${laPlaceTitle(id)} as soon as I'm out of the station.`, run: () => laErrand(id, true, false, word, laAskedAct(text, id)) };
      }
      if (where === 'after') {
        return { reply: `${laDoingNow()} I'll finish up here and call a free Kuber to ${name} right after.`, run: () => laErrand(dest, true, false, word, laAskedAct(text, dest)) };
      }
      const walking = laLifeNow.streetWalk;
      return { reply: walking ? `Good idea, that's faster. Calling a free Kuber to ${name} right now!` : `Calling a free Kuber to ${name} right now!`, run: () => laErrand(dest, true, false, word, laAskedAct(text, dest)) };
    }
// Asked to run (chat "run to the bank", "hurry up"): his run (js/latrip.js laGait.hurry) on the walk he is on, or on
// the next one; with a place named, he runs there (an errand). Not in LA: null (not handled).
function laRunAsk(text) {
      const W = laWorld, named = laPlaceInText(text, W), where = laErrandWhere(named || '');
      if (where === 'away') return null;
      const place = named && W && W.places && W.places[named], word = laSay(text, named), name = word || (place ? place.name : named ? laPlaceTitle(named) : null);
      const hurry = () => { laGait.hurry = true; return true; };
      if (where === 'leaving') { if (named && named !== 'station') return { reply: "I'm on my way back to the station for the train home. I'll run there!", run: hurry }; return { reply: 'Running for the train!', run: hurry }; }
      if (where === 'riding') return { reply: `I'm in a Kuber right now. I'll run${name ? ` to ${name}` : ''} when I get out.`, run: () => (hurry(), named ? laErrand(named, false, true, word, laAskedAct(text, named)) : true) };
      if (where === 'arrival') return { reply: `I'm still coming in on the train. I'll run${name ? ` to ${name}` : ''} as soon as I'm out of the station.`, run: () => (hurry(), named ? laErrand(named, false, true, word, laAskedAct(text, named)) : true) };
      if (named && named === laLifeNow.at && !laLifeNow.streetWalk) return { reply: `I'm already at ${name}!`, run: () => 'here' };
      if (where === 'after') {
        return { reply: `${laDoingNow()} I'll run${name ? ` to ${name}` : ''} when I head off.`, run: () => (hurry(), named ? laErrand(named, false, true, word, laAskedAct(text, named)) : true) };
      }
      if (named) return { reply: `Running to ${name}!`, run: () => (hurry(), laErrand(named, false, true, word, laAskedAct(text, named))) };
      if (laLifeNow.streetWalk) return { reply: 'Running!', run: hurry };
      return { reply: "Okay, I'll run to the next place.", run: hurry };
    }
// A place's name before LA is built (on the train in): the words he knows for it
function laPlaceTitle(id) {
      const t = { bank: 'the bank', station: 'LA Station', pierObs: 'the pier', wheel: 'the Ferris wheel', beach: 'the beach', park: 'Oceanfront Park',
        cafe: 'Café Solana', motors: 'Pacific Motors', studioGate: 'the studios', casting: 'the casting office', keloStar: 'the Walk of Fame', plaza: 'downtown' };
      return t[id] || 'there';
    }
// The old entry point (kept for callers): a Kuber to a place, or one he picks
async function laCallKuber(destId = null) {
      if (!LA_CITY_PHASES.includes(laTrip.phase) || !laWorld || !laWorld.places) return false;
      if (destId && laWorld.places[destId]) return laErrand(destId, true);
      const ask = laKuberAsk('');
      state.speechBubble = ask.reply;
      return ask.run();
    }

// Now and then, with the expansion on and nothing to do, he decides to spend a day in
// LA by himself (daytime on his clock, not more than once in a while)
function laShortOfMoney() { return typeof walletBalance === 'function' && walletBalance() < 30; }
const LA_AUTO_TRIP_GAP_MS = 8 * 60 * 60 * 1000;
laOnReady(() => setTimeout(() => {
      const laAutoTripTick = () => {
        try {
          if (!laUnlocked() || laTrip.phase !== 'home' || laTrip.busy) return;
          if (typeof keloIsFree === 'function' && !keloIsFree()) return;
          if (indoorTrip.active || state.riding) return;
          const h = typeof worldNow === 'function' ? worldNow().hour : 12;
          if (h < 8.5 || h > 15.5) return;
          if (Date.now() - (laState().lastTripAt || 0) < LA_AUTO_TRIP_GAP_MS ) return;
          // (with nothing left to do at home he goes; short of money he goes to earn some, the train is free: under $30 he stayed home and sat by the
          // lake five hours of a day)
          const broke = laShortOfMoney(), easy = typeof takingEasy !== 'undefined' && takingEasy.on;
          if (Math.random() > (easy ? 0.5 : 0.08)) return;
          laLifeNow.longDay = easy || broke;   // (with $0 he was home again after three quarters of an hour of small things, as poor as he went, and sat about till one)
          laTripStart(broke ? 'Off to LA to earn something' : 'Felt like a day in LA');
        } catch (e) {}
      };
      if (typeof perfEvery === 'function') perfEvery(60000, laAutoTripTick); else setInterval(laAutoTripTick, 60000);
    }, 30000));
