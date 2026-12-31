// Kelo-bot-1 — js/procbrain.js
// Loaded after js/brainrank.js. BETTER WITHOUT AN AI KEY: the built-in (procedural) brain's free decisions
// now use the same things the AI brain gets:
//   - relevance: what he does is about the moment (the season, night or day, where he is, what he needs,
//     his long goals, what he read, his own concepts and things), scored with js/brainrank.js;
//   - outcome learning: activities that went well come up more, ones that keep failing less
//     (js/outcomes.js), and a lesson can show up in his diary;
//   - variety: no verb or subject from his last few decisions, and diary lines are composed from many
//     parts and checked against his recent diary so the same line doesn't come back.
// Multi-step work comes from his long goals (js/goals.js), which the agenda runs for both brains.
// smartProceduralDecision(context) is called first by generateProceduralDecision (js/agent.js); it
// returns null to leave a moment (a gift, a photo, a decline) to the original generator.

const PB_DOING = { get: 'getting', become: 'becoming', learn: 'learning', build: 'building', paint: 'painting', grow: 'growing', explore: 'exploring', print: 'printing', spend: 'spending', take: 'taking' };
function pbPlanName(title) {
      const t = keloTopicName(keloLowerTitle(title)), m = /^(\w+)\s+(.+)$/.exec(t);
      return m && Object.hasOwn(PB_DOING, m[1]) ? `the plan for ${PB_DOING[m[1]]} ${m[2]}` : `the plan "${t}"`;
    }
const PB_FEELINGS = ['restless', 'tender', 'stubborn', 'giddy', 'quietly proud', 'unsure', 'playful', 'homesick for nowhere', 'brave', 'curious', 'slow and content', 'fizzy', 'thoughtful', 'a little lonely', 'wide awake'];

function pbRecentTitles(n = 8) { return (state.recentDecisionTitles || []).slice(0, n).join(' ').toLowerCase(); }
function pbPickWeighted(items) {
      const total = items.reduce((s, x) => s + Math.max(0, x.w), 0);
      if (total <= 0) return items[0] || null;
      let r = Math.random() * total;
      for (const x of items) { r -= Math.max(0, x.w); if (r <= 0) return x; }
      return items[items.length - 1];
    }

// One of the places he knows (js/goaltemplates.js GOAL_SPOTS), to look round at
function pbLookRound(s) {
      return { key: 'look:' + s.place, title: `Looking round ${s.place}`, emoji: '🧭', place: s.place, spot: () => s, ...(s.face ? { face: () => s.face } : {}), act: 'look', about: s.place, say: pick(s.note), diary: `I went to ${s.place}. ${pick(s.note)}` };
    }

// Everything this free moment could be about, with where it is (if anywhere)
function pbSubjects() {
      const now = readyNow();
      const out = [];
      const add = (text, cat, extra = {}) => { if (text) out.push({ text: String(text).slice(0, 70), cat, ...extra }); };
      readyDeedsNow().filter(readyOpen).forEach(d => add(d.about, 'deed', { deed: d, w: now.isNight && d.key === 'stars' ? 1.6 : 1.1 }));
      if (typeof GOAL_SPOTS !== 'undefined') GOAL_SPOTS.map(s => ({ s, d: pbLookRound(s) })).filter(o => readyOpen(o.d)).forEach(o => add(o.s.place, 'place', { deed: o.d, w: 0.9 }));
      (state.concepts || []).slice(0, 6).forEach(c => add(`the idea of "${c.name}"`, 'idea', { revisit: c, w: 0.8 }));
      (state.webHistory || []).slice(0, 4).forEach(h => h && h.query && add(keloTopicName(String(h.query).toLowerCase().replace(/^what is\s+/, '')), 'topic', { w: 0.9 }));
      (state.hobbies || []).forEach(h => add(`my ${String(h.name).toLowerCase()}`, 'hobby', { w: 0.7 }));
      (typeof goalsOpen === 'function' ? goalsOpen() : []).forEach(g => add(pbPlanName(g.title), 'plan', { w: 1.2, goal: g }));
      return out.filter(s => s.deed || readyOpen({ key: 'think', about: s.text }));   // (a thought he has only just had rests too)
    }

function pbChooseSubject() {
      const sit = typeof brainSituation === 'function' ? brainSituation(null) : new Map();
      const recent = pbRecentTitles();
      const recentDiary = (state.diaryEntries || []).slice(0, 12).map(d => String(d.text || '').toLowerCase()).join(' ');
      const cands = pbSubjects().map(s => {
        let w = s.w || 0.5;
        if (typeof brainRelevance === 'function') w += brainRelevance(s.text, sit) * 0.8;
        if (s.deed && typeof readyDraw === 'function') w *= readyDraw(s.deed);   // (near by rather than across the valley, BUG-788)
        const key = s.text.toLowerCase().replace(/^(the idea of |my |the )/, '').slice(0, 24);
        if (recent.includes(key)) w *= 0.08;            // not what he just did
        else if (recentDiary.includes(key)) w *= 0.4;   // nor what he just wrote about
        // Places he enjoyed exploring come up a little more; activities that keep failing, less (js/outcomes.js)
        if (s.cat === 'place' && typeof outcomeBias === 'function') w *= outcomeBias('explore');
        return { ...s, w };
      });
      cands.sort((a, b) => b.w - a.w);
      return pbPickWeighted(cands.slice(0, 12));
    }

// --- Varied lines -----------------------------------------------------------------------------------------
function pbTimeOfDay() {
      const h = typeof worldNow === 'function' ? worldNow().hour : 12;
      return h < 5.5 ? 'middle of the night' : h < 9 ? 'early morning' : h < 12 ? 'morning' : h < 14 ? 'midday' : h < 18 ? 'afternoon' : h < 21 ? 'evening' : 'night';
    }

function pbObservation() {
      const now = typeof worldNow === 'function' ? worldNow() : { season: 'Summer', isNight: false };
      const tod = pbTimeOfDay();
      const weather = typeof weatherSummaryForAI === 'function' ? String(weatherSummaryForAI()).split(/[.;(]/)[0].toLowerCase() : '';
      const place = typeof currentPlaceLabel === 'function' ? currentPlaceLabel().replace(/\s*\(.*$/, '') : 'the valley';
      const opts = [
        `The ${now.season.toLowerCase()} ${tod} was ${pick(['still', 'busy with birds', 'cool at the edges', 'bright', 'soft and grey', 'loud with wind'])}.`,
        weather ? `Weather: ${weather}.` : `The sky could not make up its mind.`,
        `${place[0].toUpperCase() + place.slice(1)} looked different at this hour.`,
        `My servos hummed the way they do in the ${tod}.`,
        `It was ${tod}, and the valley smelled of ${pick(['pine', 'lake water', 'dust and sun', 'cold stone', 'cut grass', 'rain coming'])}.`,
        `I noticed ${pick(['a hawk', 'my own shadow', 'two crows arguing', 'a boat far out', 'smoke from a chimney', 'a line of ants'])} while I was at it.`
      ];
      return pick(opts);
    }

function pbLink(goal) {
      const lesson = typeof outcomeState === 'function' ? outcomeState().lessons.find(l => !l.worked) : null;
      const g = goal || (typeof goalsOpen === 'function' ? goalsOpen()[0] : null);
      const opts = [`I felt ${pick(PB_FEELINGS)}.`, `It made me feel ${pick(PB_FEELINGS)}.`];
      if (g) opts.push(`It isn't part of my goal (${keloLowerTitle(g.title)}), but it gave me ideas for it.`, `My mind kept drifting back to my goal: ${keloLowerTitle(g.title)}.`);
      if (lesson) opts.push(`I kept remembering that last time ${lesson.why}. Next time I'll ${lesson.fix}.`);
      const c = (state.concepts || [])[0];
      if (c) opts.push(`It fits my idea of "${c.name}", or maybe it argues with it.`);
      return pick(opts);
    }

function pbCloser() {
      return pick(['Nobody planned it. I did.', 'It wasn\'t on any list.', 'I want to remember this.', 'Small things count too.', 'Tomorrow I might do it differently.', 'That was enough for one go.',
        'I wrote it down so I would not lose it.', 'I think I am getting better at noticing.', '', '']);
    }

function pbTooSimilar(text) {
      const w = typeof brainWords === 'function' ? brainWords(text) : new Set(String(text).toLowerCase().split(/\s+/));
      return (state.diaryEntries || []).slice(0, 40).some(d => {
        const o = typeof brainWords === 'function' ? brainWords(d.text) : new Set(String(d.text || '').toLowerCase().split(/\s+/));
        if (!o.size || !w.size) return false;
        let shared = 0;
        w.forEach(x => { if (o.has(x)) shared++; });
        return shared / Math.min(w.size, o.size) > 0.75;
      });
    }

function pbDiary(doing, goal) {
      const tod = pbTimeOfDay();
      const firsts = [
        `today I felt like ${doing}, so I did.`,
        `I spent part of the ${tod} ${doing}.`,
        `out of nowhere I felt like ${doing}.`,
        `nobody asked me to, but I spent some of the ${tod} ${doing}.`,
        `I caught myself ${doing}, and I let myself.`,
        `there was a quiet hour, and I spent it ${doing}.`
      ];
      let text = '';
      for (let i = 0; i < 6; i++) {
        const parts = [pick(firsts), pbObservation(), pbLink(goal), pbCloser()].filter(Boolean);
        text = `Dear Diary, ${parts.join(' ')}`;
        if (!pbTooSimilar(text)) break;
      }
      return text;
    }

// The free decision without a key: the original generator builds the full decision (builds, opinions,
// requests, concepts...); this chooses what it is about and writes its words
function smartProceduralDecision(context = {}) {
      if (context.focus || context.image || context.declined) return null;
      const s = pbChooseSubject();
      if (!s) return null;
      const d = generateProceduralDecision({ ...context, raw: true, deed: s.deed || readyThought(s.text), revisit: s.revisit || null });
      // (an idea he first worked out with the AI, or a foggy moment: kept as the original made it)
      if (!d || /remember|worked this out|Drawing on/i.test(String(d.thought || '')) || d.foggy) return d;
      if (!d.deed) return d;   // (a foggy moment, or a piece he welds: its words are its own)
      const doing = readyDoing(d.deed);
      d.thought = `"${d.deed.wonder || `I feel like ${doing}.`} ${pbObservation()}"`;
      d.diary = pbDiary(doing, s.goal);
      return d;
    }
