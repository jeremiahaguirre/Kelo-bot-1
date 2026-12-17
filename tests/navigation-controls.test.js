'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

function controls() {
  const { ctx, run } = loadBundle();
  const events = {};
  const stick = ctx.document.createElement('div');
  const knob = ctx.document.createElement('div');
  ctx.document.getElementById = id => ({ exploreJoystick: stick, exploreJoystickKnob: knob })[id] || null;
  ctx.document.querySelector = () => null;
  ctx.addEventListener = ctx.document.addEventListener = stick.addEventListener = (type, fn) => { events[type] = fn; };
  run('exploreBindKeys(); exploreBindJoystick()');
  return { ctx, events, knob, moving: () => run('exploreHeldInputAny()') };
}

test('camera yields arrows and WASD to menus and releases keys on opening', () => {
  const { ctx, events, moving } = controls();
  let intercepted = false;
  const key = { code: 'KeyW', preventDefault() {}, stopPropagation() { intercepted = true; } };
  events.keydown(key);
  assert.equal(moving(), true);
  ctx.document.body.classList.contains = name => name === 'menu-open';
  events['kelo-menu-shown']?.();
  assert.equal(moving(), false);
  intercepted = false;
  for (const code of ['ArrowRight', 'Home', 'KeyA', 'KeyV']) {
    events.keydown({ ...key, code });
    events.keyup({ ...key, code });
  }
  assert.equal(intercepted, false);
  assert.equal(moving(), false);
});

test('joystick stops on lost capture and ignores stale moves after focus loss', () => {
  const { events, knob, moving } = controls();
  const drag = { pointerId: 1, clientX: 660, clientY: 290, button: 0, preventDefault() {} };
  for (const stop of ['lostpointercapture', 'pointercancel', 'blur']) {
    events.pointerdown(drag);
    assert.equal(moving(), true);
    events.pointerdown({ ...drag, pointerId: 2 });
    events.pointerup({ pointerId: 2 });
    assert.equal(moving(), true);
    events[stop](drag);
    events.pointermove(drag);
    assert.equal(moving(), false);
    assert.equal(knob.style.transform, '');
  }
});
