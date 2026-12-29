// Stands in for the background helper of worker.js where a browser cannot paint in the background:
// builds map tiles on the page, in small steps between the pictures. It is used like a Worker.

export class Here {
  constructor(chores, terrain) {
    this.chores = chores;
    this.terrain = terrain;
  }

  postMessage(job) {
    if (job.start) return;
    this.work(job).then((out) => this.onmessage({ data: { id: job.id, ...out } }), (err) => this.onmessage({ data: { id: job.id, error: String(err?.message ?? err) } }));
  }

  async work(job) {
    const { makeTile, readTile } = await import('./make.js'); // most visitors never need it on the page
    const tile = await readTile(job, this.terrain, () => new Promise((go) => setTimeout(go)));
    return new Promise((done, fail) => {
      const { chores, terrain } = this;
      function* steps() {
        try {
          done(yield* makeTile(tile, job, terrain));
        } catch (err) {
          fail(err);
        }
      }
      chores.add(steps(), { rank: job.map ? 3 : job.way || job.detail === 2 ? 1 : 2 });
    });
  }
}
