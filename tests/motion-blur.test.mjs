import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTION_WIDTH, MOTION_HEIGHT, MOTION_SAMPLES, MOTION_INITIAL,
  validateMotionOptions, motionObjectCenter, makeMotionBackground,
  makeMotionBlur, countChangedPixels,
} from '../src/components/MotionBlurPlayground/motion-core.mjs';

const near = (a, b) => Math.abs(a - b) < 1e-8;

test('stable dimensions, samples and validated defaults', () => {
  assert.equal(MOTION_WIDTH, 384);
  assert.equal(MOTION_HEIGHT, 160);
  assert.equal(MOTION_SAMPLES, 24);
  assert.deepEqual(validateMotionOptions(), MOTION_INITIAL);
});

test('zero shutter makes shutter and endpoint blend identical to the single frame', () => {
  const frames = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {shutter: 0, speed: 96});
  assert.deepEqual(frames.shutter, frames.single);
  assert.deepEqual(frames.blend, frames.single);
});

test('longer shutter increases the changed area against the single frame', () => {
  const short = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {shutter: 45, speed: 80});
  const long = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {shutter: 270, speed: 80});
  assert.ok(countChangedPixels(short.single, short.shutter) > 0);
  assert.ok(countChangedPixels(long.single, long.shutter) > countChangedPixels(short.single, short.shutter));
});

test('direction changes the blur without moving the centered object', () => {
  const horizontal = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {direction: 'horizontal'});
  const vertical = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {direction: 'vertical'});
  const diagonal = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {direction: 'diagonal'});
  assert.notDeepEqual(horizontal.shutter, vertical.shutter);
  assert.notDeepEqual(horizontal.shutter, diagonal.shutter);
  assert.deepEqual(motionObjectCenter(MOTION_WIDTH, MOTION_HEIGHT, {}, 0.5), {x: MOTION_WIDTH / 2, y: MOTION_HEIGHT / 2});
});

test('subpixel motion changes small shutter angles instead of repeating the same raster', () => {
  const small = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {direction: 'diagonal', speed: 16, shutter: 15});
  const large = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {direction: 'diagonal', speed: 16, shutter: 60});
  const zero = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {direction: 'diagonal', speed: 16, shutter: 0});
  assert.notDeepEqual(small.shutter, large.shutter);
  assert.notDeepEqual(small.blend, large.blend);
  assert.notDeepEqual(small.shutter, small.blend);
  assert.deepEqual(zero.single, zero.shutter);
  assert.deepEqual(zero.single, zero.blend);
});

test('half-pixel endpoint motion blends border coverage into edge pixels', () => {
  const frames = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {direction: 'horizontal', speed: 24, shutter: 15});
  const red = (x) => frames.blend[(80 * MOTION_WIDTH + x) * 4];
  assert.equal(frames.single[(80 * MOTION_WIDTH + 176) * 4], 255);
  assert.ok(Math.abs(red(176) - 212) <= 2, `edge pixel should mix border coverage, got ${red(176)}`);
  assert.ok(red(175) < red(176));
});

test('endpoint blend keeps separated positions instead of a continuous streak', () => {
  const frames = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {shutter: 360, speed: 96});
  assert.notDeepEqual(frames.shutter, frames.blend);
  const shutterChanged = countChangedPixels(frames.single, frames.shutter);
  const blendChanged = countChangedPixels(frames.single, frames.blend);
  assert.ok(shutterChanged > 0 && blendChanged > 0);
});

test('speed moves the object along the chosen vector and stays in bounds', () => {
  const slow = motionObjectCenter(MOTION_WIDTH, MOTION_HEIGHT, {direction: 'horizontal', speed: 16}, 0);
  const fast = motionObjectCenter(MOTION_WIDTH, MOTION_HEIGHT, {direction: 'horizontal', speed: 96}, 0);
  assert.ok(fast.x < slow.x);
  for (const direction of ['horizontal', 'diagonal', 'vertical']) {
    for (const phase of [0, 0.25, 0.5, 0.75, 1]) {
      const c = motionObjectCenter(MOTION_WIDTH, MOTION_HEIGHT, {direction, speed: 96}, phase);
      assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y));
      assert.ok(c.x > 17 && c.x < MOTION_WIDTH - 17);
      assert.ok(c.y > 23 && c.y < MOTION_HEIGHT - 23);
    }
  }
});

test('outputs are deterministic, opaque and independent of the input options object', () => {
  const options = {pattern: 'night', direction: 'diagonal', speed: 64, shutter: 180};
  const a = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, options);
  const b = makeMotionBlur(MOTION_WIDTH, MOTION_HEIGHT, {...options});
  assert.deepEqual(a.single, b.single);
  assert.deepEqual(a.shutter, b.shutter);
  assert.deepEqual(a.blend, b.blend);
  for (const frame of [a.single, a.shutter, a.blend]) {
    assert.equal(frame.length, MOTION_WIDTH * MOTION_HEIGHT * 4);
    for (let i = 3; i < frame.length; i += 4) assert.equal(frame[i], 255);
  }
  assert.notDeepEqual(makeMotionBackground(MOTION_WIDTH, MOTION_HEIGHT, 'bars'),
    makeMotionBackground(MOTION_WIDTH, MOTION_HEIGHT, 'night'));
});

test('bad sizes, phases, patterns and parameters are rejected', () => {
  for (const [w, h] of [[79, 160], [384, 59], [1601, 160], [384, 901], [NaN, 160], [384.5, 160]])
    assert.throws(() => makeMotionBlur(w, h), RangeError);
  for (const options of [null, [], {pattern: 'unknown'}, {direction: 'sideways'},
    {speed: 15}, {speed: 97}, {speed: NaN}, {speed: Infinity}, {shutter: -1},
    {shutter: 361}, {shutter: NaN}, {shutter: Infinity}])
    assert.throws(() => validateMotionOptions(options), RangeError);
  assert.throws(() => motionObjectCenter(MOTION_WIDTH, MOTION_HEIGHT, {}, -0.1), RangeError);
  assert.throws(() => motionObjectCenter(MOTION_WIDTH, MOTION_HEIGHT, {}, 1.1), RangeError);
  assert.throws(() => makeMotionBackground(MOTION_WIDTH, MOTION_HEIGHT, 'unknown'), RangeError);
  assert.throws(() => countChangedPixels(new Uint8ClampedArray(4), new Uint8ClampedArray(8)), RangeError);
});
