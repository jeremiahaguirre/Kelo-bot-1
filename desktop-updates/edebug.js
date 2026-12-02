const { _electron: electron } = require('playwright');
const path = require('path'), fs = require('fs');
const S = process.env.S, HOME = path.join(S, 'ehome-dbg'); fs.rmSync(HOME, { recursive: true, force: true });
(async () => {
  const app = await electron.launch({ executablePath: path.join(process.env.ELECTRON_DIST, 'electron'), args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', path.join(S, 'eapp')], env: { ...process.env, XDG_CONFIG_HOME: HOME, NODE_OPTIONS: '' }, timeout: 300000 });
  const logs = [];
  const win = await app.firstWindow({ timeout: 300000 });
  win.on('console', m => logs.push(m.type() + ': ' + m.text().slice(0, 200)));
  win.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0, 200)));
  await win.waitForTimeout(45000);
  console.log('STATE', JSON.stringify(await win.evaluate(() => ({ href: location.href.slice(-40), ready: document.readyState, renderer: typeof renderer !== 'undefined' && Boolean(renderer), kelo: typeof keloGroup !== 'undefined' && Boolean(keloGroup), state: typeof state !== 'undefined' && Boolean(state), desk: Boolean(window.keloDesktop), webgl: (() => { try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch (e) { return 'err'; } })() }))));
  console.log('LOGS', JSON.stringify(logs.slice(0, 15)));
  await win.screenshot({ path: path.join(S, 'edebug.png') });
  await app.close(); process.exit(0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
