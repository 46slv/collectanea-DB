// Educational uniform-translation motion blur in display-encoded 8-bit RGBA.
// This averages generated subframes; it is not a camera shutter, per-pixel
// vector, occlusion, rotation/zoom, HDR or AE/Resolve/Blender equivalent.
export const MOTION_WIDTH = 384;
export const MOTION_HEIGHT = 160;
export const MOTION_SAMPLES = 24;
export const MOTION_INITIAL = Object.freeze({
  pattern: 'bars', direction: 'horizontal', speed: 64, shutter: 180,
});

const PATTERNS = ['bars', 'night'];
const DIRECTIONS = ['horizontal', 'diagonal', 'vertical'];

function validSize(width, height) {
  return Number.isInteger(width) && Number.isInteger(height) &&
    width >= 80 && height >= 60 && width <= 1600 && height <= 900 &&
    width * height <= 1048576;
}

export function validateMotionOptions(options = {}) {
  if (options === null || typeof options !== 'object' || Array.isArray(options))
    throw new RangeError('Invalid motion options');
  const o = {...MOTION_INITIAL, ...options};
  if (!PATTERNS.includes(o.pattern) || !DIRECTIONS.includes(o.direction) ||
      !Number.isFinite(o.speed) || o.speed < 16 || o.speed > 96 ||
      !Number.isFinite(o.shutter) || o.shutter < 0 || o.shutter > 360)
    throw new RangeError('Invalid motion parameter');
  return o;
}

function motionVector(direction) {
  if (direction === 'horizontal') return {x: 1, y: 0};
  if (direction === 'vertical') return {x: 0, y: 1};
  return {x: Math.SQRT1_2, y: Math.SQRT1_2};
}

export function motionObjectCenter(width, height, options = {}, phase = 0.5) {
  if (!validSize(width, height)) throw new RangeError('Invalid canvas dimensions');
  const o = validateMotionOptions(options);
  if (!Number.isFinite(phase) || phase < 0 || phase > 1) throw new RangeError('Invalid motion phase');
  const v = motionVector(o.direction);
  return {
    x: width / 2 + v.x * o.speed * (phase - 0.5),
    y: height / 2 + v.y * o.speed * (phase - 0.5),
  };
}

export function makeMotionBackground(width, height, pattern = 'bars') {
  if (!validSize(width, height) || !PATTERNS.includes(pattern))
    throw new RangeError('Invalid background request');
  const data = new Uint8ClampedArray(width * height * 4);
  const groundY = Math.round(height * 0.78);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (pattern === 'bars') {
      const band = Math.floor(x / 48) % 4;
      const t = y / Math.max(1, height - 1);
      data[i] = 18 + band * 7 + Math.round(t * 10);
      data[i + 1] = 24 + band * 4 + Math.round(t * 14);
      data[i + 2] = 42 + band * 8 + Math.round(t * 24);
      if (band === 1) { data[i] += 18; data[i + 1] += 20; data[i + 2] += 8; }
      if (band === 3) { data[i] += 8; data[i + 1] += 5; data[i + 2] += 20; }
      const lineY = Math.round(height * 0.66);
      if (Math.abs(y - lineY) <= 1) { data[i] = 104; data[i + 1] = 126; data[i + 2] = 142; }
      if (y > groundY) { data[i] = 28; data[i + 1] = 34; data[i + 2] = 44; }
    } else {
      const t = y / Math.max(1, height - 1);
      data[i] = 8 + Math.round(t * 30);
      data[i + 1] = 12 + Math.round(t * 36);
      data[i + 2] = 30 + Math.round(t * 46);
      const bx = Math.floor(x / 64);
      const buildingH = 24 + ((bx * 17 + 5) % 38);
      const top = groundY - buildingH;
      if (y >= top && y < groundY) {
        data[i] = 18; data[i + 1] = 23; data[i + 2] = 38;
        const isWindow = (x % 13 < 4) && (y % 11 < 4) && ((bx + y) % 3 !== 0);
        if (isWindow && y > top + 5) { data[i] = 205; data[i + 1] = 158; data[i + 2] = 76; }
      }
      if (y >= groundY) { data[i] = 12; data[i + 1] = 14; data[i + 2] = 22; }
    }
    data[i + 3] = 255;
  }
  return data;
}

function rectCoverage(x, y, left, right, top, bottom) {
  const ox = Math.min(x + 1, right) - Math.max(x, left);
  const oy = Math.min(y + 1, bottom) - Math.max(y, top);
  return ox > 0 && oy > 0 ? Math.min(1, ox * oy) : 0;
}

function drawMotionObject(frame, width, height, options, phase) {
  const o = validateMotionOptions(options);
  const center = motionObjectCenter(width, height, o, phase);
  const objectWidth = 34;
  const objectHeight = 46;
  const left = center.x - objectWidth / 2;
  const right = center.x + objectWidth / 2;
  const top = center.y - objectHeight / 2;
  const bottom = center.y + objectHeight / 2;
  const xStart = Math.max(0, Math.floor(left));
  const xEnd = Math.min(width, Math.ceil(right));
  const yStart = Math.max(0, Math.floor(top));
  const yEnd = Math.min(height, Math.ceil(bottom));
  const innerLeft = left + 1;
  const innerRight = right - 1;
  const innerTop = top + 1;
  const innerBottom = bottom - 1;
  for (let y = yStart; y < yEnd; y++) for (let x = xStart; x < xEnd; x++) {
    const coverage = rectCoverage(x, y, left, right, top, bottom);
    if (coverage <= 0) continue;
    const innerCoverage = rectCoverage(x, y, innerLeft, innerRight, innerTop, innerBottom);
    const borderCoverage = Math.max(0, coverage - innerCoverage);
    const i = (y * width + x) * 4;
    const lx = x + 0.5 - center.x;
    const ly = y + 0.5 - center.y;
    let innerR; let innerG; let innerB;
    if (Math.abs(lx) < 5 && Math.abs(ly) < 7) {
      innerR = 48; innerG = 42; innerB = 72;
    } else {
      const t = Math.min(1, Math.max(0, (ly + objectHeight / 2) / objectHeight));
      innerR = 255;
      innerG = Math.round(178 + t * 38);
      innerB = Math.round(88 + t * 42);
    }
    frame[i] = Math.round(frame[i] * (1 - coverage) + 82 * borderCoverage + innerR * innerCoverage);
    frame[i + 1] = Math.round(frame[i + 1] * (1 - coverage) + 50 * borderCoverage + innerG * innerCoverage);
    frame[i + 2] = Math.round(frame[i + 2] * (1 - coverage) + 34 * borderCoverage + innerB * innerCoverage);
    frame[i + 3] = 255;
  }
}

function frameWithObject(background, width, height, options, phase) {
  const frame = background.slice();
  drawMotionObject(frame, width, height, options, phase);
  return frame;
}

function averageFrames(frames, width, height) {
  if (!Array.isArray(frames) || frames.length === 0 ||
      frames.some((frame) => !(frame instanceof Uint8ClampedArray) || frame.length !== width * height * 4))
    throw new RangeError('Invalid frame set');
  const sums = new Uint32Array(width * height * 4);
  for (const frame of frames) {
    for (let i = 0; i < frame.length; i += 4) {
      sums[i] += frame[i]; sums[i + 1] += frame[i + 1];
      sums[i + 2] += frame[i + 2]; sums[i + 3] += frame[i + 3];
    }
  }
  const out = new Uint8ClampedArray(width * height * 4);
  const count = frames.length;
  for (let i = 0; i < out.length; i += 4) {
    for (let c = 0; c < 4; c++) out[i + c] = Math.round(sums[i + c] / count);
  }
  return out;
}

export function makeMotionBlur(width, height, options = {}) {
  if (!validSize(width, height)) throw new RangeError('Invalid canvas dimensions');
  const o = validateMotionOptions(options);
  const background = makeMotionBackground(width, height, o.pattern);
  const span = o.shutter / 360;
  const start = 0.5 - span / 2;
  const end = 0.5 + span / 2;
  const shutterFrames = Array.from({length: MOTION_SAMPLES}, (_, i) => {
    const t = MOTION_SAMPLES === 1 ? 0.5 : i / (MOTION_SAMPLES - 1);
    return frameWithObject(background, width, height, o, start + (end - start) * t);
  });
  return {
    single: frameWithObject(background, width, height, o, 0.5),
    shutter: averageFrames(shutterFrames, width, height),
    blend: averageFrames([
      frameWithObject(background, width, height, o, start),
      frameWithObject(background, width, height, o, end),
    ], width, height),
  };
}

export function countChangedPixels(a, b) {
  if (!(a instanceof Uint8ClampedArray) || !(b instanceof Uint8ClampedArray) || a.length !== b.length)
    throw new RangeError('Invalid pixel arrays');
  let count = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) count++;
  }
  return count;
}
