// How smooth were the pictures? Used by "Check this device".

// gaps: ms between one picture and the next. rate: pictures a second. even: share of the pictures that
// did not take longer than usual. longest: the longest wait in ms.
export function judge(gaps) {
  const list = gaps.filter((g) => g > 0).sort((a, b) => a - b), n = list.length;
  if (n < 5) return { rate: 0, even: 0, longest: list[n - 1] ?? 0 };
  const usual = list[n >> 1];
  return { rate: (1000 * n) / list.reduce((a, g) => a + g, 0), even: list.filter((g) => g < usual * 1.4 + 2).length / n, longest: list[n - 1] };
}

// All places together, in words. parts: results of judge().
export function verdict(parts) {
  const rates = parts.map((p) => p.rate).sort((a, b) => a - b), rate = rates[rates.length >> 1] ?? 0;
  const even = parts.reduce((a, p) => a + p.even, 0) / (parts.length || 1);
  const text = rate >= 50 && even > 0.85 ? 'Very smooth on this device' : rate >= 27 && even > 0.75 ? 'Smooth on this device' : rate >= 18 ? 'Not quite smooth on this device' : 'Too slow on this device';
  return { rate, even, text, good: rate >= 27 && even > 0.75, slow: rate < 18 };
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
