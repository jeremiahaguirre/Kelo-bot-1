// Kelo-bot-1 — js/desktopupdate.js
// The Windows app's updates in Settings (desktop only: window.keloDesktop.updates, desktop/preload.js):
// the app's version and which game build runs, a "Check for updates" button, and "Restart to update"
// once a game update (from the website) or an app update (from GitHub Releases) is downloaded. When
// one is ready a popup says so, with Restart now and Later (Settings keeps its Restart button). The app
// downloads everything itself, installed or portable. Only portable copies from before 1.1.5 can't: this
// same game runs in them, and their popup says what to do by hand that one time (state available-portable,
// which newer apps never send).
const desktopUpd = { info: null, pending: null, holdTimer: 0, back: null, offered: new Set() };
const DESKTOP_UPDATE_SEEN_KEY = 'kelo1_update_popup_seen';
// Why a check or download failed, in plain words (the app passes on the raw error)
function desktopUpdateWhy(error) {
      const e = String(error || '');
      if (/checksum|sha512|sha256/i.test(e)) return 'the file arrived damaged and was thrown away';
      if (/ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|ENOTFOUND/i.test(e)) return 'there is no internet connection';
      if (/ENOSPC|disk space/i.test(e)) return 'there is not enough free disk space';
      if (/net::|ECONN|ETIMEDOUT|aborted|connection|timeout/i.test(e)) return 'the connection was lost';
      return e || 'unknown error';
    }
function desktopUpdateFailed(info) {
      const c = (info && info.content) || {}, s = (info && info.shell) || {};
      return c.state === 'error' || c.state === 'offline' || s.state === 'error';
    }
// "C:\Games\Kelo.exe" -> "Kelo.exe"
function desktopUpdateFileName(file) { return String(file || '').split(/[\\/]/).pop(); }
function desktopUpdateText(info) {
      if (!info) return { line: '', status: '' };
      const c = info.content || {}, s = info.shell || {};
      const line = `Kelo-1 World ${info.appVersion}${c.build ? ` · game ${c.build.slice(0, 8)}${c.source === 'downloaded' ? ' (updated from the website)' : ''}` : ''}`;
      let status = '';
      const again = 'This version keeps running, and it tries again later.';
      if (s.state === 'ready') status = s.portable ? `App ${s.version || ''} is downloaded: restart to open it.${s.moved ? ` It is saved as ${s.file}.` : ''}`
        : `App ${s.version || ''} is downloaded: restart to install it.`;
      else if (s.state === 'available-portable') status = `App ${s.version || ''} is out. This portable copy is too old to fetch it: download Kelo-1-World-Portable-${s.version || ''}.exe by hand this one time, close this copy and open the new one. After that it updates itself.`;
      else if (c.state === 'ready') status = 'A game update is downloaded: restart to use it.';
      else if (c.state === 'downloading' || s.state === 'downloading') status = `Downloading an update… ${Math.round(100 * Math.max(c.progress || 0, s.progress || 0))}%`;
      else if (c.state === 'checking' || s.state === 'checking') status = 'Checking…';
      else if (c.state === 'offline') status = `Could not reach the website. ${again}`;
      else if (c.state === 'error') status = `The game update didn't download: ${desktopUpdateWhy(c.error)}. ${again}`;
      else if (s.state === 'error') status = `The app update didn't download: ${desktopUpdateWhy(s.error)}. ${again}`;
      else if (c.state === 'needs-app-update') status = `The latest game needs app ${c.needsApp} or newer, which isn't out yet. This version keeps running and looks for it again later.`;
      else if (c.state === 'up-to-date') status = 'Up to date.';
      return { line, status };
    }
function desktopUpdateRender(info) {
      desktopUpd.info = info;
      const t = desktopUpdateText(info), $ = id => document.getElementById(id);
      const s = (info && info.shell) || {}, c = (info && info.content) || {};
      if ($('desktopVersionLine')) $('desktopVersionLine').textContent = t.line;
      if ($('desktopUpdateStatus')) $('desktopUpdateStatus').textContent = t.status;
      const ready = Boolean(s.state === 'ready' || c.state === 'ready');
      if ($('btnRestartUpdate')) $('btnRestartUpdate').classList.toggle('hidden', !ready);
      if ($('btnCheckUpdates')) $('btnCheckUpdates').textContent = desktopUpdateFailed(info) ? 'Try again' : 'Check for updates';
      if ($('desktopUpdateManualLink')) $('desktopUpdateManualLink').classList.toggle('hidden', s.state !== 'available-portable');
      desktopUpdateOffer(info);
    }

// --- The update popup -------------------------------------------------------------------------------
// What the popup says for this status, or null. One popup per downloaded update (its key): the app's
// installer for a version, a game build, a new portable .exe, or (old portable copies) a published version.
function desktopUpdatePopupFor(info) {
      if (!info) return null;
      const s = info.shell || {}, c = info.content || {};
      const name = v => (v ? `Kelo-1 World ${v}` : 'A new version of Kelo-1 World');
      const later = 'Later keeps playing; Restart to update stays in Settings.';
      if (s.state === 'ready' && s.portable) return {
        // (once per start, not once ever: an old .exe that is opened again is still the old version)
        key: `portable-ready:${s.version || '?'}`, kind: 'app', action: 'restart', everyStart: true,
        title: 'Update ready', primary: 'Restart now',
        text: `${name(s.version)} is downloaded.`,
        note: `Restart now saves Kelo-1's progress, closes this copy and opens the new one. ${s.moved
          ? `This copy's folder couldn't take the new file, so it is saved as ${s.file}. Open it from there from now on.`
          : `The new file is ${desktopUpdateFileName(s.file)}, next to this one. Open that one from now on.`} ${later}`
      };
      if (s.state === 'ready') return {
        key: `app:${s.version || '?'}`, kind: 'app', action: 'restart',
        title: 'Update ready', primary: 'Restart now',
        text: `${name(s.version)} is downloaded.`,
        note: `Restart now saves Kelo-1's progress, installs it and opens the game again. ${later}`
      };
      if (c.state === 'ready' && c.available) return {
        key: `game:${c.available}`, kind: 'game', action: 'restart',
        title: 'Game update ready', primary: 'Restart now',
        text: 'A new version of the game is downloaded.',
        note: `Restart now saves Kelo-1's progress and opens the game again on the new version. ${later}`
      };
      if (s.state === 'available-portable') return {
        key: `portable:${s.version || '?'}`, kind: 'portable', action: 'close', link: true,
        title: 'New version: one time by hand', primary: 'OK',
        text: `${name(s.version)} is out. This portable copy is too old to fetch it.`,
        note: `Do this once: download Kelo-1-World-Portable-${s.version || ''}.exe from the address below, close this copy and open the new file. Kelo-1's memory and your settings carry over. From then on the app downloads its updates itself. These steps stay in Settings.`
      };
      return null;
    }
function desktopUpdateShown(p) { return p.everyStart ? desktopUpd.offered.has(p.key) : desktopUpdatePopupSeen(p.key); }
// Shown once: the keys already shown are kept on this computer (newest 20)
function desktopUpdatePopupSeen(key) {
      try { const seen = JSON.parse(localStorage.getItem(DESKTOP_UPDATE_SEEN_KEY) || '[]'); return Array.isArray(seen) && seen.includes(key); } catch (e) { return false; }
    }
function desktopUpdatePopupMarkSeen(key) {
      try {
        let seen = [];
        try { seen = JSON.parse(localStorage.getItem(DESKTOP_UPDATE_SEEN_KEY) || '[]'); } catch (e) {} // a broken value starts the list again
        if (!Array.isArray(seen)) seen = [];
        if (!seen.includes(key)) seen.push(key);
        localStorage.setItem(DESKTOP_UPDATE_SEEN_KEY, JSON.stringify(seen.slice(-20)));
      } catch (e) {}
    }
// Someone is typing (chat, a name, a search): a popup now would take the keys meant for the text box
function desktopUpdateTyping() {
      const el = typeof document !== 'undefined' && document.activeElement;
      if (!el || el === document.body) return false;
      if (el.isContentEditable) return true;
      const tag = (el.tagName || '').toLowerCase();
      if (tag === 'textarea') return !el.disabled && !el.readOnly;
      if (tag !== 'input' || el.disabled || el.readOnly) return false;
      return ['', 'text', 'search', 'email', 'url', 'tel', 'password', 'number'].includes((el.getAttribute('type') || '').toLowerCase());
    }
// A safe moment for it: not while Kelo is away on the LA trip (the ride, the tunnel and his time in LA:
// laIsAway, js/latrip.js), and not while someone is typing. Saves need no wait: a save runs in one go, so
// the popup never lands in the middle of one, and "Restart now" has the app save the page first
// (desktop/main.js flushPage -> onFlush: savePersistentBrainStateNow + flushMemoryArchive) on both paths.
function desktopUpdateSafeNow() {
      if (typeof laIsAway === 'function' && laIsAway()) return false;
      if (desktopUpdateTyping()) return false;
      return true;
    }
// A new ready update: show its popup now if it is a safe moment, else hold it and look again every second
function desktopUpdateOffer(info) {
      const p = desktopUpdatePopupFor(info);
      if (!p || desktopUpdateShown(p)) return;
      if (desktopUpd.pending && desktopUpd.pending.key === p.key) return;
      desktopUpd.pending = p;
      if (desktopUpdateTryShow()) return;
      if (!desktopUpd.holdTimer) desktopUpd.holdTimer = typeof perfEvery === 'function' ? perfEvery(1000, desktopUpdateTryShow) : setInterval(desktopUpdateTryShow, 1000);
    }
function desktopUpdateTryShow() {
      const p = desktopUpd.pending;
      if (!p) return true;
      if (desktopUpdateShown(p) || !desktopUpdateSafeNow()) return false;
      if (desktopUpd.holdTimer) { clearInterval(desktopUpd.holdTimer); desktopUpd.holdTimer = 0; }
      desktopUpd.pending = null;
      desktopUpd.offered.add(p.key);
      if (!p.everyStart) desktopUpdatePopupMarkSeen(p.key);
      desktopUpdateOpenPopup(p);
      return true;
    }
function desktopUpdateOpenPopup(p) {
      const $ = id => document.getElementById(id), m = $('desktopUpdateModal');
      if (!m) return;
      $('desktopUpdateModalTitle').textContent = p.title;
      $('desktopUpdateModalText').textContent = p.text;
      $('desktopUpdateModalNote').textContent = p.note;
      if ($('desktopUpdateModalLink')) $('desktopUpdateModalLink').classList.toggle('hidden', !p.link);
      const primary = $('btnDesktopUpdatePrimary');
      primary.textContent = p.primary; primary.disabled = false;
      primary.dataset.action = p.action;
      if (m.classList.contains('hidden')) desktopUpd.back = document.activeElement;
      m.classList.remove('hidden'); m.classList.add('flex');
      // Focus on Later: an Enter meant for something else never restarts the game
      const later = $('btnDesktopUpdateLater');
      (later || primary).focus({ preventScroll: true });
    }
function desktopUpdateClosePopup() {
      const m = document.getElementById('desktopUpdateModal');
      if (!m || m.classList.contains('hidden')) return;
      m.classList.add('hidden'); m.classList.remove('flex');
      const back = desktopUpd.back; desktopUpd.back = null;
      if (back && back.isConnected && typeof back.focus === 'function' && back.offsetParent !== null) back.focus({ preventScroll: true });
    }
// The popup's buttons, Escape (Later), the backdrop (Later) and Tab kept inside it
function desktopUpdateWirePopup(U) {
      const $ = id => document.getElementById(id), m = $('desktopUpdateModal');
      if (!m) return;
      const primary = $('btnDesktopUpdatePrimary'), note = $('desktopUpdateModalNote');
      [$('btnDesktopUpdateLater'), $('btnDesktopUpdateClose')].forEach(b => b && b.addEventListener('click', desktopUpdateClosePopup));
      m.addEventListener('click', e => { if (e.target === m) desktopUpdateClosePopup(); });
      m.addEventListener('keydown', e => {
        // (Escape closes only this popup, not Settings or a panel behind it)
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); desktopUpdateClosePopup(); return; }
        if (e.key !== 'Tab') return;
        const items = [...m.querySelectorAll('button:not([disabled]), a[href]:not(.hidden)')];
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
      primary.addEventListener('click', () => {
        if (primary.dataset.action === 'close') { desktopUpdateClosePopup(); return; }
        primary.disabled = true;
        primary.textContent = 'Restarting…';
        Promise.resolve(U.restart())
          .then(ok => { if (!ok) throw new Error('not restarted'); })
          .catch(() => {
            primary.disabled = false;
            primary.textContent = 'Restart now';
            note.textContent = "It couldn't restart just now. Try again, or use Restart to update in Settings.";
          });
      });
    }
// The app trusts a downloaded game build once its game loop runs (desktop/main.js falls back otherwise);
// before a restart it asks the page to save, as closing the window would
function desktopUpdateBootWatch(U) {
      if (typeof U.booted !== 'function') return;
      const t = setInterval(() => {
        try {
          if (typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 2 && typeof keloGroup !== 'undefined' && keloGroup) { clearInterval(t); U.booted(); }
        } catch (e) {}
      }, 1000);
      if (typeof U.onFlush === 'function') U.onFlush(() => {
        if (typeof savePersistentBrainStateNow === 'function') savePersistentBrainStateNow();
        if (typeof flushMemoryArchive === 'function') flushMemoryArchive();
      });
    }
window.addEventListener('DOMContentLoaded', () => {
      const U = window.keloDesktop && window.keloDesktop.updates;
      if (!U) return;
      desktopUpdateBootWatch(U);
      desktopUpdateWirePopup(U);
      const $ = id => document.getElementById(id);
      if ($('desktopUpdateSection')) $('desktopUpdateSection').classList.remove('hidden');
      U.onStatus(desktopUpdateRender);
      U.info().then(desktopUpdateRender).catch(() => {});
      const checkBtn = $('btnCheckUpdates');
      if (checkBtn) checkBtn.addEventListener('click', () => {
        checkBtn.disabled = true;
        if ($('desktopUpdateStatus')) $('desktopUpdateStatus').textContent = 'Checking…';
        Promise.resolve(U.check())
          .then(desktopUpdateRender)
          .catch(() => { if ($('desktopUpdateStatus')) $('desktopUpdateStatus').textContent = 'Could not check for updates; this version keeps running.'; })
          .finally(() => { checkBtn.disabled = false; });
      });
      const restartBtn = $('btnRestartUpdate');
      if (restartBtn) restartBtn.addEventListener('click', () => {
        restartBtn.disabled = true;
        if ($('desktopUpdateStatus')) $('desktopUpdateStatus').textContent = 'Restarting…';
        Promise.resolve(U.restart())
          .then(ok => {
            if (!ok) {
              restartBtn.disabled = false;
              desktopUpdateRender(desktopUpd.info);
            }
          })
          .catch(() => {
            restartBtn.disabled = false;
            desktopUpdateRender(desktopUpd.info);
          });
      });
    });
