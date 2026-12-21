// Kelo-bot-1 — js/conversation.js
// Loaded after netnode.js. Talking with Kelo-1: he works out what kind of thing the visitor said
// (a greeting, a question about him, a request, or just something they told him) and answers it.
// He keeps a vocabulary. Words he has never come across send him to the NetNode cafe to look them
// up on Wikipedia; then he comes back and says what he found, and remembers it for next time.

// Everyday words every robot is born knowing (plus anything in his world: places, things he owns...)
const CORE_WORDS = new Set(`a about above after again all also am an and any are around as at away back be because been before being
below best better between big both but by can cannot come could day did do does doing done down each even every far few find first
for from get give go going good got great had has have he hello her here hey hi him his how i if in into is it its just keep kind
know last let like little look lot love made make many may me more most much must my near need never new next nice no not now of off
oh ok okay old on once one only or other our out over own people place please put really right said same say see she should show
so some something sometimes soon still such sure take tell than thank thanks that the their them then there these they thing things
think this those time to today together too try two up us use very want was way we well went were what when where which while who
why will with without would yes yet you your yours good morning evening night afternoon bye goodbye welcome friend fun happy sad
eat food water drink sleep tired hungry thirsty play work build dig walk run fly swim weld paint draw read write talk sing music
lake mountain island valley tree trees sky sun moon star stars snow rain wind cold hot warm weather home house robot name doing feel
feeling today tomorrow yesterday world beautiful cool awesome amazing wonderful idea ideas question answer learn learned help
saw seen said told took taken gave given came found felt thought brought bought ate drank slept ran swam flew wrote read heard
deep shallow high low tall short long wide narrow small large huge tiny fast slow quick early late hard soft easy heavy light
dark bright loud quiet clean dirty full empty open close closed red blue green yellow orange purple pink black white brown grey gray
dog cat bird fish horse cow animal animals zoo park beach road car boat bike train plane school job family mom dad mother father
brother sister child children kid kids man woman boy girl baby person someone everyone nobody anything everything nothing
morning week month year hour minute second birthday holiday summer winter spring autumn fall season weekend
always usually often never maybe probably almost enough already ever also instead though although because since until
ask bring buy call carry change check clean cook cut drive fall fill fix follow forget grow hear hold hope join jump kick kill
laugh leave lie listen live lose meet miss move open pay pick plan pull push reach rest return ride rise save sell send set
share shut sit smile sound speak spend stand start stay stop study swim teach throw touch travel turn understand visit wait
wake wash watch wear win wish wonder worry yell game games movie movies song songs book books story picture photo video
phone computer internet website city town country river ocean sea forest field garden flower flowers rock stone sand dirt
fire ice air light power money price gift present box door window wall floor roof table chair bed room kitchen`.split(/\s+/));

const STOP_WORDS = new Set('a an the and or but of to in on at for with is are was were be been am i you he she it we they me my your our'.split(' '));

function knowsWord(word) {
      const w = word.toLowerCase();
      if (CORE_WORDS.has(w) || state.vocabulary[w]) return true;
      // Simple endings of words he knows (walks, walked, walking, trees)
      const stem = w.replace(/(ing|ed|es|s|ly)$/, '');
      if (stem.length > 2 && (CORE_WORDS.has(stem) || state.vocabulary[stem])) return true;
      // Anything from his own world: places, things he owns, his concepts and hobbies
      const world = [
        ...Object.values(TOWN_LOCATIONS).map(l => `${l.name} ${l.building}`),
        ...ownedItemNames(),
        ...state.concepts.map(c => c.name), ...state.hobbies.map(h => h.name), ...state.webHistory.map(h => h.query)
      ].join(' ').toLowerCase();
      return new RegExp(`\\b${w.replace(/[^a-z0-9]/g, '')}\\b`).test(world);
    }

// The words in a message he doesn't know yet (longest first; numbers and very short words skipped)
function unknownWords(message) {
      const words = (String(message).toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []).map(w => w.replace(/'s$/, ''));
      return [...new Set(words)].filter(w => !STOP_WORDS.has(w) && !knowsWord(w)).sort((a, b) => b.length - a.length);
    }

function classifyMessage(msg) {
      const m = msg.toLowerCase().trim();
      if (/^(hi|hello|hey|yo|good (morning|afternoon|evening)|greetings)\b/.test(m) && m.split(/\s+/).length <= 5) return 'greeting';
      if (/^(bye|goodbye|see (you|ya)|good ?night)\b/.test(m)) return 'farewell';
      if (/^(thanks|thank you|ty)\b/.test(m)) return 'thanks';
      if (/^(please )?(build|make|weld|create|sculpt|dig|plant|chop|paint)\b/.test(m) || /\bcan you (build|make|weld|create|dig|plant|paint)\b/.test(m)) return 'request';
      // "Did you know..." is the visitor telling him something
      if (/^(did you know|guess what|you know what|fun fact)\b/.test(m)) return 'statement';
      if (/\?$/.test(m) || /^(what|why|how|who|where|when|which|do|does|did|are|is|can|could|would|will|have|has)\b/.test(m)) return 'question';
      return 'statement';
    }

// Answers to questions about himself, from what is really going on
function answerAboutHimself(msg) {
      const m = msg.toLowerCase();
      const owned = ownedItemNames();
      if (/how are you|how do you feel|how('| a)re you (doing|feeling)|you ok/.test(m)) {
        const low = [['energy', state.health], ['fullness', state.fullness], ['calm', state.calmLevel]].filter(([, v]) => v < 40).map(([k]) => k);
        return low.length ? `Honestly? A bit low on ${low.join(' and ')} right now. But I'm curious as ever.` : `I feel good! Energy ${Math.round(state.health)}%, and my wonder is at ${Math.round(state.wonderLevel)}%.`;
      }
      if (/what('| a)?re you doing|what are you up to|what('s| is) up/.test(m)) return `Right now: ${state.moodTitle.toLowerCase()}.`;
      if (/where are you|where('s| is) kelo/.test(m)) return `I'm at ${currentPlaceLabel().replace(/^his /i, 'my ')}.`;
      if (/your name|who are you/.test(m)) return "I'm Kelo-1. I woke up in this valley and I'm finding out what everything is.";
      if (/what (do|did) you (have|own)|what('s| is) in (your|the) storehouse/.test(m)) return owned.length ? `I have ${owned.length} things. A few: ${owned.slice(0, 5).join(', ')}.` : "Nothing yet. Everything I own comes through the post office.";
      if (/what (have|did) you (make|build|made|built)/.test(m)) return state.inventedCreations.length ? `I've made ${state.inventedCreations.length} things. The latest is "${state.inventedCreations[0].title}".` : "Nothing yet, but I keep thinking about it.";
      if (/what do you (know|think)|what('s| is) your (opinion|worldview)/.test(m)) return `Here's where I'm at: ${state.worldviewManifesto}`;
      if (/how old|how long/.test(m)) return `I've been awake for ${typeof daysAlive === 'function' ? daysAlive() : 1} of my days.`;
      if (/what season|what time|what day/.test(m) && typeof worldNow === 'function') { const w = worldNow(); return `It's ${w.season.toLowerCase()}, day ${w.day}, ${clockLabel(w.hour)}.`; }
      if (/do you (like|love)/.test(m)) {
        const thing = m.replace(/.*do you (like|love)\s+/, '').replace(/\?$/, '').trim();
        return thing ? `${state.likes.some(l => (l.text || l.topic || '').toLowerCase().includes(thing)) ? 'Yes, I really do.' : "I'm not sure yet. I'll have to try"} ${thing}.` : null;
      }
      return null;
    }

// Learn a word at NetNode. Returns what he found (or null if nothing turned up)
async function lookUpWord(word) {
      // The real internet, no AI key needed: Wikipedia, Wiktionary and DuckDuckGo (js/netnode.js)
      const article = typeof lookUpAnywhere === 'function' ? await lookUpAnywhere(word) : null;
      const sentence = article ? ((article.extract.match(/^[^.]*\./) || [article.extract])[0]).slice(0, 240) : '';
      state.vocabulary[word] = { meaning: sentence || 'I looked but could not find it.', from: article ? article.title : null, at: Date.now() };
      if (article) {
        state.webHistory.unshift({ query: `What does "${word}" mean?`, time: 'Just now', verdict: sentence, hops: [{ title: article.title, url: article.url, extract: article.extract.slice(0, 280) }] });
        if (state.webHistory.length > 12) state.webHistory.length = 12;
      }
      return sentence || null;
    }

async function walkToNetNodeAndLookUp(words, visitor) {
      for (let i = 0; i < 240 && (state.isBusy || state.isBuilding || state.isPracticing); i++) await new Promise(r => setTimeout(r, 250));
      // Still in the middle of something after a minute: look the words up from where he is
      // rather than walking off mid-job (and clearing that job's busy flag when done)
      if (state.isBusy || state.isBuilding || state.isPracticing) {
        const found = [];
        for (const w of words.slice(0, 2)) found.push([w, await lookUpWord(w)]);
        found.where = typeof currentPlaceLabel === 'function' ? currentPlaceLabel() : null;
        return found;
      }
      state.isBusy = true;
      state.isBrowsing = true;
      try {
        const cafe = TOWN_LOCATIONS.cyber;
        state.currentLocKey = 'cyber';
        state.customPlaceName = null;
        state.targetPos = { x: cafe.x, z: cafe.z };
        state.moodEmoji = '📖';
        state.moodTitle = `Looking up "${words[0]}"`;
        renderAllUI();
        await waitForArrival(90000);
        const found = [];
        for (const w of words.slice(0, 2)) {
          const meaning = await lookUpWord(w);
          found.push([w, meaning]);
        }
        found.where = 'NetNode Cyber Cafe';
        return found;
      } finally {
        state.isBusy = false;
        state.isBrowsing = false;
      }
    }

function sayToVisitor(text, visitor) {
      state.speechBubble = text;
      state.chatLog.push({ sender: 'Kelo-1', text, time: 'Just now', isBot: true });
      renderAllUI();
    }

// The strings an action returns when it did happen (js/mining.js digAt); any other string is a reason it did not
const CHAT_ACTION_DONE = new Set(['found', 'dug']);
function talkRunTrackedAction(label, fn, visitor, doneMsg, now = false) {
      const chip = typeof talkAddAction === 'function' ? talkAddAction(label, 'queued') : null;
      const run = async () => {
        if (chip && typeof talkSetStatus === 'function') talkSetStatus(chip, 'doing');
        try {
          const res = await fn();
          // false/null, or a reason string ('rejected', 'needs-materials', 'busy', 'waiting', 'town', ...),
          // means it did not happen; digAt's 'found' and 'dug' are its successes
          const failed = res === false || res === null || (typeof res === 'string' && !CHAT_ACTION_DONE.has(res));
          if (chip && typeof talkSetStatus === 'function') {
            talkSetStatus(chip, failed ? 'blocked' : 'done', failed ? (typeof res === 'string' ? `Could not do that right now (${res.replace(/-/g, ' ')})` : 'Could not do that right now') : '');
          }
          if (!failed && doneMsg && typeof sayToVisitor === 'function') sayToVisitor(doneMsg, visitor);
          return res;
        } catch (e) {
          if (chip && typeof talkSetStatus === 'function') talkSetStatus(chip, 'blocked', 'Stopped partway');
          return false;
        }
      };
      if (now || (typeof keloIsFree === 'function' && keloIsFree())) {
        run();
      } else if (typeof doWhenFree === 'function') {
        doWhenFree(run, { key: `talk-act:${label.slice(0, 32)}:${Date.now()}` });
      } else {
        run();
      }
      return true;
    }

// Is this message asking Kelo to do something, and if so, what is the ask? Only the ask itself may start an
// activity: "I watched a great film last night", "your garden looks lovely", "have fun at the pier" or "the
// post office is closed today, please stay home" are things to answer, not orders. A message that says no
// ("don't go", "let's not", "never dig there", "will you ever...") is never acted on.
// The ask is the whole message when it starts with a verb ("check the mail", "please go dig", "Kelo, tend
// your shop"), or the words after an asking phrase ("could you ...", "I need you to ...", "mind ...",
// "let's ...", "time for ...", "... please <ask>"). Returns that ask, or null.
const CHAT_REQUEST_VERBS = new Set(['go', 'head', 'check', 'pick', 'put', 'tidy', 'clean', 'shelve', 'sell', 'tend', 'open', 'list', 'print',
  'make', 'craft', 'use', 'water', 'harvest', 'dig', 'excavate', 'call', 'get', 'take', 'audition', 'try', 'code', 'upgrade', 'eat',
  'grab', 'explore', 'wander', 'look', 'find', 'discover', 'fulfil', 'fulfill', 'work', 'hail', 'visit', 'catch', '3d', 'jump', 'hop']);
const CHAT_NEGATION = /\b(not|never|ever|no|don'?t|doesn'?t|won'?t|wouldn'?t|shouldn'?t|can'?t|cannot|stop|quit|avoid|nope)\b/;
// Imperatives that are requests only with the right words after them: "farm the field", "garden for a bit",
// "have a snack" (not "have fun at the pier", "garden looks lovely" or "farm is big")
const CHAT_GUARDED_ASK = /^(?:farm(?:\s+(?:the|your|some|a|for|now|today|this|tonight|please)\b|$)|garden(?:\s+(?:for|a|now|today|this|some|in|please|tonight)\b|$)|have (?:a |some )?(?:snack|bite|meal|lunch|dinner|breakfast|something to eat)\b)/;
// A polite question that asks him to do something: can / could / would / will you + a request verb
const CHAT_POLITE_ASK = /^(?:can|could|would|will) you(?: please)?\s+(.+)$/;
// ...and a remark that starts with one of those words is not an ask: "garden now looks lovely", "farm this
// year was great", "farm for a living is tough" (a verb of being or seeming after it)
const CHAT_REMARK_VERB = /\b(is|was|were|are|be|been|looks?|looked|seems?|seemed|smells?|feels?|sounds?|has|had|gets?|got)\b/;
// Not now: a time to come ("someday", "tomorrow", "later"), an invitation ("with me"), or done already
const CHAT_NOT_NOW = /\b(some ?day|one day|tomorrow|tonight|later|sometime|some time|eventually|in the future|next (week|month|year|time|summer|winter|spring|fall|autumn)|with me|with us|already did|already have|i did already)\b/;
function chatAskStarts(t) {
      const first = (t.match(/^[a-z0-9]+/) || [''])[0];
      if (CHAT_REQUEST_VERBS.has(first)) return true;
      return CHAT_GUARDED_ASK.test(t) && !CHAT_REMARK_VERB.test(t.replace(/^\S+\s*/, ''));
    }
const CHAT_ASK_PHRASE = /\b(?:(?:can|could|would|will) you(?: please)?|i(?:'d| would) like you to|i (?:want|need) you to|would you mind|do you mind|mind|let'?s|why don'?t you|you should|time to|time for|go and|please)\s+(.+)$/;
function chatRequestCommand(message) {
      const raw = String(message || '').trim().toLowerCase();
      const question = raw.endsWith('?');
      const t = raw.replace(/[?!.]+$/, '').trim()
        .replace(/^(hey|hi|ok(ay)?|so|now)[,!.]?\s+/, '').replace(/^kelo(-?1)?[,:!]?\s+/, '').replace(/^please[,]?\s+/, '');
      if (!t || CHAT_NEGATION.test(t) || CHAT_NOT_NOW.test(t)) return null;
      // a question is answered, unless it politely asks him to do something ("can you dig?")
      if (question) {
        const q = t.match(CHAT_POLITE_ASK);
        return q && chatAskStarts(q[1]) ? q[1] : null;
      }
      if (chatAskStarts(t)) return t;
      const m = t.match(CHAT_ASK_PHRASE);
      return m ? m[1] : null;
    }

const CHAT_KUBER_WORD = /\bk?ubers?\b/;
const CHAT_KUBER_CUE = /\b(take|call|get|grab|hail|order|book|use|catch|ride|try|need|want|suggest|how about|what about)\b/;
function chatKuberAsk(raw) {
      const t = String(raw || '').trim().toLowerCase().replace(/[?!.]+$/, '');
      if (!CHAT_KUBER_WORD.test(t)) return null;
      // "why don't you take an Uber" asks; "don't take an Uber", "never call a Kuber" or "tomorrow" do not
      const plain = t.replace(/\bwhy (?:don'?t|not) (?:you|we)\b/, 'please');
      if (CHAT_NEGATION.test(plain) || CHAT_NOT_NOW.test(plain)) return null;
      if (!chatRequestCommand(raw) && !CHAT_KUBER_CUE.test(plain)) return null;
      const unlocked = Boolean((typeof laUnlocked === 'function' && laUnlocked()) || (state.unlockedFeatures && state.unlockedFeatures.laExpansion));
      if (typeof laKuberAsk !== 'function') {
        return { label: 'Calling a free Kuber', now: true, reply: unlocked ? "I can only call a Kuber in Los Angeles, and I'm not there right now." : "Kubers are in Los Angeles, and I haven't got the LA expansion yet.", run: () => false };
      }
      const ask = laKuberAsk(raw);
      return { label: 'Calling a free Kuber', now: true, reply: ask.reply, run: ask.run };
    }
// Run / hurry in LA ("run to the bank", "hurry up", "can you run?", "go faster"): his run at once, or on the next
// walk (js/lalife.js laRunAsk); not in LA, not handled here
const CHAT_RUN_ASK = /^(?:run|hurry|jog|sprint|race|dash|rush)\b|^(?:go|walk|move) (?:a bit |a little )?faster\b|^(?:speed up|pick up the pace|faster)\b/;
function chatRunAsk(raw) {
      if (typeof laRunAsk !== 'function') return null;
      const s = chatRequestCommand(raw) || (() => {
        const t = String(raw || '').trim().toLowerCase().replace(/[?!.]+$/, '').trim()
          .replace(/^(hey|hi|ok(ay)?|so|now)[,!.]?\s+/, '').replace(/^kelo(-?1)?[,:!]?\s+/, '').replace(/^please[,]?\s+/, '');
        if (!t || CHAT_NEGATION.test(t) || CHAT_NOT_NOW.test(t)) return null;
        const m = t.match(CHAT_POLITE_ASK) || t.match(CHAT_ASK_PHRASE);
        return m ? m[1] : t;
      })();
      if (!s || !CHAT_RUN_ASK.test(s)) return null;
      const ask = laRunAsk(raw);
      return ask ? { label: 'Running', now: true, reply: ask.reply, run: ask.run } : null;
    }
function parseChatActionRequest(message) {
      const raw = String(message || '').trim();
      if (!raw) return null;
      const runAsk = chatRunAsk(raw);
      if (runAsk) return runAsk;
      // A Kuber (LA's free ride-share; "Uber"): asked in many ways ("call an Uber to the bank", "you should take an Uber",
      // "how about a Kuber to the pier?"); taken at once (js/lalife.js laKuberAsk), never held until he is free
      const kuber = chatKuberAsk(raw);
      if (kuber) return kuber;
      const s = chatRequestCommand(raw);
      if (!s) return null;
      // "jump": a real jump (js/motion.js keloJumpAsk), at home or in LA, a hop forward if the ground ahead is clear
      if (/^(jump|hop)\b/.test(s) && typeof keloJumpAsk === 'function') {
        return { label: 'Jumping', now: true, reply: 'Here goes!', run: () => (keloJumpCanNow() ? keloJumpAsk() : 'busy') };
      }
      // eating first: "have lunch at the pier" is about lunch, not the pier
      if (/^(eat|grab|have)\b/.test(s) && /\b(eat something|grab a bite|have (a |some )?(snack|bite|meal|lunch|dinner|breakfast|something to eat))\b/.test(s) && typeof eatSomething === 'function') {
        return { label: 'Getting something to eat', reply: 'Good call — let me grab a bite!', run: () => eatSomething() };
      }
      if (/\b(explore|wander|look around|find something new|discover)\b/.test(s) && typeof keloExploreToDiscover === 'function') {
        return {
          label: 'Exploring the valley',
          reply: 'Good idea! I will head out and see what I can discover.',
          run: () => keloExploreToDiscover()
        };
      }
      if (/\b(check(ing)? (your |the )?mail|post office|pick up.*mail|letters|parcels)\b/.test(s) && typeof pickUpMail === 'function') {
        return {
          label: 'Checking the Post Office',
          reply: state.mailbox && state.mailbox.length ? `On my way to the Post Office — there's ${state.mailbox.length} waiting!` : 'I can go check the Post Office for you.',
          run: () => (state.mailbox && state.mailbox.length ? pickUpMail('Asked in Chat') : false)
        };
      }
      if (/\b(put .*away|storehouse|tidy up|clean up|shelve)\b/.test(s) && typeof putAwayItems === 'function') {
        return {
          label: 'Putting items away in Storehouse AS/RS',
          reply: 'Heading to the Storehouse to log and store my things on the conveyor!',
          run: () => putAwayItems()
        };
      }
      if (/\b(digital orders?|check orders?|fulfil|fulfill)\b/.test(s) && typeof vorderAutonomousTick === 'function') {
        return {
          label: 'Checking Digital Orders board',
          reply: 'Let me check the Digital Orders board and see what I can fulfil!',
          run: () => vorderAutonomousTick()
        };
      }
      if (/\b(sell|tend (your )?shop|open (your )?shop|list .*for sale)\b/.test(s) && typeof tendShop === 'function') {
        return {
          label: 'Tending my shop',
          reply: 'I will check what I can list in my shop right now.',
          run: () => tendShop()
        };
      }
      if (/\b(3d ?print|print something|print me)\b/.test(s) && typeof printOnMyOwn === 'function') {
        return {
          label: '3D printing something',
          reply: 'I will head over to my 3D printer and start a print!',
          run: () => printOnMyOwn()
        };
      }
      if (/\b(workshop|craft something|make something|use (a |your )?machine)\b/.test(s) && typeof workshopOnMyOwn === 'function') {
        return {
          label: 'Working in the Workshop',
          reply: 'Heading to the Workshop to get a project going!',
          run: () => workshopOnMyOwn()
        };
      }
      if (/\b(farm|garden|water.*plant|crops|harvest)\b/.test(s)) {
        return {
          label: 'Tending the garden & farm',
          reply: 'I will go check on my plants and farm chores!',
          run: () => {
            if (typeof plantCareJobNow === 'function') { const j = plantCareJobNow(); if (j) return j(); }
            const t = typeof farm2YearTask === 'function' ? farm2YearTask() : null;
            const c = typeof farm2NextChore === 'function' ? farm2NextChore() : null;
            if (t && c && typeof farm2DoChore === 'function') return farm2DoChore(t, c);
            if (typeof farm2StartGoal === 'function') return farm2StartGoal('Asked in Chat');
            return false;
          }
        };
      }
      if (/\b(dig|excavate|quarry)\b/.test(s) && typeof digAt === 'function' && typeof chooseDigSpot === 'function') {
        return {
          label: 'Digging a new spot',
          reply: 'Grabbing my gear to go dig!',
          run: () => { const spot = chooseDigSpot(); return digAt(spot.x, spot.z, 'Asked in Chat'); }
        };
      }
      if (/\b(audition|casting|studio lot|acting|act in|(be|star) in an? (movie|film))\b/.test(s)) {
        const unlocked = Boolean((typeof laUnlocked === 'function' && laUnlocked()) || (state.unlockedFeatures && state.unlockedFeatures.laExpansion));
        const inLA = typeof laTripPhase === 'function' && laTripPhase() === 'la';
        return {
          label: inLA ? 'Auditioning at the LA Studio Lot' : 'Taking the train to LA to audition',
          reply: !unlocked
            ? 'The LA train line is not unlocked yet — turn on Los Angeles in the World tab and I can catch the train to audition at the Studio Lot!'
            : inLA
              ? 'Heading over to the Studio Lot casting office to audition for a role!'
              : 'Catching the train to Los Angeles to audition for an acting role at the Studio Lot!',
          run: () => {
            if (!unlocked) return false;
            if (inLA && typeof LA_ACTIVITIES !== 'undefined') {
              const act = LA_ACTIVITIES.find(a => a.key === 'studio:act');
              if (act && typeof laWorld !== 'undefined' && laWorld) return act.run(laWorld);
            }
            if (typeof window !== 'undefined') window._laWantActivity = 'studio:act';
            if (typeof laTripStart === 'function') return laTripStart('Asked in Chat');
            if (typeof ensureLaLoaded === 'function') return ensureLaLoaded().then(() => (typeof laTripStart === 'function' ? laTripStart('Asked in Chat') : false));
            return false;
          }
        };
      }
      const laNamed = /\b(la|los angeles|hollywood|santa monica)\b/.test(s);
      const inLaNow = typeof laTripPhase === 'function' && laTripPhase() === 'la';
      const laPier = /\bpier\b/.test(s) && (laNamed || inLaNow);
      if (laPier && inLaNow) {
        // already in LA: the pier (its Ferris wheel) is what his LA day does next
        return {
          label: 'Going to the pier',
          reply: "I'll head to the pier next!",
          run: async () => {
            if (typeof window !== 'undefined') window._laWantActivity = 'coast:wheel';
            const t0 = Date.now();
            while (Date.now() - t0 < 600000) {
              if (typeof laLifeNow !== 'undefined' && laLifeNow.did[0] === 'coast:wheel') return true;
              if (typeof laTripPhase === 'function' && laTripPhase() !== 'la') break;
              await new Promise(r => setTimeout(r, 3000));
            }
            return 'not-there';
          }
        };
      }
      if (/\b(go to la|los angeles|trip to la|office (job|shift)|hollywood)\b/.test(s) || laPier) {
        const unlocked = Boolean((typeof laUnlocked === 'function' && laUnlocked()) || (state.unlockedFeatures && state.unlockedFeatures.laExpansion));
        return {
          label: 'Taking the train to LA',
          reply: unlocked ? `Catching the train to Los Angeles${laPier ? ', then out to the pier' : ''}!` : 'The LA train line is not unlocked yet — you can turn it on in the World tab!',
          run: () => {
            if (!unlocked) return false;
            if (laPier && typeof window !== 'undefined') window._laWantActivity = 'coast:wheel';
            if (typeof laTripStart === 'function') return laTripStart('Asked in Chat');
            if (typeof ensureLaLoaded === 'function') return ensureLaLoaded().then(() => (typeof laTripStart === 'function' ? laTripStart('Asked in Chat') : false));
            return false;
          }
        };
      }
      if (/\b(self[- ]?cod|code (an? )?(upgrade|something)|upgrade (your|the) world)\b/.test(s) && typeof codeAnUpgrade === 'function') {
        return { label: 'Coding a world upgrade', reply: 'Heading to NetNode to code a new upgrade for my world!', run: () => codeAnUpgrade('Asked in Chat') };
      }
      if (/\b(go to (bed|sleep)|take a nap|get some rest)\b/.test(s) && typeof goToSleep === 'function') {
        // his bed is at home: in LA (or on the train) he says so, and does not lie down there
        if (typeof laTripPhase === 'function' && laTripPhase() !== 'home') {
          return { label: 'Heading to bed', now: true, reply: "My bed is at home, and I'm on my LA trip right now. I'll sleep when I'm back.", run: () => false };
        }
        return { label: 'Heading to bed', reply: 'Okay, I could use some rest. Goodnight!', run: () => goToSleep('Asked in Chat') };
      }
      if (/\b(eat something|grab a bite|have (a |some )?(snack|bite|meal|lunch|dinner|breakfast|something to eat))\b/.test(s) && typeof eatSomething === 'function') {
        return { label: 'Getting something to eat', reply: 'Good call — let me grab a bite!', run: () => eatSomething() };
      }
      return null;
    }

// The main entry: reply to what the visitor actually said
async function respondToVisitor(visitor, message) {
      const kind = classifyMessage(message);
      const unknown = unknownWords(message);
      if (kind === 'greeting' && typeof playEmote === 'function') playEmote('wave');
      // "Build an airplane!", "What parts do you still need?", "Fly your airplane!" (js/assembly.js)
      const buildAsk = typeof parseBuildRequest === 'function' ? parseBuildRequest(message) : null;
      if (buildAsk) return answerBuildRequest(buildAsk, visitor);
      // "Paint me a watercolour of the lake": he sets up his easel and does (js/paintstudio.js)
      const paintAsk = typeof parsePaintRequest === 'function' ? parsePaintRequest(message) : null;
      if (paintAsk) return answerPaintRequest(paintAsk, visitor);
      // "Try flying your helicopter!": he goes and actually does it (js/skills.js)
      const useAsk = typeof parseUseRequest === 'function' ? parseUseRequest(message) : null;
      if (useAsk && (useAsk.candidate || useAsk.missing)) return answerUseRequest(useAsk, visitor);
      // Natural chat action requests (explore, mail, storehouse, orders, shop, print, workshop, farm, LA, rest)
      const chatAct = parseChatActionRequest(message);
      if (chatAct) {
        sayToVisitor(chatAct.reply, visitor);
        talkRunTrackedAction(chatAct.label, chatAct.run, visitor, undefined, Boolean(chatAct.now));
        savePersistentBrainState();
        return;
      }

      // With an AI brain: answer the actual message, with his situation and vocabulary as context
      if (hasLLMKey()) {
        const prompt = `MOMENT: a visitor is talking to you in the Talk tab. Visitor ${(typeof brainUntrusted === 'function' ? brainUntrusted(visitor, 40) : JSON.stringify(String(visitor).slice(0, 40)))} said: ${(typeof brainUntrusted === 'function' ? brainUntrusted(message, 1200) : JSON.stringify(String(message).slice(0, 1200)))}
Answer what they actually said: if it's a question, answer it; if it's a request, say whether and how you'll do it; if it's news, react to it. Speak in first person, 1-3 sentences, warm and curious.
Your situation: at ${currentPlaceLabel()}, doing "${state.moodTitle}". Energy ${Math.round(state.health)}%, fullness ${Math.round(state.fullness)}%, calm ${Math.round(state.calmLevel)}%.
You own: ${ownedItemNames().slice(0, 15).join(', ') || 'nothing yet'}.
Your outlook: "${state.worldviewManifesto}".
Words you learned recently: ${Object.keys(state.vocabulary).slice(-15).join(', ') || 'none'}.
Return JSON: {"reply": "...", "unknownWords": [words in their message you genuinely don't understand and want to look up, usually none], "wantsToAct": null OR "a short description of something you decide to go and do because of this"}`;
        const parsed = await callLLMJSON([{ text: prompt }]);
        if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
          sayToVisitor(parsed.reply.trim().slice(0, 600), visitor);
          const toLearn = (Array.isArray(parsed.unknownWords) ? parsed.unknownWords : []).filter(w => typeof w === 'string' && !state.vocabulary[w.toLowerCase()]).map(w => w.toLowerCase().slice(0, 40));
          if (toLearn.length) await explainAfterLookingUp(toLearn, visitor, message);
          if (typeof parsed.wantsToAct === 'string' && parsed.wantsToAct.trim()) {
            const actDesc = parsed.wantsToAct.trim().slice(0, 200);
            talkRunTrackedAction(actDesc, () => decideNextAction(`${visitor} said: "${message}". You decided: ${actDesc}`, `Talking with ${visitor}`), visitor);
          }
          savePersistentBrainState();
          return;
        }
      }

      // Built-in brain
      if (kind === 'greeting') return sayToVisitor(`Hi ${visitor}! ${pick(['It is good to see you.', 'I was just thinking about the lake.', `I'm ${state.moodTitle.toLowerCase()}.`])}`, visitor);
      if (kind === 'farewell') return sayToVisitor(`Bye ${visitor}! Come back soon. I'll tell you what I find.`, visitor);
      if (kind === 'thanks') return sayToVisitor(`You're welcome, ${visitor}!`, visitor);
      if (unknown.length && kind !== 'request') {
        // (busy: he says so; he waits up to a minute to be free, then looks it up from wherever he is
        // if he still isn't: walkToNetNodeAndLookUp)
        const busyNow = state.isBusy || state.isBuilding || state.isPracticing;
        const later = busyNow ? " I'm busy right now, so I'll look it up as soon as I can." : ' Let me go and look it up at NetNode.';
        sayToVisitor(`Hmm, I don't know what "${unknown[0]}" means${unknown.length > 1 ? `, or "${unknown[1]}"` : ''}.${later}`, visitor);
        await explainAfterLookingUp(unknown, visitor, message);
        return;
      }
      if (kind === 'question') {
        const answer = answerAboutHimself(message);
        if (answer) return sayToVisitor(answer, visitor);
        // A question about the wider world: he looks the main topic up
        const topic = (message.toLowerCase().match(/[a-z][a-z'-]{3,}/g) || []).filter(w => !CORE_WORDS.has(w) && !STOP_WORDS.has(w))[0];
        if (topic) {
          sayToVisitor(`Good question. I'm not sure, so I'll go and find out about ${topic}.`, visitor);
          await explainAfterLookingUp([topic], visitor, message);
          return;
        }
        return sayToVisitor("I'm not sure how to answer that yet. Can you ask it another way?", visitor);
      }
      if (kind === 'request') {
        sayToVisitor(`Ooh, ${visitor}, I like that idea. I'll get on it!`, visitor);
        return talkRunTrackedAction(message.slice(0, 60), () => synthesizeUnboundedExperience(message, `Asked by ${visitor}`), visitor);
      }
      // Something they told him: he takes it in and reacts to it
      const echo = message.length > 60 ? message.slice(0, 57) + '...' : message;
      const fact = message.replace(/^(did you know|guess what|you know what|fun fact)[,:]?\s*(that\s+)?/i, '').replace(/\?$/, '').trim();
      const told = fact && fact !== message ? `${fact[0].toUpperCase()}${fact.slice(1)}? ` : '';
      sayToVisitor(`${told}${pick([`Thank you for telling me that, ${visitor}. I'll think about it.`, `I didn't know that! I'll remember it, ${visitor}.`, `Really? That gives me something new to wonder about.`])}`, visitor);
      state.curiosityQueue = [...new Set([echo.slice(0, 60), ...state.curiosityQueue])].slice(0, 10);
    }

async function explainAfterLookingUp(words, visitor, message) {
      const found = await walkToNetNodeAndLookUp(words, visitor);
      const learned = found.filter(([, m]) => m);
      const reply = learned.length
        ? `I looked it up! ${learned.map(([w, m]) => `"${w}": ${m}`).join(' And ')} Now I understand what you meant about "${message.length > 50 ? message.slice(0, 47) + '...' : message}", ${visitor}.`
        : `I searched for "${found.map(([w]) => w).join('" and "')}" but couldn't find anything. Could you explain it to me, ${visitor}?`;
      sayToVisitor(reply.slice(0, 700), visitor);
      state.diaryEntries.unshift({
        time: 'Learning New Words', location: found.where || 'NetNode Cyber Cafe', mood: '📖 Learned a new word',
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, ${visitor} said "${message.slice(0, 120)}" and I didn't understand all of it, so I looked it up. ${learned.map(([w, m]) => `"${w}" means: ${m}`).join(' ')}`
      });
      savePersistentBrainState();
      renderAllUI();
    }
