export const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const lerp = (a, b, amount) => a + (b - a) * amount;
export const fract = value => value - Math.floor(value);
export const TAU = 2 * Math.PI;

export function smooth(low, high, value) {
  const x = clamp((value - low) / (high - low));
  return x * x * (3 - 2 * x);
}

const SEED = 0x1a15519;
export function hash(x, y = 0, salt = 0) {
  let n = SEED ^ Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(salt, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
