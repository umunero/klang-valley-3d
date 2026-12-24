// Spoken announcements, first in Malay, then in English, with the voices of the browser.
// One announcement is spoken at a time and only the newest one waits behind it.

const STALE = 9; // seconds an announcement may wait before it is no longer worth saying

// Station codes read as letters and numbers, not as words.
export function spoken(name, lang) {
  return name
    .replace(/KLIA T(\d)/, 'KLIA Terminal $1')
    .replace(/\b(USJ|SS|BU|BK)(\d+)/g, (_, letters, n) => `${letters.split('').join(' ')} ${n}`)
    .replace(/\bUiTM\b/, 'U I T M')
    .replace(/&/g, lang === 'ms' ? 'dan' : 'and')
    .replace(/'/g, '');
}

// "LRT Kelana Jaya Line" -> "laluan LRT Kelana Jaya" / "the LRT Kelana Jaya Line"
const lineName = (line, lang) => {
  const short = line.name.replace(/ Line$/, '');
  if (short === line.name) return short;
  return lang === 'ms' ? `laluan ${short}` : `the ${line.name}`;
};

const together = (list, and) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${and} ${list[list.length - 1]}`);

// The lines one can change to at a stop. A line that only runs along the same track is left out.
export function changesAt(network, stop) {
  const { line, station } = stop;
  const list = line.stops[stop.d];
  const near = [list[stop.i - 1], list[stop.i + 1]].filter(Boolean).map((q) => q.station);
  const found = new Set();
  for (const other of network.hubs.get(station.hub) ?? [station]) {
    for (const q of other.stops) {
      const l = network.lines[q.l];
      if (l === line) continue;
      const parallel = other === station && near.every((s) => s.stops.some((p) => p.l === q.l));
      if (!parallel) found.add(l);
    }
  }
  return [...found];
}

export function nextText(stop) {
  const name = stop.station.name;
  return { ms: `Stesen berikutnya, ${spoken(name, 'ms')}.`, en: `Next station, ${spoken(name, 'en')}.` };
}

export function arriveText(network, stop) {
  const name = stop.station.name;
  let ms = `Anda kini berada di ${spoken(name, 'ms')}.`, en = `You are now at ${spoken(name, 'en')}.`;
  const last = stop.i === stop.line.stops[stop.d].length - 1;
  if (last) {
    ms += ' Ini stesen terakhir.';
    en += ' This is the last station.';
  }
  const lines = changesAt(network, stop);
  if (lines.length) {
    ms += ` Tukar di sini untuk ${together(lines.map((l) => lineName(l, 'ms')), 'dan')}.`;
    en += ` Change here for ${together(lines.map((l) => lineName(l, 'en')), 'and')}.`;
  }
  return { ms, en };
}

export class Announcer {
  // speech: window.speechSynthesis, or a stand-in in tests
  constructor(speech) {
    this.speech = speech ?? null;
    this.clock = 0;
    this.busy = false;
    this.until = 0;
    this.waiting = null;
    this.sentences = null; // those being spoken, see start
    this.ms = this.en = null;
    this.known = false; // has the browser told us its voices yet?
    this.volume = 0.8;
    this.turn = 0;
    try {
      this.choose();
      this.speech?.addEventListener?.('voiceschanged', () => this.choose());
    } catch {
      this.speech = null;
    }
  }

  // A Malay voice if there is one, else Indonesian; English for the second half.
  choose() {
    const voices = this.speech?.getVoices?.() ?? [];
    this.known = voices.length > 0;
    const find = (pattern) => voices.find((v) => pattern.test(String(v.lang).replace('_', '-')));
    this.ms = find(/^ms-MY/i) ?? find(/^ms\b/i) ?? find(/^id\b/i) ?? null;
    this.en = find(/^en-MY/i) ?? find(/^en-GB/i) ?? find(/^en-SG/i) ?? find(/^en-US/i) ?? find(/^en\b/i) ?? null;
  }

  // Phones only speak after a first word that comes straight from a touch. Without one it waits.
  prime() {
    if (this.primed || !this.speech || globalThis.navigator?.userActivation?.isActive === false) return;
    this.primed = true;
    const u = this.utterance(' ', 'en');
    if (!u) return;
    u.volume = 0;
    this.speech.speak(u);
  }

  utterance(text, lang) {
    const Utterance = globalThis.SpeechSynthesisUtterance;
    if (!Utterance) return null;
    const u = new Utterance(text);
    const voice = lang === 'ms' ? this.ms : this.en;
    u.lang = voice?.lang ?? (lang === 'ms' ? 'ms-MY' : 'en-GB');
    try {
      if (voice) u.voice = voice;
    } catch {
      // a stand-in voice in a test
    }
    u.volume = this.volume;
    u.rate = 0.95;
    return u;
  }

  // parts: [[text, lang], ...]
  say(parts) {
    if (!this.speech) return;
    if (this.busy) this.waiting = { parts, since: this.clock };
    else this.start(parts);
  }

  // Malay is left out when the browser has no voice that can read it.
  announce({ ms, en }) {
    if (!this.known) this.choose();
    this.say(this.ms ? [[ms, 'ms'], [en, 'en']] : [[en, 'en']]);
  }

  start(parts) {
    try {
      const list = parts.map(([text, lang]) => this.utterance(text, lang)).filter(Boolean);
      if (!list.length) return;
      this.busy = true;
      // in case the browser never tells us that it has finished
      this.until = this.clock + parts.reduce((s, [text]) => s + 1 + text.length * 0.085, 1);
      const turn = ++this.turn;
      const done = () => {
        if (turn === this.turn) this.until = Math.min(this.until, this.clock + 0.3);
      };
      list[list.length - 1].onend = list[list.length - 1].onerror = done;
      // An iPhone does not say when a sentence has ended that nobody holds on to.
      this.sentences = list;
      for (const u of list) this.speech.speak(u);
    } catch {
      this.busy = false;
    }
  }

  update(dt) {
    this.clock += dt;
    if (this.busy && this.clock >= this.until) this.busy = false;
    if (!this.busy && this.waiting) {
      const { parts, since } = this.waiting;
      this.waiting = null;
      if (this.clock - since < STALE) this.start(parts);
    }
  }

  cancel() {
    this.waiting = null;
    if (!this.busy) return;
    this.busy = false;
    this.turn++;
    try {
      this.speech.cancel();
    } catch {
      // nothing to stop
    }
  }
}
