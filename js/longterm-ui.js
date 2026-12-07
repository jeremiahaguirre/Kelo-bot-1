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

    const tabs = [
      ['overview', 'Legacy & Saves'],
      ['projects', 'Projects & Career'],
      ['journal', 'Field Guide & World']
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
          <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800"><div class="text-slate-400">Personality</div><div class="font-bold text-slate-100">✨ ${esc(pers.archetype)}</div></div>
          <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800"><div class="text-slate-400">Kelowna Town Era</div><div class="font-bold text-slate-100">🏛️ Era ${lt.townEra} (Year ${year})</div></div>
        </div>
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] mb-2">
          <div class="flex justify-between font-semibold text-slate-200 mb-1"><span>🎯 Savings Goal: ${esc(lt.savingsGoal.title)}</span><span>$${Math.round(Number(st.wallet) || 0)} / $${lt.savingsGoal.target}</span></div>
          <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-emerald-400" style="width:${savPct}%"></div></div>
        </div>
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] mb-2">
          <div class="font-semibold text-slate-200">📌 Town Bulletin &amp; Market (${esc(season)})</div>
          <div class="text-slate-300 mt-0.5">${esc(demand.label)} · Regular: ${esc(reg.name)}</div>
          <div class="text-sky-300/90 mt-0.5">💬 Kelo wonders: “${esc(lt.keloQuestions[0] || 'What should we explore next?')}”</div>
        </div>
        <div class="flex gap-1.5 mb-2">
          <input id="ltCapsuleNote" type="text" maxlength="180" placeholder="Write a Time Capsule note..." class="ui-input flex-1 text-xs">
          <select id="ltCapsuleDays" class="ui-input w-20 text-xs"><option value="30">30d</option><option value="90">90d</option><option value="365">1yr</option></select>
          <button type="button" id="btnSealCapsule" class="ui-btn text-xs shrink-0">⏳ Seal</button>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button type="button" id="btnYearReview" class="ui-btn text-xs">🃏 Year in Review</button>
          <button type="button" id="btnExportSave" class="ui-btn text-xs">💾 Export Save</button>
          <label class="ui-btn text-xs cursor-pointer">📂 Import Save<input id="inputImportSave" type="file" accept=".json,application/json" class="hidden"></label>
        </div>`;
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
      body = `
        <div class="space-y-1.5 mb-2">${megaHtml}</div>
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] space-y-1 mb-2">
          <div class="flex justify-between"><span>🎬 LA Acting Career: <b>${esc(career.title)}</b></span><span>Gigs: ${lt.laGigs} (+$${career.payBonus})</span></div>
          <div class="flex justify-between"><span>🛠️ Tool Tier Lv.${lt.toolTier} · Masterworks: ${lt.masterworks}</span><span>📦 Storage Lv.${lt.storageTier} · 🌱 Soil Lv.${lt.soilRichness}</span></div>
          <div class="flex justify-between"><span>🏎️ Vehicle Livery: <b>${esc(lt.vehicleLivery)}</b> (Tier ${lt.vehicleTier})</span><span>✈️ LA Exports: ${lt.laExports}</span></div>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button type="button" id="btnResearchBp" class="ui-btn text-xs">🔬 Research Blueprint ($40)</button>
          <button type="button" id="btnUpgradeTool" class="ui-btn text-xs">⚡ Upgrade Tools ($120)</button>
          <button type="button" id="btnExportLA" class="ui-btn text-xs">📦 Export Goods to LA (+$65)</button>
          <button type="button" id="btnCycleLivery" class="ui-btn text-xs">🎨 Vehicle Livery</button>
          ${lt.laLoftUnlocked ? '<span class="text-xs text-emerald-300 font-semibold self-center">🏖️ LA Beach Loft Owned</span>' : '<button type="button" id="btnBuyLoft" class="ui-btn text-xs">🏖️ Unlock LA Loft ($800)</button>'}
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
      body = `
        <div class="p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] mb-2 flex items-center justify-between gap-2">
          <div><div class="font-semibold text-slate-200">${curFest.icon} Seasonal Festival: ${esc(curFest.title)}</div><div class="text-slate-400">Keepsake: ${esc(curFest.keepsake)}</div></div>
          <button type="button" id="btnAttendFest" class="ui-btn text-[11px] shrink-0">${lt.festivalsAttended.includes(curFest.id) ? '✓ Attended' : 'Attend'}</button>
        </div>
        <div class="space-y-1 mb-2">${fgHtml}</div>
        <div class="flex gap-1.5 mb-2">
          <input id="ltLandmarkName" type="text" maxlength="32" placeholder="Name current spot as landmark..." class="ui-input flex-1 text-xs">
          <button type="button" id="btnAddLandmark" class="ui-btn text-xs shrink-0">📍 Pin</button>
        </div>
        <div class="flex flex-wrap gap-1 mb-2">${lmHtml}</div>
        <div class="text-[11px] text-slate-400">🐾 Companion Tricks: ${esc(lt.companionTricks.join(', '))} · 🕹️ Arcade Best: ${lt.arcadeBest} · 🏄 Surf Tricks: ${lt.surfTricks}</div>`;
    }

    host.innerHTML = tabBar + body;

    host.querySelectorAll('[data-lt-tab]').forEach(b => {
      b.addEventListener('click', () => { activeTab = b.getAttribute('data-lt-tab'); renderPanel(); });
    });

    host.querySelectorAll('[data-mega]').forEach(b => {
      b.addEventListener('click', () => {
        const res = api.contributeMegaProject(lt, b.getAttribute('data-mega'), typeof state !== 'undefined' ? state : null);
        if (!res.ok) { if (typeof showToast === 'function') showToast(`Need $${res.need} to advance this stage.`); return; }
        persist();
        if (typeof showToast === 'function') showToast(res.completedNow ? `🎉 Completed ${res.project.title}! Town Era ${lt.townEra}` : `🔨 ${res.project.title}: ${res.step}/${res.steps}`);
        renderPanel();
      });
    });

    const sealBtn = document.getElementById('btnSealCapsule');
    if (sealBtn) sealBtn.addEventListener('click', () => {
      const note = document.getElementById('ltCapsuleNote')?.value;
      const days = document.getElementById('ltCapsuleDays')?.value;
      const cap = api.sealTimeCapsule(lt, note, days);
      if (cap) { persist(); if (typeof showToast === 'function') showToast('⏳ Time Capsule sealed!'); renderPanel(); }
    });

    const revBtn = document.getElementById('btnYearReview');
    if (revBtn) revBtn.addEventListener('click', () => {
      const msg = `Year ${year} · ${pers.archetype} · Era ${lt.townEra} · Crafts: ${st.workshopDone || 0} · Landmarks: ${lt.landmarks.length}`;
      if (typeof showToast === 'function') showToast(`🃏 ${msg}`);
    });

    const expBtn = document.getElementById('btnExportSave');
    if (expBtn) expBtn.addEventListener('click', () => {
      const dump = JSON.stringify(api.exportAllSaveData(window.localStorage), null, 2);
      const blob = new Blob([dump], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `kelo-save-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });

    const impInput = document.getElementById('inputImportSave');
    if (impInput) impInput.addEventListener('change', async () => {
      const f = impInput.files && impInput.files[0];
      if (!f) return;
      try {
        const txt = await f.text();
        const n = api.importAllSaveData(JSON.parse(txt), window.localStorage);
        if (typeof showToast === 'function') showToast(n ? `✅ Imported ${n} save keys—reload to apply.` : 'Invalid save file.');
      } catch { if (typeof showToast === 'function') showToast('Could not read save file.'); }
    });

    const resBtn = document.getElementById('btnResearchBp');
    if (resBtn) resBtn.addEventListener('click', () => {
      if ((Number(st.wallet) || 0) < 40) { if (typeof showToast === 'function') showToast('Need $40 to research.'); return; }
      st.wallet -= 40;
      const topics = ['Solar Windmill', 'Kinetic Sculpture', 'Cedar Kayak', 'Hydroponic Tower', 'Brass Astrolabe', 'Acoustic Guitar'];
      const topic = topics[lt.researchUnlocked.length % topics.length] + (lt.researchUnlocked.length >= topics.length ? ` v${Math.floor(lt.researchUnlocked.length / topics.length) + 1}` : '');
      const bp = api.discoverResearch(lt, topic);
      persist();
      if (bp && typeof showToast === 'function') showToast(`🔬 Unlocked Blueprint: ${bp}`);
      renderPanel();
    });

    const toolBtn = document.getElementById('btnUpgradeTool');
    if (toolBtn) toolBtn.addEventListener('click', () => {
      const cost = 120 * lt.toolTier;
      if ((Number(st.wallet) || 0) < cost) { if (typeof showToast === 'function') showToast(`Need $${cost} to upgrade tools.`); return; }
      st.wallet -= cost;
      lt.toolTier += 1;
      lt.storageTier += 1;
      persist();
      if (typeof showToast === 'function') showToast(`⚡ Workshop Tools & Storage upgraded to Lv.${lt.toolTier}!`);
      renderPanel();
    });

    const expLaBtn = document.getElementById('btnExportLA');
    if (expLaBtn) expLaBtn.addEventListener('click', () => {
      st.wallet = (Number(st.wallet) || 0) + 65;
      lt.laExports += 1;
      persist();
      if (typeof showToast === 'function') showToast('📦 Exported Kelowna crafts to LA (+$65)!');
      renderPanel();
    });

    const livBtn = document.getElementById('btnCycleLivery');
    if (livBtn) livBtn.addEventListener('click', () => {
      const liveries = ['cobalt', 'sunset', 'emerald', 'obsidian', 'crimson'];
      lt.vehicleLivery = liveries[(liveries.indexOf(lt.vehicleLivery) + 1) % liveries.length];
      persist();
      if (typeof showToast === 'function') showToast(`🎨 Vehicle Livery set to ${lt.vehicleLivery}!`);
      renderPanel();
    });

    const loftBtn = document.getElementById('btnBuyLoft');
    if (loftBtn) loftBtn.addEventListener('click', () => {
      if ((Number(st.wallet) || 0) < 800) { if (typeof showToast === 'function') showToast('Need $800 for the LA Beach Loft.'); return; }
      st.wallet -= 800;
      lt.laLoftUnlocked = true;
      persist();
      if (typeof showToast === 'function') showToast('🏖️ LA Beach Loft unlocked!');
      renderPanel();
    });

    const festBtn = document.getElementById('btnAttendFest');
    if (festBtn) festBtn.addEventListener('click', () => {
      if (!lt.festivalsAttended.includes(curFest.id)) {
        lt.festivalsAttended.push(curFest.id);
        persist();
        if (typeof showToast === 'function') showToast(`${curFest.icon} Attended ${curFest.title}! Earned ${curFest.keepsake}`);
        renderPanel();
      }
    });

    const lmBtn = document.getElementById('btnAddLandmark');
    if (lmBtn) lmBtn.addEventListener('click', () => {
      const name = document.getElementById('ltLandmarkName')?.value;
      const bx = st.botPos ? st.botPos.x : 0, bz = st.botPos ? st.botPos.z : 0;
      const inLA = typeof laTrip !== 'undefined' && Boolean(laTrip.inLA);
      const lm = api.addNamedLandmark(lt, name, bx, bz, inLA);
      if (lm) { persist(); if (typeof showToast === 'function') showToast(`📍 Pinned landmark: ${lm.name}`); renderPanel(); }
    });
  }

  function bindUI() {
    document.querySelectorAll('[data-photo-filter]').forEach(btn => {
      btn.addEventListener('click', () => applyPhotoFilter(btn.getAttribute('data-photo-filter')));
    });
    applyPhotoFilter(lt.photoFilter);
    renderPanel();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI);
  else bindUI();
})();
