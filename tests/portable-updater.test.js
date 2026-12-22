'use strict';
// The portable Windows app fetching its own new version (desktop/portable-updater.js): real files, a real
// local http server, and Electron's net.request played by node:http.

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const { execFileSync } = require('node:child_process');
const { createPortableUpdater, endHelpers, allowedUrl, LATEST_URL } = require('../desktop/portable-updater');

const ROOT = path.resolve(__dirname, '..');
const sha512 = b => crypto.createHash('sha512').update(b).digest('hex');
const EXE = 'Kelo-1-World-Portable.exe', savedName = v => `Kelo-1-World-Portable-${v}.exe`;
const versionAtLeast = (a, b) => {
  const [x, y] = [a, b].map(v => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return true;
};
// net.request with redirect: 'manual', as Electron's behaves: "redirect" waits for followRedirect()
const net = {
  request({ url }) {
    const req = new EventEmitter();
    let inner = null, res = null;
    const go = to => {
      inner = http.get(to, r => {
        if (r.statusCode >= 300 && r.statusCode < 400) {
          r.resume();
          let follow = false;
          const next = new URL(r.headers.location, to).href;
          req.followRedirect = () => { follow = true; };
          req.emit('redirect', r.statusCode, 'GET', next, r.headers);
          if (follow) go(next);
          return;
        }
        res = r;
        req.emit('response', r);
      });
      inner.on('error', e => req.emit('error', e));
    };
    req.end = () => go(url);
    req.abort = () => { if (res) res.destroy(); if (inner) inner.destroy(); };
    return req;
  }
};

describe('desktop/portable-updater.js: the portable app downloads its own new version', () => {
  const OLD = Buffer.from('the old portable app');
  const NEW = crypto.randomBytes(3 * 1024 * 1024);
  let tmp, exeDir, userData, server, base, routes, requests;

  beforeEach(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kelo-portable-'));
    exeDir = path.join(tmp, 'stick'); userData = path.join(tmp, 'userData');
    fs.mkdirSync(exeDir); fs.mkdirSync(path.join(userData, 'kelo-memory'), { recursive: true });
    fs.writeFileSync(path.join(userData, 'kelo-memory', 'kelo1_brain.json'), '{"day":12}');
    fs.writeFileSync(path.join(exeDir, EXE), OLD);
    requests = [];
    routes = { '/latest-portable.json': JSON.stringify(list()), [`/${EXE}`]: NEW };
    server = http.createServer((req, res) => {
      requests.push(req.url);
      const r = routes[req.url];
      if (typeof r === 'function') r(req, res);
      else if (r === undefined) { res.writeHead(404); res.end(); } else res.end(r);
    });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${server.address().port}/`;
  });
  afterEach(async () => {
    server.closeAllConnections();
    await new Promise(r => server.close(r));
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  function list(patch = {}) {
    return { format: 'kelo1-portable', version: '1.1.6', file: EXE, size: NEW.length, sha512: sha512(NEW), ...patch };
  }
  function start({ version = '1.1.5', file = path.join(exeDir, EXE), pids = [4242], ...more } = {}) {
    const app = Object.assign(new EventEmitter(), {
      calls: [], getVersion: () => version, getPath: () => userData,
      quit() { this.calls.push('quit'); }, releaseSingleInstanceLock() { this.calls.push('unlock'); }
    });
    const status = {}, seen = [];
    const spawn = (exe, args, opts) => {
      app.calls.push(['start', exe]);
      app.env = opts.env;
      return Object.assign(new EventEmitter(), { pid: pids.length > 1 ? pids.shift() : pids[0], unref() {} });
    };
    const updater = createPortableUpdater({
      app, net, versionAtLeast, testFeed: base, spawn, retryMs: 20, tempDir: path.join(tmp, 'temp'),
      setStatus: p => { Object.assign(status, p); seen.push({ ...status }); },
      env: { PORTABLE_EXECUTABLE_FILE: file, PORTABLE_EXECUTABLE_DIR: path.dirname(file), PORTABLE_EXECUTABLE_APP_FILENAME: 'x', KEEP: '1' }, ...more
    });
    return { app, status, seen, updater };
  }
  const saved = (v = '1.1.6') => path.join(userData, 'app', savedName(v));
  const listDir = d => { try { return fs.readdirSync(d).sort(); } catch (e) { return []; } };
  const read = f => fs.readFileSync(f);
  const nothingLeft = () => {
    assert.deepEqual(listDir(exeDir), [EXE]);
    assert.deepEqual(read(path.join(exeDir, EXE)), OLD);
    assert.deepEqual(listDir(path.join(userData, 'app')), []);
    assert.equal(fs.readFileSync(path.join(userData, 'kelo-memory', 'kelo1_brain.json'), 'utf8'), '{"day":12}');
  };
  // Download, "Restart now" and the old app's end; returns the updater of the new version, running from <userData>/app
  async function update(file, more = {}) {
    const old = start({ file });
    await old.updater.check();
    assert.equal(old.status.state, 'ready', old.status.error);
    assert.equal(await old.updater.prepare(), true);
    assert.equal(old.updater.handOver(), true);
    old.app.emit('quit');
    return start({ version: '1.1.6', file: old.status.file, ...more });
  }

  it('downloads the new .exe to the app\'s own folder, with progress, and checks it', async () => {
    const { status, seen, updater } = start();
    await updater.check();
    assert.equal(status.state, 'ready', status.error);
    assert.equal(status.version, '1.1.6');
    assert.equal(status.file, saved());
    assert.equal(status.moved, false);
    assert.deepEqual(read(saved()), NEW);
    assert.deepEqual(listDir(exeDir), [EXE]);
    assert.deepEqual(read(path.join(exeDir, EXE)), OLD, 'the player\'s own file is untouched until the new game runs');
    const steps = seen.filter(s => s.state === 'downloading').map(s => s.progress);
    assert.ok(steps.length > 3 && steps.every((p, i) => !i || p >= steps[i - 1]), String(steps));
    // the old .exe started again: found on disk, not downloaded a second time
    const again = start();
    await again.updater.check();
    assert.equal(again.status.state, 'ready');
    assert.equal(requests.filter(u => u.endsWith('.exe')).length, 1);
  });

  it('does nothing when this is the newest version, or a newer one', async () => {
    for (const version of ['1.1.6', '1.2.0']) {
      const { status, updater } = start({ version });
      await updater.check();
      assert.equal(status.state, 'up-to-date');
    }
    assert.ok(!requests.some(u => u.endsWith('.exe')));
    nothingLeft();
  });

  it('throws a file with a wrong hash away and keeps the running version', async () => {
    const bad = Buffer.from(NEW); bad[1000] ^= 1;
    routes[`/${EXE}`] = bad;
    const { status, app, updater } = start();
    await updater.check();
    assert.equal(status.state, 'error');
    assert.match(status.error, /checksum/);
    assert.equal(await updater.prepare(), false);
    assert.equal(updater.handOver(), false);
    assert.deepEqual(app.calls, []);
    nothingLeft();
  });

  it('throws a cut, short or too long download away, and the next try works', async () => {
    const { status, updater } = start();
    const cases = {
      cut: (_q, res) => { res.writeHead(200, { 'Content-Length': NEW.length }); res.write(NEW.subarray(0, 900000), () => res.socket.destroy()); },
      short: (_q, res) => { res.end(NEW.subarray(0, 900000)); },
      long: (_q, res) => { res.end(Buffer.concat([NEW, NEW])); },
      http: (_q, res) => { res.writeHead(500); res.end(); }
    };
    for (const [name, answer] of Object.entries(cases)) {
      routes[`/${EXE}`] = answer;
      await updater.check();
      assert.equal(status.state, 'error', name);
      nothingLeft();
    }
    routes[`/${EXE}`] = NEW;
    await updater.check();
    assert.equal(status.state, 'ready', status.error);
    assert.equal(status.error, null);
  });

  it('gives up on a connection that stops answering', async () => {
    routes[`/${EXE}`] = (_q, res) => { res.writeHead(200, { 'Content-Length': NEW.length }); res.write(NEW.subarray(0, 5000)); };
    const { status, updater } = start({ stallMs: 150 });
    await updater.check();
    assert.equal(status.state, 'error');
    assert.match(status.error, /stopped answering/);
    nothingLeft();
  });

  it('refuses an update list that is not what a release publishes', async () => {
    const { status, updater } = start();
    for (const bad of ['{', '[]', JSON.stringify(list({ file: '..\\evil.exe' })), JSON.stringify(list({ file: savedName('1.1.6') })),
      JSON.stringify(list({ sha512: 'abc' })), JSON.stringify(list({ size: 5e9 })), 'x'.repeat(70000)]) {
      routes['/latest-portable.json'] = bad;
      await updater.check();
      assert.equal(status.state, 'error', bad.slice(0, 80));
    }
    assert.ok(!requests.some(u => u.endsWith('.exe')));
    nothingLeft();
  });

  it('follows a redirect only to the hosts of GitHub downloads, over https', async () => {
    assert.ok(allowedUrl(LATEST_URL));
    assert.ok(allowedUrl('https://release-assets.githubusercontent.com/github-production-release-asset/1?sig=2'));
    for (const u of ['http://github.com/jeremiahaguirre/Kelo-bot-1/releases/latest', 'https://github.com/other/repo/releases/download/v1/x.exe',
      'https://github.com.evil.example/jeremiahaguirre/Kelo-bot-1/releases/x', 'https://evil.example/x', 'https://a:b@github.com/jeremiahaguirre/Kelo-bot-1/releases/x',
      'https://github.com/jeremiahaguirre/Kelo-bot-1/releases/../../../other/x', 'file:///C:/x.exe', 'http://127.0.0.1:1/x', '']) assert.equal(allowedUrl(u), false, u);
    const { status, updater } = start();
    routes[`/${EXE}`] = (_q, res) => { res.writeHead(302, { Location: '/moved.exe' }); res.end(); };
    routes['/moved.exe'] = NEW;
    await updater.check();
    assert.equal(status.state, 'ready', status.error);
    fs.rmSync(saved());
    routes[`/${EXE}`] = (_q, res) => { res.writeHead(302, { Location: 'http://localhost:9/evil.exe' }); res.end(); };
    const other = start();
    await other.updater.check();
    assert.equal(other.status.state, 'error');
    assert.match(other.status.error, /unknown address/);
    nothingLeft();
  });

  it('starts the new .exe only after the app has quit; once its game runs it takes the old one\'s place', async () => {
    for (const name of [EXE, 'My Kelo.exe']) {                          // (a renamed copy keeps its name)
      const file = path.join(exeDir, name);
      fs.writeFileSync(file, OLD);
      const { app, status, updater } = start({ file });
      await updater.check();
      assert.equal(await updater.prepare(), true);
      assert.equal(updater.handOver(), true);
      assert.deepEqual(app.calls, ['quit'], 'nothing starts beside a running app');
      app.emit('quit');
      assert.deepEqual(app.calls, ['quit', 'unlock', ['start', status.file]]);
      assert.deepEqual(app.env, { KEEP: '1' });
      // the old .exe opened again before the new one ever ran: nothing changes
      assert.equal(await start({ file }).updater.booted(), false);
      assert.deepEqual(read(file), OLD);
      // the new version's game runs
      const now = start({ version: '1.1.6', file: status.file });
      assert.equal(await now.updater.booted(), true);
      assert.deepEqual(read(file), NEW);
      assert.ok(fs.existsSync(saved()), 'the running copy stays');
      // opened by the old shortcut: the new version, and the spare copy goes
      assert.equal(await start({ version: '1.1.6', file }).updater.booted(), false);
      assert.deepEqual(read(file), NEW);
      assert.deepEqual(listDir(path.join(userData, 'app')), []);
      assert.equal(fs.existsSync(path.join(userData, 'portable-update.json')), false);
    }
    assert.deepEqual(listDir(exeDir), [EXE, 'My Kelo.exe']);
    assert.equal(fs.readFileSync(path.join(userData, 'kelo-memory', 'kelo1_brain.json'), 'utf8'), '{"day":12}');
  });

  it('keeps the whole old .exe when the swap fails, and swaps at a later start', async () => {
    const file = path.join(exeDir, EXE);
    let tries = 0;
    const now = await update(file, { rename: () => { tries++; throw Object.assign(new Error('in use'), { code: 'EBUSY' }); } });
    assert.equal(await now.updater.booted(), false);
    assert.equal(tries, 10);
    assert.deepEqual(read(file), OLD);
    assert.deepEqual(listDir(exeDir), [EXE], 'no half copy beside it');
    assert.equal(await start({ version: '1.1.6', file: saved() }).updater.booted(), true);
    assert.deepEqual(read(file), NEW);
  });

  it('an update of a copy that still runs from the app\'s own folder goes to the player\'s own .exe too', async () => {
    const file = path.join(exeDir, EXE), NEWER = crypto.randomBytes(200000);
    const now = await update(file);
    await now.updater.booted();
    routes['/latest-portable.json'] = JSON.stringify(list({ version: '1.1.7', size: NEWER.length, sha512: sha512(NEWER) }));
    routes[`/${EXE}`] = NEWER;
    await now.updater.check();
    assert.equal(now.status.file, saved('1.1.7'));
    assert.equal(await now.updater.prepare(), true);
    assert.equal(await start({ version: '1.1.7', file: saved('1.1.7') }).updater.booted(), true);
    assert.deepEqual(read(file), NEWER);
    assert.deepEqual(listDir(path.join(userData, 'app')), [savedName('1.1.7')]);
  });

  it('a folder it cannot write to: says where the new version is, the old .exe is left alone', async () => {
    // (the tests may run as root, whom file permissions do not stop: a folder that is not there refuses everyone)
    fs.mkdirSync(path.join(userData, 'app'));
    fs.writeFileSync(saved('1.1.4'), 'older');
    fs.writeFileSync(path.join(userData, 'app', 'notes.txt'), 'not ours');
    const { status, updater } = start({ file: path.join(tmp, 'locked', EXE) });
    await updater.check();
    assert.equal(status.state, 'ready', status.error);
    assert.equal(status.moved, true);
    assert.equal(status.file, saved());
    assert.deepEqual(read(saved()), NEW);
    await updater.booted();
    assert.deepEqual(listDir(path.join(userData, 'app')), [savedName('1.1.6'), 'notes.txt']);
  });

  it('opens the old .exe again if Windows does not start the new one', async () => {
    const { status, app, updater } = start({ pids: [undefined, 7] });
    await updater.check();
    await updater.prepare();
    updater.handOver();
    app.emit('quit');
    assert.deepEqual(app.calls.slice(2), [['start', status.file], ['start', path.join(exeDir, EXE)]]);
  });

  it('does not hand over to a file that changed after its check', async () => {
    const { status, app, updater } = start();
    await updater.check();
    fs.appendFileSync(saved(), 'x');
    assert.equal(await updater.prepare(), false);
    assert.equal(status.state, 'error');
    assert.equal(updater.handOver(), false);
    assert.deepEqual(app.calls, []);
    nothingLeft();
  });

  it('does not replace a file that changed since the hand-over', async () => {
    const file = path.join(exeDir, EXE);
    const now = await update(file);
    fs.writeFileSync(file, 'something else, same name');
    assert.equal(await now.updater.booted(), false);
    assert.equal(fs.readFileSync(file, 'utf8'), 'something else, same name');
  });

  it('ends Electron\'s helper processes before the app itself, but not a storage helper', () => {
    const alive = new Set([1, 2, 3, 4]), killed = [];
    endHelpers({ getAppMetrics: () => [{ pid: 1, type: 'Browser' }, { pid: 2, type: 'GPU' }, { pid: 3, type: 'Utility', serviceName: 'network.mojom.NetworkService' },
      { pid: 4, type: 'Utility', serviceName: 'storage.mojom.StorageService' }] }, { kill: (pid, signal) => {
      if (!alive.has(pid)) throw new Error('ESRCH');
      if (signal !== 0) { killed.push(pid); alive.delete(pid); }
    }, dir: tmp });
    assert.deepEqual(killed, [2, 3]);
  });

  it('clears unpacked copies a crash left in the temp folder, and touches nothing else there', async () => {
    const { build } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    assert.equal(build.portable.unpackDirName, true, 'a new folder at every start');
    const temp = path.join(tmp, 'temp'), hoursAgo = new Date(Date.now() - 3 * 3600e3);
    const put = (dir, exe, when) => {
      fs.mkdirSync(path.join(temp, dir), { recursive: true });
      fs.writeFileSync(path.join(temp, dir, exe), 'x');
      fs.utimesSync(path.join(temp, dir), when, when);
    };
    const ksuid = '2abcdefghijklmnopqrstuvwxyZ';
    put('nsk1.tmp/app', `${build.productName}.exe`, hoursAgo);
    put(ksuid, `${build.productName}.exe`, hoursAgo);
    put('nsk2.tmp/app', `${build.productName}.exe`, new Date());       // just unpacked
    put('nsk3.tmp/app', 'Another App.exe', hoursAgo);
    put('my work', `${build.productName}.exe`, hoursAgo);
    await start().updater.booted();
    assert.deepEqual(fs.readdirSync(temp).sort(), ['my work', 'nsk2.tmp', 'nsk3.tmp']);
    // the copy that closed last left files behind: gone at the next start, however soon that is
    fs.writeFileSync(path.join(userData, 'portable-closed.json'), JSON.stringify({ folder: path.join(temp, 'nsk2.tmp', 'app') }));
    await start().updater.booted();
    assert.deepEqual(fs.readdirSync(temp).sort(), ['my work', 'nsk3.tmp']);
  });

  it('reads the list that scripts/portable-manifest.mjs writes for a release, and the workflow publishes it', async () => {
    const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const dist = path.join(tmp, 'dist');
    fs.mkdirSync(dist);
    fs.writeFileSync(path.join(dist, EXE), NEW);
    assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).build.portable.artifactName, 'Kelo-1-World-Portable.${ext}');
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'portable-manifest.mjs'), dist]);
    routes['/latest-portable.json'] = fs.readFileSync(path.join(dist, 'latest-portable.json'));
    routes[`/${EXE}`] = NEW;
    const { status, updater } = start({ version: '1.0.9' });
    await updater.check();
    assert.equal(status.state, 'ready', status.error);
    assert.equal(status.version, version);
    const flow = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'desktop.yml'), 'utf8');
    assert.match(flow, /node scripts\/portable-manifest\.mjs/);
    assert.match(flow, /gh release create .*dist\/latest-portable\.json/);
  });
});
