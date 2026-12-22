// Kelo-1 World — the portable .exe fetches its own new version (Electron main process).
//
// electron-updater only knows how to replace an installed app, so the portable app does this itself,
// over the app's own connection and never through a web browser:
//   - It reads latest-portable.json from the newest GitHub Release: version, file name, size and SHA-512
//     (scripts/portable-manifest.mjs writes it from the very .exe that .github/workflows/desktop.yml
//     publishes with it).
//   - The new .exe goes to "<name>.part" next to the running one and gets its real name only when its size
//     and SHA-512 are right. A cut connection or a wrong hash throws the .part away; nothing else changes.
//   - Can't write there (a locked USB stick, Program Files, a full disk): it goes to <userData>/app instead.
//   - "Restart now": the file is checked once more, the page saves, this app closes and starts the new .exe.
//   - Once the new version's game runs, it deletes the .exe it came from: only if it lies in the same
//     folder, still has the release's file name and is byte for byte the file that handed over.
// Saves live in userData, which no version of the app keeps next to the .exe: both use the same ones.

//
// The portable .exe unpacks itself into a new temporary folder at every start (package.json,
// portable.unpackDirName: true; "false" would mean one fixed folder per build, which a restart deletes while
// it is in use) and removes it when the app closes. Folders a crash or a power cut left there go here.

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const childProcess = require('child_process');

const REPO_PATH = '/jeremiahaguirre/Kelo-bot-1/';
const LATEST_URL = `https://github.com${REPO_PATH}releases/latest/download/latest-portable.json`;
// GitHub answers a release download with a redirect to one of these
const FILE_HOSTS = ['objects.githubusercontent.com', 'release-assets.githubusercontent.com'];
const MAX_LIST_BYTES = 64 * 1024;
const MAX_EXE_BYTES = 600 * 1024 * 1024;       // 1.1.4 is 138 MB
const STALL_MS = 60 * 1000;
const APP_EXE = 'Kelo-1 World.exe';             // (productName in package.json)
const UNPACK_GRACE_MS = 10 * 60 * 1000;       // (unpacking took under 15 s on the Windows test machine)
const EXE_NAME = /^Kelo-1-World-Portable-\d+\.\d+\.\d+\.exe$/;

const wait = ms => new Promise(r => setTimeout(r, ms));
function readJson(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; } }
function remove(file) { try { fs.rmSync(file, { force: true }); } catch (e) {} }
function samePath(a, b) {
  if (!a || !b) return false;
  const norm = p => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
  return norm(a) === norm(b);
}

function allowedUrl(raw, testFeed) {
  try {
    const u = new URL(raw);
    if (u.username || u.password) return false;
    if (testFeed) return u.origin === new URL(testFeed).origin;
    if (u.protocol !== 'https:' || u.port) return false;
    if (u.hostname === 'github.com') return u.pathname.toLowerCase().startsWith(`${REPO_PATH.toLowerCase()}releases/`);
    return FILE_HOSTS.includes(u.hostname);
  } catch (e) { return false; }
}

function checkedList(raw) {
  let m = null;
  try { m = JSON.parse(raw.toString('utf8')); } catch (e) {}
  if (!m || m.format !== 'kelo1-portable' || !/^\d+\.\d+\.\d+$/.test(m.version || '') ||
      m.file !== `Kelo-1-World-Portable-${m.version}.exe` || !/^[0-9a-f]{128}$/.test(m.sha512 || '') ||
      !Number.isSafeInteger(m.size) || m.size <= 0 || m.size > MAX_EXE_BYTES) throw new Error('the update list is not valid');
  return { version: m.version, file: m.file, size: m.size, sha512: m.sha512 };
}

function hashFile(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha512');
    fs.createReadStream(file).on('error', reject).on('data', d => h.update(d)).on('end', () => resolve(h.digest('hex')));
  });
}
async function fileMatches(file, size, sha512) {
  try { return fs.statSync(file).size === size && (await hashFile(file)) === sha512; } catch (e) { return false; }
}

// The portable .exe deletes its unpacked folder the moment this app ends, but Electron's helper processes
// (graphics, network...) end a little later and lock their files: most of the folder stayed (measured on
// Windows: 0.1 to 0.2 s). So they end first. The windows are closed and his memory is on disk by then; a
// storage helper, if Electron ever runs one apart, is left to finish its writing.
// "Ended" is not enough: Windows says so before it lets go of the files, so this waits for the files themselves.
const HELPER_DLLS = ['vk_swiftshader.dll', 'd3dcompiler_47.dll', 'dxcompiler.dll', 'dxil.dll'];   // only the graphics helper loads these
function endHelpers(app, { kill = process.kill.bind(process), dir = path.dirname(process.execPath), maxMs = 3000 } = {}) {
  let pids = [];
  try { pids = app.getAppMetrics().filter(m => m.type !== 'Browser' && !/storage/i.test(m.serviceName || '')).map(m => m.pid); } catch (e) {}
  const alive = pid => { try { kill(pid, 0); return true; } catch (e) { return false; } };
  const locked = name => { try { fs.closeSync(fs.openSync(path.join(dir, name), 'r+')); return false; } catch (e) { return e.code !== 'ENOENT'; } };
  for (const pid of pids) { try { kill(pid); } catch (e) {} }
  const nap = new Int32Array(new SharedArrayBuffer(4)), from = Date.now();
  while ((pids.some(alive) || HELPER_DLLS.some(locked)) && Date.now() - from < maxMs) Atomics.wait(nap, 0, 0, 20);
  return { ended: pids.length, ms: Date.now() - from, locked: HELPER_DLLS.filter(locked) };
}

// env: the variables the portable .exe sets for the app it starts (PORTABLE_EXECUTABLE_FILE and _DIR)
function createPortableUpdater({ app, net, setStatus, versionAtLeast, testFeed = null, env = process.env, spawn = childProcess.spawn, stallMs = STALL_MS, retryMs = 3000, tempDir = os.tmpdir() }) {
  const ownFile = env.PORTABLE_EXECUTABLE_FILE || '';
  const ownDir = env.PORTABLE_EXECUTABLE_DIR || path.dirname(ownFile);
  const userDir = () => path.join(app.getPath('userData'), 'app');
  const recordFile = () => path.join(app.getPath('userData'), 'portable-update.json');
  const closedFile = () => path.join(app.getPath('userData'), 'portable-closed.json');
  app.once('quit', () => {
    const closed = { folder: path.dirname(process.execPath), ...endHelpers(app) };
    try { fs.writeFileSync(closedFile(), JSON.stringify(closed)); } catch (e) {}
  });
  let ready = null;                             // { file, size, sha512, version }

  // The answer to a GET, following redirects only to the hosts above; "end" stops the stall watch
  function get(url) {
    return new Promise((resolve, reject) => {
      if (!allowedUrl(url, testFeed)) { reject(new Error('the download address is not the game\'s release page')); return; }
      const req = net.request({ url, method: 'GET', redirect: 'manual', cache: 'no-store', credentials: 'omit' });
      let hops = 0, timer = null, failure = null;
      const state = { res: null, why: () => failure, alive, end: () => clearTimeout(timer), abort: () => { clearTimeout(timer); req.abort(); } };
      function stop(err) { failure = failure || err; clearTimeout(timer); req.abort(); reject(failure); }
      function alive() { clearTimeout(timer); timer = setTimeout(() => stop(new Error('the connection stopped answering')), stallMs); }
      req.on('redirect', (_code, _method, to) => {
        if (++hops > 5 || !allowedUrl(to, testFeed)) { stop(new Error('the download was sent to an unknown address')); return; }
        alive();
        req.followRedirect();
      });
      req.on('response', res => {
        res.on('error', () => {});               // (the reader below sees it too)
        if (res.statusCode !== 200) { stop(new Error(`HTTP ${res.statusCode}`)); return; }
        state.res = res;
        resolve(state);
      });
      req.on('error', e => { failure = failure || e; clearTimeout(timer); reject(failure); });
      alive();
      req.end();
    });
  }
  // Hands every piece to onChunk; throws if there is more than max, or the connection is cut
  async function read(url, max, onChunk) {
    const got = await get(url);
    let bytes = 0;
    try {
      for await (const chunk of got.res) {
        got.alive();
        bytes += chunk.length;
        if (bytes > max) throw new Error('the download is larger than it should be');
        await onChunk(chunk, bytes);
      }
      if (got.why()) throw got.why();
      return bytes;
    } catch (e) {
      got.abort();
      throw got.why() || e;
    } finally { got.end(); }
  }

  // An open "<name>.part" in the first folder that takes it and has the room
  async function openPart(m) {
    let last = null;
    for (const dir of [ownDir, userDir()]) {
      const part = path.join(dir, `${m.file}.part`);
      try {
        if (dir !== ownDir) fs.mkdirSync(dir, { recursive: true });
        const disk = fs.statfsSync(dir);
        if (disk.bavail * disk.bsize < m.size + 16 * 1024 * 1024) throw new Error('not enough free disk space');
        return { dir, part, handle: await fs.promises.open(part, 'w') };
      } catch (e) { last = e; }
    }
    throw last;
  }

  async function download(m) {
    const { dir, part, handle } = await openPart(m);
    const file = path.join(dir, m.file), hash = crypto.createHash('sha512');
    let shown = 0;
    try {
      let bytes;
      try {
        bytes = await read(testFeed ? testFeed + m.file : `https://github.com${REPO_PATH}releases/download/v${m.version}/${m.file}`, m.size, async (chunk, total) => {
          hash.update(chunk);
          await handle.writeFile(chunk);
          if (total / m.size - shown >= 0.01) { shown = total / m.size; setStatus({ state: 'downloading', progress: shown }); }
        });
        await handle.sync();
      } finally { await handle.close(); }
      if (bytes !== m.size) throw new Error('the connection was cut');
      if (hash.digest('hex') !== m.sha512) throw new Error(`${m.file} did not match its checksum`);
      // (a virus scanner may hold a new .exe for a moment)
      for (let n = 0; ; n++) {
        try { fs.renameSync(part, file); break; } catch (e) { if (n >= 5) throw e; await wait(retryMs / 3); }
      }
    } catch (e) { remove(part); throw e; }
    return file;
  }

  // <userData>/app is only ours: keep the new version and the one running now
  function sweepUserDir(keep) {
    let names = [];
    try { names = fs.readdirSync(userDir()); } catch (e) { return; }
    for (const name of names) {
      const file = path.join(userDir(), name);
      if (EXE_NAME.test(name.replace(/\.part$/, '')) && !samePath(file, keep) && !samePath(file, ownFile)) remove(file);
    }
  }

  async function check() {
    setStatus({ state: 'checking', error: null });
    try {
      const parts = [];
      await read(testFeed ? `${testFeed}latest-portable.json` : LATEST_URL, MAX_LIST_BYTES, chunk => { parts.push(chunk); });
      const m = checkedList(Buffer.concat(parts));
      if (versionAtLeast(app.getVersion(), m.version)) { setStatus({ state: 'up-to-date', progress: 0 }); return; }
      setStatus({ state: 'downloading', version: m.version, progress: 0 });
      // downloaded before, but this older .exe was started again
      let file = null;
      for (const dir of [ownDir, userDir()]) {
        const have = path.join(dir, m.file);
        if (!file && await fileMatches(have, m.size, m.sha512)) file = have;
      }
      if (!file) file = await download(m);
      ready = { file, size: m.size, sha512: m.sha512, version: m.version };
      sweepUserDir(file);
      setStatus({ state: 'ready', version: m.version, progress: 1, file, moved: !samePath(path.dirname(file), ownDir) });
    } catch (e) {
      setStatus({ state: 'error', error: String(e && e.message || e) });
    }
  }

  // Before the page saves and the app closes: is the new .exe still the one that was checked?
  async function prepare() {
    if (!ready) return false;
    if (!(await fileMatches(ready.file, ready.size, ready.sha512))) {
      remove(ready.file);
      ready = null;
      setStatus({ state: 'error', error: 'the downloaded file did not match its checksum' });
      return false;
    }
    try {
      const record = { from: ownFile, fromSize: fs.statSync(ownFile).size, fromSha512: await hashFile(ownFile), to: ready.file, version: ready.version };
      fs.writeFileSync(`${recordFile()}.tmp`, JSON.stringify(record));
      fs.renameSync(`${recordFile()}.tmp`, recordFile());
    } catch (e) { remove(recordFile()); }        // no note, no clean-up: the old .exe stays
    return true;
  }

  function start(file) {
    try {
      const childEnv = { ...env };
      for (const k of Object.keys(childEnv)) if (/^PORTABLE_EXECUTABLE_/i.test(k)) delete childEnv[k];
      const child = spawn(file, [], { detached: true, stdio: 'ignore', cwd: path.dirname(file), env: childEnv });
      child.on('error', () => {});
      child.unref();
      return Boolean(child.pid);
    } catch (e) { return false; }
  }
  // The new .exe starts when this app has closed its windows and written its last save, never beside it.
  // If Windows refuses to start it, the old one opens again.
  function handOver() {
    if (!ready) return false;
    const { file } = ready;
    app.once('quit', () => {
      app.releaseSingleInstanceLock();
      if (!start(file)) start(ownFile);
    });
    app.quit();
    return true;
  }

  // Unpacked copies nobody uses any more: %TEMP%/ns<random>.tmp/app, and up to 1.1.4 %TEMP%/<27 letters and digits>.
  // Windows refuses to rename a folder while a program in it runs, so a renamed one is free to delete.
  async function sweepTemp() {
    // the copy that closed last said which folder was its own: no need to wait with that one
    const closed = (readJson(closedFile()) || {}).folder;
    remove(closedFile());
    let names = [];
    try { names = await fs.promises.readdir(tempDir); } catch (e) { return; }
    for (const name of names) {
      const top = path.join(tempDir, name);
      const unpacked = /^ns\w+\.tmp$/i.test(name) ? path.join(top, 'app') : /^[0-9a-z]{27}$/i.test(name) ? top : null;
      if (!unpacked || samePath(unpacked, path.dirname(process.execPath))) continue;
      const dead = `${unpacked}.old`;
      try {
        if (fs.existsSync(path.join(unpacked, APP_EXE))) {
          if (!samePath(unpacked, closed) && Date.now() - fs.statSync(unpacked).mtimeMs < UNPACK_GRACE_MS) continue;   // perhaps still unpacking
          fs.renameSync(unpacked, dead);
        }
        if (!fs.existsSync(path.join(dead, APP_EXE))) continue;
        await fs.promises.rm(dead, { recursive: true, force: true });
        if (top !== unpacked) await fs.promises.rm(top, { recursive: true, force: true });
      } catch (e) {}                             // in use
    }
  }

  // The game of this version runs: the .exe it came from can go
  async function booted() {
    await sweepTemp();
    const r = readJson(recordFile());
    if (!r || !samePath(ownFile, r.to) || app.getVersion() !== r.version) return false;
    const ours = !samePath(r.from, r.to) && samePath(path.dirname(r.from), path.dirname(r.to)) &&
      EXE_NAME.test(path.basename(r.from)) && await fileMatches(r.from, r.fromSize, r.fromSha512);
    if (!ours) { remove(recordFile()); return false; }
    // (the old .exe is in use until it has cleared its unpacked files)
    for (let n = 0; n < 10; n++) {
      try { fs.unlinkSync(r.from); remove(recordFile()); return true; } catch (e) { await wait(retryMs); }
    }
    return false;                                // the note stays: tried again at the next start
  }

  return { check, prepare, handOver, booted };
}

module.exports = { createPortableUpdater, endHelpers, allowedUrl, LATEST_URL };
