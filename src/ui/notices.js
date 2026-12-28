// Shows the notices about real trains: on the start page all of them, at a trip those that it runs into.

import { WHAT, codesOf, current, timeText, touches } from '../transit/notices.js';
import { badge, el } from './dom.js';

const AGAIN = 5 * 60e3; // milliseconds until the file is read again
const REPORT = 'https://github.com/umunero/klang-valley-3d/issues/new?template=report.yml';

// Everybody can read there what is reported, so the link says where it goes.
export const reportLink = () => el('a.kv-report', { href: REPORT, target: '_blank', rel: 'noopener' }, 'Report a problem on GitHub');

export class Notices {
  constructor(ui) {
    this.ui = ui;
    this.file = null;
    this.asked = -Infinity;
    this.told = new Set(); // run when a new file has come
    this.words = '';
    addEventListener('online', () => this.load());
  }

  // Reads the file, but not more often than every few minutes. Without it nothing is shown.
  load() {
    if (Date.now() - this.asked < AGAIN) return;
    this.asked = Date.now();
    fetch(new URL('notices.json', document.baseURI).href, { cache: 'no-cache' })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((text) => {
        if (text === this.words) return;
        this.file = JSON.parse(text);
        this.words = text;
        for (const run of this.told) run();
      })
      .catch((err) => {
        this.asked = -Infinity; // without internet: ask again at the next chance
        console.warn('notices', err);
      });
  }

  get network() {
    return this.ui.finder.network;
  }

  list() {
    const { network } = this;
    if (network && this.codesFor !== network) {
      this.codesFor = network;
      this.codes = codesOf(network);
    }
    return this.file ? current(this.file, Date.now(), { lines: this.codes, tell: (text) => console.warn(text) }) : [];
  }

  // Without the lines nobody can say what a trip runs into.
  along(route) {
    const { network } = this, all = this.list();
    return network ? all.filter((n) => touches(n, route, network, this.codes)) : [];
  }

  where(n) {
    const { network } = this;
    const line = network?.lines.find((l) => l.id === n.line);
    const names = (n.stations ?? []).map((code) => network?.stations.find((s) => s.codes[n.line] === code)?.name ?? code);
    return { line, text: [line?.name ?? n.line, names.join(' to ')].filter(Boolean).join(', ') };
  }

  when(n) {
    if (n.kind === 'report') return `Seen ${timeText(n.start)}`;
    if (n.open) return `From ${timeText(n.start)}, end not known`;
    return `${timeText(n.start)} to ${timeText(n.end)}`;
  }

  node(n) {
    const { line, text } = this.where(n), official = n.kind === 'official';
    return el(`div.kv-notice.kv-notice--${n.kind}`,
      el('p.kv-notice-kind', official ? (n.soon ? 'Official, coming up' : 'Official') : 'Reported by travellers, not confirmed'),
      el('p.kv-notice-what', line && badge(line), el('b', WHAT[n.what])),
      el('p', text),
      el('p', n.text),
      el('p.kv-notice-when', this.when(n), official && ' · ', official && el('a', { href: n.link, target: '_blank', rel: 'noopener' }, 'Read the announcement')));
  }

  nodes(list) {
    return list.map((n) => this.node(n));
  }
}
