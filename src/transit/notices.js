// Notices about real trains: official maintenance and disruptions, and what travellers report. They stand in public/notices.json,
// and only the owner puts them there, see docs/notices.md. This file reads and sorts them; src/ui/notices.js shows them.

const HOUR = 3600e3, DAY = 24 * HOUR;
const EARLY = 7 * DAY; // so long before it starts an official notice is shown
const LASTS = { official: DAY, report: 2 * HOUR }; // how long a notice without an end is shown
export const WHAT = { maintenance: 'Maintenance', down: 'Train down', delay: 'Delays', crowded: 'Very crowded', lift: 'Lift or escalator broken', closed: 'Station closed', other: 'Notice' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// '2027-01-03 23:00' is the time in Malaysia, wherever the reader is. Null when it is no time.
export function timeOf(text) {
  const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)$/.exec(text);
  if (!m) return null;
  const [y, mo, d, h, min] = m.slice(1).map(Number), at = new Date(Date.UTC(y, mo - 1, d, h, min));
  if (at.getUTCMonth() !== mo - 1 || at.getUTCDate() !== d || h > 23 || min > 59) return null;
  return at.getTime() - 8 * HOUR;
}

// '3 Jan, 23:00', in Malaysia.
export function timeText(at) {
  const t = new Date(at + 8 * HOUR), two = (n) => String(n).padStart(2, '0');
  return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}, ${two(t.getUTCHours())}:${two(t.getUTCMinutes())}`;
}

// What is wrong with a notice as it stands in the file, or '' when it is good. lines: { KJ: ['KJ1', 'KJ2', ...] } if known.
export function wrongWith(n, lines) {
  if (!n || typeof n !== 'object') return 'it is no notice';
  if (!Object.prototype.hasOwnProperty.call(LASTS, n.kind)) return 'kind has to be "official" or "report"';
  if (!Object.prototype.hasOwnProperty.call(WHAT, n.what)) return `what has to be one of ${Object.keys(WHAT).join(', ')}`;
  if (typeof n.line !== 'string' || (lines && !lines[n.line])) return `line "${n.line}" is not known`;
  if (typeof n.text !== 'string' || !n.text.trim() || n.text.length > 300) return 'text has to be 1 to 300 letters long';
  const from = timeOf(n.from), to = n.to === undefined ? null : timeOf(n.to);
  if (from === null) return 'from has to look like "2027-01-03 23:00"';
  if (n.to !== undefined && (to === null || to <= from)) return 'to has to look like "2027-01-04 05:00" and be later than from';
  if (n.link !== undefined && !/^https:\/\/[^\s]+$/.test(n.link)) return 'link has to start with https://';
  if (n.kind === 'official' && !n.link) return 'an official notice needs the link to the announcement';
  if (n.stations !== undefined) {
    if (!Array.isArray(n.stations) || n.stations.length < 1 || n.stations.length > 2) return 'stations has to be one code, or the first and the last one';
    const bad = lines && n.stations.find((code) => !lines[n.line].includes(code));
    if (bad) return `station "${bad}" is not on line ${n.line}`;
  }
  return '';
}

// The good notices of a file that count now, the official ones first. tell: gets a sentence for each that is wrong.
export function current(file, now, { lines, tell = () => {} } = {}) {
  const out = [];
  for (const [i, n] of (Array.isArray(file?.notices) ? file.notices : []).entries()) {
    const wrong = wrongWith(n, lines);
    if (wrong) {
      tell(`Notice ${i + 1}: ${wrong}`);
      continue;
    }
    const from = timeOf(n.from), end = n.to === undefined ? from + LASTS[n.kind] : timeOf(n.to);
    if (now >= end || now < from - (n.kind === 'official' ? EARLY : 0)) continue;
    out.push({ ...n, start: from, end, open: n.to === undefined, soon: now < from });
  }
  return out.sort((a, b) => (a.kind === 'report') - (b.kind === 'report') || a.soon - b.soon || a.start - b.start);
}

// The codes of the stations of every line in their order, as wrongWith() and touches() want them.
export function codesOf(network) {
  return Object.fromEntries(network.lines.map((l) => [l.id, l.stops[0].map((q) => q.station.codes[l.id])]));
}

// Does a trip use the part of the line that a notice is about?
export function touches(n, route, network, codes = codesOf(network)) {
  const list = codes[n.line];
  if (!list) return false;
  let first = 0, last = list.length - 1;
  if (n.stations) [first, last] = [list.indexOf(n.stations[0]), list.indexOf(n.stations[n.stations.length - 1])].sort((a, b) => a - b);
  return route.legs.some((g) => {
    if (g.kind !== 'ride' || !(g.any ?? [g]).some((c) => network.lines[c.line].id === n.line)) return false;
    const all = g.stations.map((id) => list.indexOf(network.stations[id].codes[n.line]));
    // A lift matters only to those who get on or off there.
    const ids = n.what === 'lift' ? [all[0], all[all.length - 1]] : all;
    const hits = ids.filter((i) => i >= first && i <= last).length;
    // Who gets off where the closed stretch begins does not ride on it.
    return n.stations?.length === 2 && first !== last && n.what !== 'lift' && n.what !== 'crowded' ? hits > 1 : hits > 0;
  });
}
