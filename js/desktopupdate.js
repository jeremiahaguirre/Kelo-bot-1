// Kelo-bot-1 — js/desktopupdate.js
// The Windows app's updates in Settings (desktop only: window.keloDesktop.updates, desktop/preload.js):
// the app's version and which game build runs, a "Check for updates" button, and "Restart to update"
// once a game update (from the website) or an app update (from GitHub Releases) is downloaded. A
// toast says so when one is ready. The portable app gets the download page instead.
const desktopUpd = { info: null, toasted: '' };
function desktopUpdateText(info) {
      if (!info) return { line: '', status: '' };
      const c = info.content || {}, s = info.shell || {};
      const line = `Kelo-1 World ${info.appVersion}${c.build ? ` · game ${c.build.slice(0, 8)}${c.source === 'downloaded' ? ' (updated from the website)' : ''}` : ''}`;
      let status = '';
      if (s.state === 'ready') status = `App ${s.version || ''} is downloaded: restart to install it.`;
      else if (s.state === 'available-portable') status = `App ${s.version || ''} is out. This portable copy can't update itself: get it from the download page.`;
      else if (c.state === 'ready') status = 'A game update is downloaded: restart to use it.';
      else if (c.state === 'needs-app-update') status = `The latest game needs app ${c.needsApp} or newer; the app update comes from the download page or arrives here when it is published.`;
      else if (c.state === 'downloading' || s.state === 'downloading') status = `Downloading an update… ${Math.round(100 * Math.max(c.progress || 0, s.progress || 0))}%`;
      else if (c.state === 'checking' || s.state === 'checking') status = 'Checking…';
      else if (c.state === 'offline') status = 'Could not reach the website; this version keeps running.';
      else if (c.state === 'error') status = `The update didn't download (${c.error}); this version keeps running.`;
      else if (s.state === 'error') status = `App update check failed (${s.error || 'unknown error'}); this version keeps running.`;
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
      if ($('btnOpenReleases')) $('btnOpenReleases').classList.toggle('hidden', !(s.state === 'available-portable' || c.state === 'needs-app-update'));
      const key = ready ? `${s.state || ''}:${s.version || ''}:${c.available || ''}` : '';
      if (ready && key !== desktopUpd.toasted && typeof showToast === 'function') {
        desktopUpd.toasted = key;
        showToast('An update for Kelo-1 is ready: restart from Settings to use it.');
      }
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
      if ($('btnOpenReleases')) $('btnOpenReleases').addEventListener('click', () => U.openReleasesPage());
    });
