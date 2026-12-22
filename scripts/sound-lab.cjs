// Measures the game's sounds without a loudspeaker: the real sound files (js/soundwork.js, js/soundwatch.js,
// js/worldsfx.js, the shared output in js/pastimes.js) drawn into an OfflineAudioContext in Chromium.
//   node scripts/sound-lab.cjs            every sound and the loudest mixes: RMS and peak (dBFS)
//   node scripts/sound-lab.cjs --cost     work for the audio thread: % of one core (KELO_ROOT: another checkout's sounds)
//   node scripts/sound-lab.cjs --checks   distance, walls, mute, stop, volume
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(process.env.KELO_ROOT || path.join(__dirname, '..'), f), 'utf8');
const past = R('js/pastimes.js');
const AUDIO = past.slice(past.indexOf('// --- The game\'s sound output'), past.indexOf('function pastimeAudioCtx()'));
const JSON_OUT = process.argv.includes('--json');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  p.on('pageerror', e => { console.log('page error', e.message); process.exitCode = 1; });
  await p.goto('about:blank');
  await p.setContent('<script>' + `
    var hooks = [], clock = 0, off = null; performance.now = () => clock; try { localStorage } catch (e) { Object.defineProperty(window, 'localStorage', { value: { getItem: () => null, setItem() {} } }); }
    var state = { botPos: { x: 0, z: 0 }, vehicles: [], soundMuted: false, riding: null, speechBubble: '' }, camera = { position: { x: 0, y: 0, z: 0 } };
    var keloVoice = { speaking: false }, rainShown = 0, windK = 0, windNow = () => ({ strength: windK }), lookRoof = { boxes: new Map(), hidden: new Set() };
    var keloEveryFrame = f => hooks.push(f), pastimeAudioCtx = () => off;
  ` + AUDIO + R('js/soundwork.js') + R('js/soundwatch.js') + R('js/worldsfx.js') + `
    // draws secs of sound: each(t) is called ten times a second before the tick
    async function draw(secs, each) {
      const sr = 32000; clock += 100000; const t0 = clock;
      off = new OfflineAudioContext(2, sr * secs, sr); Object.defineProperty(off, 'state', { value: 'running' });
      sndS.live.clear(); sndS.bad.clear(); keloAudio.ctxs.length = 0; keloAudio.level = -1; window.oscs = 0;
      const step = t => { clock = t0 + t * 1000 + 1; if (t === 0) hooks.forEach(h => h(clock)); each(t); clock += 1; hooks.forEach(h => h(clock + 200)); };
      const tick = t => { clock = t0 + t * 1000; each(t); hooks[hooks.length - 1](clock); };
      tick(0);
      for (let k = 1; k < secs * 10; k++) off.suspend(k / 10).then(() => { tick(k / 10); off.resume(); });
      const buf = await off.startRendering();
      return buf;
    }
    function level(buf, from = 0.5, to = 1e9) {
      const L = buf.getChannelData(0), R = buf.getChannelData(1), a = Math.floor(from * buf.sampleRate), b = Math.min(L.length, Math.floor(to * buf.sampleRate)); let s = 0, pk = 0;
      for (let i = a; i < b; i++) { s += (L[i] * L[i] + R[i] * R[i]) / 2; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
      return { rms: Math.sqrt(s / Math.max(1, b - a)), peak: pk };
    }
  ` + '</' + 'script>');
  const db = v => (v > 0 ? (20 * Math.log10(v)).toFixed(1) : '-inf');
  const run = fn => p.evaluate(fn);
  if (process.argv.includes('--cost')) {
    const r = await run(async () => {
      const o = {}, L = (n, kinds) => () => { for (let i = 0; i < n; i++) keloSoundLoop('v' + i, kinds[i % kinds.length], 2, 1, i); };
      const cost = async (name, each) => { const v = []; for (let k = 0; k < 7; k++) { const t0 = Date.now(); await draw(20, each); v.push((Date.now() - t0) / 200); } o[name] = +v.sort((a, b) => a - b)[3].toFixed(2); };
      const some = ['crusher', 'diesel', 'mill', 'car', 'arc', 'water', 'fan', 'beeper'];
      await cost('nothing on, no wind', () => {}); windK = 0.5; rainShown = 1; await cost('rain and wind', () => {}); windK = rainShown = 0;
      await cost('2 machines', L(2, some)); await cost('8 machines', L(8, some)); await cost('3 cars', L(3, ['car']));
      windK = rainShown = 1; await cost('8 machines, storm, 4 blows and 3 steps a second', t => { L(8, some)(); const k = Math.round(t * 10); if (k % 5 === 0) { keloSound('hammer', 1, 1, 1); keloSound('rubble', 1, 1, 1); } if (k % 3 === 0) keloStepSound('gravel', 1); });
      return o;
    });
    for (const k in r) console.log(k.padEnd(52), r[k] + ' %');
    return b.close();
  }
  if (process.argv.includes('--checks')) {
    const r = await run(async () => {
      const o = {}, near = () => { Object.assign(camera.position, { x: 0, y: 1, z: 0 }); }, lv = async (secs, each, a, b) => level(await draw(secs, each), a, b).rms;
      const mill = () => keloSoundLoop('m', 'mill', 0, 1, 0);
      for (const d of [0, 5, 10, 20, 40, 60]) { near(); camera.position.x = d; o['mill at ' + d + ' u'] = await lv(3, mill, 1); }
      near(); camera.position.x = 5; const room = { box: { min: { x: -4, y: 0, z: -4 }, max: { x: 4, y: 4, z: 4 } } };
      lookRoof.boxes.set('A', room); o['mill at 5 u through a wall'] = await lv(3, mill, 1); lookRoof.boxes.clear(); near();
      o['mill, before he leaves'] = await lv(4, t => { if (t < 1.5) mill(); }, 0.5, 1.5); o['0.7 s hold, run-down over: from 3 s after the calls stop'] = await lv(6, t => { if (t < 1.5) mill(); }, 5, 6);
      state.soundMuted = false; o['muted at 1.5 s: from 1.7 s'] = await lv(3, t => { mill(); if (t >= 1.5 && !state.soundMuted) { state.soundMuted = true; keloAudioApply(0.02); } }, 1.7); state.soundMuted = false;
      let hid = false; Object.defineProperty(document, 'hidden', { get: () => hid, configurable: true });
      o['tab hidden at 1.5 s: from 1.8 s'] = await lv(3, t => { mill(); if (t >= 1.5 && !hid) { hid = true; keloAudioApply(0.02); } }, 1.8); hid = false;
      keloAudio.vol = 0.5; o['volume 50%'] = await lv(3, mill, 1); keloAudio.vol = 0; o['volume 0%'] = await lv(3, mill, 1); keloAudio.vol = 1;
      o['volume 100%'] = await lv(3, mill, 1); keloVoice.speaking = true; o['while he speaks'] = await lv(3, mill, 1); keloVoice.speaking = false;
      rainShown = 1; o['rain outdoors'] = await lv(4, () => {}, 2.5); lookRoof.boxes.set('A', room); o['rain, listener indoors'] = await lv(4, () => {}, 2.5); lookRoof.boxes.clear(); rainShown = 0;
      return o;
    });
    for (const k in r) console.log(k.padEnd(60), db(r[k]));
    return b.close();
  }
  const loops = await run(async () => { const o = {}; for (const k in SND_LOOPS) { Object.assign(camera.position, { x: 0, y: 0, z: 0 }); o[k] = level(await draw(3, () => keloSoundLoop('x', k, 0, 0, 0)), 1.5); } return o; });
  const hits = await run(async () => { const o = {}; for (const k in SND_HITS) { let rms = 0, peak = 0; for (let i = 0; i < 4; i++) { const l = level(await draw(3, t => { if (t === 0.5) keloSound(k, 0, 0, 0); }), 0.5); rms += l.rms / 4; peak += l.peak / 4; } o[k] = { rms, peak }; } return o; });
  const steps = await run(async () => { const o = {}; for (const k of ['concrete', 'stone', 'vinyl', 'wood', 'metal', 'carpet', 'grass', 'soil', 'gravel', 'sand', 'snow']) o[k] = level(await draw(2, t => { if (t === 0.5) keloStepSound(k, 1); }), 0.5, 1); return o; });
  if (JSON_OUT) { console.log(JSON.stringify({ loops, hits, steps })); return b.close(); }
  const mixes = await run(async () => {
    const o = {}, at = (x, z, y = 1.5) => Object.assign(camera.position, { x, y, z }), L = (id, k, x, z, v, r) => keloSoundLoop(id, k, x, 1, z, v, r), H = (t, every, k, x, z) => { if (Math.round(t * 10) % Math.round(every * 10) === 0) keloSound(k, x, 1, z); };
    const mix = async (name, secs, each) => { o[name] = level(await draw(secs, each), 1); };
    at(0, 0);
    await mix('quarry at work, 8 u away, with a blast', 8, t => { L('c', 'crusher', 8, 0); L('s', 'screen', 18, 8); L('e', 'diesel', 6, 4, 1, 1.2); L('t', 'tracks', 6, 4); L('h', 'hydraulic', 6, 4); L('b', 'beeper', 6, 4); L('j', 'jackhammer', 3, -3); if (t === 4) keloSound('blast', 30, 0, 20); H(t, 2, 'rubble', 6, 4); });
    windK = 0.3; rainShown = 0;
    await mix('workshop, everything running round him', 6, t => { L('m', 'mill', 4, 0); L('r', 'router', -4, 2); L('s', 'sawblade', 2, 3); L('g', 'grinder', 1, 1); L('a', 'arc', 3, -2); L('p', 'compressor', 5, 5); L('c', 'crane', 0, 6); L('d', 'rolldoor', -6, 6); H(t, 0.5, 'hammer', 1, 1); });
    windK = 1; rainShown = 1;
    await mix('storm outdoors, walking on gravel', 6, t => { if (Math.round(t * 10) % 5 === 0) keloStepSound('gravel', 1.5); });
    await mix('driving the dump truck in the storm', 6, t => { L('e', 'diesel', 3, 3, 1, 1.6); L('h', 'hydraulic', 3, 3); });
    windK = 0.2; rainShown = 0;
    await mix('helicopter, at the lens', 5, () => L('h', 'heli', 4, 4));
    await mix('LA street', 6, t => { L('1', 'car', 4, 2); L('2', 'car', -5, 4); L('3', 'car', 8, -4); L('4', 'crowd', 3, -3); L('5', 'coaster', 20, 10); L('6', 'ride', 25, 10); H(t, 1, 'walkbeep', 4, 4); if (t === 3) keloSound('firework', 30, 25, 20); });
    windK = 0;
    await mix('everything there is, all at the lens', 5, t => { let i = 0; for (const k in SND_LOOPS) L('q' + i++, k, 1, 1); for (const k in SND_HITS) H(t, 1, k, 1, 1); rainShown = windK = 1; });
    rainShown = windK = 0;
    return o;
  });
  const show = (t, o) => { console.log('--- ' + t); for (const k in o) console.log(k.padEnd(44), 'rms', db(o[k].rms).padStart(6), ' peak', db(o[k].peak).padStart(6)); };
  show('running, at the source', loops); show('blows, at the source', hits); show('steps', steps); show('mixes', mixes);
  await b.close();
})();
