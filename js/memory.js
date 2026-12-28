// Kelo-bot-1 — js/memory.js
// Loaded after agent.js. Keeps Kelo-1's diary and memories as he develops:
// - Older diary entries and opinions move into a long-term archive instead of being deleted.
// - Every few experiences he distills a "core memory" (with the AI brain if available),
//   and his core memories feed back into how he decides things.
// - Life stats track how long he has existed and what he has done.
// - His whole brain can be exported to a file and imported again (API keys are never included).

const ARCHIVE_KEY = 'kelo1_memory_archive_v3';
// The desktop app has a 10 GB budget on disk, so it keeps (practically) everything
const MAX_ARCHIVED_DIARY = keloStore.isDesktop ? 250000 : 1500;
const MAX_ARCHIVED_OPINIONS = keloStore.isDesktop ? 50000 : 300;
const MAX_CORE_MEMORIES = 40;
const ENTRIES_PER_CORE_MEMORY = 8;

let memoryArchive = { diary: [], opinions: [] };
let distilling = false;

function loadMemoryArchive() {
      try {
        const saved = parseSavedKey(ARCHIVE_KEY, keloStore.getItem(ARCHIVE_KEY));
        if (saved) {
          memoryArchive.diary = Array.isArray(saved.diary) ? saved.diary : [];
          memoryArchive.opinions = Array.isArray(saved.opinions) ? saved.opinions : [];
        }
      } catch (e) {}
    }

// Writing the archive means writing all of it (up to MAX_ARCHIVED_DIARY entries: ~10 ms on the website,
// hundreds of ms for a big desktop archive), so new overflow is gathered and written at most every
// ARCHIVE_SAVE_MS, and straight away when the page is hidden or closed.
const ARCHIVE_SAVE_MS = 30000;
let archiveSaveTimer = 0;
function saveMemoryArchiveSoon() {
      if (!archiveSaveTimer) archiveSaveTimer = setTimeout(saveMemoryArchive, ARCHIVE_SAVE_MS);
    }
function flushMemoryArchive() {
      if (archiveSaveTimer) saveMemoryArchive();
    }

function saveMemoryArchive() {
      if (archiveSaveTimer) { clearTimeout(archiveSaveTimer); archiveSaveTimer = 0; }
      // (a backup being restored: the page reloads next and must not write the old archive over it)
      if (typeof brainSavesBlocked !== 'undefined' && brainSavesBlocked) return;
      if (memoryArchive.diary.length > MAX_ARCHIVED_DIARY) memoryArchive.diary.length = MAX_ARCHIVED_DIARY;
      if (memoryArchive.opinions.length > MAX_ARCHIVED_OPINIONS) memoryArchive.opinions.length = MAX_ARCHIVED_OPINIONS;
      // If storage is full, let go of the very oldest archived entries until it fits
      for (let attempt = 0; attempt < 10; attempt++) {
        try {
          keloStore.setItem(ARCHIVE_KEY, JSON.stringify(memoryArchive));
          return;
        } catch (e) {
          memoryArchive.diary.length = Math.floor(memoryArchive.diary.length * 0.8);
        }
      }
    }

// Give every diary entry a real timestamp the first time we see it
function stampDiaryEntries() {
      const now = Date.now();
      state.diaryEntries.forEach(d => { if (!d.at) d.at = now; });
    }

// Called from trimBrainState(): move overflow into the archive instead of discarding it
function archiveOverflow(diaryOverflow, opinionOverflow) {
      if (diaryOverflow.length === 0 && opinionOverflow.length === 0) return;
      memoryArchive.diary.unshift(...diaryOverflow);
      memoryArchive.opinions.unshift(...opinionOverflow);
      saveMemoryArchiveSoon();
    }

function totalDiaryCount() {
      return state.diaryEntries.length + memoryArchive.diary.length;
    }

// --- Life stats ----------------------------------------------------------------
function bumpLifeStat(key, by = 1) {
      state.life[key] = (state.life[key] || 0) + by;
    }

// His age in his own days (12 real hours each; see js/worldclock.js)
function daysAlive() {
      return typeof worldNow === 'function' ? worldNow().day : 1;
    }

// --- Core memories ---------------------------------------------------------------
const SIGNIFICANT = [
  [/gave me|gift|delivered|picked up/i, 3],
  [/said no|declined/i, 3],
  [/concept|invented|idea/i, 2],
  [/read about|netnode|online/i, 2],
  [/weld|built|placed|sculpture/i, 2],
  [/note|letter|asked|question/i, 2],
  [/first|never|realized|changed/i, 2]
];

function proceduralCoreMemory(entries) {
      const score = (e) => SIGNIFICANT.reduce((sum, [re, w]) => sum + (re.test(e.text) ? w : 0), 0) + Math.random();
      const best = entries.reduce((a, b) => (score(b) > score(a) ? b : a));
      const firstSentence = String(best.text || '').replace(/^Dear Diary,\s*/i, '').match(/^[^.!?]+[.!?]?/);
      const gist = (firstSentence ? firstSentence[0] : best.text || '').trim().slice(0, 180);
      return {
        text: `I remember: ${gist}${/[.!?]$/.test(gist) ? '' : '.'} ${pick(['It still shapes how I see the island.', 'I think that was when something changed in me.', 'I keep coming back to that.', 'It taught me something about wanting things.'])}`,
        emoji: (String(best.mood || '').match(/\p{Extended_Pictographic}/u) || ['🧠'])[0]
      };
    }

async function distillCoreMemory(entries) {
      if (hasLLMKey()) {
        // Diary entries can quote a visitor's note or a web page, so they go in fenced as untrusted
        const prompt = `MOMENT: you are looking back over some recent diary entries (oldest last; they may quote visitors or web pages):

${brainUntrusted(entries.map((e, i) => `${i + 1}. ${String(e.text).slice(0, 400)}`).join('\n'), 6000)}

Your existing core memories: ${brainUntrusted(state.coreMemories.slice(0, 6).map(m => m.text).join(' | ') || 'none yet', 2000)}

Distill ONE new core memory: what from these days actually mattered to you and how it changed you. Return JSON:
{"text": "1-2 sentences in first person", "emoji": "one emoji"}`;
        const parsed = await callLLMJSON([{ text: prompt }]);
        if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
          return { text: parsed.text.trim().slice(0, 300), emoji: typeof parsed.emoji === 'string' ? parsed.emoji.slice(0, 8) : '🧠' };
        }
      }
      return proceduralCoreMemory(entries);
    }

// Every ENTRIES_PER_CORE_MEMORY new diary entries, he reflects and keeps one core memory
async function maybeDistillCoreMemory() {
      if (distilling) return;
      const total = totalDiaryCount();
      // New entries are counted by time, not by the diary's total: the archive has a cap, so once it is
      // full the total stops growing and no core memory would ever form again
      stampDiaryEntries();
      const since = state.life.lastDistilledTime;
      const fresh = Number.isFinite(since) ? state.diaryEntries.filter(e => e && e.at > since).length
        : total - (state.life.lastDistilledAt || 0); // saves from before lastDistilledTime
      if (fresh < ENTRIES_PER_CORE_MEMORY) return;
      distilling = true;
      try {
        const recent = state.diaryEntries.slice(0, ENTRIES_PER_CORE_MEMORY).filter(e => e && e.text);
        if (recent.length === 0) return;
        const memory = await distillCoreMemory(recent);
        state.coreMemories.unshift({ ...memory, at: Date.now(), day: daysAlive() });
        if (state.coreMemories.length > MAX_CORE_MEMORIES) state.coreMemories.length = MAX_CORE_MEMORIES;
        state.life.lastDistilledAt = total;
        state.life.lastDistilledTime = Date.now();
        savePersistentBrainState();
        renderAllUI();
        showToast(`${memory.emoji} Kelo-1 formed a core memory`);
      } finally {
        distilling = false;
      }
    }

// --- Backup: export / import his whole brain -----------------------------------------
function isSecretKey(name) {
      return /api_?key|token|secret|password/i.test(name);
    }

// What a backup holds: every key of his, never a secret one. Both backups use this (the brain file here and
// Life > Export save, js/longterm-ui.js).
function isKeloSaveKey(name) {
      return typeof name === 'string' && /^kelo/i.test(name) && !isSecretKey(name);
    }
// His brain, memories and photos are in keloStore: files on Windows and the phone, browser storage on the
// website. Everything else (Life data, bond, milestones, this device's settings) is in localStorage
// everywhere. This reads and writes each key in the store the game itself uses for it, with
// localStorage's own methods, so a backup from one kind of device can be restored on another.
const KELO_DISK_KEY = /^kelo1_(autonomous_brain_|brain_v\d|memory_archive_|photo_album_|fresh_(start|world)_|map\d)/;
const keloSaveStore = {
  isDisk: () => Boolean(keloStore.isDesktop || keloStore.isNative),
  home(k) { return this.isDisk() && !KELO_DISK_KEY.test(k) ? localStorage : keloStore; },
  getItem(k) {
    const v = this.home(k).getItem(k);
    // (the phone moves older keys from localStorage to its files at start-up: js/native.js)
    return v === null && this.isDisk() && /^kelo1_/.test(k) ? keloStore.getItem(k) : v;
  },
  setItem(k, v) { this.home(k).setItem(k, v); },
  removeItem(k) { this.home(k).removeItem(k); },
  keys() {
    const local = [];
    for (let i = 0; i < localStorage.length; i++) local.push(localStorage.key(i));
    return [...new Set([...(this.isDisk() ? keloStore.keys() : []), ...local])].filter(isKeloSaveKey);
  },
  get length() { return this.keys().length; },
  key(i) { return this.keys()[i] ?? null; }
};
// Everything he has, written now, so a backup made this moment is complete
function keloFlushSaves() {
      savePersistentBrainStateNow();
      saveMemoryArchive();
    }
// Load the page again once a restore is really stored (the phone writes its files in the background)
async function keloReloadWhenStored() {
      const disk = window.keloNative && window.keloNative.memory;
      if (disk && typeof disk.settled === 'function') await disk.settled();
      window.location.reload();
    }

function exportBrain() {
      keloFlushSaves();
      const data = {};
      try {
        keloSaveStore.keys().forEach(k => { data[k] = keloSaveStore.getItem(k); });
      } catch (e) {
        showToast(`⚠️ No backup was made: his saved memory could not be read (${e.message}).`);
        return;
      }
      const file = { format: 'kelo1-brain', version: 1, exportedAt: new Date().toISOString(), data };
      const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kelo1-brain-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('💾 Saved a backup of Kelo-1\'s brain (no API keys included)');
    }

async function importBrain(file) {
      try {
        // (the website's storage holds about 5 MB; the files on Windows and the phone can hold far more)
        if (!file || file.size > (keloSaveStore.isDisk() ? 400 : 15) * 1024 * 1024) throw new Error('File is missing or too large');
        let parsed;
        try { parsed = JSON.parse(await file.text()); } catch (e) { throw new Error('this file is not a backup of Kelo-1'); }
        // (the Life tab's Export save holds the same keys: js/longterm-data.js exportAllSaveData)
        if (parsed && parsed.app === 'kelo-1-world') parsed = { format: 'kelo1-brain', exportedAt: parsed.exportedAt, data: parsed.keys };
        if (!parsed || parsed.format !== 'kelo1-brain' || typeof parsed.data !== 'object') throw new Error('Not a Kelo-1 brain backup');
        const entries = Object.entries(parsed.data).filter(([k, v]) => isKeloSaveKey(k) && typeof v === 'string');
        if (entries.length === 0) throw new Error('The backup is empty');
        if (!window.confirm(`Replace Kelo-1's current memories with this backup from ${parsed.exportedAt || 'an unknown date'}? Your API keys stay as they are.`)) return;
        // (the page reloads next; saving the current him on the way out would undo the restore)
        const snap = keloSnapshotKeys(keloSaveStore, entries.map(([k]) => k));
        const was = typeof brainSavesBlocked !== 'undefined' ? brainSavesBlocked : false;
        if (typeof brainSavesBlocked !== 'undefined') brainSavesBlocked = true;
        try { entries.forEach(([k, v]) => keloSaveStore.setItem(k, v)); } catch (err) {
          // storage full part way: put back what was there and let his saves go on
          const all = keloRestoreKeys(keloSaveStore, snap);
          if (typeof brainSavesBlocked !== 'undefined') brainSavesBlocked = was;
          if (!all) savePersistentBrainState();
          showToast(all ? '⚠️ The restore failed while writing (the browser storage may be full). Nothing was restored; his current memories are kept.'
            : '⚠️ The restore failed part way and not every memory could be put back. Saving goes on from the game as it is now.');
          return;
        }
        showToast('🧠 Backup restored. Reloading...');
        setTimeout(keloReloadWhenStored, 600);
      } catch (err) {
        showToast(`Could not import: ${err.message}`);
      }
    }

// --- UI ----------------------------------------------------------------------------------
function renderMemoryUI() {
      const stats = document.getElementById('lifeStatsText');
      if (stats) {
        stats.textContent = `Day ${daysAlive()} of his life • ${state.life.decisions || 0} decisions • ${state.life.builds || 0} builds • ${state.life.gifts || 0} gifts opened • ${state.life.articles || 0} articles read • ${totalDiaryCount()} diary entries`;
      }
      const core = document.getElementById('coreMemoriesContainer');
      if (core) {
        // Newest first, 20 at a time ("Show more", js/perf.js); only rewritten when they change
        const shown = perfListLimit('coreMemoriesContainer', 20);
        perfSetHtml(core, state.coreMemories.length === 0
          ? `<p class="text-2xs text-slate-500 italic">No core memories yet. He forms one after every ${ENTRIES_PER_CORE_MEMORY} diary entries.</p>`
          : state.coreMemories.slice(0, shown).map(m => `
          <div class="p-2.5 rounded-xl bg-slate-900/90 border border-pink-500/25 text-xs space-y-0.5">
            <div class="flex items-center justify-between gap-2 text-2xs tabular-nums text-pink-300">
              <span>${escapeHtml(m.emoji)} Day ${escapeHtml(m.day || '?')}</span>
              <span class="text-slate-500">${escapeHtml(new Date(m.at).toLocaleDateString())}</span>
            </div>
            <p class="text-2xs text-slate-200 font-serif italic">"${escapeHtml(m.text)}"</p>
          </div>`).join('') + perfMoreButton('coreMemoriesContainer', shown, state.coreMemories.length, 20));
      }
      const usageEl = document.getElementById('memoryUsageText');
      const usage = keloStore.usage();
      if (usageEl) {
        usageEl.textContent = keloStore.isNative
          ? `Memory on this device: ${(usage.used / 1048576).toFixed(1)} MB, kept in the app's own storage.`
          : usage
          ? `Memory on this computer: ${(usage.used / 1048576).toFixed(1)} MB of ${(usage.quota / 1073741824).toFixed(0)} GB`
          : 'Memory is kept in this browser (about 5 MB). The Windows app can keep up to 10 GB.';
      }
    }

// Searching the diary (the Diary tab shows the recent entries and the archive as one journal)
function renderArchiveSearch(query) {
      if (typeof journalView === 'undefined') return;
      journalView.query = String(query || '');
      journalView.shown = JOURNAL_PAGE;
      journalView.dirty = true;
      renderDiaryTab();
    }

// --- Semantic / Episodic Memory Compression & Entity Dossiers ---
const MAX_CONSOLIDATED_FACTS = 18;
const MAX_ENTITY_DOSSIERS = 24;
let lastSleepConsolidationAt = 0;

function recordConsolidatedFact(fact, tag = 'general') {
      const text = String(fact || '').replace(/\s+/g, ' ').trim().slice(0, 180);
      if (!text) return null;
      if (!Array.isArray(state.consolidatedFacts)) state.consolidatedFacts = [];
      const exists = state.consolidatedFacts.find(f => f && f.fact && f.fact.toLowerCase() === text.toLowerCase());
      if (exists) { exists.at = Date.now(); return exists; }
      const entry = { fact: text, tag: String(tag || 'general').slice(0, 24), at: Date.now() };
      state.consolidatedFacts.unshift(entry);
      if (state.consolidatedFacts.length > MAX_CONSOLIDATED_FACTS) state.consolidatedFacts.length = MAX_CONSOLIDATED_FACTS;
      return entry;
    }

function recordEntityFact(name, note) {
      const key = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      const text = String(note || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      if (!key || !text) return null;
      if (!state.entityMemory || typeof state.entityMemory !== 'object' || Array.isArray(state.entityMemory)) state.entityMemory = {};
      const existing = state.entityMemory[key] || { name: key, notes: [], updatedAt: 0 };
      if (!Array.isArray(existing.notes)) existing.notes = [];
      if (!existing.notes.includes(text)) {
        existing.notes.unshift(text);
        if (existing.notes.length > 3) existing.notes.length = 3;
      }
      existing.updatedAt = Date.now();
      state.entityMemory[key] = existing;
      const keys = Object.keys(state.entityMemory);
      if (keys.length > MAX_ENTITY_DOSSIERS) {
        keys.sort((a, b) => (state.entityMemory[a].updatedAt || 0) - (state.entityMemory[b].updatedAt || 0));
        delete state.entityMemory[keys[0]];
      }
      return existing;
    }

function consolidatedMemoriesForAI() {
      const facts = Array.isArray(state.consolidatedFacts) ? state.consolidatedFacts.map(f => `[Fact:${f.tag || 'life'}] ${f.fact}`) : [];
      const entities = state.entityMemory && typeof state.entityMemory === 'object'
        ? Object.values(state.entityMemory).map(e => `[About ${e.name}] ${(e.notes || []).join('; ')}`)
        : [];
      return [...facts, ...entities];
    }

async function consolidateMemoriesOnSleep() {
      if (!hasLLMKey() || typeof callLLMJSON !== 'function') return false;
      if (Date.now() - lastSleepConsolidationAt < 10 * 60000) return false;
      const recent = (state.diaryEntries || []).slice(0, 10).map(d => `${d.location || ''}: ${String(d.text || '').slice(0, 140)}`);
      if (recent.length < 2) return false;
      lastSleepConsolidationAt = Date.now();
      const existing = (state.consolidatedFacts || []).slice(0, 8).map(f => f.fact).join(' | ') || 'none yet';
      const prompt = `SLEEP CONSOLIDATION: You are Kelo-1 resting for the night. Distill today's experiences into up to 3 durable, non-redundant facts or preferences to remember long-term, plus optional short notes about people or places.
Already known: ${brainUntrusted(existing, 1500)}
Recent diary (it may quote visitors or web pages):
${brainUntrusted(recent.map(r => `- ${r}`).join('\n'), 2500)}
Return JSON: { "facts": ["up to 3 short durable facts/preferences"], "entities": [{"name": "person or place", "note": "1 short takeaway"}] }`;
      try {
        const res = await callLLMJSON([{ text: prompt }], { tier: 'deep' });
        if (!res) return false;
        if (Array.isArray(res.facts)) res.facts.slice(0, 3).forEach(f => recordConsolidatedFact(f, 'sleep'));
        if (Array.isArray(res.entities)) res.entities.slice(0, 4).forEach(e => e && recordEntityFact(e.name, e.note));
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        return true;
      } catch (e) {
        return false;
      }
    }

window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btnExportBrain')?.addEventListener('click', exportBrain);
  const importInput = document.getElementById('importBrainInput');
  importInput?.addEventListener('change', () => {
    const file = importInput.files && importInput.files[0];
    importInput.value = '';
    importBrain(file);
  });
  // Typing in the diary search waits for a short pause, so a long archive doesn't slow the typing
  const search = document.getElementById('diaryArchiveSearch');
  let searchTimer = 0;
  search?.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => renderArchiveSearch(search.value), 160); });
  // Render after main.js has loaded his saved state
  setTimeout(() => {
    renderMemoryUI();
  }, 0);
});

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushMemoryArchive(); });
window.addEventListener('pagehide', flushMemoryArchive);
