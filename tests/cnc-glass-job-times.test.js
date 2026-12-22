'use strict';

// Job times for the CNC machines and the glass studio (coordinator, 2026-12-21), in game time, each value named by its
// fix/job-times js/jobtimes.js key in js/cnc.js CNC_JOB_MIN and js/glassstudio.js GLASS_JOB_MIN:
//   - a Haas part 10 min by itself ('cnc.cut.part'), a router carve 30 ('cnc.carve'), the GM-2-5AX 30
//   - set-up about 3 min and unload about 2 (JOB_UNATTENDED['cnc.cut.part'])
//   - glass: bench work 10 min ('glass.blow.piece'), the anneal 12 h by itself ('glass.anneal')
// Checked on the whole bundle: the cycle table (js/machines.js WS_CYCLES) carries them, and only these keys' hours.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');

describe('CNC and glass job times', () => {
  it('the cycle table carries the job times', () => {
    const { run } = loadBundle();
    const h = JSON.parse(run(`JSON.stringify(Object.fromEntries(['haasvs1', 'haasvs3', 'taurus', 'avid4896', 'avid60120', 'altmill', 'shopsaber', 'laguna', 'glassstudio'].map(k => [k, WS_CYCLES[k].hours]).concat([['annealer', WS_STATION_CYCLES.annealer.hours]])))`));
    for (const k of ['haasvs1', 'haasvs3']) assert.equal(h[k] * 60, 10, `${k} ${h[k] * 60} min`);
    assert.equal(h.taurus * 60, 30);
    for (const k of ['avid4896', 'avid60120', 'altmill', 'shopsaber', 'laguna']) assert.equal(h[k] * 60, 30, `${k}`);
    assert.equal(h.glassstudio * 60, 10);
    assert.equal(h.annealer, 12);
    // (and the other fields of those entries are untouched: the Haas still runs by itself and is collected)
    assert.equal(run(`WS_CYCLES.haasvs1.alone && WS_CYCLES.haasvs1.collect`), 'Opening the doors, blowing the chips off');
  });

  it('each value names its job-times key', () => {
    const cnc = fs.readFileSync(path.join(__dirname, '../js/cnc.js'), 'utf8'), glass = fs.readFileSync(path.join(__dirname, '../js/glassstudio.js'), 'utf8');
    for (const [src, re] of [[cnc, /haasCut: 10, .*'cnc\.cut\.part'/], [cnc, /routerCut: 30, .*'cnc\.carve'/], [cnc, /setup: 3, .*JOB_UNATTENDED\['cnc\.cut\.part'\]\[0\]/],
      [cnc, /unload: 2 .*JOB_UNATTENDED\['cnc\.cut\.part'\]\[1\]/], [glass, /bench: 10, .*'glass\.blow\.piece'/], [glass, /anneal: 12 \* 60 .*'glass\.anneal'/]]) assert.match(src, re);
  });
});
