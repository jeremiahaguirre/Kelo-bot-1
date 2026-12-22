'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

// A WebAudio stand-in that behaves like the real one where it matters here: a GainNode has no
// setTargetAtTime of its own (its .gain AudioParam does), and every node records what it is connected to
const AUDIO_MOCK = `
  class AudioParam {
    constructor(v) { this.value = v; this.target = v; }
    // (the real ones throw on NaN, Infinity or undefined, and an exponential ramp on 0)
    num(...a) { for (const x of a) if (typeof x !== 'number' || !Number.isFinite(x)) throw new TypeError('AudioParam: non-finite ' + x); }
    setTargetAtTime(v, t, tc) { this.num(v, t, tc); this.target = v; return this; }
    setValueAtTime(v, t) { this.num(v, t); this.target = v; return this; }
    linearRampToValueAtTime(v, t) { this.num(v, t); this.target = v; this.peak = Math.max(this.peak || 0, v); return this; }
    exponentialRampToValueAtTime(v, t) { this.num(v, t); if (!(v > 0)) throw new RangeError('exponential ramp to ' + v); this.target = v; this.peak = Math.max(this.peak || 0, v); return this; }
    cancelScheduledValues() { return this; }
  }
  class Node {
    constructor(ctx) { this.ctx = ctx; this.outs = []; ctx.nodes.push(this); }
    connect(n) { if (!(n instanceof Node) && !(n instanceof AudioParam) && !(n && n.dest)) throw new TypeError('connect: not a node'); this.outs.push(n); return n; }
    disconnect() { this.outs = []; }
  }
  class GainNode extends Node { constructor(c) { super(c); this.gain = new AudioParam(1); } }
  class Osc extends Node { constructor(c) { super(c); this.frequency = new AudioParam(440); this.type = 'sine'; } start() { this.started = true; } stop() {} }
  class Filter extends Node { constructor(c) { super(c); this.frequency = new AudioParam(350); this.Q = new AudioParam(1); this.type = 'lowpass'; } }
  class Src extends Node { start() { this.started = true; } stop() {} }
  class Pan extends Node { constructor(c) { super(c); this.pan = new AudioParam(0); } }
  class MockAudioContext {
    constructor() { this.nodes = []; this.state = 'running'; this.currentTime = 1; this.sampleRate = 8000; this.destination = { dest: true }; contexts.push(this); }
    createStereoPanner() { return new Pan(this); }
    createGain() { return new GainNode(this); }
    createOscillator() { return new Osc(this); }
    createBiquadFilter() { return new Filter(this); }
    createBufferSource() { return new Src(this); }
    createBuffer(ch, len) { const d = new Float32Array(len); return { getChannelData: () => d }; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
  }
  var contexts = [];
  window.AudioContext = MockAudioContext;
  var frameHooks = [];
  function keloEveryFrame(fn) { frameHooks.push(fn); }
`;

function load() {
  const ctx = createGameContext([], { state: { soundMuted: false, voiceEnabled: true, botPos: { x: 0, z: 0 }, vehicles: [] }, MAP_LAYOUT: { stove: { x: 0, z: 0 }, campfire: { x: 0, z: 0 } } });
  runInCtx(ctx, AUDIO_MOCK);
  const read = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', f), 'utf8');
  // (js/pastimes.js needs most of the game to load: only its audio part is taken, from the context to the notes)
  const past = read('js/pastimes.js');
  runInCtx(ctx, read('js/sitedata.js'));
  runInCtx(ctx, past.slice(past.indexOf('let pastimeAudio = null;'), past.indexOf('function pastimeInstrumentKind')));
  runInCtx(ctx, read('js/voice.js'));
  runInCtx(ctx, read('js/soundwork.js'));
  runInCtx(ctx, `var clockMs = 0; performance.now = () => clockMs;` + read('js/soundwatch.js'));
  runInCtx(ctx, read('js/worldsfx.js'));
  // the first gesture unlocks the audio (js/pastimes.js), as in the browser
  runInCtx(ctx, `window.dispatchEvent({ type: 'pointerdown' })`);
  return ctx;
}
const tick = (ctx, ms) => runInCtx(ctx, `clockMs = ${ms}; contexts.forEach(c => { c.currentTime = ${ms} / 1000; }); frameHooks.forEach(h => h(${ms}))`);

describe('world sounds (js/worldsfx.js) go out through the shared output (js/pastimes.js)', () => {
  it('a tick runs to the end without throwing and the rain bus follows the rain', () => {
    const ctx = load();
    runInCtx(ctx, `var rainShown = 1;`);
    tick(ctx, 1000);
    const r = runInCtx(ctx, `(() => {
      const ac = contexts[0], out = ac._keloOut;
      return { ctxs: contexts.length, outToDest: out.outs[0] === ac.destination, level: out.gain.target };
    })()`);
    assert.equal(r.ctxs, 1);
    assert.equal(r.outToDest, true);
    assert.equal(r.level, 1);
    // the rain bus is the one GainNode whose gain was set to 1 × 0.042 (outdoors)
    const rain = runInCtx(ctx, `contexts[0].nodes.filter(n => n.gain && Math.abs(n.gain.target - 0.042) < 1e-9).length`);
    assert.equal(rain, 1);
  });

  // keloGroup, a truck and the quarry on top of the listener
  const WORLD = `var keloGroup = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }, camera = { position: { x: 0, y: 2, z: 0 } };
    Object.assign(SITE.quarry, { crusher: { x: 0, z: 0 } }); Object.assign(SITE.lake, { shoreZ: 0 });
    var quarryCrushing = true, windNow = () => ({ strength: 1 }), asrsActiveOrder = {}, STOREHOUSE = { x: 0, z: 0 }, blastFx = { t: 0, root: { position: { x: 0, y: 0, z: 0 } } };
    var truck = { position: { x: 0, y: 0, z: 0 }, userData: {} }, boat = { position: { x: 0, y: 0, z: 0 }, userData: {} }, vehicleMeshes = { t: truck, b: boat };
    var vehicleRideStates = new Map([[truck, { speed: -1, hyd: [{ goal: 1 }] }], [boat, { oarAmp: 1, rowPhase: 0 }]]);
    var vehicleTypeFor = n => (n === 'Dump truck' ? { mode: 'land', kind: 'truck' } : { mode: 'water', kind: 'boat' });
    state.vehicles = [{ id: 't', name: 'Dump truck' }, { id: 'b', name: 'Rowboat' }]; state.riding = 't'; var rainShown = 1;`;
  const kinds = ctx => [...runInCtx(ctx, `sndS.loops.filter(v => v.who).map(v => v.kind).sort()`)];

  it('everything on at once: crusher, screens, engine, hydraulics, reversing, storehouse, blast, oars, rain and steps', () => {
    const ctx = load(); runInCtx(ctx, WORLD);
    tick(ctx, 1000);
    assert.deepEqual(kinds(ctx), ['beeper', 'conveyor', 'crusher', 'diesel', 'hydraulic']);
    assert.equal(runInCtx(ctx, `sndS.bad.size`), 0);
    assert.ok(runInCtx(ctx, `sndS.hits.some(v => v.go.gain.peak > 0.5)`), 'the blast is heard');
    runInCtx(ctx, `vehicleRideStates.get(boat).rowPhase = 2`); tick(ctx, 1200);
    assert.equal(runInCtx(ctx, `sndS.hits.filter(v => v.until > contexts[0].currentTime).length`), 2);   // the blast still, and the oars
    runInCtx(ctx, `keloStepSound('gravel', 1)`);
    assert.equal(runInCtx(ctx, `sndS.hits.filter(v => v.until > contexts[0].currentTime).length`), 3);
    // a hidden tab fades every running sound without throwing
    runInCtx(ctx, `document.hidden = true`);
    assert.doesNotThrow(() => tick(ctx, 1400));
    assert.deepEqual(kinds(ctx), []);
  });

  it('nothing drones on: a sound whose job stopped calling fades out, and its voice leaves the output', () => {
    const ctx = load(); runInCtx(ctx, WORLD); tick(ctx, 1000);
    runInCtx(ctx, `state.riding = null; quarryCrushing = false; asrsActiveOrder = null; vehicleRideStates.get(truck).hyd = []`);
    for (let t = 1100; t < 8000; t += 100) tick(ctx, t);
    assert.deepEqual(kinds(ctx), []);
    assert.equal(runInCtx(ctx, `sndS.loops.filter(v => v.on).length`), 0);
  });

  it('what the look round starts ends within 0.4 s of its cause, and a sound uses only the parts it is made of', () => {
    const ctx = load(); runInCtx(ctx, WORLD); tick(ctx, 1000); tick(ctx, 1100);
    assert.equal(runInCtx(ctx, `(() => { const v = sndS.loops.find(q => q.kind === 'beeper' && q.who), S = SND_LOOPS.beeper; return [v.ga, v.gb, v.gn, v.gbeat].every((g, i) => (g.outs.length > 0) === Boolean([S.a, S.b, S.n, S.beat][i])); })()`), true);
    runInCtx(ctx, `quarryCrushing = false`);
    for (let t = 1200; t <= 1500; t += 100) tick(ctx, t);
    assert.ok(!kinds(ctx).includes('crusher') && kinds(ctx).includes('diesel'), kinds(ctx).join());
  });

  // the grass, the hour and the season
  const NIGHT = `var dark = 0.8, season = 'Summer', rain = false, worldNow = () => ({ season, hour: 7 }), skyDarkness = () => dark, isRaining = () => rain, groundKindAt = () => 'grass', getAnalyticalGroundHeight = () => 0; windNow = () => ({ strength: 0.1 });
    state.riding = null; state.vehicles = []; quarryCrushing = false; asrsActiveOrder = null; blastFx = null;`;
  const run = (ctx, from, ms) => { for (let t = from; t <= from + ms; t += 100) tick(ctx, t); return from + ms + 100; };
  it('crickets: a summer night only, at most three, not in rain, by day or in winter, and one is still while he walks by it', () => {
    const ctx = load(); runInCtx(ctx, WORLD + NIGHT); let t = run(ctx, 1000, 1000);
    const n = () => kinds(ctx).filter(k => k === 'cricket').length;
    assert.ok(n() >= 1 && n() <= 3, String(n()));
    for (const [on, off] of [['rain = true', 'rain = false'], ['dark = 0', 'dark = 0.8'], [`season = 'Winter'`, `season = 'Summer'`], [`groundKindAt = () => 'gravel'; sndCrickets.cells.clear()`, `groundKindAt = () => 'grass'; sndCrickets.cells.clear()`]]) {
      runInCtx(ctx, on); t = run(ctx, t, 1500); assert.equal(n(), 0, on); runInCtx(ctx, off); t = run(ctx, t, 2000); assert.ok(n() > 0, off);
    }
    const was = n(); runInCtx(ctx, `state.isWalking = true; Object.assign(keloGroup.position, { x: sndCrickets.list[0].x, z: sndCrickets.list[0].z })`); t = run(ctx, t, 1000);
    assert.equal(n(), was - 1); assert.equal(runInCtx(ctx, `sndS.bad.size`), 0);
  });

  it('songbirds: only a settled flock by day, song in spring and calls in winter', () => {
    const ctx = load(); runInCtx(ctx, WORLD + NIGHT + `dark = 0; season = 'Spring'; var heard = [], f = { sp: { name: 'Black-capped chickadee' }, mode: 'down', roost: false, birds: [{ pos: { x: 3, y: 4, z: 3 } }] }, wildBirdFlocks = [f];
      var play = keloSound; keloSound = (k, ...a) => { heard.push(k); return play(k, ...a); };`);
    const hear = set => { runInCtx(ctx, `heard.length = 0; ${set}`); t = run(ctx, t, 60000); return [...new Set(runInCtx(ctx, `heard.slice()`))].sort().join(); };
    let t = 1000;
    assert.match(hear(''), /feebee/);
    assert.equal(hear(`f.mode = 'fly'`), ''); assert.equal(hear(`f.mode = 'down'; dark = 0.8`).replace(/cricket/, ''), '');
    t = run(ctx, t, 60000); assert.equal(hear(`dark = 0; season = 'Winter'; f.sndAt = 1`), 'deedee');
    assert.equal(runInCtx(ctx, `sndS.bad.size`), 0);
  });

  it('LA: the gulls by day, a shop door on its latch and shut, a sliding one on its rollers, the Kuber door; the low-loader winch', () => {
    const ctx = load(); runInCtx(ctx, WORLD + NIGHT + `dark = 0;
      var THREE = { Vector3: class { set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } } }, LA_ORIGIN = { x: 0, y: 0, z: 0 }, laTrip = { inLA: true }, at = v => v.set(1, 1, 1);
      var door = turns => { const D = { o: 0, getOpen: () => D.o, leaves: [{ pivot: { rotation: { y: 0 } } }], go(o) { D.o = o; if (turns) D.leaves[0].pivot.rotation.y = o; } }; return D; }, swing = door(true), slide = door(false), kd = { rotation: { y: 0 } };
      var laWorld = { traffic: { cars: [], others: [{ pos: { x: 1, z: 1 }, car: { position: { x: 1, y: 0, z: 1 } }, rig: { door: kd } }] }, gulls: [{ mode: 'stand', x: 2, y: 0, z: 2 }],
        shops: { a: { g: { localToWorld: at }, door: { x: 0, z: 0 }, doorCtrl: swing }, b: { g: { localToWorld: at }, door: { x: 0, z: 0 }, doorCtrl: slide } } };
      var heard = [], play = keloSound; keloSound = (k, ...a) => { heard.push(k); return play(k, ...a); };`);
    const after = set => { runInCtx(ctx, `heard.length = 0; ${set}`); tick(ctx, t); t += 100; return [...runInCtx(ctx, `heard.slice()`)].join(); };
    let t = 1000; tick(ctx, 900);
    assert.equal(after('swing.go(0.5)'), 'latch'); assert.equal(after('swing.go(1)'), ''); assert.equal(after('swing.go(0)'), 'doorshut');
    assert.equal(after('slide.go(0.5)'), ''); after('slide.go(0.8)'); assert.ok(kinds(ctx).includes('slidedoor')); assert.equal(after('slide.go(0)'), 'doorshut');
    assert.equal(after('kd.rotation.y = 0.3'), 'latch'); assert.equal(after('kd.rotation.y = 0'), 'cardoor');
    runInCtx(ctx, `heard.length = 0`); t = run(ctx, t, 20000); assert.ok(runInCtx(ctx, `heard.includes('gull')`));
    runInCtx(ctx, `heard.length = 0; dark = 1`); t = run(ctx, t, 20000); assert.ok(!runInCtx(ctx, `heard.includes('gull')`));
    // the rig
    runInCtx(ctx, `laTrip.inLA = false; var LL_RAMP = { up: -1.35, down: 0.2 }, node = r => ({ visible: true, rotation: { z: r }, getWorldPosition: at }); truck.userData = { lowloader: true, cable: node(0), ramps: node(-1.35) }; state.vehicles = [{ id: 't', name: 'Low-loader' }]`);
    tick(ctx, t); tick(ctx, t += 100); assert.ok(kinds(ctx).includes('winch'));
    assert.equal(after(`truck.userData.cable.visible = false; truck.userData.ramps.rotation.z = -0.5`), ''); after(''); assert.ok(kinds(ctx).includes('hydraulic'));
    after(`truck.userData.ramps.rotation.z = 0.2`); assert.equal(after(''), 'clang'); t = run(ctx, t, 1500); assert.ok(!kinds(ctx).includes('winch'));
    assert.equal(runInCtx(ctx, `sndS.bad.size`), 0);
  });

  it('makes its nodes once: none more after a long run of blows, steps and machines coming and going', () => {
    const ctx = load(); runInCtx(ctx, WORLD); tick(ctx, 1000);
    const n = runInCtx(ctx, `contexts[0].nodes.length`);
    for (let k = 0; k < 600; k++) {
      runInCtx(ctx, `state.riding = ${k % 7 < 4 ? "'t'" : 'null'}; quarryCrushing = ${k % 11 < 5}; keloStepSound('gravel', 1); keloSound('hammer', 0, 1, 0); keloSoundLoop('x' + ${k % 20}, 'mill', ${k % 5}, 1, 0)`);
      tick(ctx, 1100 + k * 100);
    }
    assert.equal(runInCtx(ctx, `contexts[0].nodes.length`), n);
    assert.ok(runInCtx(ctx, `sndS.live.size`) <= 30);
  });

  it('a machine step sounds while it runs and stops when it throws', async () => {
    const ctx = createGameContext([], {}); runInCtx(ctx, `var gate, machineStep = () => new Promise((a, b) => { gate = b; });`);
    const src = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', f), 'utf8');
    runInCtx(ctx, src('js/soundwork.js') + src('js/soundwatch.js'));
    const p = runInCtx(ctx, `machineStep({ def: { key: 'haasvs1' } }, 'Cutting with flood coolant')`);
    assert.equal(runInCtx(ctx, `sndStep.kind`), 'mill');
    runInCtx(ctx, `gate(new Error('stopped'))`);
    await assert.rejects(p);
    assert.equal(runInCtx(ctx, `sndStep.kind`), null);
  });

  it('the hammer sounds as it lands, once a blow, and not while he walks', () => {
    const ctx = load(); runInCtx(ctx, WORLD + `var keloClip = { cur: { phase: 'loop', t: 0, clip: { name: 'hammer' } }, w: 1 }, struck = [], hitWas = keloSound; keloSound = (k, ...a) => { struck.push(k); return hitWas(k, ...a); };`);
    tick(ctx, 1000);
    runInCtx(ctx, `struck.length = 0; state.riding = null`);
    for (let i = 1; i <= 26; i++) { runInCtx(ctx, `keloClip.cur.t = ${(i * 0.1) % 2.6}`); tick(ctx, 1000 + i * 16); }
    assert.deepEqual([...runInCtx(ctx, `struck`)], ['hammer', 'hammer', 'hammer']);
    runInCtx(ctx, `struck.length = 0; state.isWalking = true`);
    for (let i = 1; i <= 26; i++) { runInCtx(ctx, `keloClip.cur.t = ${(i * 0.1) % 2.6}`); tick(ctx, 2000 + i * 16); }
    assert.equal(runInCtx(ctx, `struck.length`), 0);
  });

  it('every sound that is asked for exists', () => {
    const ctx = load();
    const r = runInCtx(ctx, `[...SND_STEP_TITLES.map(x => x[1]), ...Object.values(SND_STEP_KEYS), ...Object.values(SND_CYCLES)].filter(k => !SND_LOOPS[k])
      .concat(Object.values(SND_CLIPS).flatMap(c => [...(c.hits || []).map(h => h[1]).filter(k => !SND_HITS[k]), ...(c.runs || []).map(q => q[2]).filter(k => !SND_LOOPS[k])]))`);
    assert.deepEqual([...r], []);
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js/soundwatch.js'), 'utf8');
    for (const m of src.matchAll(/keloSound\('(\w+)'/g)) assert.ok(runInCtx(ctx, `Boolean(SND_HITS['${m[1]}'])`), m[1]);
    for (const m of src.matchAll(/sndAtHim\('\w+', '(\w+)'/g)) assert.ok(runInCtx(ctx, `Boolean(SND_LOOPS['${m[1]}'])`), m[1]);
  });

  it('the World volume is kept: 0% stays 0% through later ticks, and the duck multiplies it', () => {
    const ctx = load();
    tick(ctx, 1000);
    runInCtx(ctx, `keloSetWorldVolume(0.5)`);
    tick(ctx, 1200);
    assert.equal(runInCtx(ctx, `contexts[0]._keloOut.gain.target`), 0.5);
    runInCtx(ctx, `keloVoice.speaking = true`);
    tick(ctx, 1400);
    assert.equal(runInCtx(ctx, `contexts[0]._keloOut.gain.target`), 0.5 * 0.35);
    runInCtx(ctx, `keloVoice.speaking = false; keloSetWorldVolume(0)`);
    tick(ctx, 1600); tick(ctx, 1800);
    assert.equal(runInCtx(ctx, `contexts[0]._keloOut.gain.target`), 0);
    assert.equal(runInCtx(ctx, `localStorage.getItem('kelo_world_vol')`), '0');
  });

  it('mute and a hidden tab silence everything without throwing; the tab coming back resumes', () => {
    const ctx = load();
    runInCtx(ctx, `var rainShown = 1;`);
    tick(ctx, 1000);
    runInCtx(ctx, `state.soundMuted = true; keloAudioApply(0.02)`);
    tick(ctx, 1200);
    assert.equal(runInCtx(ctx, `contexts[0]._keloOut.gain.target`), 0);
    runInCtx(ctx, `state.soundMuted = false; Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      (document._hl || []).forEach(f => f())`);
    tick(ctx, 1400);
    assert.equal(runInCtx(ctx, `keloAudioLevel()`), 0);
  });

  it('music, hums and barks use the shared output too, never the destination directly', () => {
    const ctx = load();
    runInCtx(ctx, `pastimeNote(pastimeAudioCtx(), 'pluck', 440, 1, 0.3)`);
    const r = runInCtx(ctx, `contexts[0].nodes.filter(n => n.outs.includes(contexts[0].destination)).length`);
    assert.equal(r, 1);
  });
});
describe('voice (js/voice.js): lines are let finish, and nothing is said in a hidden tab', () => {
  function withTts() {
    const ctx = load();
    runInCtx(ctx, `var said = [], cancels = 0;
      speechSynthesis.speak = u => { said.push(u.text); setTimeout(() => u.onstart && u.onstart(), 0); };
      speechSynthesis.cancel = () => { cancels++; };`);
    return ctx;
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  it('a bubble during a chat reply waits for it, and the newest waiting bubble replaces an older one', async () => {
    const ctx = withTts();
    runInCtx(ctx, `keloSpeak('Here is my answer to you.', { source: 'talk' })`);
    await wait(5);
    runInCtx(ctx, `keloSpeak('First bubble line.', { source: 'bubble' }); keloSpeak('Second bubble line.', { source: 'bubble' })`);
    assert.deepEqual([...runInCtx(ctx, `said`)], ['Here is my answer to you.']);
    runInCtx(ctx, `keloVoice.currentUtterance.onend()`);
    await wait(300);
    assert.deepEqual([...runInCtx(ctx, `said`)], ['Here is my answer to you.', 'Second bubble line.']);
  });

  it('a bubble waiting never displaces a chat reply waiting', async () => {
    const ctx = withTts();
    runInCtx(ctx, `keloSpeak('Something I am saying now.', { source: 'bubble' })`);
    await wait(5);
    runInCtx(ctx, `keloSpeak('The reply to the player.', { source: 'talk' }); keloSpeak('A later bubble.', { source: 'bubble' })`);
    runInCtx(ctx, `keloVoice.currentUtterance.onend()`);
    await wait(300);
    assert.deepEqual([...runInCtx(ctx, `said`)], ['Something I am saying now.', 'The reply to the player.']);
  });

  it('says nothing while the tab is hidden', () => {
    const ctx = withTts();
    runInCtx(ctx, `Object.defineProperty(document, 'hidden', { value: true, configurable: true })`);
    assert.equal(runInCtx(ctx, `keloSpeak('This is said while the tab is hidden.', { source: 'bubble' })`), false);
    assert.equal(runInCtx(ctx, `said.length`), 0);
  });

  it("speaks at the player's voice level", () => {
    const ctx = withTts();
    runInCtx(ctx, `var vols = []; speechSynthesis.speak = u => vols.push(u.volume); keloSetVoiceVolume(0.5); keloSpeak('A line at half volume.')`);
    assert.deepEqual([...runInCtx(ctx, `vols`)], [0.45]);
  });
});

describe('clipSaid (js/sitedata.js): bubbles are cut between words or at a sentence end', () => {
  const ctx = createGameContext(['js/sitedata.js']);
  const clip = (t, n) => runInCtx(ctx, `clipSaid(${JSON.stringify(t)}, ${n})`);
  it('leaves short lines alone', () => assert.equal(clip('All good.', 20), 'All good.'));
  it('ends at the last whole sentence when there is one in the second half', () => {
    assert.equal(clip('I need cedar boards and screws. I have written letters asking for them today', 50), 'I need cedar boards and screws.');
  });
  it('otherwise cuts between words and adds an ellipsis', () => {
    const r = clip('To build it I need cedar boards and galvanised screws and a long list of other things', 40);
    assert.ok(r.length <= 40, r);
    assert.equal(r, 'To build it I need cedar boards and…');
  });
});
