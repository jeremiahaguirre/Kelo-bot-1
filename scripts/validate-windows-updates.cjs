// Windows-only end-to-end validation for the Electron updater.
// This test installs the historical 1.0.0 installer, upgrades it in place to 1.1.0,
// exercises electron-updater through a loopback generic feed, then validates content fallback.
// It never publishes a release or changes a Git tag.

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { _electron: electron } = require('playwright');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const results = [];
let runningApp = null;
let feedServer = null;
let contentServer = null;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function record(name, details) {
  const entry = { name, at: new Date().toISOString(), ...details };
  results.push(entry);
  process.stdout.write(JSON.stringify(entry) + '\n');
}
function psQuote(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}
function run(command, args, options = {}) {
  const r = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, ...options });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(command + ' failed (' + r.status + '): ' + (r.stderr || r.stdout || 'no output'));
  return (r.stdout || '').trim();
}
function exeProductVersion(exe) {
  const cmd = '(Get-Item -LiteralPath ' + psQuote(exe) + ').VersionInfo.ProductVersion';
  return run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd]);
}
function installNsis(installer, destination) {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  run(installer, ['/S', '/D=' + destination], { timeout: 240000 });
  // NSIS may offer to launch the application when setup finishes; the test launches it under Playwright.
  stopProductProcesses();
  const exe = path.join(destination, 'Kelo-1 World.exe');
  assert(fs.existsSync(exe), 'NSIS completed but the installed app executable is missing: ' + exe);
  return exe;
}
function makeEnv(extra) {
  return {
    ...process.env,
    APPDATA: process.env.KELO_TEST_APPDATA,
    LOCALAPPDATA: process.env.KELO_TEST_LOCALAPPDATA,
    ...extra
  };
}
async function launchPackaged(exe, extraEnv = {}) {
  const app = await electron.launch({
    executablePath: exe,
    args: [],
    env: makeEnv(extraEnv),
    timeout: 180000
  });
  runningApp = app;
  const win = await app.firstWindow({ timeout: 180000 });
  win.setDefaultTimeout(180000);
  await win.waitForFunction(
    () => !!window.keloDesktop && !!window.keloDesktop.memory,
    null,
    { timeout: 180000 }
  );
  return { app, win };
}
async function closeApp(app) {
  if (!app) return;
  try { await app.close(); } catch (e) {}
  if (runningApp === app) runningApp = null;
}
async function poll(read, accept, timeoutMs, label) {
  const until = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < until) {
    last = await read();
    if (accept(last)) return last;
    await sleep(1000);
  }
  throw new Error('Timed out waiting for ' + label + '; last value: ' + JSON.stringify(last));
}
function stopProductProcesses() {
  const cmd = "Get-Process -Name 'Kelo-1 World' -ErrorAction SilentlyContinue | Stop-Process -Force";
  try { spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { stdio: 'ignore', windowsHide: true }); } catch (e) {}
}
function startStaticServer(root, options = {}) {
  const requests = [];
  const absoluteRoot = path.resolve(root);
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname).replace(/^\/+/, '');
    requests.push(pathname);
    if (pathname.includes('..')) { res.writeHead(400); res.end(); return; }
    if (pathname === 'content-manifest.json' && options.manifest) {
      const body = Buffer.from(JSON.stringify(options.manifest));
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': body.length });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }
    let file = path.resolve(absoluteRoot, pathname || 'index.html');
    if (!file.startsWith(absoluteRoot + path.sep) && file !== absoluteRoot) {
      res.writeHead(403); res.end(); return;
    }
    let body;
    try {
      if (options.replacementFile && pathname === options.replacementFile) body = options.replacementBody;
      else body = fs.readFileSync(file);
    } catch (e) {
      res.writeHead(404); res.end(); return;
    }
    const ext = path.extname(file).toLowerCase();
    const type = ext === '.yml' ? 'text/yaml'
      : ext === '.json' ? 'application/json'
      : ext === '.exe' || ext === '.blockmap' ? 'application/octet-stream'
      : ext === '.js' ? 'text/javascript'
      : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        requests,
        base: 'http://127.0.0.1:' + address.port + '/'
      });
    });
  });
}
function makeBrokenContent(siteDir) {
  const base = JSON.parse(fs.readFileSync(path.join(siteDir, 'content-manifest.json'), 'utf8'));
  const html = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');
  const match = html.match(/src=["']\.\/(js\/kelo\.[0-9a-f]+\.js)["']/);
  assert(match, 'Could not find the built game bundle in _site/index.html');
  const bundle = match[1];
  const brokenBody = Buffer.from('throw new Error("intentional Windows validation load failure");\n');
  const files = { ...base.files };
  files[bundle] = {
    sha256: crypto.createHash('sha256').update(brokenBody).digest('hex'),
    size: brokenBody.length
  };
  const build = crypto.createHash('sha256')
    .update(Object.keys(files).sort().map(k => k + ':' + files[k].sha256).join('\n'))
    .digest('hex').slice(0, 16);
  const manifest = {
    ...base,
    files,
    build,
    builtAt: new Date(Date.now() + 10 * 60 * 1000).toISOString()
  };
  return { manifest, bundle, brokenBody };
}
async function saveScreenshot(win, outputDir, name) {
  fs.mkdirSync(outputDir, { recursive: true });
  await win.screenshot({ path: path.join(outputDir, name), fullPage: false });
}
function writeResults(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(results, null, 2));
}

(async () => {
  const oldInstaller = process.env.KELO_OLD_INSTALLER;
  const currentInstaller = process.env.KELO_CURRENT_INSTALLER;
  const feedDir = process.env.KELO_UPDATE_FEED_DIR;
  const siteDir = process.env.KELO_BUILT_SITE;
  const outputDir = process.env.KELO_VALIDATION_OUT || path.join(process.cwd(), 'validation-results');
  const installDir = process.env.KELO_INSTALL_DIR || path.join(os.tmpdir(), 'kelo-validation', 'app');

  assert(oldInstaller && fs.existsSync(oldInstaller), 'KELO_OLD_INSTALLER must point to the historical 1.0.0 installer');
  assert(currentInstaller && fs.existsSync(currentInstaller), 'KELO_CURRENT_INSTALLER must point to the 1.1.0 installer');
  assert(feedDir && fs.existsSync(path.join(feedDir, 'latest.yml')), 'KELO_UPDATE_FEED_DIR must contain the 1.1.1 latest.yml feed');
  assert(siteDir && fs.existsSync(path.join(siteDir, 'content-manifest.json')), 'KELO_BUILT_SITE must point to the built _site directory');

  const root = path.join(os.tmpdir(), 'kelo-validation');
  const appData = path.join(root, 'profile', 'Roaming');
  const localAppData = path.join(root, 'profile', 'Local');
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(appData, { recursive: true });
  fs.mkdirSync(localAppData, { recursive: true });
  process.env.KELO_TEST_APPDATA = appData;
  process.env.KELO_TEST_LOCALAPPDATA = localAppData;
  fs.mkdirSync(outputDir, { recursive: true });

  // 1. Install and launch the exact historical 1.0.0 NSIS installer.
  let oldVersionExe = installNsis(oldInstaller, installDir);
  assert(exeProductVersion(oldVersionExe).startsWith('1.0.0'), 'The historical installer did not install version 1.0.0');
  let launched = await launchPackaged(oldVersionExe);
  const oldUserData = await launched.app.evaluate(({ app }) => app.getPath('userData'));
  const marker = 'kelo1_validation_upgrade';
  const markerValue = 'written-by-1.0.0-' + Date.now();
  await launched.win.evaluate(({ key, value }) => window.keloDesktop.memory.setItem(key, value), { key: marker, value: markerValue });
  // (the game's one-time fresh start of 2026-12-14 wipes older saves by design, js/agent.js; this test is about the
  // installer and the updater, so its save counts as already started over)
  await launched.win.evaluate(() => window.keloDesktop.memory.setItem('kelo1_fresh_start_2026_12_14', '1'));
  assert(await launched.win.evaluate(key => window.keloDesktop.memory.getItem(key), marker) === markerValue,
    'Version 1.0.0 could not read its own memory marker');
  await saveScreenshot(launched.win, outputDir, '01-installed-1.0.0.png');
  await closeApp(launched.app);
  const markerFile = path.join(oldUserData, 'kelo-memory', `${marker}.json`);
  const beforeUpgradeDisk = { exists: fs.existsSync(markerFile), value: fs.existsSync(markerFile) ? fs.readFileSync(markerFile, 'utf8') : null };
  record('installed-1.0.0', { exeVersion: exeProductVersion(oldVersionExe), userData: oldUserData, markerWritten: true, markerFile, beforeUpgradeDisk });

  // 2. Install 1.1.0 over the same directory and prove app identity / userData survived.
  installNsis(currentInstaller, installDir);
  const afterInstallDisk = { exists: fs.existsSync(markerFile), value: fs.existsSync(markerFile) ? fs.readFileSync(markerFile, 'utf8') : null };
  record('memory-file-after-1.1.0-install-before-launch', afterInstallDisk);
  const currentExe = path.join(installDir, 'Kelo-1 World.exe');
  assert(exeProductVersion(currentExe).startsWith('1.1.0'), 'The in-place installer did not replace 1.0.0 with 1.1.0');
  launched = await launchPackaged(currentExe, { KELO_SHELL_UPDATE_TEST: '1' });   // (no feed: left alone, 1.1.0 fetches the real newest release and installs it on closing)
  const newUserData = await launched.app.evaluate(({ app }) => app.getPath('userData'));
  const memoryAccess = await launched.win.evaluate(key => ({
    value: window.keloDesktop.memory.getItem(key),
    keys: window.keloDesktop.memory.keys(),
    usage: window.keloDesktop.memory.usage(),
    href: location.href
  }), marker);
  const recovered = memoryAccess.value;
  const afterLaunchDisk = { exists: fs.existsSync(markerFile), value: fs.existsSync(markerFile) ? fs.readFileSync(markerFile, 'utf8') : null };
  record('memory-diagnostic-after-1.1.0-launch', { oldUserData, newUserData, memoryAccess, afterLaunchDisk });
  assert(newUserData === oldUserData, 'userData path changed during the 1.0.0 -> 1.1.0 upgrade');
  assert(recovered === markerValue, 'The memory marker was not preserved by the 1.0.0 -> 1.1.0 upgrade');
  await saveScreenshot(launched.win, outputDir, '02-upgraded-1.1.0.png');
  await closeApp(launched.app);
  record('upgrade-over-1.0.0', { oldUserData, newUserData, memoryPreserved: recovered === markerValue, exeVersion: exeProductVersion(currentExe) });

  // 3. Test the packaged shell updater against a temporary loopback generic feed.
  const feed = await startStaticServer(feedDir);
  feedServer = feed.server;
  const goodContent = await startStaticServer(siteDir);
  contentServer = goodContent.server;
  launched = await launchPackaged(currentExe, {
    KELO_CONTENT_TEST: '1',
    KELO_CONTENT_BASE: goodContent.base,
    KELO_SHELL_UPDATE_TEST: '1',
    KELO_SHELL_UPDATE_BASE: feed.base
  });
  await launched.win.waitForFunction(
    () => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 2,
    null,
    { timeout: 180000 }
  );
  const checked = await launched.win.evaluate(() => window.keloDesktop.updates.check());
  assert(checked && checked.shell, 'Settings did not return shell updater status');
  const readyInfo = await poll(
    () => launched.win.evaluate(() => window.keloDesktop.updates.info()),
    info => info && info.shell && info.shell.state === 'ready',
    360000,
    'shell updater download to reach ready'
  );
  assert(feed.requests.some(p => /latest\.yml$/i.test(p)), 'Updater did not request latest.yml from the loopback feed');
  assert(feed.requests.some(p => /1\.1\.1\.exe(\.blockmap)?$/i.test(p)), 'Updater did not request the 1.1.1 installer from the loopback feed');
  await saveScreenshot(launched.win, outputDir, '03-shell-update-ready.png');
  record('shell-update-ready', { state: readyInfo.shell.state, version: readyInfo.shell.version, feedRequests: [...feed.requests] });

  const closed = new Promise(resolve => launched.app.once('close', resolve));
  const restartAccepted = await launched.win.evaluate(() => window.keloDesktop.updates.restart());
  assert(restartAccepted === true, 'The Settings restart action did not accept the downloaded shell update');
  const didClose = await Promise.race([closed.then(() => true), sleep(180000).then(() => false)]);
  assert(didClose, 'The app did not exit to hand off the downloaded NSIS update');
  await closeApp(launched.app);
  const updatedVersion = await poll(
    async () => exeProductVersion(currentExe),
    v => String(v).startsWith('1.1.1'),
    240000,
    'NSIS updater to replace the installed executable with 1.1.1'
  );
  stopProductProcesses();
  launched = await launchPackaged(currentExe, {
    KELO_CONTENT_TEST: '1',
    KELO_CONTENT_BASE: goodContent.base,
    KELO_SHELL_UPDATE_TEST: '1',
    KELO_SHELL_UPDATE_BASE: feed.base
  });
  const updatedInfo = await launched.win.evaluate(() => window.keloDesktop.updates.info());
  assert(updatedInfo.appVersion === '1.1.1', 'The updated app did not report version 1.1.1');
  await saveScreenshot(launched.win, outputDir, '04-shell-updated-1.1.1.png');
  await closeApp(launched.app);
  record('shell-update-e2e', { appVersion: updatedInfo.appVersion, exeVersion: updatedVersion, updaterDownload: 'loopback-only' });

  // 4. Package a checksum-valid but unbootable game-content update, then verify automatic fallback.
  const broken = makeBrokenContent(siteDir);
  const badContent = await startStaticServer(siteDir, {
    manifest: broken.manifest,
    replacementFile: broken.bundle,
    replacementBody: broken.brokenBody
  });
  // The valid-content server is no longer needed once the shell update test has completed.
  await new Promise(resolve => goodContent.server.close(resolve));
  if (contentServer === goodContent.server) contentServer = null;
  contentServer = badContent.server;
  launched = await launchPackaged(currentExe, {
    KELO_CONTENT_TEST: '1',
    KELO_CONTENT_BASE: badContent.base,
    KELO_SHELL_UPDATE_TEST: '1',
    KELO_SHELL_UPDATE_BASE: feed.base
  });
  await launched.win.waitForFunction(
    () => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 2,
    null,
    { timeout: 180000 }
  );
  const contentResult = await launched.win.evaluate(() => window.keloDesktop.updates.check());
  assert(contentResult.content && contentResult.content.state === 'ready',
    'Broken content package was not downloaded as a complete checksum-valid build: ' + JSON.stringify(contentResult.content));
  assert(badContent.requests.includes(broken.bundle), 'The deliberately broken bundle was not downloaded');
  await closeApp(launched.app);

  launched = await launchPackaged(currentExe, {
    KELO_CONTENT_TEST: '1',
    KELO_CONTENT_BASE: badContent.base,
    KELO_SHELL_UPDATE_TEST: '1',
    KELO_SHELL_UPDATE_BASE: feed.base
  });
  const fallbackInfo = await poll(
    () => launched.win.evaluate(() => window.keloDesktop.updates.info()),
    info => info && info.content && info.content.source === 'installed' &&
      info.content.build !== broken.manifest.build,
    180000,
    'failed downloaded content to fall back to the installed game'
  );
  const fallbackLocation = await launched.win.evaluate(() => location.href);
  assert(!fallbackLocation.includes('/content/'), 'The browser remained on the broken downloaded content after fallback');
  const userData = await launched.app.evaluate(({ app }) => app.getPath('userData'));
  const badFile = path.join(userData, 'content', 'bad-builds.json');
  const badBuilds = JSON.parse(fs.readFileSync(badFile, 'utf8'));
  assert(badBuilds.includes(broken.manifest.build), 'Failed downloaded content was not added to bad-builds.json');
  await saveScreenshot(launched.win, outputDir, '05-fallback-to-installed-content.png');

  badContent.requests.length = 0;
  const retry = await launched.win.evaluate(() => window.keloDesktop.updates.check());
  assert(retry.content && retry.content.state === 'up-to-date', 'The bad build was not suppressed on the next update check');
  assert(!badContent.requests.includes(broken.bundle), 'The known-bad bundle was downloaded again');
  await closeApp(launched.app);

  // A fresh process must also choose the installed copy, not the known-bad one.
  launched = await launchPackaged(currentExe, {
    KELO_CONTENT_TEST: '1',
    KELO_CONTENT_BASE: badContent.base,
    KELO_SHELL_UPDATE_TEST: '1',
    KELO_SHELL_UPDATE_BASE: feed.base
  });
  const nextStartInfo = await poll(
    () => launched.win.evaluate(() => window.keloDesktop.updates.info()),
    info => info && info.content && info.content.source === 'installed',
    60000,
    'next start to continue using installed content'
  );
  const nextStartLocation = await launched.win.evaluate(() => location.href);
  assert(!nextStartLocation.includes('/content/'), 'The next start selected the known-bad content build');
  await saveScreenshot(launched.win, outputDir, '06-next-start-stays-installed.png');
  await closeApp(launched.app);
  record('load-failure-fallback', {
    badBuild: broken.manifest.build,
    sourceAfterFallback: fallbackInfo.content.source,
    badBuildRecorded: badBuilds.includes(broken.manifest.build),
    retryState: retry.content.state,
    nextStartSource: nextStartInfo.content.source
  });

  record('all-checks-passed', { count: results.length });
})().catch(async error => {
  record('failed', { error: error && error.stack ? error.stack : String(error) });
  try { if (runningApp) await runningApp.close(); } catch (e) {}
  process.exitCode = 1;
}).finally(() => {
  try {
    const resultDir = process.env.KELO_VALIDATION_OUT || path.join(process.cwd(), 'validation-results');
    writeResults(path.join(resultDir, 'results.json'));
  } catch (e) {
    process.stdout.write('Could not save the validation result file: ' + String(e) + '\\n');
  }
  if (feedServer) feedServer.close();
  if (contentServer) contentServer.close();
});
