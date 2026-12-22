// Kelo-bot-1 — js/workshoplist.js
// Loaded after farm.js. What a Workshop machine needs goes to the human as ONE list per machine
// (the roadworks/farm list card: tick lines, "Send all"), not as six or seven separate requests.
// Things still come only from the human: each sent line arrives at the Post Office as a normal
// parcel, so he picks it up and stores it like any other delivery. Open machine lists are never
// trimmed from the Post tab while he is waiting on them.

function wkListRequest(machineKey) {
      return (state.requestsToUser || []).find(r => r.category === 'joblist' && r.wk && r.wkMachine === machineKey && !r.declined && !r.fulfilled) || null;
    }

// Is this supply on an open machine list (asked, not yet here)?
function wkSupplyListed(key) {
      return (state.requestsToUser || []).some(r => r.category === 'joblist' && r.wk && !r.declined && !r.fulfilled
        && (r.lines || []).some(l => l.wk && l.key === key && (l.sent || 0) < l.qty && !supplyOwned(key)));
    }

function wkLine(def, k) {
      const s = WORKSHOP_SUPPLIES[k];
      const why = s.kind === 'safety' ? 'to work safely' : s.kind === 'workholding' ? 'to hold the work down' : s.kind === 'stock' ? 'to cut from' : s.kind === 'tooling' ? 'to cut with' : 'to run it';
      return { id: 'wk-' + k, wk: true, key: k, name: s.ask, qty: 1, kind: s.kind === 'stock' || s.kind === 'consumable' ? 'c' : 'tool', why, sent: 0, got: 0 };
    }

// One list per machine; anything new goes onto the list that is already open
function wkSendList(def, missing, context) {
      const keys = missing.filter(k => WORKSHOP_SUPPLIES[k] && WORKSHOP_SUPPLIES[k].special !== 'filament' && !supplyAwaited(k));
      if (!keys.length) return [];
      const open = wkListRequest(def.key);
      if (open) {
        const added = keys.filter(k => !open.lines.some(l => l.key === k)).map(k => wkLine(def, k));
        if (added.length) { open.lines.push(...added); open.listRev = Date.now(); }
        return added.map(l => l.name);
      }
      const want = def.wants || (def.products && def.products[0]) || '';
      const qCount = typeof workshopState === 'function' ? (workshopState().queue || []).filter(q => q.status === 'queued' && q.machine === def.key).reduce((s, q) => s + (q.batchCount || 1), 0) : 0;
      if (!qCount && typeof keloRequestsCapped === 'function' && keloRequestsCapped()) return [];
      const qNote = qCount ? `; ${qCount} queued` : '';
      const req = {
        id: 'req-wk-' + def.key + '-' + Date.now().toString(36), category: 'joblist', wk: true, wkMachine: def.key,
        icon: def.emoji || '🏭', urgency: 'Workshop list', title: `Workshop list: ${def.name}`.slice(0, 80),
        question: `I want to learn the ${def.name}${want ? ` and make ${String(want).replace(/^an? /i, m => m.toLowerCase())}` : ''}. This is everything it needs before I can use it safely. Could you send what you can? (${context}${qNote})`.slice(0, 400),
        lines: keys.map(k => wkLine(def, k)), listRev: Date.now(), fulfilled: false, declined: false, userAnswer: ''
      };
      state.requestsToUser.unshift(req);
      showToast(`${req.icon} Kelo-1 sent you a Workshop list for the ${def.name}`);
      return req.lines.map(l => l.name);
    }

if (typeof requestSupplies === 'function') {
  const wkOrigRequestSupplies = requestSupplies;
  requestSupplies = function (def, missing, context = 'Workshop') {
      const fil = missing.filter(k => WORKSHOP_SUPPLIES[k] && WORKSHOP_SUPPLIES[k].special === 'filament');
      // (what was already coming before this call, so the speech can tell it apart from what was asked now)
      const before = new Set(missing.filter(k => supplyAwaited(k)));
      const filAsked = fil.length ? wkOrigRequestSupplies(def, fil, context) : [];
      const listed = wkSendList(def, missing, context);
      const asked = [...filAsked, ...listed];
      const w = workshopState();
      missing.forEach(k => { if (asked.length && WORKSHOP_SUPPLIES[k]) w.asked[k] = w.asked[k] || Date.now(); });
      const nm = k => (WORKSHOP_SUPPLIES[k] ? plainItem(WORKSHOP_SUPPLIES[k].ask).toLowerCase() : k);
      const coming = missing.filter(k => before.has(k));
      const notAsked = missing.filter(k => !before.has(k) && !supplyAwaited(k));
      const said = [];
      if (listed.length) said.push(listed.length > 1 ? 'I put them on one list for you.' : 'I put it on my Workshop list for you.');
      if (filAsked.length) said.push('I asked you for filament.');
      if (coming.length) said.push(`${coming.length === missing.length ? (missing.length === 1 ? 'It is' : 'They are') : coming.map(nm).join(', ') + (coming.length === 1 ? ' is' : ' are')} already on my list or on the way.`);
      if (notAsked.length) said.push(`I couldn't ask for ${notAsked.map(nm).join(', ')} yet: my letters to you are full.`);
      state.speechBubble = clipSaid(`For the ${def.name} I still need ${missing.map(nm).join(', ')}. ${said.join(' ')}`, 380);
      savePersistentBrainState();
      renderAllUI();
      return asked;
    };
}

// A listed supply counts as awaited, so he doesn't ask twice
if (typeof supplyAwaited === 'function') {
  const wkOrigAwaited = supplyAwaited;
  supplyAwaited = function (key) { return wkOrigAwaited(key) || wkSupplyListed(key); };
}

// List lines: here when he owns a matching thing
if (typeof rwLineGot === 'function') {
  const wkOrigLineGot = rwLineGot;
  rwLineGot = function (l) { return l && l.wk ? (supplyOwned(l.key) ? 1 : Math.min(l.qty, l.got || 0)) : wkOrigLineGot(l); };
}

// Sending lines: each becomes an ordinary parcel at the Post Office (picked up like any delivery)
if (typeof sendRoadworkList === 'function') {
  const wkOrigSendList = sendRoadworkList;
  sendRoadworkList = function (reqId, lineIds = null, visitor = 'curiousWanderer') {
      const req = state.requestsToUser.find(r => r.id === reqId);
      if (!req || !req.wk) return wkOrigSendList(reqId, lineIds, visitor);
      if (req.fulfilled) return null;
      const lines = (req.lines || []).filter(l => (l.sent || 0) < l.qty && rwLineGot(l) < l.qty && (!lineIds || lineIds.includes(l.id)));
      let last = null;
      lines.forEach(l => {
        const e = postMail({ kind: 'request', from: visitor, name: l.name, category: l.kind === 'c' ? 'material' : 'tool', emoji: req.icon, note: `For the ${req.title.replace(/^Workshop list: /, '')}` });
        if (e) { l.sent = l.qty; last = e; }
      });
      req.listRev = Date.now();
      if ((req.lines || []).every(l => (l.sent || 0) >= l.qty || rwLineGot(l) >= l.qty)) { req.fulfilled = true; req.userAnswer = 'Sent'; }
      if (last && typeof recordVisitorMemory === 'function') recordVisitorMemory(visitor, `Sent me ${lines.length} thing${lines.length === 1 ? '' : 's'} for my Workshop.`);
      savePersistentBrainState();
      if (typeof renderWorkshopBrain === 'function') renderWorkshopBrain();
      renderAllUI();
      return last;
    };
}

// Open machine lists stay in the Post tab while he waits on them
if (typeof agendaAwaitedRequestIds === 'function') {
  const wkOrigAwaitedIds = agendaAwaitedRequestIds;
  agendaAwaitedRequestIds = function () {
      const ids = wkOrigAwaitedIds() || [];
      return [...ids, ...(state.requestsToUser || []).filter(r => r.wk && !r.fulfilled && !r.declined).map(r => r.id)];
    };
}
