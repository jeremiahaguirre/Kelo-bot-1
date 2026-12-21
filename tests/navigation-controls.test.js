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

test('Escape dismisses Help above Places and the World menu one layer at a time', () => {
  const {ctx,events} = controls();
  const open = new Set(['exploreHelp','explorePlaces']);
  ctx.document.body.classList.contains = name => name === 'menu-open';
  ctx.document.querySelector = selector => [...open].find(id => selector.includes('#' + id)) || null;
  ctx.exploreShowHelp = show => { if (!show) open.delete('exploreHelp'); };
  ctx.exploreTogglePlaces = show => { if (!show) open.delete('explorePlaces'); };
  const key = {code:'Escape',key:'Escape',target:{tagName:'BUTTON'},preventDefault(){},stopPropagation(){}};
  events.keydown(key);
  assert.deepEqual([...open],['explorePlaces']);
  events.keydown(key);
  assert.equal(open.size,0);
});

test('Play moves keyboard focus into the arcade so Space does not activate Play again', () => {
  const {ctx,run} = loadBundle();
  const play = new EventTarget(), canvas = new EventTarget();
  const host = ctx.document.createElement('div');
  let focused = play;
  Object.assign(canvas,{getContext:()=>({}),closest:()=>null,focus:()=>{focused=canvas;}});
  ctx.document.getElementById = id => ({nextGenHost:host,btnNgArcadePlay:play,ngArcadeCanvas:canvas})[id] || null;
  ctx.MutationObserver = class {observe(){} disconnect(){}};
  ctx.requestAnimationFrame = () => 1;
  run(require('node:fs').readFileSync(require.resolve('../js/nextgen-ui.js'),'utf8'));
  play.dispatchEvent(new Event('click'));
  assert.equal(focused,canvas);
});
