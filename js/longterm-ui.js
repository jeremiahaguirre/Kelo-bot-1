// Kelo-bot-1 — js/longterm-ui.js
// Read-only Long-Term Life & Legacy Chronicle driven autonomously by Kelo-1,
// plus player-only utilities (Photo Mode filters, Time Capsules, Nicknames, Island Snapshot & Save Backup).

// Import Save (Life tab): like a brain backup restore (js/memory.js importBrain), every save is held off
// first (brainSavesBlocked: the brain's autosave and its pagehide/visibilitychange saves, the memory
// archive, and the Life data and bond saves), the keys are written, and the page reloads, so nothing
// running now can write the old data back over the import. A file that holds nothing lifts the hold.
// If writing fails part way (storage full), the keys are put back as they were, the hold is lifted so his
// saves go on, and the error is thrown with .restored (were all the keys put back?) for an honest message.
function keloImportSaveAndReload(payload, storage, reload) {
  const api = globalThis.keloLongTermApi;
  if (!api) return 0;
  const hold = typeof brainSavesBlocked !== 'undefined';
  const was = hold ? brainSavesBlocked : false;
  const keys = payload && payload.keys && typeof payload.keys === 'object' ? Object.keys(payload.keys) : [];
  const snap = typeof keloSnapshotKeys === 'function' && storage ? keloSnapshotKeys(storage, keys) : [];
  if (hold) brainSavesBlocked = true;
  let n = 0;
  try {
    n = api.importAllSaveData(payload, storage);
  } catch (err) {
    err.restored = typeof keloRestoreKeys === 'function' ? keloRestoreKeys(storage, snap) : false;
    if (hold) brainSavesBlocked = was;
    // (with some keys not put back, the game as it is now is saved over them)
    if (!err.restored && typeof savePersistentBrainState === 'function') savePersistentBrainState();
    throw err;
  }
  if (!n) { if (hold) brainSavesBlocked = was; return 0; }
  if (typeof reload === 'function') setTimeout(reload, 600);
  return n;
}
// (files exported on Windows or the phone before 2026-12-21 hold no brain: say so)
function keloImportDoneText(payload, n) {
  if (!n) return 'Invalid save file.';
  return payload.keys.kelo1_brain_v4 ? `✅ Imported ${n} save keys. Reloading...`
    : `⚠️ Imported ${n} save keys, but this file has no Kelo-1 brain in it: his memories, money and things stay as they are here. Reloading...`;
}
function keloImportFailedText(err) {
  return err && err.restored
    ? '⚠️ The import failed while writing (the browser storage may be full). Nothing was imported; the current save is kept.'
    : '⚠️ The import failed part way and not every key could be put back. Saving goes on from the game as it is now.';
}

(function initKeloLongTermUI() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const api = globalThis.keloLongTermApi;
  if (!api) return;

  const lt = api.liveLongTerm(window.localStorage);
  let activeTab = 'overview';
  let showReview = false;
  // These fields are rebuilt on tab changes. Keep drafts in memory only.
  const drafts = { ltNicknameInput: '', ltCapsuleNote: '', ltCapsuleDays: '30' };
  let lastLegacyAt = 0;

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // (this page keeps one copy loaded since startup; sightings written since then are merged in, never lost)
  function syncFieldGuide() { if (api.mergeFieldGuide) api.mergeFieldGuide(lt, api.loadLongTerm(window.localStorage)); }
  function persist() { syncFieldGuide(); api.saveLongTerm(lt, window.localStorage); }

  function applyPhotoFilter(mode) {
    lt.photoFilter = mode || 'none';
    persist();
    const vp = document.getElementById('dioramaViewport');
    if (!vp) return;
    vp.classList.remove('kelo-filter-golden', 'kelo-filter-film', 'kelo-filter-postcard');
    if (lt.photoFilter === 'golden') vp.classList.add('kelo-filter-golden');
    else if (lt.photoFilter === 'film') vp.classList.add('kelo-filter-film');
    else if (lt.photoFilter === 'postcard') vp.classList.add('kelo-filter-postcard');
    document.querySelectorAll('[data-photo-filter]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-photo-filter') === lt.photoFilter));
    });
  }

  function renderPanel() {
    const host = document.getElementById('longTermHost');
    if (!host) return;
    syncFieldGuide();
    const st = typeof state !== 'undefined' ? state : {};
    const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
    const year = typeof worldNow === 'function' ? (worldNow().year || 1) : 1;
    const pers = api.computePersonality(st, lt);
    const tally = keloLifeTally(st);
    const demand = api.SEASONAL_DEMAND[season] || api.SEASONAL_DEMAND.Spring;
    const curFest = api.FESTIVALS.find(f => f.season === season) || api.FESTIVALS[0];
    const todayStr = new Date().toISOString().slice(0, 10);
    const dreamLine = api.advanceDreamArc(lt, todayStr);
    const ritual = api.comfortRitualFor(st, st.weather);
    const nickBadge = lt.nicknames.length ? ` · “${esc(lt.nicknames[0])}”` : '';

    const tabs = [
      ['overview', 'Kelo’s Legacy'],
      ['projects', 'Ideas & Plans'],
      ['journal', 'Field Guide & Chapters']
    ];
    const tabBar = `<div class="flex gap-1 mb-2">${tabs.map(([id, label]) =>
      `<button type="button" data-lt-tab="${id}" class="flex-1 py-1 px-2 rounded-lg text-[11px] font-semibold border transition ${activeTab === id ? 'bg-sky-500/20 border-sky-400/60 text-sky-200' : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'}">${label}</button>`
    ).join('')}</div>`;

    let body = '';
    if (activeTab === 'overview') {
      const dueCaps = api.checkDueTimeCapsules(lt);
      if (dueCaps.length) {
        persist();
        dueCaps.forEach(c => { if (typeof showToast === 'function') showToast(`⏳ Time Capsule opened: "${c.note}"`); });
      }
      // Opened capsules stay here to read (the toast is gone in seconds, and may come while this menu is closed)
      const day = ms => new Date(ms).toLocaleDateString();
      const capHtml = lt.timeCapsules.filter(c => c && c.note).slice(0, 20).map(c => c.opened
        ? `<div class="text-slate-200">⏳ “${esc(c.note)}” <span class="text-slate-400">sealed ${day(c.createdAt)}, opened ${day(c.openAt)}</span></div>`
        : `<div class="text-slate-400">🔒 Sealed ${day(c.createdAt)}, opens ${day(c.openAt)}</div>`).join('');
      const savPct = Math.min(100, Math.round((keloWalletAmount() / Math.max(1, lt.savingsGoal.target)) * 100));
      const reg = api.REGULARS[(new Date().getDate()) % api.REGULARS.length];
      body = `
        <div class="grid grid-cols-2 gap-1.5 text-[11px] mb-2">
          <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800"><div class="text-slate-400">Personality</div><div class="font-bold text-slate-100">✨ ${esc(pers.archetype)}${nickBadge}</div></div>
          <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800"><div class="text-slate-400">Kelowna Town Era</div><div class="font-bold text-slate-100">🏛️ Era ${lt.townEra} (Year ${year})</div></div>
        </div>
        ${tally.laUnlocked ? (lt.laLoftUnlocked ? `<div class="p-2 rounded-lg bg-emerald-950/40 border border-emerald-700/50 text-[11px] mb-2 text-emerald-100 font-semibold">🏙️ Kelo owns his ${esc(lt.savingsGoal.title)}</div>`
          : `<div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] mb-2">
          <div class="flex justify-between font-semibold text-slate-200 mb-1"><span>🎯 Kelo’s Dream: ${esc(lt.savingsGoal.title)}</span><span>$${Math.round(keloWalletAmount())} / $${lt.savingsGoal.target}</span></div>
          <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-emerald-400" style="width:${savPct}%"></div></div>
          <div class="text-slate-400 mt-1">${savPct >= 100 ? 'He has saved enough. Whether and when to go and buy it is his own decision.' : 'He is saving toward it.'}</div>
        </div>`) : ''}
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] space-y-0.5 mb-2">
          <div class="font-semibold text-slate-200">📌 Town Bulletin &amp; Home Comfort (${esc(season)})</div>
          <div class="text-slate-300">${esc(demand.label)} · Regular: ${esc(reg.name)}</div>
          <div class="text-amber-200/90">🌙 Dream Arc: ${esc(dreamLine)}</div>
          <div class="text-emerald-200/90">☕ Ritual: ${esc(ritual)} · 🏠 ${esc(lt.houseTheme)} · 📻 ${esc(lt.radioTrack)}</div>
          <div class="text-sky-300/90">💬 Kelo wonders: “${esc(lt.keloQuestions[0] || 'What should we explore next?')}”</div>
        </div>
        <div class="flex gap-1.5 mb-2">
          <input aria-label="Nickname" id="ltNicknameInput" type="text" maxlength="24" placeholder="Nickname" class="ui-input flex-1 text-xs">
          <button type="button" id="btnAddNickname" class="ui-btn text-xs shrink-0">Save</button>
        </div>
        <div class="capsule-fields flex gap-1.5 mb-2">
          <input aria-label="Time capsule note" id="ltCapsuleNote" type="text" maxlength="180" placeholder="Time capsule note" class="ui-input flex-1 text-xs">
          <select aria-label="Time until opening" id="ltCapsuleDays" class="ui-input w-20 text-xs"><option value="30">30d</option><option value="90">90d</option><option value="365">1yr</option></select>
          <button type="button" id="btnSealCapsule" class="ui-btn text-xs shrink-0">⏳ Seal</button>
        </div>
        ${capHtml ? `<div id="ltCapsuleList" class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] space-y-0.5 mb-2"><div class="font-semibold text-slate-200">Time capsules</div>${capHtml}</div>` : ''}
        <div class="flex flex-wrap gap-1.5">
          <button type="button" id="btnYearReview" class="ui-btn text-xs">${showReview ? 'Hide Review' : '🃏 Year in Review'}</button>
          <button type="button" id="btnIslandSnap" class="ui-btn text-xs">🏝️ Share Island</button>
          <button type="button" id="btnExportSave" class="ui-btn text-xs">💾 Export Save</button>
          <label class="ui-btn text-xs cursor-pointer">📂 Import Save<input id="inputImportSave" type="file" accept=".json,application/json" class="hidden"></label>
        </div>
        ${showReview ? `<div class="mt-2 p-2.5 rounded-xl bg-gradient-to-br from-slate-800/90 to-slate-900 border border-amber-400/40 text-xs text-slate-100 space-y-1">
          <div class="font-bold text-amber-300">🃏 Kelo-1 Year ${year} in Review</div>
          <div class="text-[11px] text-slate-300">Personality: <b>${esc(pers.archetype)}</b> · Town Era: <b>${lt.townEra}</b> · Crafts: <b>${tally.crafts}</b> · Harvests: <b>${tally.harvests}</b></div>
          <div class="text-[11px] text-slate-300">${tally.laUnlocked ? `LA Roles: <b>${tally.laRoles}</b> · ` : ''}Landmarks: <b>${lt.landmarks.length}</b> · Field Guide: <b>${Object.keys(lt.fieldGuide).length}/${api.FIELD_SPECIES.length}</b></div>
        </div>` : ''}`;
    } else if (activeTab === 'projects') {
      const megaHtml = api.MEGA_PROJECTS.filter(p => p.id !== 'indie_film' || tally.laUnlocked).map(p => {
        const done = lt.megaCompleted.includes(p.id);
        const step = lt.megaProgress[p.id] || 0;
        const buildable = typeof MEGA_BUILDS !== 'undefined' && MEGA_BUILDS.some(b => b.id === p.id);
        const underWay = buildable && (st.projects || []).find(q => q.key === `mega_${p.id}_${step + 1}` && (q.status === 'gathering' || q.status === 'paused'));
        const queued = buildable && Array.isArray(st.buildQueue) && st.buildQueue.some(q => q && q.key === `mega_${p.id}_${step + 1}`);
        // (honest in game time: how far the stage is and the world hours of work left, or the cure under way)
        const upl = underWay && typeof planFor === 'function' ? planFor(underWay.key) : null;
        const prog = upl && upl.mega && typeof megaStageProgress === 'function' ? megaStageProgress(underWay, upl) : null;
        const cure = buildable && typeof megaCuringUntil === 'function' ? megaCuringUntil(p.id) : 0;
        const cureLabel = cure > Date.now() && typeof worldNow === 'function' ? (() => { const w = worldNow(cure); return `Day ${w.day}, ${typeof clockLabel === 'function' ? clockLabel(w.hour) : Math.floor(w.hour) + 'h'}`; })() : '';
        const workLabel = prog && prog.frac > 0 ? `Stage ${step + 1}/${p.steps}: ${Math.round(prog.frac * 100)}%, about ${megaHoursText(prog.leftH)} of work left` : '';
        const status = done ? '✓ Built' : workLabel ? workLabel : underWay ? `Stage ${step + 1}/${p.steps}: gathering${prog ? ` (${megaHoursText(prog.needH)} of work)` : ''}` : cureLabel ? `Stage ${step} curing until ${cureLabel}` : queued ? `Stage ${step + 1}/${p.steps}: queued` : step ? `${step}/${p.steps} stages built` : buildable ? 'Not started' : 'Idea';
        // (the real quantities the stage takes, and how much of each is out at the site)
        const nextPlan = buildable && !done && typeof planFor === 'function' ? planFor(`mega_${p.id}_${step + 1}`) : null;
        const hauled = underWay && underWay.work && underWay.work.hauled ? underWay.work.hauled : {};
        const qty = nextPlan ? nextPlan.materials.map((m, i) => m.haul && Number(hauled[i]) > 0 && Number(hauled[i]) < m.haul.n
          ? `${m.ask} (${Number(hauled[i]).toLocaleString('en-US')} at the site)` : hauled[i] === 'set' || (m.haul && Number(hauled[i]) >= m.haul.n) ? `${m.ask} (at the site)` : m.ask).join(' · ') : '';
        const btn = buildable && !done && !underWay && !queued && !cureLabel ? `<button type="button" data-mega-plan="${esc(p.id)}" class="ui-btn ui-btn-sm shrink-0">Plan stage ${step + 1}</button>` : '';
        return `<div class="flex items-center justify-between gap-2 p-2 rounded-lg border ${done ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-100' : 'bg-slate-900/70 border-slate-800 text-slate-200'}">
          <div class="min-w-0 flex-1"><div class="text-xs font-semibold truncate">${p.icon} ${esc(p.title)}</div><div class="text-[11px] text-slate-400 truncate">${esc(p.desc)}</div>${qty ? `<div class="text-[10px] text-amber-200/80">Stage ${step + 1} takes: ${esc(qty)}</div>` : ''}</div>
          <span class="text-[11px] font-mono font-bold shrink-0">${status}</span>${btn}
        </div>`;
      }).join('');
      const bpList = lt.savedBlueprints.slice(0, 5).map(b => `<span class="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-200">✏️ ${esc(b)}</span>`).join('') || '<span class="text-[11px] text-slate-400">No sketches yet.</span>';
      const contactLine = api.LA_CONTACTS.map(c => esc(c.name)).join(' · ');
      body = `
        <div class="text-[11px] text-slate-400 mb-1.5">Big projects Kelo-1 builds a stage at a time: he asks at the Post Office for each stage's materials, carries them out and builds it on site with the real quantities a build of its size takes, over a tenth of its real hours of work on the world clock (a world hour is 30 real minutes), in daylight sessions, coming back to it after sleep and meals. Fresh concrete cures before the next stage. A stage counts only once it is built. The film is only an idea.</div>
        <div class="space-y-1.5 mb-2">${megaHtml}</div>
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] space-y-1 mb-2">
          <div class="flex justify-between"><span>🛠️ Things built: <b>${tally.crafts}</b></span><span>🌾 Harvests: <b>${tally.harvests}</b></span></div>
          ${tally.laUnlocked ? `<div class="flex justify-between"><span>🚆 LA trips: <b>${tally.laTrips}</b></span><span>🎬 Roles acted: <b>${tally.laRoles}</b></span></div>
          <div class="text-slate-400 truncate">🤝 LA Contacts: ${contactLine}</div>` : ''}
        </div>
        <div class="text-[11px] text-slate-400 mb-1">Notebook sketches (drawings only):</div>
        <div class="flex flex-wrap gap-1">${bpList}</div>`;
    } else {
      const fgHtml = api.FIELD_SPECIES.map(sp => {
        const seen = lt.fieldGuide[sp.id];
        return `<div class="flex items-center justify-between px-2 py-1 rounded border ${seen ? 'bg-sky-950/40 border-sky-700/50 text-sky-100' : 'bg-slate-900/60 border-slate-800 text-slate-400'} text-[11px]">
          <span>${sp.icon} ${esc(sp.name)} (${esc(sp.season)})</span><span>${seen ? `Seen ×${seen.count}` : 'Unseen'}</span>
        </div>`;
      }).join('');
      const lmHtml = lt.landmarks.slice(0, 6).map(l =>
        `<span class="px-2 py-0.5 rounded-full bg-slate-800 text-[11px] text-slate-200">📍 ${esc(l.name)}</span>`
      ).join('') || '<span class="text-[11px] text-slate-400">No pinned landmarks yet.</span>';
      const chapters = api.buildJournalChapters([], st.diaryEntries || []).slice(0, 3).map(ch =>
        `<div class="text-[11px] text-slate-300"><b>${esc(ch.chapter)}:</b> ${esc(ch.entries[0] || '')}</div>`
      ).join('');
      body = `
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] mb-2 flex items-center justify-between gap-2">
          <div><div class="font-semibold text-slate-200">${curFest.icon} A festival Kelo wishes for: ${esc(curFest.title)}</div><div class="text-slate-400">Kelowna does not hold it yet.</div></div>
          <span class="text-[11px] font-semibold text-slate-400">Idea</span>
        </div>
        <div class="space-y-1 mb-2">${fgHtml}</div>
        <div class="text-[11px] text-slate-400 mb-1.5">🕹️ Your Pier Arcade best: ${lt.arcadeBest}</div>
        <div class="flex flex-wrap gap-1 mb-2">${lmHtml}</div>
        <div class="space-y-0.5">${chapters}</div>`;
    }

    for (const id of Object.keys(drafts)) {
      const field = document.getElementById(id);
      if (field) drafts[id] = field.value;
    }
    host.innerHTML = tabBar + body;
    for (const id of Object.keys(drafts)) {
      const field = document.getElementById(id);
      if (field) field.value = drafts[id];
    }

    host.querySelectorAll('[data-lt-tab]').forEach(b => {
      b.addEventListener('click', () => { activeTab = b.getAttribute('data-lt-tab'); renderPanel(); });
    });
    document.getElementById('btnAddNickname')?.addEventListener('click', () => {
      const val = document.getElementById('ltNicknameInput')?.value;
      if (api.addNickname(lt, val)) {
        document.getElementById('ltNicknameInput').value = '';
        persist();
        if (typeof showToast === 'function') showToast(`💬 Kelo will remember “${val.trim()}”!`);
        renderPanel();
      }
    });
    document.getElementById('btnSealCapsule')?.addEventListener('click', () => {
      const note = document.getElementById('ltCapsuleNote')?.value;
      const days = document.getElementById('ltCapsuleDays')?.value;
      const cap = api.sealTimeCapsule(lt, note, days);
      if (cap) {
        document.getElementById('ltCapsuleNote').value = '';
        persist();
        if (typeof showToast === 'function') showToast('⏳ Time Capsule sealed!');
        renderPanel();
      }
    });
    host.querySelectorAll('[data-mega-plan]').forEach(b => {
      b.addEventListener('click', () => {
        const ok = typeof megaPlanNextStage === 'function' && megaPlanNextStage(b.getAttribute('data-mega-plan'));
        if (!ok && typeof showToast === 'function') showToast('That stage is already planned or under way.');
        renderPanel();
      });
    });
    document.getElementById('btnYearReview')?.addEventListener('click', () => {
      showReview = !showReview;
      renderPanel();
    });
    document.getElementById('btnIslandSnap')?.addEventListener('click', () => {
      const snap = JSON.stringify(api.exportIslandSnapshot(lt, st), null, 2);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([snap], { type: 'application/json' }));
      a.download = `kelo-island-snapshot-${todayStr}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      if (typeof showToast === 'function') showToast('🏝️ Exported Island Snapshot for friends!');
    });
    document.getElementById('btnExportSave')?.addEventListener('click', () => {
      // (his brain is not in localStorage on Windows and the phone: keloSaveStore, js/memory.js)
      persist();
      keloFlushSaves();
      const dump = JSON.stringify(api.exportAllSaveData(keloSaveStore), null, 2);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([dump], { type: 'application/json' }));
      a.download = `kelo-save-${todayStr}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    document.getElementById('inputImportSave')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (parsed && parsed.type === 'kelo-island-snapshot') {
          const sum = api.summarizeIslandSnapshot(parsed);
          if (sum && typeof showToast === 'function') showToast(`🏝️ ${sum}`);
          return;
        }
        let n = 0;
        try { n = keloImportSaveAndReload(parsed, keloSaveStore, keloReloadWhenStored); }
        catch (err) { if (typeof showToast === 'function') showToast(keloImportFailedText(err)); return; }
        if (typeof showToast === 'function') showToast(keloImportDoneText(parsed, n));
      } catch { if (typeof showToast === 'function') showToast('Could not read file.'); }
    });
  }

  function bindUI() {
    document.querySelectorAll('[data-photo-filter]').forEach(btn => {
      btn.addEventListener('click', () => applyPhotoFilter(btn.getAttribute('data-photo-filter')));
    });
    document.addEventListener('kelo-menu-shown', (e) => {
      if (e.detail && e.detail.tab === 'life') renderPanel();
    });
    applyPhotoFilter(lt.photoFilter);
    renderPanel();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI);
  else bindUI();

  if (typeof keloEveryFrame === 'function') {
    keloEveryFrame((now) => {
      if (now - lastLegacyAt < 50000) return;
      lastLegacyAt = now;
      if (typeof state !== 'undefined' && state && !state.isSleeping && !state.isBusy) {
        const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
        const inLA = typeof laTrip !== 'undefined' && Boolean(laTrip.inLA);
        const todayStr = new Date().toISOString().slice(0, 10);
        // Now and then, with no other project, he plans the next stage of a big project (js/projects.js: the
        // build planner, Post Office requests, then he builds it on site)
        if (!inLA && Math.random() < 0.15 && typeof megaPlanOnMyOwn === 'function' && megaPlanOnMyOwn()) return;
        // Otherwise ideas and plans only (js/longterm-data.js): it reads state and changes no money or stats
        const note = api.runAutonomousLegacyStep(lt, state, season, inLA, todayStr);
        if (note) {
          persist();
          if (!state.speechBubble) state.speechBubble = note;
        }
        if (window.keloDesktop && typeof window.keloDesktop.setTrayStatus === 'function') {
          const pers = api.computePersonality(state, lt);
          window.keloDesktop.setTrayStatus(`Era ${lt.townEra} · ${pers.archetype}`);
        }
      }
    });
  }
})();
