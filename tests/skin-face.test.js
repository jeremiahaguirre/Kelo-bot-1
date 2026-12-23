'use strict';
// The face of every skin, measured on the real triangles of its head (tests/skin-face.js): eyes, mouth and cheeks lie on it.
// Flat discs on a round head stood off it by up to 0.066 units (4 cm), or were half sunk in it; the blush lay half over the screen's rim.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { rig } = require('./skin-attach.js'), { faceOf } = require('./skin-face.js');
const G = rig(), ids = JSON.parse(G.run('JSON.stringify(KELO_SKINS.map(s => s.id))'));
// (a flat lens, a goggle or a gem in a socket: the eye is flat on purpose; the film camera's eye is its lens)
const FLAT = ['solar_flare', 'glacial_frost', 'clockwork', 'obsidian_star', 'sunset_studio'];
// (what stands over part of the eye on purpose: goggles, a monocle's ring, a wiper)
const OVER = { carbon_stealth: ['cover'], hollywood_noir: ['gold'], kuber_vip: ['rubber'] };
describe('his face, skin by skin', () => {
  for (const id of ids) it(id, () => {
    const F = faceOf(G, id), eyes = ['eyeL', 'eyeR'].filter(k => F[k]);
    assert.ok(eyes.length, 'no eye is drawn');
    if (!FLAT.includes(id)) for (const k of eyes) {
      if (!OVER[id]) assert.ok(F[k].gap[0] > 0, `${k} is ${(-F[k].gap[0] / 1.6 * 1000).toFixed(1)} mm inside his head`);
      assert.ok(F[k].gap[1] < 0.031, `${k} stands ${(F[k].gap[1] / 1.6 * 1000).toFixed(1)} mm off his head`);
    }
    for (const k of ['cheekL', 'cheekR'].filter(k => F[k])) {
      const face = Object.entries(F[k].on).filter(([s]) => ['glass', 'face', 'pink'].concat(OVER[id] || []).includes(s)).reduce((n, [, x]) => n + x, 0);
      assert.ok(face > 0.985, `${k} lies over the rim: ${JSON.stringify(F[k].on)}`);
      assert.ok(F[k].gap[1] < 0.023, `${k} stands ${(F[k].gap[1] / 1.6 * 1000).toFixed(1)} mm off his face`);
    }
  });
});
