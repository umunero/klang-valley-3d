// Long jobs, done in small pieces between two pictures so that no picture comes late. A job is a
// generator that yields wherever it could stop for a moment, and yields 'frame' when it cannot go
// on before the next picture has been drawn.

// A short break in long work, so that the page can answer fingers and keys. Not with a timer, because hidden
// pages wait a whole second for those.
export const rest = () => new Promise((done) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    port1.close();
    done();
  };
  port2.postMessage(0);
});

// Does all of such a job at once, where nobody waits for a picture, and gives what it returns.
export function whole(gen) {
  let at = gen.next();
  while (!at.done) at = gen.next();
  return at.value;
}

export class Chores {
  constructor(now = () => performance.now()) {
    this.now = now;
    this.jobs = [];
    this.turn = 0;
  }

  // gen: the generator. rank: smaller comes first. done: called at the end.
  add(gen, { rank = 0, done } = {}) {
    const job = { gen, rank, done, over: false, waits: -1 };
    let i = this.jobs.length;
    while (i && this.jobs[i - 1].rank > rank) i--;
    this.jobs.splice(i, 0, job);
    return job;
  }

  step(job) {
    let at;
    try {
      at = job.gen.next();
    } catch (err) {
      console.error(err);
      this.cancel(job);
      return;
    }
    if (at.value === 'frame') job.waits = this.turn;
    if (!at.done) return;
    this.cancel(job);
    job.done?.();
  }

  // Called once per picture. Works for about ms milliseconds, but always gets a little further.
  run(ms) {
    this.turn++;
    const end = this.now() + ms;
    for (;;) {
      const job = this.jobs.find((j) => j.waits !== this.turn);
      if (!job) return;
      this.step(job);
      if (this.now() >= end) return;
    }
  }

  // Does all of one job now, because it is needed at once.
  finish(job) {
    while (!job.over) this.step(job);
  }

  cancel(job) {
    job.over = true;
    const i = this.jobs.indexOf(job);
    if (i >= 0) this.jobs.splice(i, 1);
  }

  // Is something waiting that should be there soon?
  get urgent() {
    return this.jobs.some((j) => j.rank <= 1);
  }

  get busy() {
    return this.jobs.length > 0;
  }
}
