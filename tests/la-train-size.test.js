'use strict';
// The LA line's train at real size (a two-car Stadler FLIRT-type unit, 22.4 m cars) and the platforms it
// stops at: the whole train and every door fit both platforms, and it stops clear of the level crossings.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const literal = (text, re) => { const m = text.match(re); assert.ok(m, `found ${re}`); return Function(`return (${m[1]})`)(); };

const latrain = src('js/latrain.js'), lamap = src('js/lamap.js'), sitedata = src('js/sitedata.js');
const U = 1.6;
const CAR = literal(latrain, /const LA_CAR = (\{[^}]*\});/);
const BAYS = literal(latrain, /const LA_BAYS = (\[[^\]]*\]);/);
const NOSE = 2.3;    // the cab nose past the car body (laBuildCar: pilot skirt and coupler to +2.3)
const T = 2 * CAR.len + CAR.gap;
const R = {
  laStop: literal(sitedata, /laStop: (\{[^}]*\})/),
  platform: literal(sitedata, /\bplatform: (\{[^}]*\}),\s*\/\/ the north station/),
  crossing: literal(sitedata, /crossing: (\{[^}]*\})\s*\/\/ where it crosses the east road/)
};
// (Helipad Lane's level crossing at z -112 is retired, 2026-12-15: the road goes over the rail bridge, js/railbridge.js)
// door centres along the train, from the train's middle (+ toward the front)
const doorsFromMiddle = () => [0, 1].flatMap(i => {
  const mid = (i === 0 ? 1 : -1) * (CAR.len + CAR.gap) / 2;
  return [-CAR.doorX, CAR.doorX].map(d => mid + d);
});

describe('LA train: real size', () => {
  it('each car is 22.4 m like a two-car FLIRT (45.7 m over both cars), 2.9 m wide', () => {
    assert.ok(Math.abs(CAR.len / U - 22.4) < 0.1, `car ${CAR.len / U} m`);
    assert.ok(Math.abs((T + 2 * NOSE) / U - 45.7) < 2.5, `train ${(T + 2 * NOSE) / U} m over the noses`);
    assert.ok(Math.abs(CAR.w / U - 2.9) < 0.1);
  });
  it('two doors a side near the quarter points', () => {
    const q = CAR.doorX / CAR.len;
    assert.ok(q > 0.25 && q < 0.33, `door at ${q.toFixed(2)} of the car`);
  });
  it('seat bays fill the car without running into a doorway or its poles', () => {
    const half = CAR.len / 2, cabWall = half - 2.6;
    let kept = 0;
    BAYS.forEach(c => {
      // laBuildCar keeps a bay when |c| + 1.4 reaches no further than the cab wall - 0.3 (cab end, here +x)
      // or the gangway end - 0.4
      if (Math.abs(c) + 1.4 <= (c > 0 ? cabWall - 0.3 : half - 0.4)) kept++;
      [-CAR.doorX, CAR.doorX].forEach(d => assert.ok(Math.abs(c - d) >= 1.16 + 1.45 - 0.2, `bay ${c} clear of door ${d}`));
    });
    assert.ok(BAYS.length >= 9, 'bays between and beyond the doors');
    assert.ok(kept >= 8);
  });
});

describe('LA train: platforms and crossings', () => {
  it('Valley Station (home): the train and its doors fit the platform, clear of both crossings and North Yard', () => {
    const S = R.laStop, p0 = S.z - S.len / 2, p1 = S.z + S.len / 2;   // the train stops with its middle at S.z
    assert.ok(T <= S.len, `train ${T} u on a ${S.len} u platform`);
    doorsFromMiddle().forEach(d => {
      const z = S.z - d;   // it leaves north (-z): its front is toward -z
      assert.ok(z - CAR.doorW / 2 >= p0 && z + CAR.doorW / 2 <= p1, `door at z ${z} on the platform`);
    });
    const rear = S.z + T / 2 + NOSE, front = S.z - T / 2 - NOSE;
    assert.ok(rear < R.crossing.z - 2, `rear ${rear} clear of the East Road crossing ${R.crossing.z}`);
    assert.ok(!/crossing\(116, /.test(src('js/railway.js')), 'no level crossing north of Valley Station');
    const north = R.platform.z + R.platform.len / 2;
    assert.ok(p0 > north, `a gap between Valley Station (${p0}) and North Yard (${north})`);
    // the ramp from East Road still lands south of the platform, short of the crossing
    assert.ok(p1 <= R.crossing.z - 4);
  });
  it('LA Station: the train and its doors fit its platforms', () => {
    const K = literal(lamap, /const LA_K = ([\d.]+);/);
    const st = literal(lamap, /station: (\{[^}]*hall: \[[^\]]*\] \})/);
    const len = (st.y1 - st.y0) * K;
    assert.ok(T + 2 * NOSE <= len, `train ${T + 2 * NOSE} u on a ${len.toFixed(1)} u platform`);
    doorsFromMiddle().forEach(d => assert.ok(Math.abs(d) + CAR.doorW / 2 <= len / 2));
  });
});
