'use strict';
// BUG-524: by day he set his telescope up and put it away again 143 times in 8 hours. The same pastime came up as a skill, as a
// hobby, as a favourite and by itself, and the loop guard knew only those names. Here the real choices are played on a clock.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const c = createGameContext(['js/sitedata.js', 'js/siteterrain.js', 'js/agent.js', 'js/loopguard.js', 'js/outcomes.js', 'js/itemuse.js', 'js/hobbies.js', 'js/skills.js', 'js/knowhow.js']);
runInCtx(c, `globalThis.__at = Date.UTC(2026, 6, 1); Date.now = () => __at;
  let __s = ${+process.env.SEED || 7}; Math.random = () => { __s = (__s + 0x6D2B79F5) >>> 0; let t = Math.imul(__s ^ (__s >>> 15), 1 | __s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };   // (the same dice every time)
  globalThis.__night = false; globalThis.worldNow = () => ({ isNight: __night, hour: __night ? 23 : 12, season: 'Summer' });
  // (a session is over at once: what counts is what he picks)
  setTimeout = f => { Promise.resolve().then(f); return 0; }; setInterval = () => 0;
  walkThere = async () => true; keloStay = async () => true; renderAllUI = () => {}; savePersistentBrainState = () => {}; buildItemModel3D = () => new THREE.Group(); lifeSize = o => o; startPracticeProps = () => {}; stopPracticeProps = () => {};
  addItemRequest = () => false; fetchFromStorehouse = async () => true;
  globalThis.scene = { add() {}, remove() {} }; getIslandGroundHeight = getAnalyticalGroundHeight = () => 0; globalThis.WATER_LEVEL = -0.18; siteLakeZ = (x, z) => z; showToast = () => {}; queueCuriosity = () => {};
  globalThis.__did = [];
  { const s = stargaze; stargaze = async o => { const r = await s(o); if (r) __did.push([__at, 'stargaze']); return r; }; const h = practiceHobby; practiceHobby = async (q, o) => { if (hobbyPurpose(q) !== 'stargaze') __did.push([__at, q.name]); return h(q, o); }; }
  globalThis.__reset = (night, hobbies) => { __at += 7 * 86400000; __night = night; __did = []; recentActivities.length = 0; state.activityCooldowns = {}; state.skills = {}; state.vehicles = []; state.toys = []; state.toolInventory = ['A brass telescope']; state.belongings = []; state.knowHow = { telescope: true }; state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false;
    state.hobbies = hobbies.map(n => ({ name: n, style: 'other', description: '', startedAt: __at, practiced: 0, skill: 5 })); };
  // What a free moment takes up of its own accord, of the pastimes (js/agent.js runAutonomousLifeTick), three minutes apart
  globalThis.__play = async hours => { for (let t = 0; t < hours * 20; t++) { __at += 180000; const fav = outcomeFavouriteNow();
    if (fav && ['skill', 'hobby', 'stargaze'].includes(fav.key)) await tryActivity(fav.key, fav.run);
    else if (canTry('skill') && Math.random() < skillPracticeChance()) await tryActivity('skill', () => practiseSkill(pickSkillToPractise()));
    else if (canTry('stargaze') && Math.random() < stargazeChance()) await tryActivity('stargaze', () => stargaze());
    else if (canTry('hobby') && Math.random() < hobbyPracticeChance()) await tryActivity('hobby', () => practiceHobby(pickHobbyToPractise()));
    else recentActivities.push('walk'); } return __did; };`);
const play = async (night, hobbies, hours) => { runInCtx(c, `__reset(${night}, ${JSON.stringify(hobbies)})`); return JSON.parse(JSON.stringify(await runInCtx(c, `__play(${hours})`))); };
const closest = did => { const last = {}; let min = Infinity; for (const [t, n] of did) { if (last[n]) min = Math.min(min, t - last[n]); last[n] = t; } return min / 60000; };

describe('a pastime rests once he has done it', () => {
  it('by day the telescope stays on its shelf, but for a rare whim', async () => {
    const did = await play(false, ['Stargazing'], 8);
    assert.ok(did.length <= 10, `${did.length} times in 8 hours`);
  });
  it('at night he does look at the stars, not twice within three hours of his day', async () => {
    const did = await play(true, ['Stargazing'], 6);
    assert.ok(did.length >= 2 && did.length <= 5, `${did.length} times in 6 hours`);
    assert.ok(closest(did) >= 90, `${closest(did)} min apart`);
  });
  it('so does every other pastime, and with several he goes from one to the next', async () => {
    const did = await play(false, ['Whittling', 'Yo-yo Tricks', 'Juggling'], 8);
    assert.ok(closest(did) >= 90, `${closest(did)} min apart`);
    assert.equal(new Set(did.filter(d => d[1] !== 'stargaze').map(d => d[1])).size, 3);
  });
  it('one that ends unfinished rests as well', async () => {
    runInCtx(c, `__reset(false, ['Whittling']); walkThere = async () => false;`);
    const r = JSON.parse(JSON.stringify([await runInCtx(c, `practiceHobby(state.hobbies[0])`), runInCtx(c, `hobbyChoices().length`), runInCtx(c, `(__at += 5460000, hobbyChoices().length)`)]));
    runInCtx(c, 'walkThere = async () => true;');
    assert.deepEqual(r, [false, 0, 1]);
  });
  it('what he is asked to do he does at once all the same', async () => {
    runInCtx(c, `__reset(true, ['Stargazing'])`);
    await runInCtx(c, `stargaze('Looking Up')`);
    assert.equal(runInCtx(c, `skillChoices().length + hobbyChoices().length`), 0);
    assert.equal(await runInCtx(c, `practiseSkill(skillCandidates()[0], 'a visitor')`), true);
  });
});
