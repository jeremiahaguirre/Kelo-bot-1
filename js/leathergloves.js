// Kelo-bot-1 — js/leathergloves.js
// Loaded after js/snowwork.js. His leather work gloves for outdoors (the glove itself: LEATHER_GLOVE, js/workgloves.js),
// and where they lie: on a small stand just inside the Storehouse, where he fetches the shovel, the axe or the post
// driver for a job; by the snow shovel at his front door; and by the quarry's crusher. Beside the leather pair in the
// Storehouse lies a cut-resistant one, for panes of glass and sheet metal. He pulls them on as he comes for the tool and
// lays them back as he brings it back, so no walk is made for them; at the quarry he passes them on his way to the face
// and lays them back as he starts the crusher. They stay on for the whole job. Nothing of it is
// saved: loaded again in the middle of a job his hands are bare and the gloves lie on their stand.
// Not for a tool that turns or a job that needs his fingers (a survey, picking fruit, planting seed).
const LEATHER_TOOLS = /shovel|spade|pick ?axe|\baxe\b|\bmaul\b|sledge|mattock|\bhoe\b|chain ?saw|bow saw|hand saw|post driver|post ?hole|\brake\b|\blute\b|crow ?bar|pry ?bar|pitch ?fork|hay ?fork|tamper|screed|bull float|concrete float|loppers|\brebar\b|rock drill|jackhammer|fence (pliers|wire)|barbed wire/i;
const LEATHER_CUT = /\bglass panels?\b|\bpanes?\b|glazing panels?|sheet (metal|steel)|(steel|tin|aluminum|aluminium|metal|copper) (sheets?|roofing|flashing)|corrugated|galvalume|metal roof|gauge (steel )?floor pan|enclosure panels/i;
const LEATHER_NEVER = /\btoy\b|picture|model\b|gift|\blathe\b|router|drill press|table saw|band ?saw/i;
function leatherKindFor(name) {
      const n = String(name || '');
      return LEATHER_NEVER.test(n) ? null : LEATHER_CUT.test(n) ? 'cut' : LEATHER_TOOLS.test(n) ? 'leather' : null;
    }
WORKSHOP_SUPPLIES.leatherGloves = { ask: 'Three pairs of leather work gloves', re: /leather work gloves/i, kind: 'safety', label: 'leather work gloves (outdoor jobs)', uses: ['wear'] };
if (typeof ITEM_KINDS !== 'undefined') ITEM_KINDS.unshift({ kind: 'ws leatherGloves', label: 'leather work gloves', re: /leather work gloves/i, uses: ['wear'] });

// Each: where its stand is (the world), which pair lies on it. `at` is worked out once its building stands
const GLOVE_PLACES = {
  store: { key: 'store', gloves: 'leather', supply: 'leatherGloves', name: 'Storehouse', inside: { x: -2.2, z: 1.12, ry: Math.PI / 2 } },
  storeCut: { key: 'storeCut', gloves: 'cut', supply: 'cutGloves', name: 'Storehouse', inside: { x: 2.2, z: 1.12, ry: -Math.PI / 2 } },
  snow: { key: 'snow', gloves: 'leather', supply: 'leatherGloves', name: 'front door', spot: () => typeof HOUSE === 'undefined' ? null : { x: HOUSE.x + 2.75, z: HOUSE.z + HOUSE.d / 2 + 0.5, ry: 0 } },
  quarry: { key: 'quarry', gloves: 'leather', supply: 'leatherGloves', name: 'quarry', spot: () => typeof SITE === 'undefined' || !SITE.quarry ? null : { x: SITE.quarry.crusher.x + 5.2, z: SITE.quarry.crusher.z + 6.4, ry: Math.PI / 2 }, there: () => typeof quarryState === 'function' && quarryState().stage >= 4 }
};
function gloveStationOf(key) { return GLOVE_PLACES[key] || WORKSHOP_MACHINES[key]; }
// The stands, built as their place is there
function glovePlacesBuild() {
      if (typeof scene === 'undefined' || !scene || typeof gloveStandModel !== 'function') return;
      for (const p of Object.values(GLOVE_PLACES)) {
        if (p.model || (p.there && !p.there())) continue;
        if (p.inside) {
          const site = typeof basementSite === 'function' ? basementSite('storehouse') : null;
          if (!site) continue;
          site.group.updateWorldMatrix(true, false);
          const w = siteToWorld(site, p.inside.x, p.inside.z, levelFloorY(site, 0));
          const q = site.group.localToWorld(new THREE.Vector3(p.inside.x + Math.sin(p.inside.ry), 0, p.inside.z + Math.cos(p.inside.ry))).sub(site.group.localToWorld(new THREE.Vector3(p.inside.x, 0, p.inside.z)));
          p.at = { x: w.x, y: w.y, z: w.z, ry: Math.atan2(q.x, q.z) };
        } else {
          const s = p.spot(); if (!s) continue;
          p.at = { ...s, y: typeof keloFloorAt === 'function' ? keloFloorAt(s.x, s.z) : getIslandGroundHeight(s.x, s.z) };
        }
        p.stand = { x: p.at.x + Math.sin(p.at.ry) * WORK_GLOVE_STAND, z: p.at.z + Math.cos(p.at.ry) * WORK_GLOVE_STAND };
        p.model = gloveStandModel(p.gloves, null, p.supply);
        p.model.name = 'glovePlace-' + p.key;
        p.model.position.set(p.at.x, p.at.y, p.at.z); p.model.rotation.y = p.at.ry;
        scene.add(p.model);
      }
    }
if (typeof perfEvery === 'function' && typeof document !== 'undefined') perfEvery(4000, glovePlacesBuild);

// What a glove change needs to know about where he is (js/workgloves.js), all in the world's own coordinates. walk: his way
function glovePlaceCtx(p, walk) {
      return { place: p, def: { key: 'outdoor', name: p.gloves === 'cut' ? 'glass and sheet metal' : 'outdoor work', at: p.at }, walk,
        face: (x, z) => { const a = Math.atan2(x - state.botPos.x, z - state.botPos.z); state.botRotY = a; if (typeof indoorTrip !== 'undefined' && indoorTrip.active) indoorTrip.rotY = a; },
        wait: ms => sleep(ms),
        // (out of doors the pair hangs where the job is, a run away: the card says the way till he is there)
        say: (title, speech) => { if (!p.inside && p.at && typeof keloStepAt === 'function') return keloStepAt(title, 'my work gloves', p.at, speech || '', 3); state.moodTitle = title; if (speech) state.speechBubble = speech; if (typeof renderAllUI === 'function') renderAllUI(); } };
    }
const gloveHandsFull = () => typeof carriedObject !== 'undefined' && Boolean(carriedObject);
function gloveHome(set) { return set && GLOVE_PLACES[set.key] || null; }   // (null: a pair of the Workshop's own)

// In the Storehouse (js/basements.js goIndoors): on before he takes the tool, off when it is back. Returns where he stands
async function gloveInStore(site, jobs, cur, leaving) {
      try {
        const takes = jobs.filter(j => j.mode === 'asrs-take'), wear = gloveJobKind, kinds = takes.flatMap(j => [j.itemName, j.also && j.also.itemName]).map(leatherKindFor).filter(Boolean);
        const set = workGloveWorn(), home = gloveHome(set), want = leaving ? null : kinds.includes('cut') || wear === 'cut' ? 'cut' : kinds[0] || wear;
        if (gloveHandsFull() || (set && !home)) return cur;
        glovePlacesBuild();
        let at = cur;
        const walk = async (x, z) => {
          const q = site.group.worldToLocal(new THREE.Vector3(x, 0, z)), to = { x: q.x, z: q.z };
          await tripWalk(routeInside(site, at, to).map(p => siteToWorld(site, p.x, p.z, levelFloorY(site, 0)))); at = to;
        };
        const off = home && home.inside && (leaving ? !takes.length && !wear : (takes.length || wear) && set.kind !== want);
        if (off) await workGloveOff(glovePlaceCtx(home, walk));
        if (want && workGloveWorn() !== workGloves[want]) {
          const p = want === 'cut' ? GLOVE_PLACES.storeCut : GLOVE_PLACES.store;
          if (p.model) await workGloveOn(glovePlaceCtx(p, walk), want);
        }
        return at;
      } catch (e) { console.warn('gloves in the Storehouse', e); return cur; }
    }
// A job with panes of glass or sheet metal in it, wherever that lies (a greenhouse, a dome, a steel roof; BUG-182): the
// cut-resistant pair from the Storehouse on his hands for as long as the job lasts, on before he takes the first of it.
// names: what goes into the part he is at now. Not saved: taken up again after a reload, he fetches them again.
let gloveJobKind = null;
function gloveJob(names) { return gloveJobKind = [].concat(names || []).some(n => leatherKindFor(n) === 'cut') ? 'cut' : null; }
async function gloveJobOn() {
      const kind = gloveJobKind, p = kind === 'cut' ? GLOVE_PLACES.storeCut : null;
      if (!p || workGloveWorn() === workGloves[kind] || gloveHandsFull() || state.riding || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return;
      try {
        if (!supplyOwned(p.supply)) { requestSupplies({ key: 'outdoor', name: 'glass and sheet metal' }, [p.supply]); return; }   // (he asks for them and goes on as he did)
        state.moodTitle = 'Getting the cut-resistant gloves'; state.currentLocKey = 'custom'; state.customPlaceName = 'his Storehouse';
        await goIndoors('storehouse', [{ mode: 'gloves' }]);
      } catch (e) { console.warn('gloves for the job', e); }
    }
// The job is over or put off: they stay on until he is free, then he lays them back (below)
function gloveJobDone() { gloveJobKind = null; }
// Outdoors, by a stand he is at anyway: on, or off again
async function gloveAtPlace(key, on) {
      const p = GLOVE_PLACES[key], set = workGloveWorn();
      glovePlacesBuild();
      if (!p.model || gloveHandsFull() || (on ? set : !set || set.key !== key)) return false;
      const ctx = glovePlaceCtx(p, async (x, z) => { await choreStand(x, z, p.at.ry + Math.PI, 0.15); });
      try { return await (on ? workGloveOn(ctx, p.gloves) : workGloveOff(ctx)); } catch (e) { console.warn('gloves', e); return false; }
    }
// Something else next (the Workshop's machines, the train to LA) with his outdoor pair still on: he lays them back first
const gloveHomeNeeded = () => Boolean(gloveHome(workGloveWorn())) && !gloveHandsFull();
// (he is not free meanwhile, js/agent.js keloIsFree: the job that comes next has not begun yet and holds nothing. Straight after a concrete pour the
// lighthouse's planning took him on the way, and the bicycle's tires were never changed)
var gloveHoming = 0;
async function gloveHomeFirst() { gloveHoming++; try { return await gloveHomeGo(); } finally { gloveHoming--; } }
async function gloveHomeGo() {
      const p = gloveHome(workGloveWorn());
      if (p && p.key === 'farmhouse') return farmLifeGlovesHome();   // (js/farmhouselife.js)
      if (!p || gloveHandsFull() || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return;
      if (p.inside) await goIndoors('storehouse', [{ mode: 'gloves' }]); else await gloveAtPlace(p.key, false);
    }
// Left on after a job that ended somewhere else (nothing to bring back): off once he is free
let gloveIdleMs = 0;
if (typeof perfEvery === 'function' && typeof document !== 'undefined') perfEvery(5000, () => {
      if (!gloveHome(workGloveWorn()) || !keloIsFree() || gloveHandsFull() || (typeof storehouseHasPutAway === 'function' && storehouseHasPutAway())) { gloveIdleMs = 0; return; }
      if ((gloveIdleMs += 5000) >= 20000 && typeof doWhenFree === 'function') { gloveIdleMs = 0; doWhenFree(gloveHomeFirst, { key: 'gloves' }); }
    });
