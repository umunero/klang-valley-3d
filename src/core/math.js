export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
// Moves towards a goal by the same share per second, whatever the frame rate.
export const ease = (v, goal, rate, dt) => goal + (v - goal) * Math.exp(-rate * dt);
export const turnTo = (a, b) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// The same random numbers for the same seed.
export const random = (seed) => {
  let s = seed | 0 || 1;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917);
    s ^= s >>> 16;
    s = (s + 0x6d2b79f5) | 0;
    return (s >>> 0) / 4294967296;
  };
};
export const time = (s) => {
  s = Math.max(0, Math.round(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Undoes the step-by-step storage of long number lists.
export function sum(steps, k = 100) {
  const out = new Float32Array(steps.length);
  let v = 0;
  for (let i = 0; i < steps.length; i++) out[i] = (v += steps[i]) / k;
  return out;
}
