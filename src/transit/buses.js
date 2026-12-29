// The buses that stand at the platforms of a hub. A place names them, see `buses` in stations/README.md. What shows them (road/standing.js) and the helper
// that makes them (road/worker.js) are only loaded when somebody comes near such a place. Nobody else has to load anything for them.

const EARLY = 150; // metres before the first one is shown, the code sets out
const AGAIN = 10000; // milliseconds after it did not come, before it is asked for again

export class Buses {
  // places: the list of Streets in stations/index.js. prepare(material): see Programs.make() in world/programs.js.
  constructor(world, places, prepare) {
    Object.assign(this, { world, places, prepare, known: new Set(), standing: null, coming: false, next: 0 });
  }

  // Is a bus that has to be seen from this place still being made? The dark of a jump waits for it, see places.js.
  missing(x, z) {
    const { quality: { halls }, showDeep } = this.world;
    if (showDeep || performance.now() < this.next) return false;
    return !!this.standing?.waits || this.places.some((p) => !this.known.has(p) && p.own.file.buses?.some((bus) => Math.hypot(bus.x - x, bus.z - z) < halls));
  }

  update(x, y, z) {
    if (this.world.showDeep) return; // nobody below ground sees them
    for (const p of this.places) {
      const { buses } = p.own.file;
      if (buses && !this.known.has(p) && Math.hypot(p.x - x, p.z - z) - p.r < this.world.quality.halls + EARLY) this.meet(p, buses);
    }
    this.standing?.update(x, y, z);
  }

  meet(place, buses) {
    if (!this.standing) return void this.load();
    this.known.add(place);
    this.standing.add(buses);
  }

  async load() {
    if (this.coming || performance.now() < this.next) return;
    this.coming = true;
    try {
      const [{ Standing }, { maker }] = await Promise.all([import('./road/standing.js'), import('./road/maker.js')]);
      this.standing = new Standing(this.world, this.prepare, maker());
    } catch (err) {
      console.warn('buses', err);
      this.next = performance.now() + AGAIN;
    }
    this.coming = false;
  }
}
