// The camera never goes through walls, buildings, the ground or the water (AAA criterion 3).
//
//   npm run build:site && npm run camera:check -- [--la] [--buildings 10] [--site dir] [--out file.json]
//
// Serves _site/ (or --site), opens it in Playwright Chromium (HTTP cache off) and, around the biggest
// buildings, swings the camera the way a player would: in Explore an orbit right next to a wall (the
// camera's path crosses the building), in Follow the same orbit around Kelo standing by the wall, and in
// Eyes Kelo standing at the wall looking along it and into it. Every drawn frame the lens is checked
// against the colliders the camera knows today: every obstacle box in the world (worldObstacles,
// Los Angeles's building boxes with --la) up to its roof (measured with a ray from above), the drawn
// ground and the lake's surface. A box that holds what the camera looks at (or Kelo, in Eyes) is left
// out (being inside it is a visit). Reported: frames with the lens inside a box, below the ground or
// below the water, and frames where the lens is within the near plane (0.25) of a wall (a clipped view).
// Exit code 1 when any frame had the lens inside something.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : def; };
const SITE = path.resolve(opt('site', path.join(ROOT, '_site')));
const WITH_LA = Boolean(opt('la', false));
const N_BUILDINGS = Number(opt('buildings', 12));
const OUT = opt('out', null);

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(require.resolve('playwright', { paths: ['/usr/lib/node_modules', '/usr/local/lib/node_modules'] })); }
if (!fs.existsSync(path.join(SITE, 'index.html'))) { console.error('No ' + SITE + '/index.html: run npm run build:site first'); process.exit(2); }

const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.hdr': 'application/octet-stream' };
function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// In the page before the game: pinned graphics, and a frame clock that checks the lens of the frame
// just drawn (it runs first in each frame, before the game moves the camera again)
function initProbe() {
  try { localStorage.setItem('kelo1_perf_level', 'low'); localStorage.setItem('kelo-graphics', 'fast'); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
  const C = window.__cam = { on: false, test: '', frames: [], colliders: null };
  const raf = window.requestAnimationFrame.bind(window);
  const tick = () => { if (C.on && C.check) C.check(); raf(tick); };
  raf(tick);
}

// In the page once the game is up: the colliders, and the per-frame check
function setupCheck(withLa) {
  /* global worldObstacles, scene, camera, controls, state, terrainGroundMesh, exploreSolidGroundAt, getAnalyticalGroundHeight, THREE */
  const C = window.__cam;
  const ray = new THREE.Raycaster();
  ray.camera = camera;
  const roofAt = (b, ground) => {
    let top = -Infinity;
    const cs = Math.cos(b.rot || 0), sn = Math.sin(b.rot || 0);
    for (const [u, v] of [[0, 0], [0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]]) {
      const lx = u * b.hw, lz = v * b.hd;
      // (box local to world: the inverse of obstacleProbe's turn)
      const x = b.x + lx * cs + lz * sn, z = b.z - lx * sn + lz * cs;
      ray.set(new THREE.Vector3(x, ground + 80, z), new THREE.Vector3(0, -1, 0));
      ray.far = 81;
      const hits = ray.intersectObjects(scene.children, true);
      for (const h of hits) {
        const m = h.object.material;
        if (!h.object.isMesh || h.object === terrainGroundMesh || (m && m.transparent && m.opacity < 0.5) || h.object.userData.keloStandIn) continue;
        if (h.point.y > ground + 0.3) { top = Math.max(top, h.point.y); }
        break;
      }
    }
    return top > -Infinity ? top : ground + 3;
  };
  const boxes = [];
  worldObstacles.forEach(o => {
    if (o.hw === undefined || !(o.hw > 0) || !(o.hd > 0)) return;
    const ground = getAnalyticalGroundHeight(o.x, o.z);
    boxes.push({ kind: 'valley', x: o.x, z: o.z, hw: o.hw, hd: o.hd, rot: o.rot || 0, ground, roof: roofAt(o, ground), area: o.hw * o.hd, src: o });
  });
  if (withLa && typeof laCamBuildingBoxes === 'function') {
    laCamBuildingBoxes().forEach(b => boxes.push({ kind: 'la', x: b.x, z: b.z, hw: b.hw, hd: b.hd, rot: 0, ground: b.ground || 0, roof: b.roof, area: b.hw * b.hd }));
  }
  C.colliders = boxes;
  // How far inside a box a point is (positive inside), in plan; and whether it is under the roof
  const inside = (b, x, z) => {
    const cs = Math.cos(b.rot), sn = Math.sin(b.rot), wx = x - b.x, wz = z - b.z;
    const lx = wx * cs - wz * sn, lz = wx * sn + wz * cs;
    return Math.min(b.hw - Math.abs(lx), b.hd - Math.abs(lz));
  };
  const water = typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18;
  const NEAR = camera.near;
  C.check = () => {
    const p = camera.position, t = controls.target;
    // (Kelo as drawn: on an indoor trip he is inside even while his saved spot is not)
    const kelo = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : state.botPos;
    let inBox = null, depth = -Infinity, near = null;
    for (const b of boxes) {
      if (Math.abs(p.x - b.x) > b.hw + b.hd + 1 || Math.abs(p.z - b.z) > b.hw + b.hd + 1) continue;
      // (what the camera looks at, or Kelo, inside this box: a visit, not a wall in the way)
      if (inside(b, t.x, t.z) > -0.05 && t.y < b.roof + 0.5) continue;
      if (((C.drawn || '').startsWith('eyes') || (C.drawn || '').startsWith('follow')) && kelo && inside(b, kelo.x, kelo.z) > -0.05) continue;
      const d = inside(b, p.x, p.z);
      if (p.y < b.roof) {
        if (d > 0 && d > depth) { depth = d; inBox = b; }
        else if (d > -NEAR && !near) near = b;
      } else if (p.y < b.roof + NEAR && d > -NEAR && !near) near = b;
    }
    const ground = exploreSolidGroundAt(p.x, p.z);
    const overWater = getAnalyticalGroundHeight(p.x, p.z) < water;
    C.frames.push({
      test: C.drawn || C.test, mode: state.cameraMode, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2),
      inBox: inBox ? { at: [+inBox.x.toFixed(1), +inBox.z.toFixed(1)], depth: +depth.toFixed(2), roof: +inBox.roof.toFixed(1), gameRoof: inBox.src && typeof exploreRoofs !== 'undefined' && exploreRoofs.get(inBox.src) !== undefined ? +exploreRoofs.get(inBox.src).toFixed(1) : null, kind: inBox.kind } : null,
      nearWall: !inBox && near ? [+near.x.toFixed(1), +near.z.toFixed(1)] : null,
      underGround: p.y < ground ? +(ground - p.y).toFixed(2) : 0,
      underWater: overWater && p.y < water ? +(water - p.y).toFixed(2) : 0
    });
  };
  return boxes.length;
}

// The scripted moves. Each test: where (a point just outside a wall), the mode, and how the view turns.
function planTests([n, withLa]) {
  const C = window.__cam;
  const pick = C.colliders.filter(b => (b.kind === 'valley' || withLa) && Math.min(b.hw, b.hd) >= 0.9 && b.roof - b.ground >= 1.8)
    .sort((a, b) => b.area - a.area);
  const chosen = [];
  for (const b of pick) {
    if (chosen.length >= n) break;
    if (chosen.some(c => Math.hypot(c.bx - b.x, c.bz - b.z) < 8)) continue;
    // the side facing open ground: try the four sides, keep the first whose outside spot is clear
    const cs = Math.cos(b.rot), sn = Math.sin(b.rot);
    for (const [lx, lz, face] of [[0, b.hd + 1.6, 0], [0, -(b.hd + 1.6), Math.PI], [b.hw + 1.6, 0, Math.PI / 2], [-(b.hw + 1.6), 0, -Math.PI / 2]]) {
      const x = b.x + lx * cs + lz * sn, z = b.z - lx * sn + lz * cs;
      if (typeof pointBlocked === 'function' && pointBlocked(x, z, { x, z })) continue;
      // facing the wall: from the spot back toward the box's middle
      chosen.push({ x, z, bx: b.x, bz: b.z, faceYaw: Math.atan2(b.x - x, b.z - z), box: [+b.x.toFixed(1), +b.z.toFixed(1)], roof: b.roof - b.ground });
      break;
    }
  }
  const tests = [];
  chosen.forEach((s, i) => {
    // close and low, then further out and turning twice as fast (the eased lift lags most there)
    tests.push({ name: `explore-${i}a`, mode: 'explore', spot: s, ms: 3000, dist: 8, pitch: 0.12, turns: 1 });
    tests.push({ name: `explore-${i}b`, mode: 'explore', spot: s, ms: 3000, dist: 18, pitch: 0.14, turns: 2 });
    tests.push({ name: `follow-${i}a`, mode: 'follow', spot: s, ms: 3000, dist: 6, pitch: 0.12, turns: 1 });
    tests.push({ name: `follow-${i}b`, mode: 'follow', spot: s, ms: 2500, dist: 12, pitch: 0.22, turns: 2 });
    // backing up to the wall with the camera on the wall's side (it must rise or come in, never enter)
    tests.push({ name: `explore-${i}c`, mode: 'explore', spot: s, ms: 3000, dist: 7, pitch: 0.12, approach: 9 });
    tests.push({ name: `follow-${i}c`, mode: 'follow', spot: s, ms: 3000, dist: 7, pitch: 0.12, approach: 9 });
    tests.push({ name: `eyes-${i}`, mode: 'eyes', spot: s, ms: 2500 });
  });
  return tests;
}

function runTest(t) {
  /* global exploreCam, exploreSetMode, eyeCam, THREE */
  const C = window.__cam;
  return new Promise(resolve => {
    const t0 = performance.now();
    const s0 = t.spot;
    // (approach: the spot starts this far further out and comes in to it over the test)
    const s = { ...s0 };
    const placeSpot = () => { if (!t.approach) return; const k = (1 - Math.min(1, (performance.now() - t0) / t.ms)) * t.approach; s.x = s0.x - Math.sin(s0.faceYaw) * k; s.z = s0.z - Math.cos(s0.faceYaw) * k; };
    placeSpot();
    // Kelo stands at the spot (in Follow and Eyes), facing the wall; held there for the test
    const hold = () => {
      placeSpot();
      if (t.mode === 'explore') return;
      state.botPos.x = s.x; state.botPos.z = s.z;
      state.targetPos = { x: s.x, z: s.z };
      state.botRotY = s.faceYaw;
      state.isWalking = false;
    };
    hold();
    if (t.mode === 'eyes') { state.cameraMode = 'eyes'; }
    else exploreSetMode(t.mode);
    const orig = window.exploreCameraUpdate;
    const origEye = window.eyeCamFrame;
    const done = () => { window.exploreCameraUpdate = orig; window.eyeCamFrame = origEye; C.test = ''; resolve(); };
    const u = () => Math.min(1, (performance.now() - t0) / t.ms);
    window.exploreCameraUpdate = function (...a) {
      if (u() >= 1) { done(); return orig.apply(this, a); }
      // (the frame being drawn now belongs to this test; the one on screen at its start is the last test's)
      C.drawn = t.name;
      hold();
      if (t.mode !== 'eyes' && exploreCam.goal) {
        state.cameraMode = t.mode;
        exploreCam.fly = null;
        exploreCam.lastInput = Date.now();
        if (t.mode === 'explore') exploreCam.goal.target.set(s.x, exploreCam.goal.target.y, s.z);
        // full turns starting behind the spot, or (approach) looking out from the wall's side
        exploreCam.goal.yaw = t.approach ? s.faceYaw : s.faceYaw + Math.PI + u() * Math.PI * 2 * (t.turns || 1);
        exploreCam.goal.pitch = t.pitch;
        exploreCam.goal.dist = t.dist;
        if (typeof fcamNoteUserOrbit === 'function' && t.mode === 'follow') fcamNoteUserOrbit();
      }
      return orig.apply(this, a);
    };
    if (t.mode === 'eyes') {
      window.eyeCamFrame = function (...a) {
        if (u() >= 1) { done(); return origEye.apply(this, a); }
        hold();
        // look left along the wall, into it, and right along it
        if (typeof eyeCam !== 'undefined') { eyeCam.lookYaw = Math.sin(u() * Math.PI * 2) * 1.3; eyeCam.lastInput = performance.now(); }
        return origEye.apply(this, a);
      };
    }
    C.test = t.name;
  });
}

async function main() {
  const srv = await serve();
  const port = srv.address().port;
  const browser = await playwright.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.route('**/*', r => (r.request().url().startsWith(`http://127.0.0.1:${port}`) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.addInitScript(initProbe);
  await page.goto(`http://127.0.0.1:${port}/index.html`, { timeout: 300000 });
  await page.waitForFunction(() => typeof exploreCam !== 'undefined' && exploreCam.ready && typeof renderer !== 'undefined', null, { timeout: 300000, polling: 500 });
  await page.evaluate(() => { const c = ensureCalendar(); c.epoch = Date.now(); c.startDayOfYear = 150; c.startHour = 12; });
  if (WITH_LA) await page.evaluate(async () => { await ensureLaLoaded(); if (typeof laSetUnlocked === 'function') laSetUnlocked(true, 'test'); });
  await page.waitForFunction(() => typeof realModelQueue === 'undefined' || (realModelQueue.length === 0 && realModelLoading === 0), null, { timeout: 180000, polling: 500 }).catch(() => {});
  await page.waitForTimeout(6000);
  const nBoxes = await page.evaluate(setupCheck, WITH_LA);
  const tests = await page.evaluate(planTests, [N_BUILDINGS, WITH_LA]);
  const colliders = await page.evaluate(() => window.__cam.colliders.map(b => ({ kind: b.kind, x: +b.x.toFixed(1), z: +b.z.toFixed(1), hw: +b.hw.toFixed(1), hd: +b.hd.toFixed(1), h: +(b.roof - b.ground).toFixed(1) })));
  await page.evaluate(() => { window.__cam.on = true; });
  for (const t of tests) {
    await page.evaluate(`(${runTest.toString()})(${JSON.stringify(t)})`);
    await page.waitForTimeout(300);
  }
  const frames = await page.evaluate(() => { window.__cam.on = false; return window.__cam.frames.filter(f => f.test); });
  await browser.close();
  srv.close();

  const byMode = {};
  for (const f of frames) {
    const m = f.test.replace(/-\d+[abc]?$/, '');
    const r = byMode[m] || (byMode[m] = { frames: 0, insideBox: 0, underGround: 0, underWater: 0, nearWall: 0, worst: [] });
    r.frames++;
    if (f.inBox) { r.insideBox++; r.worst.push({ test: f.test, depth: f.inBox.depth, box: f.inBox.at, roof: f.inBox.roof, gameRoof: f.inBox.gameRoof, cam: [f.x, f.y, f.z] }); }
    if (f.underGround) r.underGround++;
    if (f.underWater) r.underWater++;
    if (f.nearWall) r.nearWall++;
  }
  let bad = 0;
  console.log(`camera-check: ${nBoxes} collider boxes, ${new Set(tests.map(t => t.spot.box.join())).size} buildings, ${frames.length} frames checked; page errors ${errors.length}`);
  for (const [m, r] of Object.entries(byMode)) {
    bad += r.insideBox + r.underGround + r.underWater;
    console.log(`  ${m.padEnd(8)} ${String(r.frames).padStart(5)} frames  inside a box ${String(r.insideBox).padStart(4)}  under ground ${String(r.underGround).padStart(3)}  under water ${String(r.underWater).padStart(3)}  within near plane of a wall ${String(r.nearWall).padStart(4)}`);
    r.worst.sort((a, b) => b.depth - a.depth).slice(0, 3).forEach(w => console.log(`      ${w.test}: ${w.depth} u inside the box at ${w.box} (roof ${w.roof}, the camera's ${w.gameRoof}), lens at ${w.cam}`));
  }
  if (errors.length) console.log('Page errors:\n  ' + errors.slice(0, 5).join('\n  '));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ when: new Date().toISOString(), nBoxes, colliders, tests, byMode, errors }, null, 1));
  process.exit(bad || errors.length ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
