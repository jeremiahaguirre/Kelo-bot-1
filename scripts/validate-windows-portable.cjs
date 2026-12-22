// Windows-only end-to-end test of the portable app fetching its own updates (desktop/portable-updater.js).
// It drives real packaged portable .exe files against feeds on 127.0.0.1. It never publishes anything.
// Run by .github/workflows/validate-windows-updates.yml, which builds the two versions first:
//   KELO_PORTABLE_OLD / KELO_PORTABLE_NEW  the same code packaged as two versions
//   KELO_PORTABLE_114                      the published 1.1.4 portable .exe
//   KELO_FEED_DIR                          the new .exe with its latest-portable.json
//   KELO_BUILT_SITE                        the _site both were built from
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');

const { KELO_PORTABLE_OLD: OLD, KELO_PORTABLE_NEW: NEW, KELO_PORTABLE_114: V114, KELO_FEED_DIR: FEED, KELO_BUILT_SITE: SITE } = process.env;
const OUT = process.env.KELO_VALIDATION_OUT || path.join(process.cwd(), 'validation-results');
const USER_DATA = path.join(process.env.APPDATA || '', 'Kelo-1 World');
const TEMP = os.tmpdir();
const PORT = 9333;
const NAME = 'Kelo-1-World-Portable.exe';
const versionOf = file => path.basename(path.dirname(file));   // (…/9.0.1/Kelo-1-World-Portable.exe)
const APP_DIR = path.join(USER_DATA, 'app');
const SAVED = path.join(APP_DIR, `Kelo-1-World-Portable-${NEW ? versionOf(NEW) : ''}.exe`);
const same = (a, b) => fs.statSync(a).size === fs.statSync(b).size && fs.readFileSync(a).equals(fs.readFileSync(b));
const inAppDir = () => (fs.existsSync(APP_DIR) ? fs.readdirSync(APP_DIR) : []);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [], closes = [];

function assert(ok, message) { if (!ok) throw new Error(message); }
function record(name, details = {}) {
  const entry = { name, at: new Date().toISOString(), ...details };
  results.push(entry);
  console.log(JSON.stringify(entry));
}
function ps(command, env = {}) {
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { encoding: 'utf8', windowsHide: true, env: { ...process.env, ...env } });
  if ((r.stderr || '').trim()) console.log(`powershell: ${r.stderr.trim().slice(0, 600)}`);
  return (r.stdout || '').trim();
}
const q = s => `'${String(s).replace(/'/g, "''")}'`;
// Paths of the running programs with this process name
const running = name => ps(`Get-Process -Name ${q(name)} -ErrorAction SilentlyContinue | ForEach-Object { $_.Path }`).split(/\r?\n/).filter(Boolean);
const appFolders = () => [...new Set(running('Kelo-1 World').map(p => path.dirname(p)))];
const stubs = () => ps("Get-Process | Where-Object { $_.Path -like '*Kelo-1-World-Portable*' -or $_.Path -like '*\\My Kelo.exe' } | ForEach-Object { $_.Path }").split(/\r?\n/).filter(Boolean);
const browsers = () => ['msedge', 'chrome', 'firefox', 'iexplore'].flatMap(running).length;
// Every unpacked copy in the temp folder
function unpacked() {
  return fs.readdirSync(TEMP).flatMap(n => [path.join(TEMP, n), path.join(TEMP, n, 'app')]).filter(d => fs.existsSync(path.join(d, 'Kelo-1 World.exe')));
}
async function poll(read, ok, ms, label) {
  const until = Date.now() + ms;
  let last;
  while (Date.now() < until) {
    try { last = await read(); if (ok(last)) return last; } catch (e) { last = String(e); }
    await sleep(500);
  }
  throw new Error(`timed out waiting for ${label}; last: ${JSON.stringify(last)}`);
}
const gone = (label) => poll(() => [...stubs(), ...running('Kelo-1 World')], l => !l.length, 90000, label);
function killAll() {
  ps("Get-Process | Where-Object { $_.Path -like '*Kelo-1-World-Portable*' -or $_.Path -like '*\\My Kelo.exe' -or $_.Name -eq 'Kelo-1 World' } | Stop-Process -Force");
}
// Asks its window to close, as the X button does; says which process ended when, and what stayed in the temp folder
async function closeApp() {
  const log = ps(`$t=Get-Date; Get-Process -Name 'Kelo-1 World' -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { [void]$_.CloseMainWindow() }
    $was=''; while (((Get-Date)-$t).TotalSeconds -lt 40) {
      $now=(Get-Process | Where-Object { $_.Name -eq 'Kelo-1 World' -or $_.Name -like 'Kelo-1-World-Portable*' -or $_.Name -eq 'My Kelo' } | ForEach-Object { if ($_.Name -eq 'Kelo-1 World') { "app$($_.Id)" } else { 'stub' } }) -join ' '
      if ($now -ne $was) { "$([int]((Get-Date)-$t).TotalMilliseconds) ms: $now"; $was=$now }
      if (-not $now) { break }
      Start-Sleep -Milliseconds 50 }`).split(/\r?\n/);
  await gone('the app to close');
  let closed = null;
  try { closed = JSON.parse(fs.readFileSync(path.join(USER_DATA, 'portable-closed.json'), 'utf8')); } catch (e) {}
  closes.push({ helpers: closed, log });
  const left = unpacked().map(d => ({ dir: d, files: fs.readdirSync(d, { recursive: true }).slice(0, 15) }));
  if (left.length) record('closed, but files stayed', { left });
  return log;
}
function desktopShot(name) {
  ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; $g=[System.Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0,0,0,0,$i.Size); $i.Save(${q(path.join(OUT, name))})`);
}

function serve(root, over = {}) {
  const requests = [];
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname).slice(1);
    requests.push(rel);
    if (typeof over[rel] === 'function') { over[rel](res); return; }
    let body = over[rel];
    try { if (body === undefined) body = fs.readFileSync(path.join(root, rel)); } catch (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Length': Buffer.byteLength(body) });
    res.end(body);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ requests, base: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } })));
}

// The page over the DevTools protocol: the portable .exe passes its arguments on to the app
function makeShortcut(lnk, target) {
  ps(`$s=(New-Object -ComObject WScript.Shell).CreateShortcut(${q(lnk)}); $s.TargetPath=${q(target)}; $s.Arguments='--remote-debugging-port=${PORT}'; $s.Save()`);
  const to = ps(`(New-Object -ComObject WScript.Shell).CreateShortcut(${q(lnk)}).TargetPath`);
  assert(fs.existsSync(lnk) && fs.existsSync(to), `the shortcut leads to: ${to}`);
}
async function openApp(exe, env) {
  const from = Date.now();
  // (a shortcut holds the argument itself, and Windows opens it as a double click does)
  if (/\.lnk$/.test(exe)) {
    const said = ps(`try { Start-Process -FilePath ${q(exe)} -ErrorAction Stop; 'started' } catch { "$_" }`, env);
    assert(said === 'started', `the shortcut did not open: ${said}`);
  } else spawn(exe, [`--remote-debugging-port=${PORT}`], { detached: true, stdio: 'ignore', cwd: path.dirname(exe), env: { ...process.env, ...env } }).unref();
  const page = await poll(async () => (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === 'page' && /index\.html/.test(t.url)), Boolean, 180000, `${path.basename(exe)} to open`);
  const openMs = Date.now() - from;
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error('no DevTools connection')); });
  let id = 0;
  const waiting = new Map();
  const fail = () => { for (const w of waiting.values()) w.reject(new Error('the page closed')); waiting.clear(); };
  ws.onmessage = m => { const d = JSON.parse(m.data), w = waiting.get(d.id); if (w) { waiting.delete(d.id); if (d.error) w.reject(new Error(d.error.message)); else w.resolve(d.result); } };
  ws.onclose = fail;
  const send = (method, params = {}) => new Promise((resolve, reject) => { waiting.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async code => {
    const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
    return r.result.value;
  };
  await poll(() => run("typeof renderer !== 'undefined' && !!renderer && renderer.info.render.frame > 2 && typeof keloGroup !== 'undefined' && !!keloGroup"), Boolean, 240000, 'the game to run');
  return {
    run, openMs,
    shot: async name => fs.writeFileSync(path.join(OUT, name), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64')),
    info: () => run('window.keloDesktop.updates.info()'),
    check: () => run('window.keloDesktop.updates.check()'),
    popup: () => run("(() => { const m = document.getElementById('desktopUpdateModal'); return m.classList.contains('hidden') ? null : { title: document.getElementById('desktopUpdateModalTitle').textContent, text: document.getElementById('desktopUpdateModalText').textContent, note: document.getElementById('desktopUpdateModalNote').textContent, primary: document.getElementById('btnDesktopUpdatePrimary').textContent, link: !document.getElementById('desktopUpdateModalLink').classList.contains('hidden') }; })()"),
    restartNow: () => run("document.getElementById('btnDesktopUpdatePrimary').click()")
  };
}

function folderWith(exe, name, as = path.basename(exe)) {
  const dir = path.join(TEMP, 'kelo-portable-test', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, as);
  fs.copyFileSync(exe, file);
  return { dir, file };
}
const markerFile = path.join(USER_DATA, 'kelo-memory', 'kelo1_validation_marker.json');

async function part(name, body) {
  try { await body(); } catch (e) {
    failures++;
    record('failed', { part: name, error: e.stack || String(e), running: [...stubs(), ...running('Kelo-1 World')], unpacked: unpacked() });
    try { desktopShot(`portable-failed-${failures}.png`); } catch (err) {}
  }
  killAll();
  await sleep(3000);
  for (const dir of unpacked()) fs.rmSync(dir, { recursive: true, force: true });   // the next part starts clean
}
let failures = 0;

(async () => {
  for (const [k, v] of Object.entries({ OLD, NEW, V114, FEED, SITE })) assert(v && fs.existsSync(v), `${k} is missing: ${v}`);
  fs.mkdirSync(OUT, { recursive: true });
  const site = await serve(SITE);
  const env = (feed, content = site) => ({ KELO_SHELL_UPDATE_TEST: '1', KELO_SHELL_UPDATE_BASE: feed.base, KELO_CONTENT_TEST: '1', KELO_CONTENT_BASE: content.base });
  const good = await serve(FEED);

  // 1. A wrong hash and a cut connection: thrown away, the running version stays
  await part('bad download', async () => {
    const bad = fs.readFileSync(NEW); bad[bad.length >> 1] ^= 1;
    const { dir, file } = folderWith(OLD, 'bad');
    let answer = res => { res.writeHead(200, { 'Content-Length': bad.length }); res.end(bad); };
    const feed = await serve(FEED, { [NAME]: res => answer(res) });
    const page = await openApp(file, env(feed));
    await page.run("window.keloDesktop.memory.setItem('kelo1_validation_marker', 'written by the old version')");
    record('first start', { openMs: page.openMs, unpackedTo: appFolders() });
    let r = await page.check();
    assert(r.shell.state === 'error' && /checksum/.test(r.shell.error), `wrong hash: ${JSON.stringify(r.shell)}`);
    assert(fs.readdirSync(dir).join() === NAME && same(file, OLD) && !inAppDir().length, `left behind: ${fs.readdirSync(dir)} ${inAppDir()}`);
    answer = res => { res.writeHead(200, { 'Content-Length': bad.length }); res.write(bad.subarray(0, 20e6), () => setTimeout(() => res.socket.destroy(), 300)); };
    r = await page.check();
    assert(r.shell.state === 'error', `cut connection: ${JSON.stringify(r.shell)}`);
    assert(fs.readdirSync(dir).join() === NAME && same(file, OLD) && !inAppDir().length, `left behind: ${fs.readdirSync(dir)} ${inAppDir()}`);
    record('wrong hash and cut connection thrown away', { cut: r.shell.error });
    await closeApp();
    assert(!unpacked().length, `a normal close left ${unpacked()}`);
    record('a normal close removes the unpacked folder');
    feed.close();
  });

  // 2. The good download, Restart now, the hand-over and the clean-up
  await part('update', async () => {
    const { dir, file } = folderWith(OLD, 'good', 'My Kelo.exe');       // a renamed copy, opened by a shortcut
    const lnk = path.join(TEMP, 'kelo-portable-test', 'Kelo.lnk');
    makeShortcut(lnk, file);
    const before = browsers();
    const page = await openApp(lnk, env(good));
    const [oldFolder] = appFolders();
    const from = Date.now();
    const r = await page.check();
    assert(r.shell.state === 'ready' && !r.shell.moved, `download: ${JSON.stringify(r.shell)}`);
    assert(r.shell.file === SAVED && same(SAVED, NEW), 'the downloaded .exe differs from the published one');
    assert(same(file, OLD), 'the player\'s own .exe changed before the restart');
    const popup = await poll(page.popup, Boolean, 60000, 'the popup');
    assert(popup.primary === 'Restart now' && !popup.link && /same name, same shortcuts/.test(popup.note), JSON.stringify(popup));
    await page.shot('portable-1-ready.png');
    record('downloaded inside the app', { ms: Date.now() - from, popup });
    const restarted = Date.now();
    await page.restartNow();
    await poll(() => { assert(fs.existsSync(file), 'there is no .exe at the old path'); return fs.statSync(file).size === fs.statSync(NEW).size && same(file, NEW); }, Boolean, 300000, 'the new version to run and take the old one\'s place');
    const [newFolder] = appFolders();
    assert(newFolder && newFolder !== oldFolder, `runs from ${newFolder}, before ${oldFolder}`);
    assert(!fs.existsSync(oldFolder), `the old unpacked folder is still there: ${oldFolder}`);
    assert(browsers() === before, 'a web browser was started');
    assert(stubs().every(p => p.toLowerCase() === SAVED.toLowerCase()), `still running: ${stubs()}`);
    assert(fs.readdirSync(dir).join() === 'My Kelo.exe', `beside it: ${fs.readdirSync(dir)}`);
    desktopShot('portable-2-new-version.png');
    record('handed over; the new version took the old one\'s place and name', { ms: Date.now() - restarted, files: fs.readdirSync(dir), oldFolder, newFolder });
    await closeApp();
    const next = await openApp(lnk, env(good));
    const info = await next.info();
    assert(info.appVersion === versionOf(NEW), `version ${info.appVersion}`);
    assert(await next.run("window.keloDesktop.memory.getItem('kelo1_validation_marker')") === 'written by the old version', 'the save did not carry over');
    assert((await next.check()).shell.state === 'up-to-date', 'the new version still wants an update');
    assert(stubs().every(p => p.toLowerCase().endsWith('my kelo.exe')), `runs from ${stubs()}`);
    await poll(inAppDir, l => !l.length, 60000, 'the spare copy to go');
    record('the same shortcut opens the new version, save kept, up to date', { appVersion: info.appVersion });
    await closeApp();
  });

  // 3. A folder it may not write to: the app's own folder, and it says where
  await part('locked folder', async () => {
    const { dir, file } = folderWith(OLD, 'locked');
    const user = ps('whoami');
    ps(`icacls ${q(dir)} /deny ${q(`${user}:(WD,AD,DC)`)}`);
    let locked = false;
    try { fs.writeFileSync(path.join(dir, 'x'), 'x'); } catch (e) { locked = true; }
    assert(locked, 'the test folder is not locked');
    const page = await openApp(file, env(good));
    const r = await page.check();
    const want = SAVED;
    assert(r.shell.state === 'ready' && r.shell.moved && r.shell.file === want, `locked folder: ${JSON.stringify(r.shell)}`);
    const popup = await poll(page.popup, Boolean, 60000, 'the popup');
    assert(popup.note.includes(want), JSON.stringify(popup));
    await page.shot('portable-3-locked-folder.png');
    await page.restartNow();
    await poll(stubs, l => l.length > 0 && l.every(p => p.toLowerCase() === want.toLowerCase()), 180000, 'the new version to start from the app\'s own folder');
    await poll(() => fs.existsSync(path.join(USER_DATA, 'portable-closed.json')), there => !there, 240000, 'the new version\'s game to run');
    await sleep(5000);
    assert(same(file, OLD), 'the .exe in the locked folder changed');
    record('locked folder: saved to and started from the app\'s own folder', { want });
    await closeApp();
    let again = await openApp(file, env(good));
    assert((await again.info()).appVersion === versionOf(OLD), 'the old .exe does not start any more');
    await closeApp();
    ps(`icacls ${q(dir)} /remove:d ${q(user)}`);
    again = await openApp(want, env(good));       // the folder is open now: the swap is made up for
    await poll(() => fs.statSync(file).size === fs.statSync(NEW).size && same(file, NEW), Boolean, 120000, 'the late swap');
    record('locked folder: the old .exe still starts, and is replaced once the folder is open');
    await closeApp();
    fs.rmSync(path.join(USER_DATA, 'app'), { recursive: true, force: true });
  });

  // 4. A game update restarts the same .exe: the closing copy must not delete the files of the new one
  await part('game update', async () => {
    const { file } = folderWith(NEW, 'game');
    const manifest = JSON.parse(fs.readFileSync(path.join(SITE, 'content-manifest.json'), 'utf8'));
    const html = Buffer.concat([fs.readFileSync(path.join(SITE, 'index.html')), Buffer.from('\n<!-- validation -->\n')]);
    manifest.files['index.html'] = { sha256: crypto.createHash('sha256').update(html).digest('hex'), size: html.length };
    manifest.build = crypto.createHash('sha256').update(JSON.stringify(manifest.files)).digest('hex').slice(0, 16);
    manifest.builtAt = new Date(Date.now() + 600000).toISOString();
    const content = await serve(SITE, { 'content-manifest.json': JSON.stringify(manifest), 'index.html': html });
    const page = await openApp(file, env(good, content));
    const [first] = appFolders();
    const count = dir => fs.readdirSync(dir, { recursive: true }).length;
    const files = count(first);
    const r = await page.check();
    assert(r.content.state === 'ready', `game update: ${JSON.stringify(r.content)}`);
    const at = Date.now();
    await page.run('void window.keloDesktop.updates.restart()');
    const [second] = await poll(appFolders, l => l.length === 1 && l[0] !== first, 180000, 'the restart');
    // his memory is written again: the game runs
    const memory = path.join(USER_DATA, 'kelo-memory');
    await poll(() => fs.readdirSync(memory).some(n => fs.statSync(path.join(memory, n)).mtimeMs > at + 15000), Boolean, 300000, 'the restarted game to save');
    assert(!fs.existsSync(first), `the first unpacked folder is still there: ${first}`);
    assert(count(second) === files, `${count(second)} of ${files} files after the restart`);
    desktopShot('portable-4-game-update.png');
    await closeApp();
    const next = await openApp(file, env(good, content));
    const info = await next.info();
    assert(info.content.source === 'downloaded' && info.content.build === manifest.build, `game: ${JSON.stringify(info.content)}`);
    record('game update restarts the same .exe', { first, second, files });
    await closeApp();
    content.close();
    fs.rmSync(path.join(USER_DATA, 'content'), { recursive: true, force: true });
  });

  // 4b. What a crash leaves in the temp folder goes at the next start; a folder in use stays whole
  await part('crash leftovers', async () => {
    const { file } = folderWith(NEW, 'crash');
    await openApp(file, env(good));
    const [left] = appFolders();
    killAll();                                   // the .exe and the app at once: nobody cleans up
    await gone('the killed app');
    assert(fs.existsSync(path.join(left, 'Kelo-1 World.exe')), 'the crash left nothing to test with');
    const used = path.join(TEMP, 'nsinuse1.tmp', 'app');
    fs.cpSync(left, used, { recursive: true });
    const count = fs.readdirSync(used, { recursive: true }).length;
    const user = spawn(path.join(used, 'Kelo-1 World.exe'), ['-e', 'setTimeout(() => {}, 600000)'], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: 'ignore' });
    await sleep(3000);
    const old = new Date(Date.now() - 3 * 3600e3);
    fs.utimesSync(left, old, old);
    fs.utimesSync(used, old, old);
    await openApp(file, env(good));
    await poll(() => fs.existsSync(left), there => !there, 60000, 'the crashed copy\'s folder to be removed');
    await sleep(5000);
    assert(user.exitCode === null && fs.readdirSync(used, { recursive: true }).length === count, 'a folder in use was touched');
    user.kill();
    record('crash leftovers removed, a folder in use kept', { left, used, count });
    await closeApp();
    await sleep(1000);
    fs.rmSync(path.dirname(used), { recursive: true, force: true });
    assert(!unpacked().length, `left in temp: ${unpacked()}`);
  });

  // 5. The published 1.1.4 portable app with this game: says what to do by hand, opens nothing
  await part('1.1.4', async () => {
    fs.rmSync(path.join(USER_DATA, 'content'), { recursive: true, force: true });
    const { file } = folderWith(V114, 'v114');
    const list = JSON.parse(fs.readFileSync(path.join(FEED, 'latest-portable.json'), 'utf8'));
    const yml = `version: ${list.version}\nfiles:\n  - url: setup.exe\n    sha512: AAAA\n    size: 1\npath: setup.exe\nsha512: AAAA\nreleaseDate: '2026-12-22T00:00:00.000Z'\n`;
    const feed = await serve(FEED, { 'latest.yml': yml });
    let page = await openApp(file, env(feed));
    let r = await page.check();
    assert(r.appVersion === '1.1.4' && r.content.state === 'ready', `1.1.4 game update: ${JSON.stringify(r)}`);
    await closeApp();
    const before = browsers();
    page = await openApp(file, env(feed));
    r = await page.check();
    assert(r.content.source === 'downloaded', `1.1.4 does not run this game: ${JSON.stringify(r.content)}`);
    assert(r.shell.state === 'available-portable', `1.1.4: ${JSON.stringify(r.shell)}`);
    const popup = await poll(page.popup, p => p && p.link, 60000, 'the popup in 1.1.4');
    assert(popup.note.includes(NAME), JSON.stringify(popup));
    await page.shot('portable-5-old-1.1.4.png');
    await page.restartNow();                     // (here the button is OK and only closes the popup)
    await sleep(3000);
    assert(await page.popup() === null && browsers() === before, 'OK did more than close the popup');
    record('1.1.4 with this game', { popup });
    await closeApp();
    feed.close();
  });
  assert(fs.readFileSync(markerFile, 'utf8') === 'written by the old version', 'the save changed');
  record('every close', { closes });
  assert(!failures, `${failures} parts failed`);
  record('all-checks-passed', { count: results.length });
})().catch(e => {
  record('failed', { error: e.stack || String(e), running: [...stubs(), ...running('Kelo-1 World')], unpacked: unpacked() });
  try { desktopShot('portable-failed.png'); } catch (err) {}
  process.exitCode = 1;
}).finally(() => {
  killAll();
  fs.writeFileSync(path.join(OUT, 'portable-results.json'), JSON.stringify(results, null, 2));
  process.exit();
});
