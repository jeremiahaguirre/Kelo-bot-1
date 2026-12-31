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

// Is he in the middle of something (a mail run, a drive or his LA trip too)? Then a question never walks him off it
function chatHeIsBusy() {
      if (typeof laTripPhase === 'function' && laTripPhase() !== 'home') return true;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isCollectingMail || state.isSleeping || state.riding) return true;
      return typeof keloIsFree === 'function' && !keloIsFree();
    }

async function walkToNetNodeAndLookUp(words, visitor) {
      for (let i = 0; i < 240 && chatHeIsBusy(); i++) await new Promise(r => setTimeout(r, 250));
      // Still in the middle of something after a minute: look the words up from where he is
      // rather than walking off mid-job (and clearing that job's busy flag when done)
      if (chatHeIsBusy()) {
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
        // (he could not get there: he looks them up from where he stands, and says so)
        const there = await walkThere(cafe, 'NetNode');
        const found = [];
        for (const w of words.slice(0, 2)) {
          const meaning = await lookUpWord(w);
          found.push([w, meaning]);
        }
        found.where = there ? 'NetNode Cyber Cafe' : typeof currentPlaceLabel === 'function' ? currentPlaceLabel() : null;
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

// The strings an action returns when it did happen (js/mining.js digAt; js/printer.js: the print is under way); any other string is a reason it did not
const CHAT_ACTION_DONE = new Set(['found', 'dug', 'running']);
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
const CHAT_GUARDED_ASK = /^(?:farm(?:\s+(?:the|your|some|a|for|now|today|this|tonight|please)\b|$)|garden(?:\s+(?:for|a|now|today|this|some|in|please|tonight)\b|$)|have (?:a |some )?(?:snack|bite|meal|lunch|dinner|breakfast|something to eat)\b|fish(?:\s+(?:in|at|for|from|off)\b|$)|swim(?:\s+(?:in|at|for|a)\b|$)|play (?:some |a )?(?:music|song|tune|fetch|your (?:guitar|instrument)|the guitar)\b|play with (?:the|your) (?:dog|cat|pet)\b|(?:read|feed) (?:a |some |the |your )?(?:good )?(?:books?|dog|cat|pet)\b|give (?:the|your) (?:dog|cat|pet) (?:a |some )?(?:treats?|food)\b|(?:fill|fuel|gas|refuel)(?: up)? (?:the|your) |throw (?:the|a|your) (?:ball|stick)\b|(?:mow|cut) (?:the|your) (?:lawns?|grass)\b|(?:wash|wipe) (?:the|your) (?:solar )?panels?\b|(?:plow|plough|shovel|clear) (?:the |your |some )?(?:snow|driveway|paths?)\b)/;
// A polite question that asks him to do something: can / could / would / will you + a request verb
const CHAT_POLITE_ASK = /^(?:can|could|would|will) you(?: please)?\s+(.+)$/;
// ...and a remark that starts with one of those words is not an ask: "garden now looks lovely", "farm this
// year was great", "farm for a living is tough" (a verb of being or seeming after it)
const CHAT_REMARK_VERB = /\b(is|was|were|are|be|been|looks?|looked|seems?|seemed|smells?|feels?|sounds?|has|had|gets?|got)\b/;
// Not now: a time to come ("someday", "tomorrow", "later"), an invitation ("with me"), or done already
const CHAT_NOT_NOW = /\b(some ?day|one day|tomorrow|tonight|later|sometime|some time|eventually|in the future|next (week|month|year|time|summer|winter|spring|fall|autumn)|with me|with us|already did|already have|i did already)\b/;
// Friendly words that open with one of those verbs and ask for nothing: "take care", "get well soon", "check out
// this video", "look at my garden", "make yourself at home"
const CHAT_KIND_WORDS = /^(?:take (?:care|it easy|your time)|get (?:well|better|home|some rest soon)|make (?:yourself|sure)|check (?:this|that|it) out|check out (?:this|that|my|these)|(?:take a )?look(?: at)? (?:this|that|my|these|how|what)|try (?:not|to have)|have (?:fun|a (?:good|great|nice|lovely)))\b/;
// Only the first part of a message is the ask when a new sentence follows: "look, I love my garden" asks "look"
function chatFirstClause(t) {
      return t.replace(/\s*[,;:.!–—]\s*(?:and |but |because )?(?:i|i'm|i've|i'd|you|you're|your|my|it|it's|the|that|that's|this|we|we're|our|he|she|they|there|what|how)\b.*$/, '');
    }
function chatAskStarts(t) {
      if (CHAT_KIND_WORDS.test(t)) return false;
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
      if (chatAskStarts(t)) return chatFirstClause(t);
      const m = t.match(CHAT_ASK_PHRASE);
      return m && !CHAT_KIND_WORDS.test(m[1]) ? chatFirstClause(m[1]) : null;
    }

const CHAT_KUBER_WORD = /\bk?ubers?\b/;
const CHAT_KUBER_CUE = /\b(take|call|get|grab|hail|order|book|use|catch|ride|try|need|want|suggest|how about|what about)\b/;
// (just the word and where to: "Uber to the pier", "Kelo, an Uber please", "go by Uber"; not "Uber is expensive")
const CHAT_KUBER_BARE = /^(?:(?:hey|hi|ok(?:ay)?|so|now|please|kelo(?:-?1)?|an?|the|with|by|in)[,!:]?\s+)*k?uber(?:\s+(?:to|there|now|please|it|home|back)\b.*)?$|\b(?:go|going|ride|drive|there|faster|quicker)\b.*\b(?:by|in|with) (?:an? |the )?k?uber\b/;
function chatKuberAsk(raw) {
      const t = String(raw || '').trim().toLowerCase().replace(/[?!.]+$/, '');
      if (!CHAT_KUBER_WORD.test(t)) return null;
      // "why don't you take an Uber" asks; "don't take an Uber", "never call a Kuber" or "tomorrow" do not
      const plain = t.replace(/\bwhy (?:don'?t|not) (?:you|we)\b/, 'please');
      if (CHAT_NEGATION.test(plain) || CHAT_NOT_NOW.test(plain)) return null;
      if (!chatRequestCommand(raw) && !CHAT_KUBER_CUE.test(plain) && !CHAT_KUBER_BARE.test(plain)) return null;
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
// Where he is on an LA trip: 'out' (on the way there or in the city), 'leaving' (on the way home), or null at home
function chatLaAway() {
      const ph = typeof laTripPhase === 'function' ? laTripPhase() : 'home';
      return ph === 'home' ? null : /^(leaving-la|riding-back|tunnel-back|arriving)$/.test(ph) ? 'leaving' : 'out';
    }
function chatLaLeaving() {
      return { label: 'On the train home from LA', now: true, reply: "I'm on my way home from LA right now. Ask me again once I'm back!", run: () => 'on the way home' };
    }
// The next thing his LA day does (js/lalife.js laPickActivity). Never the activity itself from here: it would run
// alongside whatever his day is doing. Done once his day has got to it.
function chatLaWant(key, label, reply) {
      return { label, reply, now: true, run: async () => {
        if (typeof window !== 'undefined') window._laWantActivity = key;
        const t0 = Date.now(), before = typeof laLifeNow !== 'undefined' ? laLifeNow.did[0] : null;
        while (Date.now() - t0 < 900000 && chatLaAway() === 'out') {
          if (typeof laLifeNow !== 'undefined' && laLifeNow.did[0] === key && (before !== key || window._laWantActivity !== key)) return true;
          await new Promise(r => setTimeout(r, 1500));
        }
        if (typeof window !== 'undefined' && window._laWantActivity === key) window._laWantActivity = null;
        return 'not-there';
      } };
    }
// "print me a whistle", "3d print a gear for me": what to print, or null ("print something" is his own pick)
function chatPrintItem(s) {
      const m = s.match(/\b(?:3d[ -]?print|print)\b(?: (?:me|us))?\s+(.+)$/);
      if (!m) return null;
      const what = m[1].replace(/\s+(?:for (?:me|us|yourself)|please|now|today|(?:on|with|in) (?:the|your) (?:3d )?printer)\b/g, '').trim();
      if (!what || /^(?:something|anything|some(?: stuff|thing)|stuff|things?|out|this|that|it|on|with|again|more)\b/.test(what)) return null;
      return what.slice(0, 60);
    }

// --- Things he already does by himself, asked for in chat (BUG-38): fishing, a swim, music, a book, his pet,
// watering, and filling a tank. Each says why when it can't be done, and does the real thing when it can. ---
// (the pastimes that need nothing sent, js/wishfeatures.js: an ask switches one on for good, as his human's yes does)
function chatPastimeOn(key) {
      if (typeof featureOn !== 'function' || featureOn(key)) return true;
      return typeof enableWishFeature === 'function' && enableWishFeature(key, { quiet: true });
    }
const chatNo = (say, why) => { state.speechBubble = say; if (typeof renderAllUI === 'function') renderAllUI(); return why; };
// A chore from the chat (js/chores.js, reading.js, snowwork.js, solarwork.js): it returns { ok, reason } and he says why
// not himself, except when he is busy, was called away or something was in the way
const chatChore = async (job, waits, what) => {
  const r = await job('Asked in Chat');
  if (r && r.ok) return true;
  const why = String((r && r.reason) || 'busy');
  if (why === 'busy') return chatNo(`I'm in the middle of something, so ${waits}.`, why);
  return /block|reach|could not|cannot|called/.test(why) ? chatNo(`I couldn't ${what}: ${why}.`, why) : why;
};
const chatNotYet = (label, say) => ({ label, now: true, reply: say, run: () => "can't do that yet" });
function chatLifeAsk(s) {
      const iced = () => typeof lakeFrozen === 'function' && lakeFrozen(), night = () => typeof worldNow === 'function' && worldNow().isNight;
      if (/\b(go fishing|fish|catch (a |some )?fish)\b/.test(s) && typeof goFishing === 'function') {
        return { label: 'Going fishing', reply: iced() ? 'The lake is frozen over, so there is no open water to cast into. After the thaw!' : 'Rod in hand, off to the lake!',
          run: () => (iced() ? 'the lake is frozen' : chatPastimeOn('fishing') && goFishing('Asked in Chat')) };
      }
      if (/\b(go swimming|(go for|have|take) a (swim|dip)|swim)\b/.test(s) && typeof goSwimming === 'function') {
        const no = () => (iced() ? ['The lake is frozen over. No swimming until it thaws!', 'the lake is frozen'] : typeof worldNow === 'function' && worldNow().season === 'Winter' ? ['The water is far too cold in winter. Ask me when it warms up!', 'too cold in winter']
          : night() ? ["It's too dark to swim safely. I'll go in daylight.", 'too dark'] : null);
        const n = no();
        return { label: 'Going for a swim', reply: n ? n[0] : 'A swim sounds great. Off to the beach!',
          run: () => { const w = no(); return w ? chatNo(w[0], w[1]) : chatPastimeOn('swimming') && goSwimming('Asked in Chat'); } };
      }
      if (/\b(play|make) (some |a |your |the )?(music|songs?|tunes?|guitar|instrument)\b/.test(s) && typeof playSomeMusic === 'function') {
        return { label: 'Playing some music', reply: 'Music it is!', run: () => chatPastimeOn('music') && playSomeMusic('Asked in Chat') };
      }
      const pet = /\b(dog|cat|pet|puppy|kitten)\b/.test(s), fetchAsk = /\bplay fetch\b|\bthrow (the|a|your) (ball|stick)\b/.test(s) || (pet && /\bplay with\b/.test(s)), feedAsk = pet && /\b(feed|treats?|food)\b/.test(s);
      if ((fetchAsk && typeof playFetch === 'function') || (feedAsk && typeof dropPetTreat === 'function')) {
        const has = typeof featureOn === 'function' && featureOn('pet');
        const label = fetchAsk ? 'Playing fetch' : 'Feeding his pet';
        if (!has) return { label, now: true, reply: "I'd love to, but I don't have a pet yet.", run: () => 'no pet yet' };
        const n = typeof petName === 'function' ? petName() : 'my pet';
        return { label, reply: fetchAsk ? `${n}! Where's the ball?` : `I'll get ${n} a treat.`, run: () => (fetchAsk ? playFetch('Asked in Chat') : dropPetTreat()) };
      }
      if (/\b(mow|cut) (the |your )?(lawns?|grass)\b/.test(s)) {
        if (typeof mowTheLawn === 'function') return { label: 'Mowing the lawn', reply: "I'll see to the lawn.", run: () => chatChore(mowTheLawn, 'the lawn has to wait', 'mow the lawn') };
        return chatNotYet('Mowing the lawn', "I can't mow yet: I have no mower.");
      }
      if (/\b(clean|wash|wipe|scrub)\b.*\bsolar\b|\b(wash|wipe) (the |your )?panels?\b/.test(s)) {
        if (typeof cleanTheSolarPanels === 'function') return { label: 'Washing the solar panel', reply: "I'll see to the solar panel.", run: () => chatChore(cleanTheSolarPanels, 'the solar panel has to wait', 'wash the solar panel') };
        return chatNotYet('Cleaning the solar panels', "I can't clean the solar panels yet: I have nothing to reach them and wash them with.");
      }
      if (/\b(plow|plough|shovel|clear)\b.*\b(snow|driveway|paths?)\b/.test(s)) {
        if (typeof clearTheSnow === 'function') return { label: 'Clearing the snow', reply: "I'll see to the snow.", run: () => chatChore(clearTheSnow, 'the snow has to wait', 'clear the snow') };
        return chatNotYet('Clearing the snow', "I can't clear snow yet: I don't know how, and I have nothing to do it with.");
      }
      if (/\bread (a |some |the |your )?(good )?books?\b/.test(s) && typeof readABook === 'function') {
        return { label: 'Reading a book', reply: 'A quiet hour with a book. Good idea!', run: () => chatChore(readABook, 'the book has to wait', 'read') };
      }
      if (/\bread (a |some |the |your )?(good )?books?\b/.test(s) && typeof useItemFor === 'function' && typeof ownedItemFor === 'function') {
        const book = ownedItemFor('read');
        return { label: 'Reading a book', reply: book ? "A quiet hour with a book. Good idea!" : "I don't have a book yet. I'll ask for one through the Post Office.",
          run: () => {
            const b = ownedItemFor('read');
            if (b) return useItemFor(b, 'read', 'Asked in Chat', 'Asked in Chat');
            if (!(typeof awaitingFor === 'function' && awaitingFor('read')) && typeof addItemRequest === 'function') addItemRequest('A good book', 'thing', 'I was asked to read, and I have no book.', 'Asked in Chat');
            return 'no book yet';
          } };
      }
      if (/\bwater\b.*\b(plants?|flowers?|trees?|garden|beds?|seedlings?)\b/.test(s) && typeof waterPlants === 'function' && typeof pcTargets === 'function') {
        return { label: 'Watering the plants & garden', reply: "I'll check the soil and water whatever is dry.",
          run: () => {
            if (typeof worldNow === 'function' && worldNow().season === 'Winter') return chatNo('The ground is frozen. Watering now would only hurt the roots.', 'the ground is frozen');
            pcSyncAll();
            const dry = pcTargets().filter(t => t.rec.m < pcWaterThreshold() && !(t.kind === 'tree' && t.rec.g >= 1)).sort((a, b) => a.rec.m - b.rec.m);
            return dry.length ? waterPlants(dry, 'Asked in Chat', 'Watering the Garden') : chatNo('The soil is still damp everywhere. Nothing needs water today.', 'nothing is dry');
          } };
      }
      const fill = s.match(/\b(?:(?:fill|fuel|gas) up|fill|refuel|fuel|gas)\s+(?:up\s+)?(?:the|your)\s+([a-z -]+?)(?:\s+(?:up|with .*|please|now))*$/);
      if (fill && typeof refuelWith === 'function' && typeof fuelNeededBy === 'function') {
        const word = fill[1].trim().replace(/\s*tank$/, '') || 'truck';
        const find = () => (state.vehicles || []).filter(v => String(v.name).toLowerCase().includes(word)).sort((a, b) => fuelLeft(a) - fuelLeft(b))[0];
        const v = find();
        if (v || /\b(truck|car|tractor|pickup|van|boat|plane|helicopter|dozer|bulldozer|excavator|grader|snowmobile|atv|vehicles?|tank)\b/.test(word)) {
          return { label: `Filling up the ${word}`.slice(0, 60), reply: v ? `I'll see to the ${word}'s tank.` : `I don't have a ${word}.`, now: !v,
            run: () => {
              const t = find();
              if (!t) return `no ${word}`;
              const fuel = fuelNeededBy(t);
              if (!fuel || fuel === 'charge') return chatNo(fuel ? `The ${word} runs on a battery: it charges at its dock.` : `The ${word} needs no fuel.`, 'it takes no fuel');
              if (fuelLeft(t) >= 99) return chatNo(`The ${word}'s tank is full already.`, 'the tank is full');
              const can = fuelCanFor(fuel);
              if (can) return refuelWith(can, 'Asked in Chat');
              // (from the depot, whatever stopped him the last time: js/fueldepot.js)
              if (typeof fuelDepotRefuel === 'function' && FUEL_DEPOT_FUELS.includes(fuel) && fuelDepotLevel(fuel) >= 1) return fuelDepotRefuel(t, 'Asked in Chat');
              requestFuel(fuel, `I was asked to fill up the ${word}, and I have no ${fuel} left.`, t);
              return `no ${fuel} left, he asked for some`;
            } };
        }
      }
      return null;
    }
// Out in LA the word means the one on his penthouse (js/lahelitrip.js), never the one at home
function chatLaHeli(raw) { return /\b(helicopter|heli|chopper)\b/i.test(raw) && typeof laHeliAsk === 'function' && Boolean(chatLaAway()); }
// "play the piano in your penthouse", "can you watch a film in the penthouse?", "go up to your helipad": the next time he is up there he does that first
// (js/lapenthouseuse.js laPhWish). A question about it, or a remark, is not an ask.
const CHAT_PENTHOUSE_DO = /^(go|play|sit|eat|dine|have|wipe|clean|watch|lie|relax|rest|write|work|wash|do|turn|get|read|look|smooth|make|check|use|take|enjoy|visit|try|see)\b/;
const CHAT_PENTHOUSE_WHAT = /\b(piano|hearth|fireplace|dine|dining|dinner|bar|family lounge|spa|sauna|study|desk|scullery|dishes|wash(ing)? up|wine|library|read|gallery|paintings?|media room|cinema|movie|film|guest|wardrobe|dressing|bath|bathroom|telescope|switchboard|shade|helipad)\b/;
function chatPenthouseAsk(raw) {
      const t = String(raw || '').trim().toLowerCase().replace(/^(hey|hi|ok(ay)?|so|now)[,!.]?\s+/, '').replace(/^kelo(-?1)?[,:!]?\s+/, ''), q = t.endsWith('?');
      if (!/\b(penthouse|helipad)\b/.test(t) || !CHAT_PENTHOUSE_WHAT.test(t) || CHAT_NEGATION.test(t) || CHAT_NOT_NOW.test(t)) return null;
      const m = t.match(/^(?:please\s+)?(?:(?:can|could|will|would) you\s+(?:please\s+)?|why don'?t you\s+|you should\s+|i want you to\s+|i(?:'d| would) like you to\s+)?(.*?)[?!.]*$/), s = m ? m[1] : t;
      if (!CHAT_PENTHOUSE_DO.test(s) || (q && s === t.replace(/[?!.]+$/, ''))) return null;
      if (!(typeof penthouseOwned === 'function' && penthouseOwned())) return { label: 'About the penthouse', now: true, reply: "That penthouse isn't mine yet. I'm saving up for it!", run: () => false };
      const away = chatLaAway(), wish = async () => { if (typeof ensureLaLoaded === 'function') await ensureLaLoaded(); return typeof laPhWish === 'function' && laPhWish(s); };
      if (away === 'leaving') return chatLaLeaving();
      if (away) { const w = chatLaWant('downtown:penthouse', 'Something in his penthouse', "I'll do that up in my penthouse next!"); return { ...w, run: async () => { await wish(); return w.run(); } }; }
      return { label: 'Taking the train to his penthouse', reply: "I'll take the train to LA and do that up in my penthouse!", run: async () => { await wish(); if (typeof window !== 'undefined') window._laWantActivity = 'downtown:penthouse'; return typeof laTripStart === 'function' ? laTripStart('Asked in Chat') : false; } };
    }

function parseChatActionRequest(message) {
      const raw = String(message || '').trim();
      if (!raw) return null;
      const runAsk = chatRunAsk(raw);
      if (runAsk) return runAsk;
      // A Kuber (LA's free ride-share; "Uber"): asked in many ways ("call an Uber to the bank", "you should take an Uber",
      // "how about a Kuber to the pier?"); taken at once (js/lalife.js laKuberAsk), never held until he is free
      // his helicopter on the penthouse in LA (js/lahelitrip.js); anywhere else the word means the one at home
      const heli = chatLaHeli(raw) && chatRequestCommand(raw.replace(/\b(fly|ride)\b/i, 'take')) ? laHeliAsk(raw) : null;
      if (heli) return { label: 'A flight over LA', now: true, reply: heli.reply, run: heli.run };
      const kuber = chatKuberAsk(raw);
      if (kuber) return kuber;
      const high = chatPenthouseAsk(raw);
      if (high) return high;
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
      const life = chatLifeAsk(s);
      if (life) return life;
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
      const printWhat = chatPrintItem(s);
      if (printWhat && typeof printIdeaFor === 'function' && typeof printSomething === 'function') {
        const idea = printIdeaFor(printWhat), thing = idea.what.replace(/^A 3D-printed /, '');
        return {
          label: `3D printing: ${thing}`.slice(0, 60),
          reply: `One ${thing.replace(/^"|"(?= )/g, '')}, coming up. I will head over to my 3D printer.`,
          run: async () => {
            if (typeof printerName === 'function' && !printerName()) { state.speechBubble = "I don't have a 3D printer yet."; return 'no printer yet'; }
            // (not set up yet: he sets it up first, then prints what was asked; no filament: he asks for some)
            if (!printerState().setUp) await printOnMyOwn();
            if (!printerState().setUp) return 'the printer is not set up yet';
            if (totalFilament() <= 0) { await printOnMyOwn(); return 'no filament yet, he asked for some'; }
            return printSomething(idea, 'Asked in Chat');
          }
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
          run: () => { const spot = chooseDigSpot(); if (!spot) { state.speechBubble = 'There is no free place to dig right now.'; renderAllUI(); return false; } return digAt(spot.x, spot.z, 'Asked in Chat'); }
        };
      }
      if (/\b(audition|casting|studio lot|acting|act in|(be|star) in an? (movie|film))\b/.test(s)) {
        const unlocked = Boolean((typeof laUnlocked === 'function' && laUnlocked()) || (state.unlockedFeatures && state.unlockedFeatures.laExpansion));
        const away = chatLaAway();
        if (away) return away === 'out' ? chatLaWant('studio:act', 'Auditioning at the LA Studio Lot', 'Heading over to the Studio Lot casting office to audition for a role as soon as I can!') : chatLaLeaving();
        return {
          label: 'Taking the train to LA to audition',
          reply: !unlocked
            ? 'The LA train line is not unlocked yet — turn on Los Angeles in the World tab and I can catch the train to audition at the Studio Lot!'
            : 'Catching the train to Los Angeles to audition for an acting role at the Studio Lot!',
          run: () => {
            if (!unlocked) return false;
            if (typeof window !== 'undefined') window._laWantActivity = 'studio:act';
            if (typeof laTripStart === 'function') return laTripStart('Asked in Chat');
            if (typeof ensureLaLoaded === 'function') return ensureLaLoaded().then(() => (typeof laTripStart === 'function' ? laTripStart('Asked in Chat') : false));
            return false;
          }
        };
      }
      const laNamed = /\b(la|los angeles|hollywood|santa monica)\b/.test(s);
      const laAway = chatLaAway();
      const laPier = /\bpier\b/.test(s) && (laNamed || laAway === 'out');
      if (laPier && laAway) {
        // already in LA: the pier (its Ferris wheel) is what his LA day does next
        return laAway === 'out' ? chatLaWant('coast:wheel', 'Going to the pier', "I'll head to the pier next!") : chatLaLeaving();
      }
      if (laAway && (laNamed || /\boffice (job|shift)\b/.test(s))) {
        // in LA already: to the place he named, or just the good news; never a second trip once he is home
        if (laAway === 'leaving') return chatLaLeaving();
        if (/\boffice (job|shift)\b/.test(s)) return chatLaWant('city:officeTower', 'Working an office shift in LA', "I'll go in for a shift at the office tower next!");
        const id = typeof laPlaceInText === 'function' && typeof laWorld !== 'undefined' ? laPlaceInText(raw, laWorld) : null;
        const place = id && laWorld && laWorld.places && laWorld.places[id];
        const word = place && typeof laSay === 'function' ? laSay(raw, id) : null, said = word || (place && place.name);
        if (place && typeof laErrand === 'function') return { label: `Going to ${said}`.slice(0, 60), now: true, reply: `On my way to ${said}!`, run: () => laErrand(id, false, false, word) };
        return { label: 'In Los Angeles', now: true, reply: "I'm on my LA trip already!", run: () => true };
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
        return { label: 'Coding a world upgrade', reply: 'Heading to NetNode to code a new upgrade for my world!', run: () => netAtOnce(() => codeAnUpgrade('Asked in Chat')) };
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
      const useAsk = typeof parseUseRequest === 'function' && !chatLaHeli(String(message || '')) ? parseUseRequest(message) : null;
      if (useAsk && (useAsk.candidate || useAsk.missing)) return answerUseRequest(useAsk, visitor);
      // Natural chat action requests (explore, mail, storehouse, orders, shop, print, workshop, farm, LA, rest)
      const chatAct = parseChatActionRequest(message);
      if (chatAct) {
        // (on his LA trip, a job at home waits until he is back, and he says so)
        const later = !chatAct.now && chatLaAway();
        sayToVisitor(later ? `I'm on my LA trip right now, so that has to wait until I'm back home. (${chatAct.label})` : chatAct.reply, visitor);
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
        const busyNow = chatHeIsBusy();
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
