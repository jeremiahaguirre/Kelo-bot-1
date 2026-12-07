// Kelo-bot-1 — js/longterm-ui.js
// Unified tabbed UI for Kelo-1's multi-year systems (#1-#50 except #7) + Photo Mode filters/frames.

(function initKeloLongTermUI() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const api = globalThis.keloLongTermApi;
  if (!api) return;

  const lt = api.loadLongTerm(window.localStorage);
  let activeTab = 'overview';

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function persist() { api.saveLongTerm(lt, window.localStorage); }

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
    const st = typeof state !== 'undefined' ? state : {};
    const season = typeof worldNow === 'function' ? String(worldNow().season || 'Spring') : 'Spring';
    const year = typeof worldNow === 'function' ? (worldNow().year || 1) : 1;
    const pers = api.computePersonality(st, lt);
    const career = api.laCareerFor(lt.laGigs);
    const demand = api.SEASONAL_DEMAND[season] || api.SEASONAL_DEMAND.Spring;
    const curFest = api.FESTIVALS.find(f => f.season === season) || api.FESTIVALS[0];
    const todayStr = new Date().toISOString().slice(0, 10);
    const dreamLine = api.advanceDreamArc(lt, todayStr);
    const ritual = api.comfortRitualFor(st, st.weather);
    const nickBadge = lt.nicknames.length ? ` · Nickname: “${esc(lt.nicknames[0])}”` : '';

    const tabs = [
      ['overview', 'Home & Legacy'],
      ['projects', 'Craft, Farm & LA'],
      ['journal', 'World & Chapters']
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
      const savPct = Math.min(100, Math.round(((Number(st.wallet) || 0) / Math.max(1, lt.savingsGoal.target)) * 100));
      const reg = api.REGULARS[(new Date().getDate()) % api.REGULARS.length];
      body = `
        <div class="grid grid-cols-2 gap-1.5 text-[11px] mb-2">
          <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800"><div class="text-slate-400">Personality</div><div class="font-bold text-slate-100">✨ ${esc(pers.archetype)}${nickBadge}</div></div>
          <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800"><div class="text-slate-400">Kelowna Town Era</div><div class="font-bold text-slate-100">🏛️ Era ${lt.townEra} (Year ${year})</div></div>
        </div>
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] mb-2">
          <div class="flex justify-between font-semibold text-slate-200 mb-1"><span>🎯 Savings Goal: ${esc(lt.savingsGoal.title)}</span><span>$${Math.round(Number(st.wallet) || 0)} / $${lt.savingsGoal.target}</span></div>
          <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-emerald-400" style="width:${savPct}%"></div></div>
        </div>
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] space-y-0.5 mb-2">
          <div class="font-semibold text-slate-200">📌 Town Bulletin &amp; Home Comfort (${esc(season)})</div>
          <div class="text-slate-300">${esc(demand.label)} · Regular: ${esc(reg.name)}</div>
          <div class="text-amber-200/90">🌙 Dream Arc: ${esc(dreamLine)}</div>
          <div class="text-emerald-200/90">☕ Ritual: ${esc(ritual)} · 🖼️ Frame: ${esc(lt.deskPhoto)}</div>
          <div class="text-sky-300/90">💬 Kelo wonders: “${esc(lt.keloQuestions[0] || 'What should we explore next?')}”</div>
        </div>
        <div class="flex flex-wrap gap-1.5 mb-2">
          <button type="button" id="btnHouseTheme" class="ui-btn text-xs">🏠 Theme: ${esc(lt.houseTheme)}</button>
          <button type="button" id="btnPorchRadio" class="ui-btn text-xs">📻 Vinyl: ${esc(lt.radioTrack)}</button>
          <button type="button" id="btnDeskPhoto" class="ui-btn text-xs">🖼️ Cycle Desk Photo</button>
        </div>
        <div class="flex gap-1.5 mb-2">
          <input id="ltNicknameInput" type="text" maxlength="24" placeholder="Give Kelo a nickname / inside joke..." class="ui-input flex-1 text-xs">
          <button type="button" id="btnAddNickname" class="ui-btn text-xs shrink-0">Save</button>
        </div>
        <div class="flex gap-1.5 mb-2">
          <input id="ltCapsuleNote" type="text" maxlength="180" placeholder="Write a Time Capsule note..." class="ui-input flex-1 text-xs">
          <select id="ltCapsuleDays" class="ui-input w-20 text-xs"><option value="30">30d</option><option value="90">90d</option><option value="365">1yr</option></select>
          <button type="button" id="btnSealCapsule" class="ui-btn text-xs shrink-0">⏳ Seal</button>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button type="button" id="btnYearReview" class="ui-btn text-xs">${showReview ? 'Hide Review' : '🃏 Year in Review'}</button>
          <button type="button" id="btnExportSave" class="ui-btn text-xs">💾 Export Save</button>
          <label class="ui-btn text-xs cursor-pointer">📂 Import Save<input id="inputImportSave" type="file" accept=".json,application/json" class="hidden"></label>
        </div>
        ${showReview ? `<div class="mt-2 p-2.5 rounded-xl bg-gradient-to-br from-slate-800/90 to-slate-900 border border-amber-400/40 text-xs text-slate-100 space-y-1">
          <div class="font-bold text-amber-300">🃏 Kelo-1 Year ${year} in Review</div>
          <div class="text-[11px] text-slate-300">Personality: <b>${esc(pers.archetype)}</b> · Town Era: <b>${lt.townEra}</b> · Crafts: <b>${st.workshopDone || 0}</b> · Masterworks: <b>${lt.masterworks}</b></div>
          <div class="text-[11px] text-slate-300">LA Gigs: <b>${lt.laGigs}</b> · Landmarks: <b>${lt.landmarks.length}</b> · Field Guide: <b>${Object.keys(lt.fieldGuide).length}/${api.FIELD_SPECIES.length}</b></div>
        </div>` : ''}`;
    } else if (activeTab === 'projects') {
      const megaHtml = api.MEGA_PROJECTS.map(p => {
        const done = lt.megaCompleted.includes(p.id);
        const step = lt.megaProgress[p.id] || 0;
        const stepCost = Math.round(p.cost / p.steps);
        return `<div class="flex items-center justify-between gap-2 p-2 rounded-lg border ${done ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-100' : 'bg-slate-900/70 border-slate-800 text-slate-200'}">
          <div class="min-w-0 flex-1"><div class="text-xs font-semibold truncate">${p.icon} ${esc(p.title)} (${done ? 'Done' : `${step}/${p.steps}`})</div><div class="text-[11px] text-slate-400 truncate">${esc(p.desc)}</div></div>
          ${done ? '<span class="text-xs font-bold">✓</span>' : `<button type="button" data-mega="${p.id}" class="ui-btn text-[11px] shrink-0">Build $${stepCost}</button>`}
        </div>`;
      }).join('');
      const bpList = lt.savedBlueprints.slice(0, 4).map(b => `<span class="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-200">${esc(b)}</span>`).join('') || '<span class="text-[11px] text-slate-400">Research blueprints to unlock.</span>';
      const contactLine = api.LA_CONTACTS.map(c => esc(c.name)).join(' · ');
      body = `
        <div class="space-y-1.5 mb-2">${megaHtml}</div>
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] space-y-1 mb-2">
          <div class="flex justify-between"><span>🎬 LA Acting: <b>${esc(career.title)}</b> (${lt.laFilms.length} films)</span><span>Gigs: ${lt.laGigs} (+$${career.payBonus})</span></div>
          <div class="flex justify-between"><span>🛠️ Tool Lv.${lt.toolTier} · Masterworks: ${lt.masterworks}</span><span>📦 Storage Lv.${lt.storageTier} · 🌱 Soil Lv.${lt.soilRichness}</span></div>
          <div class="flex justify-between"><span>🏎️ Livery: <b>${esc(lt.vehicleLivery)}</b> · ⛏️ Deep Finds: ${lt.deepFinds.length}</span><span>✈️ Exports: ${lt.laExports}</span></div>
          <div class="text-slate-400 truncate">🤝 LA Contacts: ${contactLine}</div>
        </div>
        <div class="flex flex-wrap gap-1 mb-2">${bpList}</div>
        <div class="flex flex-wrap gap-1.5">
          <button type="button" id="btnResearchBp" class="ui-btn text-xs">🔬 Research ($40)</button>
          <button type="button" id="btnCraftMaster" class="ui-btn text-xs">🏆 Craft Masterwork</button>
          <button type="button" id="btnDigVein" class="ui-btn text-xs">⛏️ Deep Vein ($25)</button>
          <button type="button" id="btnRotateSoil" class="ui-btn text-xs">🌱 Rotate Soil</button>
          <button type="button" id="btnUpgradeTool" class="ui-btn text-xs">⚡ Tools ($${120 * lt.toolTier})</button>
          <button type="button" id="btnActingGig" class="ui-btn text-xs">🎬 LA Gig</button>
          <button type="button" id="btnExportLA" class="ui-btn text-xs">📦 Export LA (+$65)</button>
          <button type="button" id="btnCycleLivery" class="ui-btn text-xs">🎨 Livery</button>
          ${lt.laLoftUnlocked ? '<span class="text-xs text-emerald-300 font-semibold self-center">🏖️ LA Beach Loft Owned</span>' : '<button type="button" id="btnBuyLoft" class="ui-btn text-xs">🏖️ LA Loft ($800)</button>'}
        </div>`;
    } else {
      const fgHtml = api.FIELD_SPECIES.map(sp => {
        const seen = lt.fieldGuide[sp.id];
        return `<div class="flex items-center justify-between px-2 py-1 rounded border ${seen ? 'bg-sky-950/40 border-sky-700/50 text-sky-100' : 'bg-slate-900/60 border-slate-800 text-slate-400'} text-[11px]">
          <span>${sp.icon} ${esc(sp.name)} (${esc(sp.season)})</span><span>${seen ? `Seen ×${seen.count}` : 'Unseen'}</span>
        </div>`;
      }).join('');
      const lmHtml = lt.landmarks.slice(0, 4).map(l =>
        `<span class="px-2 py-0.5 rounded-full bg-slate-800 text-[11px] text-slate-200">📍 ${esc(l.name)}</span>`
      ).join('') || '<span class="text-[11px] text-slate-400">No custom landmarks yet.</span>';
      const chapters = api.buildJournalChapters([], st.diaryEntries || []).slice(0, 2).map(ch =>
        `<div class="text-[11px] text-slate-300"><b>${esc(ch.chapter)}:</b> ${esc(ch.entries[0] || '')}</div>`
      ).join('');
      body = `
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] mb-2 flex items-center justify-between gap-2">
          <div><div class="font-semibold text-slate-200">${curFest.icon} Seasonal Festival: ${esc(curFest.title)}</div><div class="text-slate-400">Keepsake: ${esc(curFest.keepsake)}</div></div>
          <button type="button" id="btnAttendFest" class="ui-btn text-[11px] shrink-0">${lt.festivalsAttended.includes(curFest.id) ? '✓ Attended' : 'Attend'}</button>
        </div>
        <div class="space-y-1 mb-2">${fgHtml}</div>
        <div class="flex flex-wrap gap-1.5 mb-2">
          <button type="button" id="btnSurfTrick" class="ui-btn text-xs">🏄 Surf Trick (${lt.surfTricks})</button>
          <button type="button" id="btnArcadeRun" class="ui-btn text-xs">🕹️ Arcade (Best ${lt.arcadeBest})</button>
          <button type="button" id="btnNightMarket" class="ui-btn text-xs">🌮 Night Market ($12)</button>
          <button type="button" id="btnTeachTrick" class="ui-btn text-xs">🐾 Teach Pet Trick</button>
          <button type="button" id="btnWeatherForage" class="ui-btn text-xs">🌼 Forage Weather</button>
        </div>
        <div class="flex gap-1.5 mb-2">
          <input id="ltLandmarkName" type="text" maxlength="32" placeholder="Name current spot as landmark..." class="ui-input flex-1 text-xs">
          <button type="button" id="btnAddLandmark" class="ui-btn text-xs shrink-0">📍 Pin</button>
        </div>
        <div class="flex flex-wrap gap-1 mb-2">${lmHtml}</div>
        <div class="text-[11px] text-slate-400 mb-1">🐾 Tricks: ${esc(lt.companionTricks.join(', '))}</div>
        <div class="space-y-0.5">${chapters}</div>`;
    }

    host.innerHTML = tabBar + body;

    host.querySelectorAll('[data-lt-tab]').forEach(b => {
      b.addEventListener('click', () => { activeTab = b.getAttribute('data-lt-tab'); renderPanel(); });
    });

    host.querySelectorAll('[data-mega]').forEach(b => {
      b.addEventListener('click', () => {
        const res = api.contributeMegaProject(lt, b.getAttribute('data-mega'), st);
        if (!res.ok) { if (typeof showToast === 'function') showToast(`Need $${res.need} to advance this stage.`); return; }
        persist();
        if (typeof showToast === 'function') showToast(res.completedNow ? `🎉 Completed ${res.project.title}! Town Era ${lt.townEra}` : `🔨 ${res.project.title}: ${res.step}/${res.steps}`);
        renderPanel();
      });
    });

    document.getElementById('btnHouseTheme')?.addEventListener('click', () => {
      lt.houseTheme = api.HOUSE_THEMES[(api.HOUSE_THEMES.indexOf(lt.houseTheme) + 1) % api.HOUSE_THEMES.length];
      persist();
      if (typeof showToast === 'function') showToast(`🏠 House Theme: ${lt.houseTheme}`);
      renderPanel();
    });

    document.getElementById('btnPorchRadio')?.addEventListener('click', () => {
      lt.radioTrack = api.VINYL_TRACKS[(api.VINYL_TRACKS.indexOf(lt.radioTrack) + 1) % api.VINYL_TRACKS.length];
      persist();
      if (typeof showToast === 'function') showToast(`📻 Now playing: ${lt.radioTrack}`);
      renderPanel();
    });

    document.getElementById('btnDeskPhoto')?.addEventListener('click', () => {
      const photos = ['Home at Okanagan Lake', 'Sunset at Pacific Pier', 'First Workshop Craft', 'Winter Aurora'];
      lt.deskPhoto = photos[(photos.indexOf(lt.deskPhoto) + 1) % photos.length];
      persist();
      if (typeof showToast === 'function') showToast(`🖼️ Desk frame: ${lt.deskPhoto}`);
      renderPanel();
    });

    document.getElementById('btnAddNickname')?.addEventListener('click', () => {
      const val = document.getElementById('ltNicknameInput')?.value;
      if (api.addNickname(lt, val)) { persist(); if (typeof showToast === 'function') showToast(`💬 Kelo will remember “${val.trim()}”!`); renderPanel(); }
    });

    document.getElementById('btnSealCapsule')?.addEventListener('click', () => {
      const note = document.getElementById('ltCapsuleNote')?.value;
      const days = document.getElementById('ltCapsuleDays')?.value;
      const cap = api.sealTimeCapsule(lt, note, days);
      if (cap) { persist(); if (typeof showToast === 'function') showToast('⏳ Time Capsule sealed!'); renderPanel(); }
    });

    document.getElementById('btnYearReview')?.addEventListener('click', () => {
      showReview = !showReview;
      renderPanel();
    });

    document.getElementById('btnExportSave')?.addEventListener('click', () => {
      const dump = JSON.stringify(api.exportAllSaveData(window.localStorage), null, 2);
      const blob = new Blob([dump], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `kelo-save-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });

    document.getElementById('inputImportSave')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const n = api.importAllSaveData(JSON.parse(await f.text()), window.localStorage);
        if (typeof showToast === 'function') showToast(n ? `✅ Imported ${n} save keys—reload to apply.` : 'Invalid save file.');
      } catch { if (typeof showToast === 'function') showToast('Could not read save file.'); }
    });

    document.getElementById('btnResearchBp')?.addEventListener('click', () => {
      if ((Number(st.wallet) || 0) < 40) { if (typeof showToast === 'function') showToast('Need $40 to research.'); return; }
      st.wallet -= 40;
      const topics = ['Solar Windmill', 'Kinetic Sculpture', 'Cedar Kayak', 'Hydroponic Tower', 'Brass Astrolabe', 'Acoustic Guitar'];
      const topic = topics[lt.researchUnlocked.length % topics.length] + (lt.researchUnlocked.length >= topics.length ? ` v${Math.floor(lt.researchUnlocked.length / topics.length) + 1}` : '');
      const bp = api.discoverResearch(lt, topic);
      persist();
      if (bp && typeof showToast === 'function') showToast(`🔬 Unlocked Blueprint: ${bp}`);
      renderPanel();
    });

    document.getElementById('btnCraftMaster')?.addEventListener('click', () => {
      const r = api.rollMasterwork(lt, st);
      persist();
      if (typeof showToast === 'function') showToast(r.isMasterwork ? `🏆 Masterwork crafted! (+$45)` : `🛠️ Crafted item (+$20)`);
      renderPanel();
    });

    document.getElementById('btnDigVein')?.addEventListener('click', () => {
      const r = api.digDeepVein(lt, st);
      if (!r.ok) { if (typeof showToast === 'function') showToast(`Need $${r.need} to prospect.`); return; }
      persist();
      if (typeof showToast === 'function') showToast(`⛏️ Found ${r.find.name} (+$${r.find.value})!`);
      renderPanel();
    });

    document.getElementById('btnRotateSoil')?.addEventListener('click', () => {
      const lv = api.rotateCrops(lt);
      persist();
      if (typeof showToast === 'function') showToast(`🌱 Soil richness boosted to Lv.${lv}!`);
      renderPanel();
    });

    document.getElementById('btnUpgradeTool')?.addEventListener('click', () => {
      const cost = 120 * lt.toolTier;
      if ((Number(st.wallet) || 0) < cost) { if (typeof showToast === 'function') showToast(`Need $${cost} to upgrade tools.`); return; }
      st.wallet -= cost;
      lt.toolTier += 1;
      lt.storageTier += 1;
      persist();
      if (typeof showToast === 'function') showToast(`⚡ Workshop Tools & Storage upgraded to Lv.${lt.toolTier}!`);
      renderPanel();
    });

    document.getElementById('btnActingGig')?.addEventListener('click', () => {
      const res = api.doActingGig(lt, st);
      persist();
      if (typeof showToast === 'function') showToast(`🎬 LA Gig complete! Rank: ${res.career.title} (+$${res.pay})`);
      renderPanel();
    });

    document.getElementById('btnExportLA')?.addEventListener('click', () => {
      st.wallet = (Number(st.wallet) || 0) + 65;
      lt.laExports += 1;
      persist();
      if (typeof showToast === 'function') showToast('📦 Exported Kelowna crafts to LA (+$65)!');
      renderPanel();
    });

    document.getElementById('btnCycleLivery')?.addEventListener('click', () => {
      const liveries = ['cobalt', 'sunset', 'emerald', 'obsidian', 'crimson'];
      lt.vehicleLivery = liveries[(liveries.indexOf(lt.vehicleLivery) + 1) % liveries.length];
      persist();
      if (typeof showToast === 'function') showToast(`🎨 Vehicle Livery set to ${lt.vehicleLivery}!`);
      renderPanel();
    });

    document.getElementById('btnBuyLoft')?.addEventListener('click', () => {
      if ((Number(st.wallet) || 0) < 800) { if (typeof showToast === 'function') showToast('Need $800 for the LA Beach Loft.'); return; }
      st.wallet -= 800;
      lt.laLoftUnlocked = true;
      persist();
      if (typeof showToast === 'function') showToast('🏖️ LA Beach Loft unlocked!');
      renderPanel();
    });

    document.getElementById('btnAttendFest')?.addEventListener('click', () => {
      if (!lt.festivalsAttended.includes(curFest.id)) {
        lt.festivalsAttended.push(curFest.id);
        persist();
        if (typeof showToast === 'function') showToast(`${curFest.icon} Attended ${curFest.title}! Earned ${curFest.keepsake}`);
        renderPanel();
      }
    });

    document.getElementById('btnSurfTrick')?.addEventListener('click', () => {
      const n = api.practiceSurfTrick(lt);
      persist();
      if (typeof showToast === 'function') showToast(`🏄 Landed surf trick #${n}!`);
      renderPanel();
    });

    document.getElementById('btnArcadeRun')?.addEventListener('click', () => {
      const r = api.playArcadeRun(lt);
      persist();
      if (typeof showToast === 'function') showToast(r.isBest ? `🕹️ NEW HIGH SCORE: ${r.score}!` : `🕹️ Arcade score: ${r.score} (Best: ${r.best})`);
      renderPanel();
    });

    document.getElementById('btnNightMarket')?.addEventListener('click', () => {
      const item = api.tryNightMarket(lt, st);
      persist();
      if (typeof showToast === 'function') showToast(`🌮 Enjoyed ${item} at the LA Night Market!`);
      renderPanel();
    });

    document.getElementById('btnTeachTrick')?.addEventListener('click', () => {
      const next = api.COMPANION_TRICK_POOL.find(tr => !lt.companionTricks.includes(tr));
      if (!next) { if (typeof showToast === 'function') showToast('🐾 All companion tricks learned!'); return; }
      api.teachCompanionTrick(lt, next);
      persist();
      if (typeof showToast === 'function') showToast(`🐾 Companion learned trick: ${next}!`);
      renderPanel();
    });

    document.getElementById('btnWeatherForage')?.addEventListener('click', () => {
      const inLA = typeof laTrip !== 'undefined' && Boolean(laTrip.inLA);
      const r = api.forageWeatherEvent(lt, st, inLA, todayStr);
      if (!r) { if (typeof showToast === 'function') showToast('Already foraged today’s weather find!'); return; }
      persist();
      if (typeof showToast === 'function') showToast(`🌼 Found ${r.label} (+$${r.cash})!`);
      renderPanel();
    });

    document.getElementById('btnAddLandmark')?.addEventListener('click', () => {
      const name = document.getElementById('ltLandmarkName')?.value;
      const bx = st.botPos ? st.botPos.x : 0, bz = st.botPos ? st.botPos.z : 0;
      const inLA = typeof laTrip !== 'undefined' && Boolean(laTrip.inLA);
      const lm = api.addNamedLandmark(lt, name, bx, bz, inLA);
      if (lm) { persist(); if (typeof showToast === 'function') showToast(`📍 Pinned landmark: ${lm.name}`); renderPanel(); }
    });
  }

  let showReview = false;

  function bindUI() {
    document.querySelectorAll('[data-photo-filter]').forEach(btn => {
      btn.addEventListener('click', () => applyPhotoFilter(btn.getAttribute('data-photo-filter')));
    });
    document.getElementById('btnOpenSettings')?.addEventListener('click', () => renderPanel());
    applyPhotoFilter(lt.photoFilter);
    renderPanel();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI);
  else bindUI();
})();
