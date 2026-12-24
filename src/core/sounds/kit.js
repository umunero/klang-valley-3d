// Small building blocks for every sound: noise, filters, reverb and layers that keep playing.
// Everything works on any audio context, so a test can render it in memory and measure it.

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const rand = (a, b) => a + Math.random() * (b - a);
export const step = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Random numbers that are the same every time, for the sounds that are made in advance.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- nodes ----------

export function gain(ctx, value = 1, to = null) {
  const g = ctx.createGain();
  g.gain.value = value;
  if (to) g.connect(to);
  return g;
}

export function filter(ctx, type, frequency, q = 0.7, to = null) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = q;
  if (to) f.connect(to);
  return f;
}

export function panner(ctx, pan = 0, to = null) {
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
  if (p.pan) p.pan.value = clamp(pan, -1, 1);
  if (to) p.connect(to);
  return p;
}

export function osc(ctx, type, frequency, to, when = 0) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = frequency;
  o.connect(to);
  o.start(when);
  return o;
}

// A buffer that goes round and round, started at a random place so two of them never sound alike.
export function loop(ctx, buffer, to, rate = 1) {
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  s.loop = true;
  s.playbackRate.value = rate;
  s.connect(to);
  s.start(ctx.currentTime, Math.random() * buffer.duration * 0.9);
  return s;
}

// A buffer played once, from a given moment.
export function shot(ctx, buffer, to, when, rate = 1) {
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  s.playbackRate.value = rate;
  s.connect(to);
  s.start(when);
  s.onended = () => s.disconnect();
  return s;
}

// Takes nodes apart again when the last source has finished.
export function sweep(source, ...nodes) {
  source.onended = () => {
    source.disconnect();
    for (const n of nodes) n.disconnect();
  };
}

// Moves a setting smoothly. Does nothing when it is already on its way there, so calling it often is cheap.
export function glide(param, value, at, time = 0.1) {
  const aim = param.aim;
  if (aim !== undefined && Math.abs(value - aim) <= Math.abs(aim) * 0.012 + 0.00005) return;
  param.aim = value;
  param.setTargetAtTime(value, at, time);
}

// Rise, then die away. Ends at silence so nothing clicks.
export function envelope(param, at, peak, attack, length) {
  param.setValueAtTime(0, at);
  param.linearRampToValueAtTime(peak, at + attack);
  param.setTargetAtTime(0, at + attack, (length - attack) / 5);
  param.setValueAtTime(0, at + length);
}

// Slow wandering of a volume: nothing in a city is ever perfectly steady.
export function wander(layer, param, frequency, depth) {
  const d = gain(layer.ctx, depth, param);
  layer.hold(osc(layer.ctx, 'sine', frequency, d, layer.ctx.currentTime + Math.random()));
}

// Something that keeps playing until ended: the city, the train you are in, rain.
export class Layer {
  constructor(ctx, to) {
    this.ctx = ctx;
    this.out = gain(ctx, 0, to);
    this.sources = [];
    this.idle = 0; // seconds it has been silent
  }

  hold(source) {
    this.sources.push(source);
    return source;
  }

  level(value, time = 0.3) {
    glide(this.out.gain, value, this.ctx.currentTime, time);
  }

  end() {
    const t = this.ctx.currentTime;
    glide(this.out.gain, 0, t, 0.08);
    for (const s of this.sources) s.stop(t + 0.5);
    const last = this.sources[this.sources.length - 1];
    if (last) last.onended = () => this.out.disconnect();
    else this.out.disconnect();
  }
}

// ---------- buffers made in advance ----------

export function bake(ctx, seconds, channels, fill) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(channels, Math.ceil(seconds * rate), rate);
  for (let c = 0; c < channels; c++) fill(buffer.getChannelData(c), rate, c);
  return buffer;
}

// A filter for sounds made in advance (the usual cookbook biquad). Changes the data in place.
export function shape(data, rate, type, f, q = 0.7) {
  const w = (2 * Math.PI * Math.min(f, rate * 0.45)) / rate;
  const alpha = Math.sin(w) / (2 * q), c = Math.cos(w);
  let b0, b1, b2;
  if (type === 'lowpass') [b0, b1, b2] = [(1 - c) / 2, 1 - c, (1 - c) / 2];
  else if (type === 'highpass') [b0, b1, b2] = [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  else [b0, b1, b2] = [alpha, 0, -alpha]; // bandpass
  const a0 = 1 + alpha, a1 = -2 * c, a2 = 1 - alpha;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    data[i] = y;
  }
  return data;
}

export function level(data, rms) {
  let sum = 0;
  for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
  const k = rms / (Math.sqrt(sum / data.length) || 1);
  for (let i = 0; i < data.length; i++) data[i] *= k;
  return data;
}

// Joins the end of a noise loop to its beginning, so the seam cannot be heard.
function seamless(ctx, seconds, make) {
  const rate = ctx.sampleRate;
  const n = Math.ceil(seconds * rate), join = Math.ceil(0.2 * rate);
  const raw = new Float32Array(n + join);
  make(raw);
  return bake(ctx, seconds, 1, (data) => {
    data.set(raw.subarray(0, n));
    for (let i = 0; i < join; i++) {
      const k = i / join;
      data[i] = raw[i] * Math.sin((k * Math.PI) / 2) + raw[n + i] * Math.cos((k * Math.PI) / 2);
    }
    level(data, 0.25);
  });
}

// Fills with numbers between -1 and 1. A very plain generator, because there are many to make.
export function noiseInto(out, seed) {
  let x = seed | 1;
  for (let i = 0; i < out.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    out[i] = x / 2147483648;
  }
  return out;
}

// White, pink (softer on top) and brown (mostly low) noise, all equally loud.
export function makeNoise(ctx) {
  return {
    white: seamless(ctx, 2.3, (d) => noiseInto(d, 11)),
    pink: seamless(ctx, 3.7, (d) => {
      noiseInto(d, 23);
      let a = 0, b = 0, c = 0;
      for (let i = 0; i < d.length; i++) {
        const w = d[i];
        a = 0.99765 * a + w * 0.099046;
        b = 0.963 * b + w * 0.2965164;
        c = 0.57 * c + w * 1.0526913;
        d[i] = a + b + c + w * 0.1848;
      }
    }),
    brown: seamless(ctx, 4.9, (d) => {
      noiseInto(d, 37);
      let x = 0;
      for (let i = 0; i < d.length; i++) d[i] = x = (x + d[i] * 0.02) / 1.004;
      shape(d, ctx.sampleRate, 'highpass', 42); // nothing deeper than a speaker can play
    }),
  };
}

// The echo of a room, made from noise that dies away and loses its brightness.
export function room(ctx, seconds, { bright = 6000, dull = 900, wait = 0.012, seed = 5 } = {}) {
  const random = seeded(seed);
  return bake(ctx, seconds, 2, (data, rate, side) => {
    noiseInto(data, seed * 977 + side);
    const from = Math.floor(wait * rate);
    data.fill(0, 0, from);
    let y = 0, k = 0, fade = 0;
    const less = Math.exp(-6.9 / (seconds * rate));
    for (let i = from; i < data.length; i++) {
      const n = i - from;
      if (!(n & 127)) {
        // brightness and volume, worked out now and then
        const t = n / rate;
        k = 1 - Math.exp((-2 * Math.PI * bright * (dull / bright) ** (t / seconds)) / rate);
        fade = Math.exp((-6.9 * t) / seconds);
      }
      y += (data[i] - y) * k;
      data[i] = y * fade * Math.min(1, n / (rate * 0.008));
      fade *= less;
    }
    // the first walls answer one by one
    for (let i = 0; i < 7; i++) data[from + Math.floor(random() * 0.06 * rate)] += (random() - 0.5) * 0.9;
    shape(data, rate, 'highpass', 190); // or low rumble would grow and grow in the echo
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    const scale = 0.7 / (Math.sqrt(sum) || 1);
    for (let i = 0; i < data.length; i++) data[i] *= scale;
  });
}
