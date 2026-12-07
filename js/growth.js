// Kelo-bot-1 — js/growth.js
// Loaded after mining.js. Kelo-1 keeps growing while nobody has the world open:
// - A scheduled GitHub Action (scripts/dream.mjs) has him read, reflect and invent concepts
//   every few hours, saving the results in brain/growth.json.
// - When the website or desktop app opens, those dreams are merged into his brain.
// - If the file can't be reached (offline), he does a smaller catch-up based on how long it's been.

const GROWTH_SOURCES = (() => {
  const local = './brain/growth.json';
  const published = 'https://jeremiahaguirre.github.io/Kelo-bot-1/brain/growth.json';
  // The desktop and phone apps ship with an old copy, so they ask the published site first
  return /^(file|app):/.test(window.location.protocol) || window.keloDesktop || window.keloNative ? [published, local] : [local, published];
})();
const MAX_DREAMS_PER_VISIT = 20;

async function fetchGrowth() {
      for (const url of GROWTH_SOURCES) {
        try {
          let data;
          if (url.startsWith('./') && window.location.protocol === 'file:') {
            data = await new Promise((resolve, reject) => {
              const xhr = new XMLHttpRequest();
              xhr.open('GET', url, true);
              xhr.onload = () => {
                if (xhr.status === 0 || xhr.status === 200) {
                  try { resolve(JSON.parse(xhr.responseText)); } catch (e) { reject(e); }
                } else {
                  resolve(null);
                }
              };
              xhr.onerror = () => reject(new Error('Failed to load ' + url));
              xhr.send();
            });
          } else {
            const res = await fetch(url, { cache: 'no-store' });
            if (!res.ok) continue;
            data = await res.json();
          }
          if (data && data.format === 'kelo1-growth' && Array.isArray(data.entries)) return data;
        } catch (e) {}
      }
      return null;
    }

function mergeDream(entry) {
      const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
      const at = Number(entry.at) || Date.now();
      state.diaryEntries.unshift({
        time: 'While You Were Away',
        location: 'Dreaming',
        mood: `🌙 ${str(entry.title, 80) || 'A quiet dream'}`,
        vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
        text: str(entry.text, 900) || 'Dear Diary, I dreamt quietly while nobody was around.',
        at
      });
      const read = Array.isArray(entry.read) ? entry.read.filter(h => h && typeof h.title === 'string').slice(0, 4) : [];
      if (read.length) {
        state.webHistory.unshift({
          query: str(entry.topic, 100) || read[0].title,
          time: new Date(at).toLocaleDateString(),
          verdict: `Read while you were away: ${read.map(h => h.title).join(' → ')}`,
          hops: read.map(h => ({
            title: str(h.title, 120),
            url: typeof h.url === 'string' && h.url.startsWith('https://en.wikipedia.org/wiki/') ? h.url : null,
            extract: str(h.extract, 280)
          }))
        });
        if (state.webHistory.length > 12) state.webHistory.length = 12;
        if (typeof bumpLifeStat === 'function') bumpLifeStat('articles', read.length);
      }
      if (entry.concept) addConcept(entry.concept, 'Dreamt while you were away');
      if (str(entry.shapeFrom, 120) && typeof proceduralShapeFromArticle === 'function' && Math.random() < 0.5) {
        addShapeDesign(proceduralShapeFromArticle(entry.shapeFrom), `Dreamt about: ${str(entry.shapeFrom, 80)}`);
      }
      if (entry.coreMemory && str(entry.coreMemory.text, 300)) {
        state.coreMemories.unshift({ text: str(entry.coreMemory.text, 300), emoji: str(entry.coreMemory.emoji, 8) || '🌙', at, day: daysAlive() });
        if (state.coreMemories.length > MAX_CORE_MEMORIES) state.coreMemories.length = MAX_CORE_MEMORIES;
      }
      if (str(entry.nextCuriosity, 100) && typeof queueCuriosity === 'function') queueCuriosity(entry.nextCuriosity);
      const workshopKnown = typeof keloHasDiscovered !== 'function' || keloHasDiscovered('feature', 'workshop');
      if (workshopKnown) {
        let craftHit = null;
        if (typeof makerReadArticle === 'function') {
          for (const h of read) {
            const an = makerReadArticle(h.title, h.extract || entry.text || '');
            if (an && !an.decline && (an.whole || an.parts)) {
              craftHit = { title: str(h.title, 80), an };
              break;
            }
          }
          if (!craftHit && str(entry.topic, 100)) {
            const an = makerReadArticle(entry.topic, entry.text || '');
            if (an && !an.decline && (an.whole || an.parts)) craftHit = { title: str(entry.topic, 80), an };
          }
        }
        if (craftHit && craftHit.an.whole && typeof workshopQueueJob === 'function' && typeof workshopState === 'function') {
          const w = workshopState();
          const queued = (w.queue || []).filter(q => q.status === 'queued');
          if (queued.length < 4 && !queued.some(q => q.job && q.job.make === craftHit.an.whole.name)) {
            workshopQueueJob(craftHit.an.whole.shop, { make: craftHit.an.whole.name, from: 'Dreaming' }, { priority: 'low', batch: false });
          }
        }
        const craftTopicRe = /\b(workshop|craft\w*|machin\w*|lathe|mill\w*|cnc|laser|weld\w*|fabricat\w*|jig|bracket|tool\w*)\b/i;
        const dreamText = `${str(entry.topic, 100)} ${str(entry.title, 80)} ${read.map(h => h.title).join(' ')}`;
        if ((craftHit || craftTopicRe.test(dreamText)) && typeof goalStart === 'function' && typeof goalsOpen === 'function') {
          const maxOpen = typeof GOALS_MAX_OPEN === 'number' ? GOALS_MAX_OPEN : 2;
          if (goalsOpen().length < maxOpen && !goalsOpen().some(g => g.template === 'workshop_craft_day')) {
            goalStart('workshop_craft_day', { source: 'reading', sourceText: (craftHit && craftHit.title) || str(entry.topic, 80) || str(entry.title, 80) });
          }
        }
      }
    }

// No cloud file? He still thought about things on his own while you were gone.
function localCatchUp(hoursAway) {
      const sessions = Math.max(0, Math.min(3, Math.floor(hoursAway / 6))); // a clock set back gives no time away
      for (let i = 0; i < sessions; i++) {
        const a = state.concepts.length ? pick(state.concepts).name : pick(FREE_SUBJECTS);
        const b = pick(FREE_SUBJECTS);
        const concept = blendNewConcept(a, b);
        addConcept(concept, 'Thought up while you were away');
        state.diaryEntries.unshift({
          time: 'While You Were Away',
          location: currentPlaceLabel(),
          mood: `🌙 Thinking about ${concept.name}`,
          vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
          text: `Dear Diary, it was quiet for a while, so I sat and thought about ${String(a).toLowerCase()} and ${String(b).toLowerCase()}. I ended up with a new idea: ${concept.name}.`,
          at: Date.now() - (sessions - i) * 3600000
        });
      }
      return sessions;
    }

async function catchUpOnGrowth() {
      const lastSeen = state.life.lastSeenAt || 0;
      const synced = state.life.cloudSyncedAt || 0;
      const growth = await fetchGrowth();
      let summary = '';
      if (growth) {
        // (entries flagged desktopUpdateNotice are for old Windows builds that can't update themselves:
        // this code never shows them)
        const fresh = growth.entries
          .filter(e => e && !e.desktopUpdateNotice && Number(e.at) > synced)
          .sort((a, b) => a.at - b.at)
          .slice(-MAX_DREAMS_PER_VISIT);
        fresh.forEach(mergeDream);
        if (fresh.length) {
          state.life.cloudSyncedAt = Math.max(...fresh.map(e => Number(e.at)));
          if (typeof bumpLifeStat === 'function') bumpLifeStat('dreams', fresh.length);
          const topics = fresh.slice(-3).map(e => (e.read && e.read.length ? e.read[e.read.length - 1].title : e.topic)).filter(Boolean);
          summary = `While you were away I dreamt ${fresh.length} time${fresh.length > 1 ? 's' : ''}, about ${topics.join(', ')}.`;
        } else if (!synced && growth.entries.length === 0) {
          state.life.cloudSyncedAt = Date.now();
        }
      } else if (lastSeen) {
        const n = localCatchUp((Date.now() - lastSeen) / 3600000);
        if (n) summary = `It was quiet for a while, so I came up with ${n} new idea${n > 1 ? 's' : ''} on my own.`;
      }
      state.life.lastSeenAt = Date.now();
      if (summary) {
        state.speechBubble = summary;
        state.changedLatelySummary = summary;
        if (typeof showToast === 'function') showToast(`🌙 ${summary}`);
      }
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      if (typeof renderAllUI === 'function') renderAllUI();
    }

window.addEventListener('DOMContentLoaded', () => {
  // After main.js has loaded his saved state
  setTimeout(catchUpOnGrowth, 500);
  // Remember when he was last watched, so offline catch-up knows how long it's been
  window.addEventListener('beforeunload', () => {
    state.life.lastSeenAt = Date.now();
    savePersistentBrainState();
  });
  // ...and while he is watched (a closed or crashed tab may never send beforeunload, and then the whole
  // visit would count as time away). The 20-second autosave writes it.
  const markLastSeen = () => { state.life.lastSeenAt = Date.now(); };
  if (typeof perfEvery === 'function') perfEvery(60000, markLastSeen); else setInterval(markLastSeen, 60000);
});
