// The places whose files are not loaded with the city (src/stations/files/later.js): each is loaded when somebody comes near,
// or when the chosen trip leads there. Until then its stations have the usual look, or that of their line. Nobody sees a
// station change: a file is only put in while nothing of its stations is built and it is too far for its street, or in the
// dark of a jump. Only a station that is shut without its file changes before their eyes, if that came too late.

import { waiting } from '../stations/index.js';

const EARLY = 400; // metres before anything of a place is shown, it sets out
const CLOSE = 100; // and so much farther than that the dark of a jump still waits for it
const AGAIN = 10000; // milliseconds after a file did not come, before it is asked for again


export class Late {
  constructor(stations) {
    this.stations = stations;
    this.list = waiting().map((own) => {
      const { x, z, r } = own.file, mine = stations.list.filter((s) => Object.values(s.st.codes).some((c) => own.site.codes.includes(c)));
      // A way on foot is drawn from the files at both of its ends.
      const all = new Set(mine.flatMap((s) => [s, ...(s.passage?.stations.map(({ id }) => stations.list[id]) ?? [])]));
      // shut: its stairs from the street are only there with its file. Without that nobody gets in, and who came by train does not get out.
      return { own, x, z, r, stations: [...all], shut: mine.some((s) => s.passage?.plan.climbs), file: null, coming: null, next: 0 };
    });
  }

  away(p, x, z) {
    return Math.hypot(p.x - x, p.z - z) - p.r;
  }

  // Resolves when the file is there, or has not come.
  load(p) {
    if (p.file || performance.now() < p.next) return Promise.resolve();
    return (p.coming ??= p.own.load().then(
      (file) => void (p.file = file),
      () => {
        p.next = performance.now() + AGAIN;
        p.coming = null;
      }));
  }

  update(x, z) {
    const { shells } = this.stations.quality;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i], away = this.away(p, x, z);
      if (!p.file) {
        if (away < shells + EARLY) this.load(p);
      } else if (p.shut || (away >= shells && p.stations.every(unseen))) this.put(p);
    }
  }

  // Somebody will be there, and it is dark: waits for the places around, at most so many milliseconds. What has not come
  // by then stays as usual while they are near.
  async near(x, z, most) {
    const { shells } = this.stations.quality;
    for (const p of this.list) if (this.away(p, x, z) < shells + EARLY) this.load(p);
    const close = this.list.filter((p) => this.away(p, x, z) < shells + CLOSE);
    let late;
    await Promise.race([Promise.all(close.map((p) => this.load(p))), new Promise((r) => (late = setTimeout(r, most)))]);
    clearTimeout(late);
    for (const p of close) if (p.file && this.list.includes(p)) this.put(p);
  }

  // The stations of a chosen trip, by their numbers.
  want(ids) {
    for (const p of this.list) if (p.stations.some((s) => ids.has(s.id))) this.load(p);
  }

  put(p) {
    const here = p.shut ? p.stations.filter((s) => s.away < 0 && !unseen(s)) : []; // somebody may stand in one of them, on a floor that is about to go
    for (const s of p.stations) for (const part of ['inner', 'outer']) if (s[part]) this.stations.drop(s, part);
    p.own.arrive(p.file);
    for (const s of p.stations) this.stations.wear(s);
    this.list.splice(this.list.indexOf(p), 1);
    for (const s of here) this.stations.need(s);
  }
}

// Nothing of it is in the picture.
const unseen = (s) => !s.outer?.objects.length && !s.inner?.objects.length;

