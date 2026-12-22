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
    disconnect() {}
  }
  class GainNode extends Node { constructor(c) { super(c); this.gain = new AudioParam(1); } }
  class Osc extends Node { constructor(c) { super(c); this.frequency = new AudioParam(440); this.type = 'sine'; } start() { this.started = true; } stop() {} }
  class Filter extends Node { constructor(c) { super(c); this.frequency = new AudioParam(350); this.Q = new AudioParam(1); this.type = 'lowpass'; } }
  class Src extends Node { start() { this.started = true; } stop() {} }
  class MockAudioContext {
    constructor() { this.nodes = []; this.state = 'running'; this.currentTime = 1; this.sampleRate = 8000; this.destination = { dest: true }; contexts.push(this); }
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
  runInCtx(ctx, read('js/worldsfx.js'));
  // the first gesture unlocks the audio (js/pastimes.js), as in the browser
  runInCtx(ctx, `window.dispatchEvent({ type: 'pointerdown' })`);
  return ctx;
}
const tick = (ctx, ms) => runInCtx(ctx, `frameHooks.forEach(h => h(${ms}))`);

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

  it('everything on at once: crusher, blast, engine, oars, rain, wind, storehouse, workshop and steps all sound', () => {
    const ctx = load();
    runInCtx(ctx, `var rainShown = 1, quarryCrushing = true, camera = { position: { x: 0, y: 2, z: 0 } }, _s = Object.assign(SITE.quarry, { crusher: { x: 0, z: 0 } }), _l = Object.assign(SITE.lake, { shoreZ: 0 });
      var windNow = () => ({ strength: 1 }), storehouseLedMeshes = [{ material: { emissiveIntensity: 2 } }], workshopJobRunning = true, STOREHOUSE = { x: 0, z: 0 };
      var blastFx = { t: 0, root: { position: { x: 0, y: 0, z: 0 } } }, laTrainOnLine = () => ({ x: 0, z: 0 }), wildHawks = [1];
      var truck = { position: { x: 0, y: 0, z: 0 } }, boat = { position: { x: 0, y: 0, z: 0 } }, vehicleMeshes = { t: truck, b: boat };
      var vehicleRideStates = new Map([[truck, { speed: 3 }], [boat, { oarAmp: 1, rowPhase: 0 }]]);
      var vehicleTypeFor = n => (n === 'Truck' ? { mode: 'land', kind: 'truck' } : { mode: 'water', kind: 'boat' });
      state.vehicles = [{ id: 't', name: 'Truck' }, { id: 'b', name: 'Rowboat' }]; state.riding = 't'; Math.random = () => 0;`);
    tick(ctx, 1000);
    const loud = () => runInCtx(ctx, `contexts[0].nodes.filter(n => n.gain && (n.gain.target > 0.001 || n.gain.peak > 0.001)).length`);
    const n1 = loud();
    assert.ok(n1 >= 12, `only ${n1} gains sound`);
    runInCtx(ctx, `state.riding = 'b'`); tick(ctx, 1200);
    runInCtx(ctx, `vehicleRideStates.get(boat).rowPhase = 2`); tick(ctx, 1400);
    runInCtx(ctx, `keloStepSound('gravel', 1)`);
    assert.ok(loud() > n1);
    // mute fades every looping bus without throwing
    runInCtx(ctx, `document.hidden = true`);
    assert.doesNotThrow(() => tick(ctx, 1600));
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
