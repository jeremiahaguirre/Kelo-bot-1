// Kelo-bot-1 — js/soundwork.js
// The sounds of work: machines, tools, vehicles and blows, all made here from tones and noise (no recordings).
// Loaded before js/worldsfx.js, which ticks it ten times a second (sndTick) and keeps the weather and the places.
//   keloSoundLoop(id, kind, x, y, z, vol, rate)  something runs: call it again and again WHILE it runs (every frame or
//       at least every SND_HOLD ms). It stops by itself when the calls stop, so nothing can drone on after a job that
//       was dropped, threw, or was left half done. (js/soundwatch.js looks ten times a second: its sounds end within 0.3 s)
//   keloSound(kind, x, y, z, vol, rate, delay)  one blow, click, splash: call it at the moment of contact.
// The nodes are made once: SND_LOOP_N running voices and SND_HIT_N for the blows, given to whatever is loudest where
// the listener (the camera) is; a voice nobody uses is taken off the output, so it costs nothing. Each fades with
// distance, sits left or right of the picture, and is dull and low through a wall (sndThrough).

const SND_HOLD = 700, SND_LOOP_N = 8, SND_HIT_N = 12;
const SND_MUFFLE = 620, SND_OPEN = 18000;   // Hz: what gets through a wall, and no wall

const sndS = { ctx: null, out: null, loops: [], hits: [], live: new Map(), noise: null, look: 0, looking: false, ear: { x: 0, y: 0, z: 0, rx: 1, rz: 0, room: null }, bad: new Set() };

function sndNoise(ctx) {
      if (sndS.noise && sndS.noise.sampleRate === ctx.sampleRate) return sndS.noise;
      const len = Math.floor(ctx.sampleRate * 2), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return sndS.noise = buf;
    }
function sndNoiseSrc(ctx) { const s = ctx.createBufferSource(); s.buffer = sndNoise(ctx); s.loop = true; s.start(0, Math.random() * 1.8); return s; }
function sndOsc(ctx, type) { const o = ctx.createOscillator(); o.type = type; o.start(); return o; }
function sndGain(ctx, v) { const g = ctx.createGain(); g.gain.value = v; return g; }
function sndFilter(ctx, type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

// Only the parts a sound is made of are joined on: an unused tone or noise is not worked out at all
function sndParts(v, parts) {
      for (const [g, on] of parts) if (Boolean(g.sndOn) !== on) { g.sndOn = on; if (on) g.connect(g.sndTo); else g.disconnect(); }
    }
// The way out of a voice: the wall (a low pass), its level, its side of the picture
function sndTail(ctx, from) {
      const wall = sndFilter(ctx, 'lowpass', SND_OPEN, 0.4), level = sndGain(ctx, 0), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      from.connect(wall); wall.connect(level); if (pan) level.connect(pan);
      return { wall, level, pan, end: pan || level };
    }
function sndBuild(ctx, out) {
      if (sndS.ctx === ctx) return;
      sndS.ctx = ctx; sndS.out = out; sndS.loops.length = 0; sndS.hits.length = 0;
      sndS.live.forEach(e => { e.voice = null; });
      for (let i = 0; i < SND_LOOP_N; i++) {
        const v = { a: sndOsc(ctx, 'sawtooth'), b: sndOsc(ctx, 'triangle'), n: sndNoiseSrc(ctx), beat: sndOsc(ctx, 'sine') };
        v.ga = sndGain(ctx, 0); v.gb = sndGain(ctx, 0); v.gn = sndGain(ctx, 0); v.gbeat = sndGain(ctx, 0); v.mix = sndGain(ctx, 1);
        v.fa = sndFilter(ctx, 'lowpass', 800, 0.5); v.fn = sndFilter(ctx, 'bandpass', 1000, 0.7);
        v.a.connect(v.ga); v.ga.sndTo = v.fa; v.b.connect(v.gb); v.gb.sndTo = v.fa; v.fa.sndTo = v.mix;
        v.n.connect(v.fn); v.fn.connect(v.gn); v.gn.sndTo = v.mix;
        v.beat.connect(v.gbeat); v.gbeat.sndTo = v.mix.gain;
        v.tail = sndTail(ctx, v.mix); v.who = null; v.on = false; v.offAt = 0;
        sndS.loops.push(v);
      }
      for (let i = 0; i < SND_HIT_N; i++) {
        const v = { n: sndNoiseSrc(ctx), o: sndOsc(ctx, 'sine'), r: sndOsc(ctx, 'sine') };
        v.gn = sndGain(ctx, 0); v.go = sndGain(ctx, 0); v.gr = sndGain(ctx, 0); v.fn = sndFilter(ctx, 'bandpass', 1000, 1); v.mix = sndGain(ctx, 1);
        v.n.connect(v.fn); v.fn.connect(v.gn); v.gn.sndTo = v.mix; v.o.connect(v.go); v.go.sndTo = v.mix; v.r.connect(v.gr); v.gr.sndTo = v.mix;
        v.tail = sndTail(ctx, v.mix); v.until = 0; v.loud = 0; v.on = false;
        sndS.hits.push(v);
      }
    }

// --- Where it is heard from ------------------------------------------------------------------------------
// The building a point is in (js/look.js keeps every building's box for its roof), or null out of doors
// (in LA all the roofs hang in one group: there it is the shop he is in, js/laloader.js laWorld.inside, a few steps round him)
function sndRoomAt(x, y, z) {
      if (typeof laTrip !== 'undefined' && laTrip.inLA) {
        const at = typeof laWorld !== 'undefined' && laWorld ? laWorld.inside : null, b = at && typeof state !== 'undefined' ? state.botPos : null;
        return b && Math.abs(x - b.x) < 10 && Math.abs(z - b.z) < 10 ? at : null;
      }
      if (typeof lookRoof === 'undefined' || !lookRoof.boxes) return null;
      for (const [root, c] of lookRoof.boxes) {
        const b = c.box;
        if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && y > b.min.y - 1 && y < b.max.y) return root;
      }
      return null;
    }
// The listener: the camera; with the roof off (seen from above) it hears the room he is in
function sndListen() {
      const E = sndS.ear, bot = typeof state !== 'undefined' && state.botPos ? state.botPos : null;
      if (typeof camera !== 'undefined' && camera && camera.position) {
        E.x = camera.position.x; E.y = camera.position.y; E.z = camera.position.z;
        const m = camera.matrixWorld && camera.matrixWorld.elements;
        if (m) { E.rx = m[0]; E.rz = m[2]; }
      } else { E.x = bot ? bot.x : 0; E.y = 12; E.z = bot ? bot.z + 18 : 18; }
      E.room = sndRoomAt(E.x, E.y, E.z);
      if (!E.room && bot && typeof lookRoof !== 'undefined' && lookRoof.hidden && lookRoof.hidden.size) {
        const k = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : null;
        E.room = sndRoomAt(bot.x, k ? k.y + 0.5 : 0.5, bot.z);
      }
      return E;
    }
// 1 at the source, falling with distance to nothing at `far`
function sndFade(x, y, z, near, far) {
      const E = sndS.ear, d = Math.hypot(E.x - x, (E.y - y) * 0.65, E.z - z);
      return d >= far ? 0 : near / (near + d) * (1 - d / far);
    }
// What the walls between leave of it: 1 in the same room or both outside, less through one wall, less through two
function sndThrough(room) { const e = sndS.ear.room; return room === e ? 1 : room && e ? 0.22 : 0.45; }
function sndSide(x, z) {
      const E = sndS.ear, dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz);
      return d < 0.5 ? 0 : Math.max(-0.7, Math.min(0.7, (dx * E.rx + dz * E.rz) / d * 0.7 * Math.min(1, d / 6)));
    }

// --- Things that run -------------------------------------------------------------------------------------
function keloSoundLoop(id, kind, x, y, z, vol = 1, rate = 1) {
      if (!SND_LOOPS[kind] || !Number.isFinite(x + y + z + vol + rate)) return;
      let e = sndS.live.get(id);
      if (!e) sndS.live.set(id, e = { kind, x, y, z, vol, rate, until: 0, voice: null, level: 0, room: null });
      e.kind = kind; e.x = x; e.y = y; e.z = z; e.vol = vol; e.rate = rate; e.until = performance.now() + SND_HOLD;
      e.look = sndS.looking ? sndS.look : 0;
    }
function sndLoopTune(v, S, rate, t, tc) {
      const set = (p, val) => { if (tc) p.setTargetAtTime(val, t, tc); else { p.cancelScheduledValues(t); p.setValueAtTime(val, t); } };
      set(v.a.frequency, S.a ? S.a[1] * rate : 60); set(v.b.frequency, S.b ? S.b[1] * rate : 60);
      set(v.fn.frequency, S.n ? Math.min(9000, S.n[1] * (0.6 + 0.4 * rate)) : 1000); set(v.beat.frequency, S.beat ? S.beat[1] * rate : 1);
    }
function sndLoopGive(v, e, S, t) {
      if (S.a) v.a.type = S.a[0]; if (S.b) v.b.type = S.b[0]; if (S.n) v.fn.type = S.n[0]; if (S.beat) v.beat.type = S.beat[0];
      const put = (g, val) => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(val, t); };
      put(v.ga, S.a ? S.a[2] : 0); put(v.gb, S.b ? S.b[2] : 0); put(v.gn, S.n ? S.n[3] : 0); put(v.gbeat, S.beat ? S.beat[2] : 0); put(v.mix, S.beat ? 1 - S.beat[2] : 1);
      v.fn.Q.setValueAtTime(S.n ? S.n[2] : 1, t); v.fa.frequency.setValueAtTime(S.cut || 1200, t);
      sndLoopTune(v, S, e.rate, t, 0);
      sndParts(v, [[v.ga, Boolean(S.a)], [v.gb, Boolean(S.b)], [v.fa, Boolean(S.a || S.b)], [v.gn, Boolean(S.n)], [v.gbeat, Boolean(S.beat)]]);
      if (!v.on) { v.tail.end.connect(sndS.out); v.on = true; }
      v.who = e; v.stop = S.stop || 0.09; e.voice = v;
    }
function sndLoopsTick(t, now) {
      const live = sndS.live; let top = 0;
      for (const [id, e] of live) {
        if (now > e.until + 20000) { if (e.voice) sndLoopDrop(e, t); live.delete(id); continue; }
        const S = SND_LOOPS[e.kind];
        // (asked for by the look round, js/soundwatch.js: over as soon as three looks in a row have not asked)
        if (now > e.until || (e.look && sndS.look - e.look > 2)) e.level = 0;
        else { e.room = sndRoomAt(e.x, e.y, e.z); e.level = sndFade(e.x, e.y, e.z, S.near || 12, S.far || 70) * sndThrough(e.room) * S.vol * e.vol; }
        if (e.level < 0.0004) e.level = 0;
        if (e.voice && (!e.level || e.voice.kind !== e.kind)) sndLoopDrop(e, t);
        if (e.level > top) top = e.level;
      }
      // (38 dB under the loudest one nobody hears it: it gets no voice, and gives up the one it has)
      for (const [, e] of live) if (e.level && e.level * (e.voice ? 80 : 55) < top) { if (e.voice) sndLoopDrop(e, t); e.level = 0; }
      for (const v of sndS.loops) if (v.on && !v.who && t > v.offAt) { v.tail.end.disconnect(); v.on = false; }
      for (const [, e] of live) {
        if (!e.level) continue;
        const S = SND_LOOPS[e.kind];
        if (!e.voice) {
          let v = sndS.loops.find(x => !x.who && t >= x.offAt);
          if (!v) {   // all taken: the quietest gives way to one clearly louder
            const q = sndS.loops.reduce((a, b) => ((a.who ? a.who.level : 9) <= (b.who ? b.who.level : 9) ? a : b));
            if (q.who && q.who.level * 1.4 < e.level) sndLoopDrop(q.who, t);
            continue;
          }
          sndLoopGive(v, e, S, t); v.kind = e.kind;
        } else sndLoopTune(e.voice, S, e.rate, t, 0.1);
        const T = e.voice.tail;
        T.level.gain.setTargetAtTime(e.level, t, S.start || 0.08);
        T.wall.frequency.setTargetAtTime(e.room === sndS.ear.room ? SND_OPEN : SND_MUFFLE, t, 0.12);
        if (T.pan) T.pan.pan.setTargetAtTime(sndSide(e.x, e.z), t, 0.1);
      }
    }
// It stops: down over its own run-down (a big spindle coasts), then the voice is free
function sndLoopDrop(e, t) {
      const v = e.voice, S = SND_LOOPS[v.kind];
      v.tail.level.gain.cancelScheduledValues(t); v.tail.level.gain.setTargetAtTime(0, t, v.stop);
      if (v.stop > 0.15) { if (S.a) v.a.frequency.setTargetAtTime(S.a[1] * 0.35, t, v.stop * 1.5); if (S.b) v.b.frequency.setTargetAtTime(S.b[1] * 0.35, t, v.stop * 1.5); }
      v.offAt = t + v.stop * 7; v.who = null; e.voice = null;
    }

// --- Blows -----------------------------------------------------------------------------------------------
// A free voice for a blow of this loudness, or null when every one is busy with something louder
function sndHitVoice(t, loud, x, y, z) {
      let v = null;
      for (const h of sndS.hits) { if (h.until <= t) { v = h; break; } if (!v || h.loud < v.loud) v = h; }
      if (v.until > t && v.loud >= loud) return null;
      if (!v.on) { v.tail.end.connect(sndS.out); v.on = true; }
      for (const g of [v.gn, v.go, v.gr]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); }
      const room = sndRoomAt(x, y, z), T = v.tail;
      T.level.gain.cancelScheduledValues(t); T.level.gain.setValueAtTime(loud * sndThrough(room), t);
      T.wall.frequency.setValueAtTime(room === sndS.ear.room ? SND_OPEN : SND_MUFFLE, t);
      if (T.pan) T.pan.pan.setValueAtTime(sndSide(x, z), t);
      v.loud = loud; v.until = t + 0.05;
      return v;
    }
function sndEnv(g, at, attack, len, level) {
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + attack + len);
      return at + attack + len;
    }
function sndGlide(p, f0, f1, at, len) { p.cancelScheduledValues(at); p.setValueAtTime(f0, at); if (f1 && f1 !== f0) p.exponentialRampToValueAtTime(f1, at + len); }
// A bird's call: notes [second, Hz, end Hz, length, level] on one voice; up: the overtone over it [wave, times higher, share]
function sndSongPlay(v, G, t, rate) {
      let end = t; const k = rate * (0.97 + Math.random() * 0.06);
      v.o.type = G.w || 'sine'; if (G.up) v.r.type = G.up[0];
      for (const [at, f0, f1, len, lv] of G.notes) {
        sndGlide(v.o.frequency, f0 * k, f1 * k, t + at, len); end = sndEnv(v.go, t + at, Math.min(0.02, len * 0.3), len * 0.9, lv);
        if (G.up) { sndGlide(v.r.frequency, f0 * k * G.up[1], f1 * k * G.up[1], t + at, len); sndEnv(v.gr, t + at, Math.min(0.02, len * 0.3), len * 0.9, lv * G.up[2]); }
      }
      return end;
    }
// S: grains, over: how many bursts of noise and over how long; n: [filter, Hz, narrow, level, attack, length, end Hz];
// o: the body [wave, Hz, end Hz, level, length]; r: the ring [wave, Hz, end Hz, level, length]
function sndHitPlay(v, S, t, rate) {
      let end = t;
      sndParts(v, [[v.gn, Boolean(S.n)], [v.go, Boolean(S.o || S.song)], [v.gr, Boolean(S.r || (S.song && S.song.up))]]);
      if (S.song) end = sndSongPlay(v, S.song, t, rate);
      if (S.n) {
        const N = S.grains || 1, n = S.n, step = (S.over || 0) / N; v.fn.type = n[0]; v.fn.Q.setValueAtTime(n[2], t);
        for (let i = 0; i < N; i++) {
          const at = t + step * (i + (N > 1 ? Math.random() * 0.35 : 0)), len = N > 1 ? Math.min(n[5], Math.max(0.012, step * 0.62 - n[4])) : n[5], vary = S.even ? 1 : 0.85 + Math.random() * 0.3;
          if (i) v.fn.frequency.setValueAtTime(n[1] * rate * vary, at); else sndGlide(v.fn.frequency, n[1] * rate * vary, N > 1 ? 0 : n[6] && n[6] * rate, at, n[4] + len);
          end = Math.max(end, sndEnv(v.gn, at, n[4], len, n[3] * (S.even ? 1 : 0.65 + Math.random() * 0.35)));
        }
      }
      for (const [src, g, q] of [[v.o, v.go, S.o], [v.r, v.gr, S.r]]) if (q) {
        const k = rate * (0.96 + Math.random() * 0.08);
        src.type = q[0]; sndGlide(src.frequency, q[1] * k, q[2] && q[2] * k, t, q[4]); end = Math.max(end, sndEnv(g, t, 0.004, q[4], q[3]));
      }
      v.until = end + 0.02;
    }
function keloSound(kind, x, y, z, vol = 1, rate = 1, delay = 0) {
      const S = SND_HITS[kind], out = typeof window !== 'undefined' && window.keloSoundReady ? window.keloSoundReady() : null;
      if (!S || !out || !Number.isFinite(x + y + z + vol + rate)) return false;
      return sndHitAt(S, x, y, z, vol, rate, delay);
    }
function sndHitAt(S, x, y, z, vol, rate, delay) {
      const loud = sndFade(x, y, z, S.near || 10, S.far || 55) * S.vol * vol;
      if (loud < 0.0006) return false;
      const t = sndS.ctx.currentTime + (delay || 0), v = sndHitVoice(t, loud, x, y, z);
      if (!v) return false;
      sndHitPlay(v, S, t + 0.002, rate);
      return true;
    }
function sndTick(ctx, out, t, now) {
      sndBuild(ctx, out);
      sndListen();
      sndS.look++; sndS.looking = true;
      try { if (typeof sndWatch === 'function') sndWatch(now); } finally { sndS.looking = false; }
      sndLoopsTick(t, now);
      for (const v of sndS.hits) if (v.on && t > v.until + 0.1) { v.tail.end.disconnect(); v.on = false; }
    }
function sndSilence(t, tc) {
      sndS.live.forEach(e => { e.until = 0; if (e.voice) sndLoopDrop(e, t); });
      for (const v of sndS.hits) if (v.on) v.tail.level.gain.setTargetAtTime(0, t, tc);
    }
