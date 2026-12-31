'use strict';
// The LA line's train at real size (a two-car Stadler FLIRT-type unit, 22.4 m cars) and the platforms it
// stops at: the whole train and every door fit both platforms, and it stops clear of the buffer stop at the track's end.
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
  end: literal(sitedata, /\bend: (\{ x: 116[^}]*\})/)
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

describe('LA train: platforms and the end of the track', () => {
  it('Valley Station (home): the train and its doors fit the platform, clear of the buffer stop and North Yard', () => {
    const S = R.laStop, p0 = S.z - S.len / 2, p1 = S.z + S.len / 2;   // the train stops with its middle at S.z
    assert.ok(T <= S.len, `train ${T} u on a ${S.len} u platform`);
    doorsFromMiddle().forEach(d => {
      const z = S.z - d;   // it leaves north (-z): its front is toward -z
      assert.ok(z - CAR.doorW / 2 >= p0 && z + CAR.doorW / 2 <= p1, `door at z ${z} on the platform`);
    });
    const rear = S.z + T / 2 + NOSE, front = S.z - T / 2 - NOSE;
    assert.ok(rear < R.end.stop - 0.4, `its back at ${rear}, the buffer stop's beam at ${R.end.stop}`);
    assert.ok(!/crossing\(116, /.test(src('js/railway.js')), 'no level crossing');
    const north = R.platform.z + R.platform.len / 2;
    assert.ok(p0 > north, `a gap between Valley Station (${p0}) and North Yard (${north})`);
    // the platform ends north of the track's end
    assert.ok(p1 <= R.end.stop);
  });
  it('LA Station: the train and its doors fit its platforms', () => {
    const K = literal(lamap, /const LA_K = ([\d.]+);/);
    const st = literal(lamap, /station: (\{[^}]*hall: \[[^\]]*\] \})/);
    const len = (st.y1 - st.y0) * K;
    assert.ok(T + 2 * NOSE <= len, `train ${T + 2 * NOSE} u on a ${len.toFixed(1)} u platform`);
    doorsFromMiddle().forEach(d => assert.ok(Math.abs(d) + CAR.doorW / 2 <= len / 2));
  });
});

// BUG-668: on a bend the other car's end came through the end wall
it('LA train: the cars keep clear of each other where the line turns 21 degrees at one point', () => {
  const half = CAR.len / 2 - CAR.short, hw = CAR.w / 2, at = s => (s <= 0 ? { x: s, z: 0 } : { x: s * Math.cos(0.367), z: s * Math.sin(0.367) });
  let least = 9;
  for (let s = -10; s < 90; s += 0.5) {
    const cars = [0, 1].map(i => { const o = s - i * (CAR.len + CAR.gap), a = at(o - 4.2), b = at(o - CAR.len + 4.2), l = Math.hypot(a.x - b.x, a.z - b.z); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, c: (a.x - b.x) / l, s: (a.z - b.z) / l }; });
    for (const [A, B, e] of [[cars[0], cars[1], 1], [cars[1], cars[0], -1]]) for (const w of [-hw, hw]) {
      const x = B.x + B.c * half * e - B.s * w - A.x, z = B.z + B.s * half * e + B.c * w - A.z, along = -(x * A.c + z * A.s) * e, side = -x * A.s + z * A.c;
      if (Math.abs(side) < hw) least = Math.min(least, along - half);
    }
  }
  assert.ok(least > 0.2, `the nearest corner is ${least.toFixed(2)} from the other car's end`);
});

// LA days #5: the sign over the rear windscreen read back to front (the rear nose is the front one mirrored)
it('LA train: the destination sign reads the right way round at both ends', async () => {
  const THREE = await import('three');
  const lines = latrain.match(/const sign = new THREE\.Mesh[\s\S]*?nose\.add\(sign\);/)[0].replace(/laSignTexture\((?:[^()]|\([^()]*\))*\)/, 'null');
  for (const sd of [1, -1]) {
    const nose = new THREE.Group(); nose.scale.x = sd;
    Function('THREE', 'nose', 'sd', 'top', 'label', lines)(THREE, nose, sd, 7, '');
    nose.updateMatrixWorld(true);
    const sign = nose.children[0], at = (x, y) => new THREE.Vector3(x, y, 0).applyMatrix4(sign.matrixWorld), o = at(0, 0);
    const reads = at(1, 0).sub(o), up = at(0, 1).sub(o), out = new THREE.Vector3(sd, 0, 0);   // (seen from outside, along -out)
    assert.ok(reads.dot(up.clone().cross(out)) > 0.9, `end ${sd}: the words run to the reader's right`);
    assert.ok(sign.matrixWorld.determinant() > 0, `end ${sd}: its face looks out`);
  }
});
