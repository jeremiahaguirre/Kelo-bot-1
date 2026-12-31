'use strict';
// What he does of his own accord without an AI key (js/readydeeds.js, BUG-360): every line of the list ends at a place that is
// what the card says, on today's map, with a movement that shows it. The old list sent him to "Western Cliff Overlook" at the
// cafe's planters and to "sketch lake ripples" at the Disposal Pit.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const FILES = ['js/sitedata.js', 'js/siteterrain.js', 'js/agent.js', 'js/loopguard.js', 'js/disposal.js', 'js/goals.js', 'js/goaltemplates.js', 'js/readydeeds.js', 'js/goldvein.js', 'js/procbrain.js'];
const c = createGameContext(FILES);
const get = code => JSON.parse(runInCtx(c, `JSON.stringify(${code})`));
runInCtx(c, `globalThis.WIND_SOCK_SPOT = { x: MAP_LAYOUT.windSock.x, z: MAP_LAYOUT.windSock.z };   // (js/wind.js)
  globalThis.lakeFrozen = () => Boolean(globalThis.__ice); globalThis.isRaining = () => false; globalThis.worldNow = () => globalThis.__now || { season: 'Summer', isNight: false, hour: 12, day: 1, dayOfYear: 190, year: 1 };`);

describe('his own ready-made activities', () => {
  const deeds = get(`READY_DEEDS.map(d => { const s = d.spot(); return { key: d.key, title: d.title, place: d.place, act: d.act || null, visit: d.visit || null, x: s.x, z: s.z, to: d.face ? d.face(s) : null, h: siteNaturalHeight(s.x, s.z), shore: siteShoreZ(s.x) }; })`);
  const by = Object.fromEntries(deeds.map(d => [d.key, d]));

  it('each has a movement the game can show', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/kelo-clips.js'), 'utf8');
    const clips = [...src.slice(src.indexOf('KELO_ACTS = {')).matchAll(/(\w+): \{[^{}\n]*loop:/g)].map(m => m[1]);
    for (const d of deeds) assert.ok(d.visit || d.act === 'look' || clips.includes(d.act), `${d.key}: ${d.act}`);
    assert.ok(clips.includes('think'));
  });

  it('each ends where the card says, on the map as it is now', () => {
    const S = get('({ site: SITE, pit: DISPOSAL_PIT, sock: WIND_SOCK_SPOT, garden: MAP_LAYOUT.garden, foot: SITE.terrain.northFoot })');
    const near = (a, b, r, what) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) <= r, `${what}: ${a.x}, ${a.z}`);
    const is = {
      'the lakeshore': d => assert.ok(d.shore - d.z > 0 && d.shore - d.z < 3, `${d.key} ${d.shore - d.z}`),
      'the edge of the lake': d => assert.ok(d.shore - d.z > 0 && d.shore - d.z < 2, `${d.key} ${d.shore - d.z}`),
      'the wildflowers west of the cafe': d => near(d, { x: -28, z: 3 }, 1.5, d.key),
      'the shore of the lake': d => assert.ok(d.shore - d.z > 1 && d.shore - d.z < 3, `${d.key} ${d.shore - d.z}`),
      'the balloon field': d => near(d, S.site.balloonField, S.site.balloonField.r + 2, d.key),
      'the garden': d => near(d, S.garden, 6, d.key),
      'the edge of the Disposal Pit': d => near(d, S.pit, S.pit.r + 1.5, d.key),
      'the wind sock': d => near(d, S.sock, 4, d.key),
      'the mountain overlook': d => assert.ok(d.z < S.foot && d.h > 5, `${d.key} ${d.h}`),
      'the gold vein in the north-west foothills': d => near(d, S.site.goldVein, 3, d.key),
      'the doors of his buildings': d => near(d, get('TOWN_LOCATIONS.storehouse'), 0.5, d.key),
      'the end of the dock': d => near(d, { x: 2.1, z: 14 }, 0.5, d.key),
      'Valley Station': d => near(d, S.site.railCorridor.end, 16, d.key),
      'the gate of the plant': d => near(d, S.site.plants.gate, 10, d.key),
      'the foot of the quarry': d => assert.ok(d.x > S.site.quarry.minX && d.x < S.site.quarry.maxX && d.z > S.site.quarry.maxZ && d.z < S.site.quarry.maxZ + 14, d.key),
      'the south end of the runway field': d => near(d, { x: S.site.runway.centerX, z: S.site.runway.maxZ }, 3, d.key),
      'the cafe': d => assert.equal(d.visit, 'cafe')
    };
    for (const d of deeds) { assert.ok(is[d.place], `${d.key}: "${d.place}" is checked by nothing`); is[d.place](d); }
  });

  it('water is looked at toward the water, ice only when there is ice, stars only at night', () => {
    for (const d of deeds) if (/lake|dock/.test(d.place)) assert.ok(d.to.z > d.shore, d.key);
    const keys = (now, ice) => { runInCtx(c, `globalThis.__now = ${JSON.stringify({ hour: 12, day: 1, dayOfYear: 1, year: 1, ...now })}; globalThis.__ice = ${ice};`); return get('readyDeedsNow().map(d => d.key)'); };
    const winter = keys({ season: 'Winter', isNight: false }, true), summer = keys({ season: 'Summer', isNight: true }, false);
    assert.ok(winter.includes('shore-ice') && !winter.includes('shore-ripples') && !winter.includes('flowers') && !winter.includes('stars'));
    assert.ok(!summer.includes('shore-ice') && summer.includes('shore-ripples') && summer.includes('flowers') && summer.includes('stars'));
    runInCtx(c, 'globalThis.__now = null; globalThis.__ice = false;');
  });

  it('after an outing only to look the next one waits, longer for a far place; what he does with his hands does not (BUG-788)', () => {
    runInCtx(c, `state.activityCooldowns = {}; state.botPos = { x: 0, z: 0 }; globalThis.__t0 = Date.now(); readyDone(readyDeed('garden'));`);
    const at = (key, h) => runInCtx(c, `readyOutingOpen(readyDeed('${key}'), __t0 + readyHoursMs(${h}))`);
    assert.deepEqual([at('pit', 0.15), at('pit', 0.45), at('vein', 0.45), at('vein', 0.55), at('vein', 0.61)], [false, true, false, false, true]);
    assert.equal(at('beds', 0), true); assert.equal(at('shore-sit', 0), true); assert.equal(at('cafe', 0), true); assert.equal(at('round', 0), true);
    assert.ok(!get('pbSubjects().map(s => s.deed && s.deed.key)').some(k => ['pit', 'vein', 'overlook', 'quarry'].includes(k) || /^look:/.test(k)), 'nothing to look at comes up right after one');
    assert.ok(get('pbSubjects().map(s => s.deed && s.deed.key)').includes('beds'));
    assert.ok(runInCtx(c, `readyDraw(readyDeed('pit')) > 3 * readyDraw(readyDeed('vein')) && readyDraw(readyDeed('beds')) === 1`));
    runInCtx(c, 'state.activityCooldowns = {};');
  });

  it('the pins and the places he explores are on today\'s map too', () => {
    const p = get('({ pin: TOWN_LOCATIONS.disposal_pit, pit: DISPOSAL_PIT, cliff: TOWN_LOCATIONS.east_cliff, foot: SITE.terrain.northFoot, spots: GOAL_SPOTS })');
    assert.ok(Math.hypot(p.pin.x - p.pit.x, p.pin.z - p.pit.z) < 1);
    assert.ok(p.cliff.z < p.foot);
    assert.ok(p.spots.find(s => s.place === 'the mountain slope').z < p.foot);
    assert.ok(p.spots.find(s => /woods/.test(s.place)).x < -200);
  });

  it('whatever he decides without a key is a deed off the list, a thought, or a weld that says so', () => {
    const r = get(`(() => {
      state.concepts = [{ name: 'Slow Water', uses: 0 }]; state.aiLearned = []; state.knownNeeds = {};
      const out = [];
      for (let i = 0; i < 1500; i++) {
        const d = generateProceduralDecision(i % 5 ? {} : i % 2 ? { focus: 'a harmonica' } : { focus: 'a kite', declined: true });
        noteDecision(d.actionTitle);
        out.push({ title: d.actionTitle, deed: d.deed ? { key: d.deed.key, title: d.deed.title, act: d.deed.act || null } : null, build: d.build ? { sure: Boolean(d.build.sure) } : null, dest: d.destination, text: [d.speech, d.diary, d.thought].join(' ') });
      }
      return out;
    })()`);
    const known = new Set(deeds.map(d => d.key));
    for (const d of r) {
      assert.equal(d.dest, 'stay', d.title);
      if (d.deed) { assert.ok(known.has(d.deed.key) || d.deed.key.startsWith('look:') || d.deed.act === 'think', d.deed.key); assert.equal(d.title, d.deed.title); assert.equal(d.build, null); }
      else assert.ok(d.build && d.build.sure && /^Welding /.test(d.title), d.title);
      assert.doesNotMatch(d.text, /undefined|\[object|NaN/);
    }
    assert.ok(new Set(r.map(d => d.title)).size > 20, [...new Set(r.map(d => d.title))].join("; "));
  });

  it('it is written down only once it is done: one he cannot get to leaves no word of it', async () => {
    const r = await runInCtx(c, `(async () => {
      const calls = []; keloIsFree = () => true; renderAllUI = () => {}; savePersistentBrainState = () => {};
      keloStay = async () => { calls.push([state.moodTitle, state.microPose, state.isBusy]); return true; };
      walkThere = async s => { calls.push([state.moodTitle, state.microPose, state.isBusy]); if (globalThis.__blocked) return false; state.botPos = { ...s }; return true; };
      const n = state.diaryEntries.length;
      const ok = await doReadyDeed(readyDeed('vein'), 'Test'), tool = state.proceduralMotion.clip, a = state.diaryEntries.length - n;
      globalThis.__blocked = true;
      const no = await doReadyDeed(readyDeed('garden'), 'Test');
      return JSON.stringify({ calls, ok, no, tool, a, b: state.diaryEntries.length - n, busy: state.isBusy, pose: state.microPose });
    })()`);
    const o = JSON.parse(r);
    assert.deepEqual(o.calls[0], ['Walking to the gold vein in the north-west foothills', 'normal', true]);
    assert.deepEqual(o.calls[1], ['A close look at the gold vein', 'procedural_custom', true]);
    assert.deepEqual([o.ok, o.no, o.tool, o.a, o.b, o.busy, o.pose], [true, false, 'inspect', 1, 1, false, 'normal']);
  });
});
