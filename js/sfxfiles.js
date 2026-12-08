// Kelo-bot-1 — js/sfxfiles.js
// The recorded sound effects (assets/audio/sfx/*.mp3, ElevenLabs, credited in assets/LICENSES.md), played
// through WebAudio on the game's shared output (js/pastimes.js keloAudioOut: the World volume, the duck under
// his voice, mute and the hidden tab all apply). Loaded after js/worldsfx.js, whose synthesized sounds stay
// as the fallback: a recording that has not loaded (or failed) leaves its synth sound playing, and once it
// plays, sfxFileOn[part] tells worldsfx to keep that part of the synth quiet.
//   1. Beds (looping, crossfaded at the loop seam, levels eased between them): dawn chorus (morning, not in
//      winter), crickets (night, not in winter), wind in the pines, the lake lapping (near the shore, not when
//      frozen), rain outdoors or on the roof (when he is inside), distant thunder (one-shots in a storm)
//   2. Point sources at the thing that makes them (a PannerNode there; the listener is the camera): the
//      songbirds (meadowlark and robin spring to autumn, chickadee in winter) at a flock or the trees, the
//      hawk at a hawk, the owl and coyotes at night, the deer's alarm when the herd bolts, a flock taking off,
//      his own farm's cows and hens (only once he has them), his pet's bark or meow, the MIG arc, the plasma
//      cut, the quarry blast (heard after the sound's travel time)
//   3. Footsteps: the ground under him picks the recording; single steps cut from it (its onsets found when
//      it loads), at the cadence of his walking speed
//   4. The engine of what he drives, its pitch following its speed (truck, e-scooter, outboard, helicopter,
//      excavator, forklift, the coupe)
//   5. In LA only: traffic, the crowd, the surf, the light rail at the train, the gulls; never a crowd at home
// Only the files the current place needs are fetched and decoded, when first needed; the LA ones only on the LA
// trip, and dropped when he comes home.

const SFX_DIR = './assets/audio/sfx/';
const SFX_SEAM = 1.5;   // seconds of crossfade where a bed's recording loops
const sfxFileOn = { rain: false, wind: false, surf: false, engine: false, steps: false, arc: false, blast: false, hawk: false };
const sfxF = {
  ctx: null, out: null, bufs: {}, loading: {}, failed: {}, decoded: [], beds: {}, loops: {}, lastNow: 0,
  next: { bird: 0, hawk: 0, owl: 0, coyote: 0, thunder: 0, cow: 0, hen: 0, gull: 0 }, stepAt: 0, flockMode: [],
  lastBlast: null, inLA: false
};

// --- Loading -------------------------------------------------------------------------------------------
function sfxBuf(name) {
      if (sfxF.bufs[name]) return sfxF.bufs[name];
      if (sfxF.loading[name] || sfxF.failed[name] || !sfxF.ctx || typeof fetch !== 'function') return null;
      sfxF.loading[name] = true;
      const ctx = sfxF.ctx;
      fetch(SFX_DIR + name + '.mp3')
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then(b => ctx.decodeAudioData(b))
        .then(buf => {
          if (/^steps_/.test(name)) buf.keloSteps = sfxOnsets(buf);
          sfxF.bufs[name] = buf;
          sfxF.decoded.push({ name, s: +buf.duration.toFixed(2), ch: buf.numberOfChannels });
        })
        .catch(() => { sfxF.failed[name] = true; })
        .finally(() => { delete sfxF.loading[name]; });
      return null;
    }
// Where the single steps start in a footsteps recording: rises of its loudness (20 ms windows) well above the
// running level, at least 0.22 s apart
function sfxOnsets(buf) {
      const d = buf.getChannelData(0), w = Math.round(buf.sampleRate * 0.02), env = [];
      for (let i = 0; i + w <= d.length; i += w) { let s = 0; for (let j = i; j < i + w; j++) s += d[j] * d[j]; env.push(Math.sqrt(s / w)); }
      const peak = Math.max(...env), out = [];
      let last = -1;
      for (let i = 1; i < env.length; i++) {
        if (env[i] > peak * 0.3 && env[i] > env[i - 1] * 1.8 && (last < 0 || (i - last) * 0.02 >= 0.22)) { out.push(Math.max(0, (i - 1) * 0.02)); last = i; }
      }
      return out.length ? out : [0];
    }

// --- Playing ---------------------------------------------------------------------------------------------
function sfxPanner(x, y, z, ref) {
      const p = sfxF.ctx.createPanner();
      p.panningModel = 'equalpower'; p.distanceModel = 'inverse';
      p.refDistance = ref || 10; p.rolloffFactor = 1; p.maxDistance = 400;
      sfxSetPos(p, x, y, z);
      return p;
    }
function sfxSetPos(p, x, y, z) {
      if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z);
    }
// A one-shot: at a place (a PannerNode) or not; `at` seconds from now; `slice` [start, length] of the file
function sfxPlay(name, vol, pos, opts = {}) {
      const buf = sfxBuf(name);
      if (!buf) return false;
      const ctx = sfxF.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buf;
      if (opts.rate) src.playbackRate.value = opts.rate;
      g.gain.value = vol;
      let last = g;
      const pan = pos ? sfxPanner(pos.x, pos.y || 0, pos.z, opts.ref) : null;
      src.connect(g);
      if (pan) { g.connect(pan); last = pan; }
      last.connect(sfxF.out);
      const t = ctx.currentTime + (opts.at || 0);
      if (opts.slice) {
        const [s0, len] = opts.slice;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005);
        g.gain.setValueAtTime(vol, t + len - 0.04); g.gain.linearRampToValueAtTime(0, t + len);
        src.start(t, s0, len);
      } else src.start(t);
      src.onended = () => { try { src.disconnect(); g.disconnect(); if (pan) pan.disconnect(); } catch (e) {} };
      return true;
    }
// A bed: its recording played again and again, each copy fading in over the last SFX_SEAM seconds of the one
// before; its level eases to `level` (0 lets it stop)
function sfxBed(name, level, tc = 1.2) {
      let b = sfxF.beds[name];
      if (!b) {
        if (level <= 0.001) return;
        if (!sfxBuf(name)) return;
        b = sfxF.beds[name] = { gain: sfxF.ctx.createGain(), next: 0, level: 0 };
        b.gain.gain.value = 0;
        b.gain.connect(sfxF.out);
      }
      const ctx = sfxF.ctx, t = ctx.currentTime, buf = sfxF.bufs[name];
      if (Math.abs(level - b.level) > 0.002) { b.gain.gain.setTargetAtTime(level, t, tc); b.level = level; }
      if (level <= 0.001 && b.gain.gain.value < 0.002) { b.next = 0; return; }
      if (b.next - t < 0.25) {
        const at = Math.max(t + 0.02, b.next), dur = buf.duration, fade = Math.min(SFX_SEAM, dur / 4);
        const src = ctx.createBufferSource(), g = ctx.createGain();
        src.buffer = buf;
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + fade);
        g.gain.setValueAtTime(1, at + dur - fade); g.gain.linearRampToValueAtTime(0, at + dur);
        src.connect(g).connect(b.gain);
        src.start(at);
        src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (e) {} };
        b.next = at + dur - fade;
      }
    }
// A looping sound at a place while something keeps it going (an arc, an engine, a train): called every tick
// it is wanted; it fades out once the calls stop
function sfxLoop(key, name, level, pos, rate) {
      let L = sfxF.loops[key];
      const ctx = sfxF.ctx, t = ctx.currentTime;
      if (!L || L.name !== name) {
        if (L) sfxLoopStop(key);
        const buf = sfxBuf(name);
        if (!buf) return false;
        const src = ctx.createBufferSource(), g = ctx.createGain();
        src.buffer = buf; src.loop = true;
        g.gain.value = 0;
        const pan = pos ? sfxPanner(pos.x, pos.y || 0, pos.z, 12) : null;
        src.connect(g);
        (pan ? g.connect(pan) : g).connect(sfxF.out);
        src.start(t, Math.random() * buf.duration * 0.5);
        L = sfxF.loops[key] = { name, src, g, pan, seen: 0 };
      }
      L.seen = t;
      L.g.gain.setTargetAtTime(level, t, 0.12);
      if (rate) L.src.playbackRate.setTargetAtTime(rate, t, 0.15);
      if (pos && L.pan) sfxSetPos(L.pan, pos.x, pos.y || 0, pos.z);
      return true;
    }
function sfxLoopStop(key) {
      const L = sfxF.loops[key];
      if (!L) return;
      delete sfxF.loops[key];
      const t = sfxF.ctx.currentTime;
      L.g.gain.setTargetAtTime(0, t, 0.15);
      try { L.src.stop(t + 0.8); } catch (e) {}
      L.src.onended = () => { try { L.src.disconnect(); L.g.disconnect(); if (L.pan) L.pan.disconnect(); } catch (e) {} };
    }

// --- Every tick ------------------------------------------------------------------------------------------
const SFX_ENGINE = [
  [/coupe|kuber|sports car/i, 'coupe_engine'], [/scooter/i, 'scooter_electric'], [/helicopter/i, 'helicopter'],
  [/forklift/i, 'forklift'], [/excavator|digger|dozer|bulldozer|loader|kx\d/i, 'excavator'],
  [/outboard|motor ?boat|speedboat|runabout/i, 'outboard'],
  [/truck|wrecker|low-?loader|mixer|tractor|grader|van|car|jeep|pickup/i, 'truck_idle']
];
function sfxEngineFor(v) {
      for (const [re, name] of SFX_ENGINE) if (re.test(v.name || '') || re.test(v.kind || '')) return name;
      return null;
    }
function sfxNear(cx, cz, rMin, rMax) {
      const a = Math.random() * Math.PI * 2, r = rMin + Math.random() * (rMax - rMin);
      return { x: cx + Math.cos(a) * r, y: 4, z: cz + Math.sin(a) * r };
    }
function sfxGround() {
      const p = state.botPos || { x: 0, z: 0 };
      if (sfxF.inLA) return typeof LA_ORIGIN !== 'undefined' && typeof laSheet === 'function' && p.x < LA_ORIGIN.x + laSheet(318, 0).x ? 'steps_gravel' : 'steps_concrete';
      if ((typeof indoorTrip !== 'undefined' && indoorTrip.active) || (typeof weldRig !== 'undefined' && weldRig.active)) return 'steps_metal';
      if (typeof inSnow === 'function' && inSnow(p)) return 'steps_snow';
      if (Math.hypot(p.x + 190, p.z + 205) < 40) return 'steps_gravel';
      if (typeof HOUSE !== 'undefined' && Math.abs(p.x - HOUSE.x) < HOUSE.w / 2 && Math.abs(p.z - HOUSE.z) < HOUSE.d / 2) return 'steps_wood';
      if (Math.hypot(p.x + 8.5, p.z - 8.75) < 3) return 'steps_wood';   // the dock
      if (typeof interiorVisitNow !== 'undefined' && interiorVisitNow) return 'steps_concrete';
      if (typeof tripOnRoad === 'function' && tripOnRoad(p.x, p.z)) return 'steps_concrete';
      return 'steps_grass';
    }
function sfxTick(now) {
      if (now - sfxF.lastNow < 100) return;
      sfxF.lastNow = now;
      if (typeof pastimeAudio === 'undefined' || !pastimeAudio || pastimeAudio.state !== 'running' || typeof keloAudioOut !== 'function') return;
      if (typeof state === 'undefined' || state.soundMuted || (typeof document !== 'undefined' && document.hidden)) return;
      if (sfxF.ctx !== pastimeAudio) {
        sfxF.ctx = pastimeAudio; sfxF.out = sfxF.ctx.createGain(); sfxF.out.gain.value = 0.9; sfxF.out.connect(keloAudioOut(sfxF.ctx));
        sfxF.bufs = {}; sfxF.beds = {}; sfxF.loops = {};
      }
      const ctx = sfxF.ctx, t = ctx.currentTime;
      // the listener is the camera
      if (typeof camera !== 'undefined' && camera) {
        const L = ctx.listener, c = camera.position, f = sfxF.fwd || (sfxF.fwd = new THREE.Vector3());
        camera.getWorldDirection(f);
        if (L.positionX) {
          L.positionX.value = c.x; L.positionY.value = c.y; L.positionZ.value = c.z;
          L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
        } else { L.setPosition(c.x, c.y, c.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
      }
      const cam = typeof camera !== 'undefined' && camera ? camera.position : { x: state.botPos.x, y: 2, z: state.botPos.z };
      const inLA = typeof laTrip !== 'undefined' && laTrip.inLA;
      if (sfxF.inLA && !inLA) Object.keys(sfxF.bufs).forEach(n => { if (/^la_/.test(n)) { delete sfxF.bufs[n]; sfxBed(n, 0); } });
      sfxF.inLA = inLA;
      const w = typeof worldNow === 'function' ? worldNow() : { hour: 12, season: 'Summer' };
      const hour = w.hour, season = String(w.season || 'Summer');
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      const rain = typeof rainShown === 'number' ? rainShown : 0;
      const wind = typeof windNow === 'function' ? Math.max(0, Math.min(1, windNow().strength || 0)) : 0;
      const indoor = (typeof interiorVisitNow !== 'undefined' && Boolean(interiorVisitNow)) || (typeof indoorTrip !== 'undefined' && indoorTrip.active) ||
        (typeof RAIN_SHELTERS !== 'undefined' && RAIN_SHELTERS.includes(state.currentLocKey));
      const quiet = indoor ? 0.35 : 1;

      // 1. beds
      if (!inLA) {
        const morning = season !== 'Winter' ? Math.max(0, 1 - Math.abs(hour - 6.5) / 2.2) : 0;
        sfxBed('dawn_chorus', 0.5 * morning * (1 - rain) * quiet);
        sfxBed('crickets_night', season !== 'Winter' && dark > 0.7 && (hour >= 19 || hour < 5) ? 0.32 * Math.min(1, (dark - 0.7) / 0.2) * (1 - rain) * quiet : 0);
        sfxBed('wind_pines', Math.pow(wind, 1.5) * 0.6 * quiet);
        const shore = typeof SITE !== 'undefined' && SITE.lake ? Math.abs(cam.z - SITE.lake.shoreZ) : 999;
        const frozen = typeof iceThicknessCm === 'function' && iceThicknessCm() > 0;
        sfxBed('lake_lap', !frozen && shore < 45 ? 0.45 * (1 - shore / 45) * quiet : 0);
      } else ['dawn_chorus', 'crickets_night', 'wind_pines', 'lake_lap'].forEach(n => sfxBed(n, 0));
      sfxBed('rain_outdoor', !indoor ? 0.7 * rain : 0);
      sfxBed('rain_roof_indoor', indoor ? 0.6 * rain : 0);
      sfxFileOn.rain = rain > 0.02 && Boolean(sfxF.beds[indoor ? 'rain_roof_indoor' : 'rain_outdoor']);
      sfxFileOn.wind = Boolean(sfxF.beds.wind_pines) && !inLA;
      sfxFileOn.surf = inLA ? Boolean(sfxF.beds.la_surf) : Boolean(sfxF.beds.lake_lap);
      if (rain > 0.6 && wind > 0.45 && t > sfxF.next.thunder) {
        sfxF.next.thunder = t + 20 + Math.random() * 40;
        sfxPlay('thunder_distant', 0.7 * quiet, sfxNear(cam.x, cam.z, 200, 320), { ref: 200 });
      }
      // 5. LA
      if (inLA) {
        const day = 1 - dark;
        sfxBed('la_traffic', 0.35 * (0.5 + 0.5 * day) * quiet);
        sfxBed('la_crowd', 0.3 * day * quiet);
        let surf = 0.3;
        if (typeof LA_ORIGIN !== 'undefined' && typeof LA_BEACH_EDGE !== 'undefined') surf = 0.5 * Math.max(0, 1 - Math.abs(cam.x - (LA_ORIGIN.x + LA_BEACH_EDGE)) / 120);
        sfxBed('la_surf', surf * quiet);
        const tr = laTrip.train, car = tr && tr.cars && tr.cars[0];
        if (car && car.isObject3D) { const p = car.getWorldPosition(sfxF.trainV || (sfxF.trainV = new THREE.Vector3())); sfxLoop('train', 'la_lightrail', 0.8, p); }
        if (day > 0.5 && t > sfxF.next.gull) { sfxF.next.gull = t + 12 + Math.random() * 25; sfxPlay('la_gulls', 0.6, sfxNear(cam.x, cam.z, 20, 60)); }
      } else ['la_traffic', 'la_crowd', 'la_surf'].forEach(n => { if (sfxF.beds[n]) sfxBed(n, 0); });

      // 2. wildlife at home (none while he is indoors in a quiet room: they are outside, muffled)
      if (!inLA) {
        if (dark < 0.4 && rain < 0.4 && t > sfxF.next.bird) {
          sfxF.next.bird = t + 12 + Math.random() * 25;
          const name = season === 'Winter' ? 'chickadee' : Math.random() < 0.5 ? 'meadowlark' : 'robin';
          const fl = typeof wildBirdFlocks !== 'undefined' && wildBirdFlocks.find(f => f.mode !== 'fly' && f.birds[0]);
          const at = fl ? { x: fl.birds[0].pos.x, y: fl.birds[0].pos.y, z: fl.birds[0].pos.z } : sfxNear(cam.x, cam.z, 20, 50);
          sfxPlay(name, 0.55 * quiet, at, { ref: 8 });
        }
        if (dark < 0.5 && typeof wildHawks !== 'undefined' && wildHawks.length && t > sfxF.next.hawk) {
          sfxF.next.hawk = t + 40 + Math.random() * 80;
          const h = wildHawks[Math.floor(Math.random() * wildHawks.length)], hp = h && h.group && h.group.position;
          if (hp && sfxPlay('hawk', 0.6 * quiet, { x: hp.x, y: hp.y, z: hp.z }, { ref: 25 })) sfxFileOn.hawk = true;
        }
        if (dark > 0.6 && t > sfxF.next.owl) { sfxF.next.owl = t + 35 + Math.random() * 55; sfxPlay('owl', 0.5 * quiet, sfxNear(cam.x, cam.z, 30, 60), { ref: 15 }); }
        if (dark > 0.7 && t > sfxF.next.coyote) { sfxF.next.coyote = t + 180 + Math.random() * 240; sfxPlay('coyotes', 0.5 * quiet, sfxNear(cam.x, cam.z, 120, 200), { ref: 60 }); }
        // a flock taking off
        if (typeof wildBirdFlocks !== 'undefined') wildBirdFlocks.forEach((f, i) => {
          if (sfxF.flockMode[i] && sfxF.flockMode[i] !== 'fly' && f.mode === 'fly' && f.birds[0]) sfxPlay('flock_takeoff', 0.6 * quiet, { x: f.birds[0].pos.x, y: f.birds[0].pos.y, z: f.birds[0].pos.z }, { ref: 8 });
          sfxF.flockMode[i] = f.mode;
        });
        // his own farm's animals (only once he has them)
        if (typeof farm2V !== 'undefined' && farm2V && farm2V.sprites && farm2V.sprites.size && typeof farm2State === 'function') {
          const herd = farm2State().herd || [];
          if (herd.length && t > sfxF.next.cow) {
            sfxF.next.cow = t + 25 + Math.random() * 40;
            const a = herd[Math.floor(Math.random() * herd.length)], s = a && farm2V.sprites.get(a.id);
            if (s && Math.hypot(s.x - cam.x, s.z - cam.z) < 160) sfxPlay('cow_moo', 0.7 * quiet, { x: s.x, y: 1.5, z: s.z }, { ref: 12 });
          }
          if (dark < 0.5 && t > sfxF.next.hen) {
            sfxF.next.hen = t + 20 + Math.random() * 30;
            const s = farm2V.sprites.get('hen0');
            if (s && Math.hypot(s.x - cam.x, s.z - cam.z) < 120) sfxPlay('hens', 0.5 * quiet, { x: s.x, y: 0.5, z: s.z }, { ref: 8 });
          }
        }
      }

      // 2b. work: the arc, the plasma cut, the blast
      const studioArc = typeof weldRig !== 'undefined' && weldRig.arc && weldRig.arcAt;
      const shopArc = typeof wsArc !== 'undefined' && wsArc.on && wsArc.at;
      let arc = false;
      if (studioArc || (shopArc && wsArc.kind === 'mig')) arc = sfxLoop('arc', 'weld_mig', 0.8, studioArc ? weldRig.arcAt : wsArc.at);
      else if (shopArc && wsArc.kind === 'plasma') arc = sfxLoop('arc', 'plasma_cut', 0.8, wsArc.at);
      sfxFileOn.arc = arc;
      if (typeof blastFx !== 'undefined' && blastFx && blastFx !== sfxF.lastBlast && blastFx.t < 0.6 && blastFx.root) {
        sfxF.lastBlast = blastFx;
        const bp = blastFx.root.position, d = Math.hypot(bp.x - cam.x, bp.y - cam.y, bp.z - cam.z);
        // (sound travels 343 m/s: 549 units a second)
        if (sfxPlay('quarry_blast', 1.0, { x: bp.x, y: bp.y, z: bp.z }, { ref: 40, at: d / 549 })) sfxFileOn.blast = true;
      }
      if (!blastFx) sfxF.lastBlast = null;

      // 4. the engine of what he drives
      const rid = state.riding, v = rid && state.vehicles ? state.vehicles.find(x => x.id === rid) : null;
      const m = v && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      const eng = v ? sfxEngineFor(v) : null;
      let engOn = false;
      if (m && eng) {
        const rs = typeof vehicleRideStates !== 'undefined' ? vehicleRideStates.get(m) : null;
        const sp = Math.abs((rs && rs.speed) || 0), norm = Math.min(1, Math.max(sp / 3, ((rs && rs.rotor) || 0) * 0.7));
        engOn = sfxLoop('engine', eng, 0.55 + 0.25 * norm, m.position, 0.85 + 0.5 * norm);
      }
      sfxFileOn.engine = engOn;

      // 3. footsteps: one step cut from the recording, at the cadence of his speed (a stride about 0.7 m)
      const walking = state.isWalking && !state.riding;
      const speed = typeof keloAnim !== 'undefined' ? keloAnim.speed || 0 : 1.2;
      let stepped = false;
      if (walking && speed > 0.2) {
        const gap = Math.max(0.28, Math.min(0.8, 1.12 / speed));
        if (t - sfxF.stepAt >= gap) {
          const name = sfxGround(), buf = sfxBuf(name);
          if (buf && buf.keloSteps) {
            sfxF.stepAt = t;
            const on = buf.keloSteps[Math.floor(Math.random() * buf.keloSteps.length)];
            const p = state.botPos;
            stepped = sfxPlay(name, 0.6 * (indoor ? 0.8 : 1), { x: p.x, y: 0.1, z: p.z }, { ref: 4, slice: [on, Math.min(0.32, buf.duration - on)], rate: 0.95 + Math.random() * 0.1 });
          }
        }
        if (sfxF.bufs[sfxGround()]) stepped = true;
      }
      sfxFileOn.steps = stepped;

      // loops not kept going this tick fade out
      Object.keys(sfxF.loops).forEach(k => { if (t - sfxF.loops[k].seen > 0.35) sfxLoopStop(k); });
    }

// His pet's bark or meow: the recording at the pet, when it has loaded (else the synth bark, js/companions.js)
if (typeof companionPlayBark === 'function') {
  const sfxBaseBark = companionPlayBark;
  companionPlayBark = function (kind = 'dog') {
      const name = kind === 'cat' ? 'cat_meow' : 'dog_bark';
      if (sfxF.ctx && sfxF.bufs[name] && !(typeof state !== 'undefined' && state.soundMuted)) {
        if (Date.now() - (sfxF.barkAt || 0) < 2500) return;
        sfxF.barkAt = Date.now();
        const p = typeof companionPet !== 'undefined' && companionPet && companionPet.pos ? companionPet.pos : state.botPos;
        sfxPlay(name, 0.6, { x: p.x, y: 0.5, z: p.z }, { ref: 6 });
        return;
      }
      if (sfxF.ctx) sfxBuf(name);
      return sfxBaseBark.apply(this, arguments);
    };
}
// The deer's alarm when a deer bolts (once for the herd)
if (typeof wildFlee === 'function') {
  const sfxBaseFlee = wildFlee;
  wildFlee = function (d) {
      const was = d && d.mode;
      const r = sfxBaseFlee.apply(this, arguments);
      if (d && was !== 'flee' && sfxF.ctx && Date.now() - (sfxF.deerAt || 0) > 5000) { sfxF.deerAt = Date.now(); sfxPlay('deer_alarm', 0.6, { x: d.x, y: 1, z: d.z }, { ref: 10 }); }
      return r;
    };
}
if (typeof keloEveryFrame === 'function') keloEveryFrame(sfxTick);
