// How smooth were the pictures? Used by "Check this device".

// gaps: ms between one picture and the next. rate: pictures a second. even: share of the pictures that
// did not take longer than usual. longest: the longest wait in ms.
export function judge(gaps) {
  const list = gaps.filter((g) => g > 0).sort((a, b) => a - b), n = list.length;
  if (n < 5) return { rate: 0, even: 0, longest: list[n - 1] ?? 0 };
  const usual = list[n >> 1];
  return { rate: (1000 * n) / list.reduce((a, g) => a + g, 0), even: list.filter((g) => g < usual * 1.4 + 2).length / n, longest: list[n - 1] };
}

// The pictures at one place, from the moment one can see it. The first moments do not count as uneven: the
// graphics chip may still be busy with all that is new there. But whoever comes there sees the picture stand
// still meanwhile, so the longest of these waits is kept, too.
export class Pictures {
  still = 0; // ms

  since = 0; // when the picture stopped for so long

  gaps = []; // ms between the pictures that count, for judge()

  counts = false;

  // from: since when one can see the place.
  constructor(from) {
    this.last = from;
  }

  // now: when the next picture came. settled: the first moments are over.
  add(now, settled = false) {
    const gap = now - this.last;
    if (this.counts) this.gaps.push(gap);
    else if (gap > this.still) {
      this.still = gap;
      this.since = this.last;
    }
    this.last = now;
    this.counts = settled;
  }
}

const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;

// How one arrived at the places, in words. dark: ms until one could see a place, still: see Pictures. met: the
// programs that the graphics chip met for the first time meanwhile, see programs.js. The map of the light version has none of these.
export const arrivals = (parts) => parts.filter((p) => p.dark)
  .map((p) => `${p.name} ${seconds(p.dark)} dark and ${seconds(p.still)} still${p.met?.length ? ` (new: ${p.met.join(', ')})` : ''}`).join(', ');

// Only where the picture stood still so long that one sees it, or ''. A shorter wait is hidden by the dark,
// which takes 0.35 s to go away.
export const stoodStill = (parts, least = 500) => parts.filter((p) => p.still >= least).map((p) => `${p.name} ${seconds(p.still)}`).join(', ');

// Is there something to see in a picture? data: its dots, four numbers each; only some of them are looked at.
// Outside by day nothing is black. So a black part means that the device could not draw something there.
export function seen(data, step = 68) {
  let sum = 0, squares = 0, dark = 0, n = 0;
  for (let i = 0; i < data.length; i += step) {
    const v = (data[i] + data[i + 1] * 2 + data[i + 2]) / 4;
    sum += v;
    squares += v * v;
    if (v < 4) dark++;
    n++;
  }
  const mean = sum / n, spread = Math.sqrt(Math.max(0, squares / n - mean * mean)), black = dark / n;
  return { mean, spread, black, word: !(spread > 12 && mean > 20) ? 'EMPTY' : black > 0.08 ? 'PARTLY BLACK' : 'fine' };
}

// All places together, in words. parts: results of judge().
export function verdict(parts) {
  const rates = parts.map((p) => p.rate).sort((a, b) => a - b), rate = rates[rates.length >> 1] ?? 0;
  const even = parts.reduce((a, p) => a + p.even, 0) / (parts.length || 1);
  const text = rate >= 50 && even > 0.85 ? 'Very smooth on this device' : rate >= 27 && even > 0.75 ? 'Smooth on this device' : rate >= 18 ? 'Not quite smooth on this device' : 'Too slow on this device';
  return { rate, even, text, good: rate >= 27 && even > 0.75, slow: rate < 25 };
}

// The browser and the system, from the text that every browser sends about itself.
export function describe(ua, fingers = 0) {
  const find = (list) => {
    for (const [name, re] of list) {
      const m = re.exec(ua);
      if (m) return `${name} ${(m[1] ?? '').replace(/_/g, '.')}`.trim();
    }
    return null;
  };
  const browser = find([['Samsung Internet', /SamsungBrowser\/([\d.]+)/], ['Opera', /(?:OPR|OPiOS)\/(\d+)/], ['Edge', /(?:Edg|EdgA|EdgiOS)\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/],
    ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/([\d.]+).*Safari/], ['Safari inside an app', /AppleWebKit\/([\d.]+)/]]) ?? 'unknown browser';
  const tablet = /Macintosh/.test(ua) && fingers > 1; // iPads say that they are a Mac
  const system = tablet ? 'iPad' : find([['iPhone, iOS', /iPhone.*? OS ([\d_]+)/], ['iPad, iOS', /iPad.*? OS ([\d_]+)/], ['Android', /Android ([\d.]+)/], ['Windows', /Windows NT ([\d.]+)/], ['Mac', /Mac OS X ([\d_.]+)/], ['ChromeOS', /(CrOS)/], ['Linux', /(?:Linux)/]]) ?? 'unknown system';
  return { browser, system: system.replace('ChromeOS CrOS', 'ChromeOS') };
}
