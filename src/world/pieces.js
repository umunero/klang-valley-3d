// Fetches map tiles for the helpers that build them. Several tiles share a file (see shared/pack.js).
// The last files stay in memory, since their other tiles are usually next.

import { dataUrl, loadGround } from '../load.js';
import { fileOf, takeTile } from '../../shared/pack.js';

const KEEP = 24;

export class Pieces {
  // how: for fetch(), such as { priority: 'low' }.
  constructor(how) {
    this.how = how;
    this.files = new Map(); // name -> promise of the bytes, the latest last
    this.names = null; // of all files there are
  }

  // Resolves with one tile, still packed.
  async get(tx, tz) {
    this.names ??= new Set((await loadGround()).files);
    const name = fileOf(tx, tz, this.names), { files } = this;
    if (!name) throw new Error('no such tile');
    const file = files.get(name) ?? this.fetch(name);
    files.delete(name);
    files.set(name, file);
    if (files.size > KEEP) files.delete(files.keys().next().value);
    const tile = takeTile(await file, tx, tz);
    if (!tile) throw new Error('no such tile');
    return tile;
  }

  fetch(name) {
    const file = fetch(dataUrl(`t/${name}.bin`), this.how).then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    });
    file.catch(() => this.files.get(name) === file && this.files.delete(name)); // the next try loads it again
    return file;
  }
}
