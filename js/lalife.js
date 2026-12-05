// Kelo-bot-1 — js/lalife.js
// What Kelo-1 does while he is in LA: he walks the sidewalks (the walking network, js/lacity.js) from
// place to place and does what each place is for (the shops, the studio, the pier...). Each place
// registers itself while LA is built (laPlace) and offers activities (LA_ACTIVITIES). Everything he
// does here is a scripted walk (indoorTrip), so he never leaves the paths, doors and floors laid out
// for him.
//
// laLife() runs from his arrival until laLifeStop() (going home). laGoTo(id) walks him to a place's door.

const LA_ACTIVITIES = [];        // { key, place, weight(W) -> number, run(W) -> Promise }
const laLifeNow = { running: false, stop: false, at: null, did: [], idleSince: 0 };

// A place: { id, name, door: { x, z, y } LA-local (on the sidewalk side of its entrance), via: [] points
// from the sidewalk to the door, inside: anything the place's own code keeps }
function laPlace(W, id, name, door, via = [], extra = {}) {
      W.places = W.places || {};
      const node = laNavPlace(W, id, door, via);
      W.places[id] = { id, name, door, node, ...extra };
      return W.places[id];
    }

// Where he is now, LA-local
function laHere() {
      const p = indoorTrip.pos;
      return { x: p.x - LA_ORIGIN.x, z: p.z - LA_ORIGIN.z, y: p.y };
    }
// LA-local points to a world walk
function laWalkLocal(pts, speed) {
      return laWalk(pts.map(p => ({ x: p.x + LA_ORIGIN.x, z: p.z + LA_ORIGIN.z, y: p.y !== undefined ? p.y : LA_CURB })), speed);
    }

// Walk to a place's door the shortest way along the sidewalks and crossings
async function laGoTo(id, W = laWorld) {
      if (!W || !W.places || !W.places[id]) return false;
      const here = laHere();
      const from = laLifeNow.at && W.places[laLifeNow.at] ? W.places[laLifeNow.at].node : laNavNearest(W, here.x, here.z);
      const to = W.places[id].node;
      const path = laNavPath(W, from, to);
      if (!path) return false;
      // (off the network to its first point, then along it)
      const pts = path.map(n => ({ x: n.x, z: n.z, y: n.y }));
      if (Math.hypot(pts[0].x - here.x, pts[0].z - here.z) < 0.3) pts.shift();
      state.moodTitle = `Walking to ${W.places[id].name}`;
      await laWalkLocal(pts);
      laLifeNow.at = id;
      return true;
    }

// --- The day in LA ----------------------------------------------------------------------------------
async function laLife() {
      if (laLifeNow.running) return;
      laLifeNow.running = true;
      laLifeNow.stop = false;
      laLifeNow.at = 'station';
      const goHomeAfter = 6 + Math.floor(Math.random() * 4);
      let done = 0;
      try {
        while (!laLifeNow.stop && laTrip.phase === 'la' && laWorld) {
          // a full day out: after a handful of things he takes the train home by himself
          if (done >= goHomeAfter && laLifeNow.autoHome !== false) {
            laLifeNow.running = false;
            state.speechBubble = 'What a day. Time to catch the train home.';
            setTimeout(() => { if (typeof laTripReturn === 'function') laTripReturn(); }, 0);
            return;
          }
          done++;
          const act = laPickActivity(laWorld);
          if (!act) { await laWait(3000); continue; }
          laLifeNow.did.unshift(act.key);
          if (laLifeNow.did.length > 12) laLifeNow.did.length = 12;
          try { await act.run(laWorld); } catch (e) { console.warn('LA activity', act.key, e); }
          if (laLifeNow.stop) break;
          await laWait(1500);
        }
      } finally {
        laLifeNow.running = false;
      }
    }
async function laLifeStop() {
      laLifeNow.stop = true;
      const t0 = Date.now();
      while (laLifeNow.running && Date.now() - t0 < 60000) await new Promise(r => setTimeout(r, 200));
      // back to the station's door
      if (laWorld && laTrip.phase === 'leaving-la' && laLifeNow.at !== 'station') await laGoTo('station');
    }

// Something he hasn't just done, by weight (places in LA are discovered by strolling past or visiting them)
function laPickActivity(W) {
      const hasLa = id => !id || typeof keloHasDiscovered !== 'function' || keloHasDiscovered('la', id);
      const list = LA_ACTIVITIES.map(a => ({ a, w: Math.max(0, (a.weight ? a.weight(W) : 1)) * (laLifeNow.did.slice(0, 3).includes(a.key) ? 0.1 : 1) }))
        .filter(x => x.w > 0 && (!x.a.place || (W.places && W.places[x.a.place] && hasLa(x.a.place))));
      const total = list.reduce((t, x) => t + x.w, 0);
      if (!total) return null;
      let r = Math.random() * total;
      for (const x of list) { r -= x.w; if (r <= 0) return x.a; }
      return list[list.length - 1].a;
    }

// A stroll: to a place he likes the look of (preferring undiscovered spots), and a look around
LA_ACTIVITIES.push({
  key: 'stroll',
  weight: W => {
    const ids = Object.keys((W && W.places) || {});
    const unseen = typeof keloHasDiscovered === 'function' ? ids.filter(id => !keloHasDiscovered('la', id)).length : 0;
    return unseen > 0 ? 2.2 : 1;
  },
  async run(W) {
    const ids = Object.keys(W.places || {}).filter(id => id !== laLifeNow.at);
    if (!ids.length) return;
    const unseen = typeof keloHasDiscovered === 'function' ? ids.filter(id => !keloHasDiscovered('la', id)) : [];
    const pool = unseen.length ? unseen : ids;
    const id = pool[Math.floor(Math.random() * pool.length)];
    await laGoTo(id, W);
    if (typeof keloDiscover === 'function') keloDiscover('la', id, W.places[id].name, false);
    state.speechBubble = `${W.places[id].name}!`;
    await laWait(2500);
  }
});

// The station joins the network (its street door), as soon as the streets are built
LA_BUILDERS.push(function laLifePlaces(W) {
      const st = W.station;
      const street = { x: st.street.x - LA_ORIGIN.x, z: st.street.z - LA_ORIGIN.z, y: 0 };
      laPlace(W, 'station', 'LA Station', street);
    });

// Now and then, with the expansion on, money in the bank and nothing to do, he decides to spend a day in
// LA by himself (daytime on his clock, not more than once in a while)
const LA_AUTO_TRIP_GAP_MS = 8 * 60 * 60 * 1000;
laOnReady(() => setTimeout(() => {
      setInterval(() => {
        try {
          if (!laUnlocked() || laTrip.phase !== 'home' || laTrip.busy) return;
          if (typeof keloIsFree === 'function' && !keloIsFree()) return;
          if (indoorTrip.active || state.riding) return;
          const h = typeof worldNow === 'function' ? worldNow().hour : 12;
          if (h < 8.5 || h > 15.5) return;
          if (Date.now() - (laState().lastTripAt || 0) < LA_AUTO_TRIP_GAP_MS || walletBalance() < 30) return;
          if (Math.random() > 0.08) return;
          laTripStart('Felt like a day in LA');
        } catch (e) {}
      }, 60000);
    }, 30000));
