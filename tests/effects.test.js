import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Effects, cubicBezier, easeOut } from '../public/js/effects.js';

test('T-45 the canvas ease-out curve starts at 0, ends at 1 and never goes backwards', () => {
  assert.equal(easeOut(0), 0);
  assert.equal(easeOut(1), 1);
  let prev = 0;
  for (let x = 0.05; x <= 1; x += 0.05) {
    const y = easeOut(x);
    assert.ok(y >= prev, `ease-out dipped at x=${x.toFixed(2)}`);
    prev = y;
  }
  assert.ok(Math.abs(cubicBezier(0.25, 0.25, 0.75, 0.75)(0.4) - 0.4) < 0.01, 'a linear bezier should return its input');
});

test('T-46 shotgun pellets hitting one target within 90 ms show as one combined number', () => {
  const fx = new Effects();
  fx.damageNumber('bot1', 100, 100, 11, 1000);
  fx.damageNumber('bot1', 100, 100, 11, 1040);
  fx.damageNumber('bot1', 100, 100, 11, 1080);
  assert.equal(fx.numbers.length, 1);
  assert.equal(fx.numbers[0].value, 33);
});

test('T-47 hits further apart in time, or on different targets, get their own numbers', () => {
  const fx = new Effects();
  fx.damageNumber('bot1', 100, 100, 18, 1000);
  fx.damageNumber('bot1', 100, 100, 18, 1400);
  fx.damageNumber('bot2', 300, 100, 18, 1400);
  assert.equal(fx.numbers.length, 3);
});

test('T-48 screen shake is capped, fades out, and stops completely', () => {
  const fx = new Effects();
  fx.addTrauma(0.8); fx.addTrauma(0.8);
  assert.equal(fx.trauma, 1);
  const off = fx.shakeOffset(500);
  assert.ok(Math.abs(off.x) <= 14 && Math.abs(off.y) <= 14, 'shake stays within 14 px');
  for (let i = 0; i < 60; i++) fx.update(1 / 60);
  assert.equal(fx.trauma, 0);
  assert.deepEqual(fx.shakeOffset(900), { x: 0, y: 0 });
});

test('T-49 damage numbers and respawn rings are removed when their animation ends', () => {
  const fx = new Effects();
  fx.damageNumber('bot1', 0, 0, 18, 0);
  fx.spawnRing(0, 0, '#fff');
  fx.update(0.3);
  assert.equal(fx.numbers.length, 1);
  fx.update(0.5);
  assert.equal(fx.numbers.length, 0);
  assert.equal(fx.rings.length, 0);
});
