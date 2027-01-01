// Kelo-bot-1 — js/skills.js
// Loaded after groundwork.js. Real skills from real things. The vehicles, instruments and gear he asks
// for and his human gives him are things to get good at, not just to own. He practises with them on
// his own, especially new ones, and when a visitor asks ("try flying your helicopter!") he goes and
// does exactly that. Each session earns experience; levels 1-10 show how good he has become. Better
// pilots and drivers go on longer runs with more laps, and he writes about getting better.

const SKILL_WORDS = [
  { kind: 'air', re: /\b(helicopter|heli|chopper)\b/i, verb: 'flying', noun: 'helicopter' },
  { kind: 'balloon', re: /\b(hot.?air )?balloon\b/i, verb: 'flying', noun: 'hot-air balloon' },
  { kind: 'truck', re: /\b(dump ?truck|truck)\b/i, verb: 'driving', noun: 'dump truck' },
  { kind: 'excavator', re: /\b(excavator|digger|backhoe)\b/i, verb: 'operating', noun: 'excavator' },
  { kind: 'boat', re: /\b(boat|canoe|kayak|raft|rowboat|sailboat|paddle ?board)\b/i, verb: 'boating', noun: 'boat' },
  // (one skill for both, as in every save so far: `of`)
  { kind: 'scooter', re: /\b(e-?scooter|scooter)\b/i, verb: 'riding', noun: 'e-scooter', of: 'riding bike' },
  { kind: 'bike', re: /\b(bike|bicycle|skateboard)\b/i, verb: 'riding', noun: 'bike' },
  { kind: 'snowmobile', re: /\b(snowmobile|snow ?machine)\b/i, verb: 'riding', noun: 'snowmobile' },
  { kind: 'telescope', re: /\btelescope\b/i, verb: 'stargazing with', noun: 'telescope' }
];
const USE_VERBS = /\b(fly|flying|drive|driving|ride|riding|sail|row|paddle|take|try|use|using|go|practi[cs]e|play|operate|test|spin)\b/i;
let skillSessionRunning = false;

function skillLevelFor(xp) {
      return Math.floor(Math.sqrt(Math.max(0, xp) / 6));
    }

function skillOf(key) {
      return (state.skills && state.skills[key]) || null;
    }

// Experience for doing something for real; a level-up is a little moment
function gainSkill(key, label, amount = 6) {
      if (!key) return null;
      if (!state.skills) state.skills = {};
      const s = state.skills[key] || (state.skills[key] = { label, xp: 0, level: 0, sessions: 0, firstAt: Date.now() });
      s.label = label || s.label;
      const before = s.level;
      s.xp = Math.round((s.xp + amount) * 10) / 10;
      s.sessions += 1;
      s.lastAt = Date.now();
      s.level = skillLevelFor(s.xp);
      if (s.level > before) {
        showToast(`🎓 Kelo-1 got better at ${s.label}: level ${s.level}`);
        state.diaryEntries.unshift({
          time: 'Getting Better', location: currentPlaceLabel(), mood: `🎓 ${s.label}: level ${s.level}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I can feel myself getting better at ${s.label}. ${s.level <= 2 ? 'I still wobble and second-guess every move, but it is starting to make sense.' : s.level <= 5 ? 'It is starting to feel natural, and I can go further without thinking about every control.' : s.level <= 8 ? "I'm actually good at this now. I can do it smoothly, and I try harder routes on purpose." : 'I think I have mastered it. It feels like a part of me.'}`
        });
        state.happiness = Math.min(100, state.happiness + 5);
      }
      return s;
    }

// What the vehicle is called on the card: the word of its kind, or its own name when that word belongs to another kind (the wrecker was "the dump truck") or a skateboard
function skillNounFor(v, word, kind) {
      return word.kind === kind && !/skateboard/i.test(v.name) ? word.noun : String(v.name).replace(/^(an?|the|my)\s+/i, '').split(/ with |[,:(]/)[0].trim().replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
    }

// What he could practise right now: vehicles he has, the telescope at night, his hobbies
// (only: this vehicle's alone; whether the snowmobile gets to snow is a trip planned, 70 ms, and nobody asked for it)
function skillCandidates(only = null) {
      const out = [];
      (state.vehicles || []).forEach(v => {
        if (only && v !== only) return;
        const w = SKILL_WORDS.find(s => s.re.test(v.name)) || null;
        const kind = /balloon/i.test(v.name) ? 'balloon' : v.kind;
        const word = SKILL_WORDS.find(s => s.kind === kind) || w;
        if (!word || v.kind === 'trailer') return; // a trailer is towed, not practised
        // (a broken-down machine won't go, and one chained on the low-loader isn't driven: neither is practised)
        if (v.broken || (v.llHaul && v.llHaul.onLowloader)) return;   // (driven off the deck still chained, it was back up there as he got out)
        // A snowmobile only counts when there's snow it can get to, by itself or on its trailer (js/trips.js)
        if (kind === 'snowmobile' && !(typeof snowmobileHasSnow === 'function' ? snowmobileHasSnow(v) : /winter/i.test(typeof currentSeason === 'function' ? currentSeason() : ''))) return;
        // (called what it is, skillNounFor, BUG-360, 458; the skill itself is shared by its kind)
        const noun = skillNounFor(v, word, kind);
        out.push({ key: word.of || `${word.verb} ${word.noun}`, label: `${word.verb}${kind === 'boat' ? ' in' : ''} the ${noun}`, noun, vehicle: v, kind });
      });
      const scope = typeof hasItem === 'function' ? hasItem(/telescope/i) : null;
      if (scope && typeof stargaze === 'function') out.push({ key: 'stargazing', label: 'stargazing with the telescope', telescope: scope });
      (state.hobbies || []).forEach(h => out.push({ key: `hobby ${h.name}`, label: String(h.name).toLowerCase(), hobby: h }));
      return out;
    }

// What he would pick by himself now: not what he has only just done, nor the telescope by day (js/loopguard.js)
function skillChoices() { return skillCandidates().filter(c => typeof pursuitOpen !== 'function' || pursuitOpen(pursuitOf(c))); }
// New gifts and low skills come first
function pickSkillToPractise() {
      const c = skillChoices();
      if (!c.length) return null;
      const weighted = c.map(x => {
        const s = skillOf(x.key);
        const level = s ? s.level : 0;
        const fresh = !s ? 4 : 1;
        // lower levels weigh more; past level 10 (skills have no cap now) the weight keeps falling but stays
        // above 0, so the weighted roll never goes negative
        const byLevel = level < 10 ? 11 - level : 10 / level;
        return { x, w: fresh * byLevel * (x.vehicle ? 1.6 : 1) };
      });
      let roll = Math.random() * weighted.reduce((sum, y) => sum + y.w, 0);
      for (const y of weighted) { roll -= y.w; if (roll <= 0) return y.x; }
      return weighted[0].x;
    }

function skillPracticeChance() {
      const c = skillChoices();
      if (!c.length || skillSessionRunning) return 0;
      // Something he was given and has never really tried: he's eager to
      return c.some(x => !skillOf(x.key)) ? 0.45 : 0.22;
    }

// Somewhere to fly or drive to on a practice run: further and harder as he improves
function practiceWaypoint(v, kind, level, i) {
      // (a round in the air is one: 10 u off, 6 m, the helicopter hopped over its own pad and he said he had practised)
      const reach = /^(air|snowmobile)$/.test(kind) ? Math.min(160, (kind === 'air' ? 60 : 42) + level * 8 + i * 10) : 10 + level * 3 + i * 2;
      if (!/^(air|balloon|boat|snowmobile)$/.test(kind)) return null;   // (on wheels and tracks: a real place, practicePlace, or no practice)
      for (let n = 0; n < (/^(air|snowmobile)$/.test(kind) ? 240 : 60); n++) {   // (these two look closely at each place and turn most of them down: 60 were too few)
        const a = Math.random() * Math.PI * 2, far = reach + (kind === 'air' || kind === 'snowmobile' ? Math.floor(n / 6) % 10 * 6 : 0);
        const x = v.x + Math.cos(a) * far, z = v.z + Math.sin(a) * far;
        // (by air: today's whole valley, and only where it can set down. Its pad stands at x 205, past the old ground's edge: every try failed, BUG-774)
        if (kind === 'air' && typeof airLandingClear === 'function') { if (z <= 8.6 && airLandingClear(x, z)) return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }; continue; }
        if (x < WORLD_MIN_X + 3 || x > WORLD_MAX_X - 3 || z < WORLD_VALLEY_MIN_Z + 3) continue;
        if (kind === 'boat') { if (z > 11 && z > siteShoreZ(x) + 4 && z < WORLD_MAX_Z + 30) return { x, z: Math.max(12, z) }; continue; }
        if (z > 8.6) continue; // land and air practice stays over land
        if (kind !== 'air' && kind !== 'balloon' && typeof inTown === 'function' && inTown(x, z)) continue;
        if (kind !== 'air' && kind !== 'balloon' && z < -14) continue; // wheels stay off the steep mountain
        // (room to turn round there for the way home. 60 u from its bay is no place but the strip along the shore, where it could not turn and stood for good; from 42 on there are many)
        if (kind === 'snowmobile' && typeof openGroundAt === 'function' && !openGroundAt(x, z, 8)) continue;
        return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 };
      }
      return null;
    }

// A real place for a round on wheels or tracks: a turning pad, a road or the farm's field road, 30 to 90 units off, that the planner which drives him says it
// can get to (js/driving.js drvPlanFor). The old spot, 10 units off in any direction, was 5 for the grain truck: he got in, rolled on and said he had done it
const PRACTICE_ROUND = { near: 30, far: 90, slow: 45, asks: 4, rig: [[-117, -144], [-86, -94]] };
async function practicePlace(v, kind, level) {
      if (/^(air|balloon|boat|snowmobile)$/.test(kind) || typeof drvPlanFor !== 'function' || typeof KELO_ROADS === 'undefined') return null;
      const R = PRACTICE_ROUND, small = /^(bike|scooter)$/.test(kind), far = /^(excavator|bulldozer|dozer|roller|paver)$/.test(kind) || /excavator|bulldozer|roller|paver/i.test(v.name) ? R.slow : R.far, out = [];
      const add = (x, z, pad) => { const d = Math.hypot(x - v.x, z - v.z); if (d >= R.near && d <= far) out.push({ x, z, w: (pad && !small ? 0 : 40) + Math.abs(d - Math.min(far, 45 + level * 5)) + Math.random() * 20 }); };
      for (const r of KELO_ROADS) { if (r.area || r.walkOnly || (r.kind === 'path' && !small) || !r.pts) continue; const pad = /_pad/.test(r.id);
        if (pad) { const a = r.pts[0], b = r.pts[r.pts.length - 1]; add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true); continue; }
        for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 12)); for (let k = 1; k <= n; k++) add(ax + (bx - ax) * k / n, az + (bz - az) * k / n, false); } }
      if (typeof farmSite === 'function' && farmSite() && typeof FARM_FIELD_ROAD_XM === 'number') for (let dm = 15; dm <= 150; dm += 15) { const p = farmWorld(FARM_FIELD_ROAD_XM, dm); add(p.x, p.z, true); }
      out.sort((a, b) => a.w - b.w);
      // (a rig that bends is only answered by the roads, js/driving.js drvPlanFor: asked as the others it was always told nothing, and the low-loader never practised)
      const rig = typeof drvSize === 'function' && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id] && drvSize(v, vehicleMeshes[v.id]).artic;
      // (the low-loader: to one of its known places in the west, from where it swings home on ahead. On Yard Street it stood across the road looking for a way to turn, backed
      // the whole way home and stopped 6 u off its bay; on the lane at z -150 it did not get to its place at all, four times of six, BUG-796)
      if (rig && v.kind === 'lowloader' && typeof llWayOut === 'function') for (const [x, z] of R.rig.slice().sort(() => Math.random() - 0.5)) {
        if (Math.hypot(x - v.x, z - v.z) >= R.near && await llWayOut(v, { x, z }, Math.atan2(x - v.x, z - v.z) - Math.PI / 2)) return { x, z };
      }
      for (const p of out.slice(0, R.asks)) { let way = null; try { way = await drvPlanFor(v, p, rig ? { grid: true } : {}); } catch (e) { way = null; } if (Array.isArray(way) && way.length) return { x: p.x, z: p.z }; }
      return null;
    }

// He is "at a practice run" from when he sits in it, not before: the card said so while he still stood at the Storehouse, and with no room for a round it stayed
async function practiceAtOnce(v, name, on) {
      while (on() && state.riding !== v.id) await sleep(250);
      if (!on()) return;
      state.currentLocKey = 'custom'; state.customPlaceName = name; renderAllUI();
    }
// One real practice session
async function practiseSkill(c, visitor = null) {
      if (!c || skillSessionRunning) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const before = skillOf(c.key);
      const level = before ? before.level : 0;
      const who = visitor ? ` ${visitor} asked me to, and` : '';
      // Hobbies and the telescope have their own sessions
      if (c.hobby) { const ok = await practiceHobby(c.hobby, visitor ? `Asked by ${visitor}` : 'Practising a Skill'); if (ok !== false) gainSkill(c.key, c.label, 5); return ok; }
      if (c.telescope) { const ok = await stargaze(visitor ? `Asked by ${visitor}` : 'Practising a Skill'); if (ok !== false) gainSkill(c.key, c.label, 5); return ok; }
      const v = c.vehicle;
      if (!v) return false;
      if (typeof pursuitDone === 'function') pursuitDone(pursuitOf(c));
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return 'not-ready'; // learns first, or asks for fuel
      if (typeof safeToFly === 'function' && !safeToFly(v)) { renderAllUI(); return 'too-windy'; }
      // Somewhere it can't get to on its own ground (a snowmobile with no snow under it, a boat on its trailer):
      // the trip planner works out how to haul it there (js/trips.js)
      if (typeof takeTrip === 'function' && ((c.kind === 'snowmobile' && !(typeof snowLies === 'function' && snowLies(v) && !tripLoadOf(v))) || (c.kind === 'boat' && boatOnLand(v)))) {
        const ok = await takeTrip(v, c.kind === 'boat' ? 'lake' : 'mountain', visitor ? `${visitor} asked me to.` : 'I wanted the practice.', visitor ? `Asked by ${visitor}` : 'Practising a Skill');
        return ok;
      }
      if (c.kind === 'balloon' && typeof flyBalloon === 'function') { const ok = await flyBalloon(visitor ? `Asked by ${visitor}` : 'Practising a Skill'); if (ok) gainSkill(c.key, c.label, 8); return ok; }
      if (c.kind === 'boat' && typeof goBoating === 'function') { const ok = await goBoating(visitor ? `Asked by ${visitor}` : 'Practising a Skill'); if (ok) gainSkill(c.key, c.label, 8); return ok; }
      skillSessionRunning = true;
      state.isPracticing = true;
      // (its own place, when it stands by it: brought back to where it had stopped the last time, the mixer stood 2 to 5 u further off after every practice, at last across its lane)
      const type = vehicleTypeFor(v.name), bay = type && type.mode === 'land' && type.kind !== 'scooter' && typeof homeBayFor === 'function' ? homeBayFor(v) : null;
      const home = bay && Math.hypot(v.x - bay.x, v.z - bay.z) < 8 ? { x: bay.x, z: bay.z } : { x: v.x, z: v.z };
      const laps = 1 + Math.min(3, Math.floor(level / 3));
      try {
        state.moodEmoji = c.kind === 'air' ? '🚁' : '🏁';
        state.moodTitle = `Practising ${c.label}`.slice(0, 80);
        state.speechBubble = level === 0 ? `Time to really learn ${c.label}.${who} I'll take it slow and get a feel for the controls.`
          : level < 5 ? `More practice ${c.label}.${who} I want to go a little further this time.` : `Let's see how smoothly I can do this now.${who}`;
        renderAllUI();
        for (let i = 0; i < laps; i++) {
          const wp = await practicePlace(v, c.kind, level) || practiceWaypoint(v, c.kind, level, i);
          if (!wp) { if (i) break; state.moodTitle = 'Out and about'; state.speechBubble = `There is no room for a real round ${/^(bike|scooter|snowmobile)$/.test(c.kind) ? 'on' : 'in'} the ${c.noun} from here just now.`; renderAllUI(); return 'no-room'; }
          if (!i) practiceAtOnce(v, `a practice run ${/^(bike|scooter|snowmobile)$/.test(c.kind) ? 'on' : 'in'} the ${c.noun}`, () => skillSessionRunning);
          // (he could not get to it: no practice happened, so none is counted and nothing is said of it; a practice lap
          // is driven on its own wheels or tracks, never taken on the low-loader, js/lowloader.js)
          if ((await driveVehicle(v, wp, `Practising ${c.label}${laps > 1 ? ` (run ${i + 1} of ${laps})` : ''}`, { ownPower: true })) === false) { renderAllUI(); return false; }
          if (typeof fuelLeft === 'function' && typeof fuelNeededBy === 'function' && fuelNeededBy(v) && fuelLeft(v) <= 0) break;
        }
        // And back to where it lives (the e-scooter wheeled in at its dock: ridden there it was left standing across it, and he got stuck between it and the post)
        const dock = v.kind === 'scooter' && typeof scooterRideHome === 'function' && Math.hypot(home.x - SCOOTER_DOCK.x, home.z - SCOOTER_DOCK.z) < 2.5, way = `Bringing the ${c.noun} home`, turn = typeof farmBayTurn === 'function' ? farmBayTurn(v, home) : null;
        if (!(typeof fuelNeededBy === 'function' && fuelNeededBy(v) && fuelLeft(v) <= 0) && (await (dock ? scooterRideHome(v, way) : driveVehicle(v, home, way, turn === null ? undefined : { rotY: turn }))) === false) { renderAllUI(); return false; }
        // (it stays where it stopped: set on to its old place it jumped up to 1.5 u before his eyes. Too far off, it goes home by itself: js/vehicles.js returnVehicleHome)
        const s = gainSkill(c.key, c.label, 6 + laps * 2);
        state.speechBubble = s.level <= 1 ? `That was hard, but I did it! ${c.label[0].toUpperCase() + c.label.slice(1)} is a real skill.`
          : `That went well. I'm at level ${s.level} at ${c.label} now.`;
        state.diaryEntries.unshift({
          time: visitor ? `Asked by ${visitor}` : 'Practising a Skill', location: currentPlaceLabel(), mood: `${state.moodEmoji} Practised ${c.label}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I spent time practising ${c.label}${visitor ? ` because ${visitor} asked me to` : ''}: ${laps} run${laps === 1 ? '' : 's'} out and back. ${s.level <= 2 ? 'I am still clumsy at it.' : s.level <= 6 ? 'I am getting the hang of it.' : 'It feels easy now.'}`
        });
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isPracticing = false;
        state.microPose = 'normal';
        skillSessionRunning = false;
      }
    }

// From an AI decision: "practise": "the helicopter" (or any item or hobby name)
function practiseNamed(text) {
      const t = String(text || '').toLowerCase();
      const c = skillCandidates().find(x => (x.vehicle && (t.includes(x.vehicle.name.toLowerCase().replace(/^(an?|the)\s+/, '')) || SKILL_WORDS.some(w => w.kind === x.kind && w.re.test(t))))
        || (x.hobby && t.includes(String(x.hobby.name).toLowerCase())) || (x.telescope && /telescope|star/.test(t)));
      if (c) doWhenFree(() => practiseSkill(c), { key: `skill:${c.kind}:${(c.vehicle && c.vehicle.name) || (c.hobby && c.hobby.name) || ''}` });
      return Boolean(c);
    }

// "Try flying your helicopter!" -> { candidate } if he has it, { missing: 'helicopter' } if not
function parseUseRequest(message) {
      const m = String(message || '');
      if (!USE_VERBS.test(m)) return null;
      const word = SKILL_WORDS.find(w => w.re.test(m));
      if (word) {
        const c = skillCandidates().find(x => x.kind === word.kind || (word.kind === 'telescope' && x.telescope));
        return c ? { candidate: c, word } : { missing: word.noun, word };
      }
      const hobby = (state.hobbies || []).find(h => new RegExp(`\\b${String(h.name).split(/\s+/)[0].replace(/[^a-z]/gi, '')}`, 'i').test(m));
      if (hobby) return { candidate: skillCandidates().find(x => x.hobby === hobby) };
      return null;
    }

function answerUseRequest(ask, visitor) {
      if (ask.missing) {
        const season = ask.word && ask.word.kind === 'snowmobile' && typeof currentSeason === 'function' && !/winter/i.test(currentSeason());
        sayToVisitor(season ? `I'd love to, ${visitor}, but there's no snow for the snowmobile right now.`
          : (state.vehicles || []).some(v => SKILL_WORDS.find(w => w.noun === ask.missing && w.re.test(v.name)))
            ? `I can't right now, ${visitor}, but I will soon.`
            : `I don't have a ${ask.missing} yet, ${visitor}. If you sent me one, I'd learn to use it properly.`, visitor);
        return;
      }
      const c = ask.candidate;
      if (!c) return;
      const busy = state.isBusy || state.isBuilding || state.isPracticing || state.isCollectingMail || state.isSleeping;
      sayToVisitor(busy ? `Okay ${visitor}! As soon as I finish what I'm doing, I'll go and practise ${c.label}.` : `Okay ${visitor}! I'll go and practise ${c.label} right now.`, visitor);
      // Use the shared free-time queue: a single timeout can fire while another activity is
      // still running, leaving the visitor's request stranded until an unrelated life tick.
      doWhenFree(() => practiseSkill(c, visitor), {
        key: `visitor-skill:${visitor}:${c.key}`, delayMs: 1500, maxWaitMs: 45 * 60000
      });
    }

function skillsSummaryForAI() {
      const list = Object.values(state.skills || {}).sort((a, b) => b.level - a.level).slice(0, 8).map(s => `${s.label} level ${s.level}`);
      const untried = skillCandidates().filter(c => !skillOf(c.key)).map(c => c.label);
      return `${list.length ? list.join(', ') : 'no practised skills yet'}${untried.length ? `; given to you but never really practised: ${untried.join(', ')}` : ''}`;
    }

// How far he is from his current level to the next one (0..1), uncapped for multi-year growth
function skillProgress(s) {
      return Math.max(0, Math.min(1, (s.xp - 6 * s.level * s.level) / Math.max(1, 6 * ((s.level + 1) ** 2 - s.level ** 2))));
    }

function skillAgo(at) {
      if (!at) return '';
      const m = Math.round((Date.now() - at) / 60000);
      return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
    }

// Each skill: its level, a bar to the next level and when he last practised it
function renderSkillsList() {
      const el = document.getElementById('skillsListContainer');
      if (!el) return;
      const list = Object.values(state.skills || {}).sort((a, b) => b.level - a.level || b.xp - a.xp);
      perfSetHtml(el, list.length ? list.map(s => {
        const pct = Math.round(skillProgress(s) * 100);
        const ago = skillAgo(s.lastAt);
        return `
        <div class="brain-card brain-skill">
          <div class="brain-skill-lv" aria-hidden="true"><small>Lv</small>${escapeHtml(s.level)}</div>
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-baseline justify-between gap-2">
              <span class="brain-card-title truncate">${escapeHtml(String(s.label || '').replace(/^./, ch => ch.toUpperCase()))}</span>
              <span class="brain-card-meta shrink-0">${pct}% to Lv ${escapeHtml(Number(s.level) + 1)}</span>
            </div>
            <div class="brain-bar" role="progressbar" aria-label="${escapeHtml(s.label)}: level ${escapeHtml(s.level)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
            <div class="brain-card-meta">${escapeHtml(s.sessions || 0)} ${s.sessions === 1 ? 'session' : 'sessions'}${ago ? ` · last ${ago}` : ''}</div>
          </div>
        </div>`;
      }).join('') : '<p class="brain-empty">No skills practised yet. Give him something to learn!</p>');
    }
