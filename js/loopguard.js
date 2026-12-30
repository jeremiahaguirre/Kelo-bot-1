// Kelo-bot-1 — js/loopguard.js
// Loaded right after agent.js. Keeps Kelo-1 out of decision loops:
//   - He never picks the same kind of activity three times in a row.
//   - Something that can't happen yet (no tools, no fuel, still waiting on a delivery, too windy...)
//     gets a cooldown instead of being retried, and re-announced, on every tick.
//   - His recent decisions are remembered, so neither the AI nor his own brain repeats or rephrases
//     the same plan over and over, and replays of old AI ideas rotate instead of repeating.

const ACTIVITY_COOLDOWN_MS = 15 * 60 * 1000; // a job that's blocked waits this long before he tries again
const QUICK_COOLDOWN_MS = 4 * 60 * 1000;     // a job that just didn't start (busy, nothing to do)
const recentActivities = [];                 // this session only
let currentActivityKey = null;               // the activity running now (a walk that can't get there cools it down, js/scene.js)

function activityCoolingDown(key) {
      const until = state.activityCooldowns && state.activityCooldowns[key];
      // No cooldown is longer than half an hour: one ending later than an hour from now was saved under a
      // clock that has since been set back, and would block the activity until the clock caught up
      // (a pastime's rest is longer, PURSUIT_REST_MS: the same guard, with its own length)
      return Boolean(until && Date.now() < until && until - Date.now() < (/^did:/.test(key) ? PURSUIT_REST_MS + 60000 : 60 * 60 * 1000));
    }

// May he try this kind of activity now?
function canTry(key) {
      if (activityCoolingDown(key) || pursuitResting(pastimeOf(key)) || (key === 'browse' && netResting())) return false;
      // Not the same failing plan again while nothing has changed (js/outcomes.js)
      if (typeof outcomeCanTry === 'function' && !outcomeCanTry(key)) return false;
      const lastTwo = recentActivities.slice(-2);
      return !(lastTwo.length === 2 && lastTwo.every(k => k === key));
    }

function coolDownActivity(key, ms = ACTIVITY_COOLDOWN_MS) {
      if (!state.activityCooldowns || typeof state.activityCooldowns !== 'object') state.activityCooldowns = {};
      state.activityCooldowns[key] = Date.now() + ms;
      // Old entries don't pile up
      Object.keys(state.activityCooldowns).forEach(k => { if (state.activityCooldowns[k] < Date.now()) delete state.activityCooldowns[k]; });
    }

// --- One pastime at a time (BUG-524) --------------------------------------------------------------------
// The guard above knows kinds of activity ('skill', 'hobby', 'stargaze', a favourite). The same pastime comes up under several
// of them: by day he set up his telescope as a skill, as a hobby and as a favourite in turn, saw nothing and picked it again,
// 143 times in 8 hours. So a pastime also rests under its own name, whichever way he came to it and however it ended. Only what
// he picks by himself asks for it: a visitor's wish, a goal and the AI's decision do not.
const PURSUIT_REST_MS = 90 * 60 * 1000;      // (three hours of his day: at half an hour he rowed six times and flew three times in one evening, BUG-704)
// The kinds of activity that are a pastime themselves, by the name it rests under (a practice row and a trip on the lake are the same boat)
const PASTIMES = { campfirestory: 'campfirestory', boat: 'ride:boat', balloon: 'ride:balloon', stargaze: 'stargaze', wade: 'wade', ice: 'ice', snowman: 'snowman', fire: 'fire' };
function pastimeOf(key) { return PASTIMES[key] || ''; }
function pursuitOf(c) {
      if (!c) return '';
      const h = c.hobby || (c.style && c.name ? c : null);
      if (c.telescope || (h && typeof hobbyPurpose === 'function' && hobbyPurpose(h) === 'stargaze')) return 'stargaze';
      return h ? 'hobby:' + h.name : c.vehicle ? 'ride:' + (c.kind || c.key) : '';
    }
function pursuitDone(p) { if (p) coolDownActivity('did:' + p, PURSUIT_REST_MS); }
function pursuitResting(p) { return Boolean(p) && activityCoolingDown('did:' + p); }
// Is it something to pick now? (the stars only show at night)
function pursuitOpen(p) {
      if (pursuitResting(p)) return false;
      return p !== 'stargaze' || typeof worldNow !== 'function' || worldNow().isNight;
    }

// --- One sitting at NetNode (BUG-704) ----------------------------------------------------------------------
// He set off to NetNode about ninety times a day: each thing he thought of looking up was a walk there of its own, thirteen kinds of them. Now, once he has
// been, the place rests like a pastime: what he thinks of meanwhile goes on a list, and the next sitting does the list one after another, in his chair.
// What the task in hand waits for (js/agenda.js agendaWorking) or a visitor asks goes at once, and he does the list while he is there.
const NET_LIST_MAX = 12, NET_ASKED_MS = 10 * 60 * 1000;
const netList = [];                          // { key, fn }: this session only, as the free queue
let netUrgent = 0, netVisitorAt = -Infinity;
function netSitting() { const v = typeof interiorVisitNow !== 'undefined' ? interiorVisitNow : null; return Boolean(v && v.key === 'cyber' && v.readyAt && !v.leaving); }
// A quarter of an hour of the clock at it: the rest of the list, and reading for its own sake, keep for the next time (he sat there for 25 minutes on end)
const NET_SIT_MS = 15 * 60 * 1000;
function netSatLong() { const v = typeof interiorVisitNow !== 'undefined' ? interiorVisitNow : null; return Boolean(v) && netSitting() && Date.now() - v.readyAt > NET_SIT_MS - 150000; }   // (less one look-up)
function netResting() { return !netSitting() && pursuitResting('netnode'); }
function netVisitorAsked() { netVisitorAt = Date.now(); }
function netHurry() { return netUrgent > 0 || (typeof agendaWorking !== 'undefined' && Boolean(agendaWorking)) || (Date.now() >= netVisitorAt && Date.now() - netVisitorAt < NET_ASKED_MS); }
// Start a look-up that goes at once
function netAtOnce(fn) { netUrgent++; try { return fn(); } finally { netUrgent--; } }
// A look-up that is put off a moment (doWhenFree) stays as urgent as it was when he thought of it
function netKeep(fn) { return netHurry() ? () => netAtOnce(fn) : fn; }
// Asked first thing by every look-up. True: it is on the list, he does not set off now
function netLater(key, fn) {
      if (netHurry() || !netResting()) return false;
      if (!netList.some(j => j.key === key)) { netList.push({ key, fn }); if (netList.length > NET_LIST_MAX) netList.shift(); }
      return true;
    }
// The next of the list: in his chair, or when it is time to go there again
function netListGo() {
      if (!netList.length || netResting() || netSatLong() || !keloIsFree()) return false;
      const job = netList.shift();
      try { Promise.resolve(job.fn()).catch(e => console.warn('A look-up failed:', e)); } catch (e) { console.warn('A look-up failed:', e); }
      return !keloIsFree();
    }
if (typeof perfEvery === 'function') perfEvery(1000, () => { if (netList.length && netSitting()) netListGo(); });

// Run an activity and judge how it went: a reason string ('needs-tools', 'getting-ready'...) means it's
// blocked for a while; false/null means it simply didn't start, so a short pause.
function tryActivity(key, fn) {
      recentActivities.push(key);
      currentActivityKey = key;
      if (recentActivities.length > 12) recentActivities.shift();
      // How it goes is recorded, and what went wrong last time is remembered (js/outcomes.js)
      const snap = typeof outcomeSnapshot === 'function' ? outcomeSnapshot(key) : null;
      if (snap && typeof outcomeBeforeTry === 'function') outcomeBeforeTry(key);
      let result;
      const job = typeof wayKeep === 'function' ? wayJob = { key, fn, at: Date.now() } : null, kept = () => job && typeof wayIsKept === 'function' && wayIsKept(key);   // (kept for a way that is shut, js/findaway.js: not failed, not cooled down)
      if (job) Promise.resolve().then(() => result).then(() => {}, () => {}).then(() => { if (wayJob === job) wayJob = null; });
      try { result = fn(); } catch (e) { coolDownActivity(key, QUICK_COOLDOWN_MS); if (snap) outcomeRecord(snap, null, e); throw e; }
      if (snap) Promise.resolve(result).then(r => kept() || outcomeRecord(snap, r), e => kept() || outcomeRecord(snap, null, e || 'error'));
      Promise.resolve(result).finally(() => { if (currentActivityKey === key) currentActivityKey = null; }).catch(() => {});
      Promise.resolve(result).then(r => {
        if (kept()) return;
        // (done, or nothing came of it: he thinks on in a few seconds, not only when his timer happens to come round. Not while he takes it easy: he has time)
        if (typeof setTimeout === 'function' && !(typeof takingEasy !== 'undefined' && takingEasy.on)) setTimeout(() => { if (typeof organicTimeoutId !== 'undefined' && organicTimeoutId) scheduleNextOrganicImpulse(true); }, 0);
        if (typeof r === 'string') {
          coolDownActivity(key, ACTIVITY_COOLDOWN_MS);
          // Something that keeps stopping him can turn into a code request (js/coderequests.js)
          // (not a word that says it went well, js/outcomes.js: the machine runs)
          if (typeof noteBlockedActivity === 'function' && !(typeof OUTCOME_DONE_WORDS !== 'undefined' && OUTCOME_DONE_WORDS.has(r))) noteBlockedActivity(key, r);
        }
        else if (r === false || r === null) coolDownActivity(key, QUICK_COOLDOWN_MS);
        else pursuitDone(pastimeOf(key));
      }).catch(() => coolDownActivity(key, QUICK_COOLDOWN_MS));
      return result;
    }

// --- Decisions --------------------------------------------------------------------------------------
function decisionWords(title) {
      return new Set(String(title || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
        .filter(w => w.length > 2 && !['the', 'and', 'for', 'with', 'his', 'into', 'from', 'some', 'more'].includes(w)));
    }

function similarTitles(a, b) {
      const A = decisionWords(a), B = decisionWords(b);
      if (!A.size || !B.size) return false;
      let shared = 0;
      A.forEach(w => { if (B.has(w)) shared++; });
      return shared / Math.min(A.size, B.size) >= 0.6;
    }

function isRepeatDecision(decision) {
      const title = decision && decision.actionTitle;
      return Boolean(title) && (state.recentDecisionTitles || []).slice(0, 6).some(t => similarTitles(t, title));
    }

function noteDecision(title) {
      if (!title) return;
      if (!Array.isArray(state.recentDecisionTitles)) state.recentDecisionTitles = [];
      state.recentDecisionTitles = [String(title).slice(0, 80), ...state.recentDecisionTitles].slice(0, 10);
    }

function recentDecisionsForAI() {
      const list = (state.recentDecisionTitles || []).slice(0, 6);
      return list.length ? list.map(t => `"${t}"`).join(', ') : 'none yet';
    }
