// Keeps the pictures coming evenly on every device. It decides when to draw and what to leave out
// when the graphics chip or the processor cannot keep up, and it takes things back when there is
// room again. It knows nothing about the game, so it can be tested with made-up devices.
//
// There are two ladders of things to leave out. "draw" helps the graphics chip (a less sharp picture,
// fewer effects), "work" helps the processor (a shorter view, fewer shadows). Many browsers
// do not tell which of the two is too slow, so it tries: what does not help is taken back.
// When neither is enough, every second refresh of the screen gets no picture. An even 30 pictures a
// second looks much smoother than something between 30 and 60.

const LOOK = 1300; // ms of pictures to judge by
const LATE = 0.12, EVEN = 0.045; // share of late pictures: too many, and as good as none
const FAIR = 34; // ms: up to here a picture less often is better than an ugly one
const VAIN = 40000; // ms for which something is not tried again that did not help, twice as long every time
const ASK = 180000; // ms until it looks again how often the screen refreshes itself
// More than this share of the time for a picture the city must not take of the graphics chip: the browser needs it as well,
// to put the page together. On a middling laptop 0.65 was even, and 0.8 was not.
export const ROOM = 0.71;

export class Pace {
  // period: ms between two refreshes of the screen. fastest: no need for more pictures than one in
  // so many ms. slowest: the longest time between two pictures that is planned.
  // draw, work: how many steps each ladder has. change: called when something should look different.
  // state: every, first, work as they were the last time, maybe on another screen.
  // costs: what a picture costs the graphics chip on each step of "draw", where that is known. Only their relation counts.
  constructor({ period = 1000 / 60, fastest = 0, slowest = 51, draw = 6, work = 3, costs = null, state = {}, change = () => {} } = {}) {
    Object.assign(this, { period, fastest, slowest, steps: { draw, work }, costs, change });
    this.first = this.least(); // refreshes per picture, at best
    this.every = Math.max(this.first, (state.every ?? 0) + this.first - (state.first ?? this.first));
    this.draw = Math.min(draw, state.draw ?? 0);
    this.work = Math.min(work, state.work ?? 0);
    this.drawn = this.seen = -Infinity;
    this.quick = []; // refreshes that came sooner than they should
    this.asking = null; // see listen()
    this.askAt = 0;
    this.chip = null; // ms the graphics chip needs, where the browser tells
    this.forget();
    this.begin(1500); // the first pictures are never even
  }

  // Knows nothing yet about what helps on this device.
  forget() {
    this.useless = { draw: 0, work: 0 }; // until when a ladder is not worth trying
    this.vain = { draw: 0, work: 0 }; // how often it was tried in vain
    this.trial = null; // what was changed last and how it was before
    this.slight = null; // the same, after pictures that were only a little uneven
    this.trend = null; // ms between two pictures, over a longer time
    this.stuck = false; // too slow, and nothing helps
    this.good = 0; // windows without trouble
    this.bad = 0;
    this.uneven = this.odd = 0; // windows that were not quite even, and their shares of late pictures
    this.patience = 5; // good windows before trying to take something back
    this.again = { at: null, wait: 15000 }; // when to try for more pictures a second
  }

  least() {
    return Math.max(1, Math.ceil(this.fastest / this.period - 0.2));
  }

  get goal() {
    return this.every * this.period;
  }

  // So many refreshes of a screen with 60 of them a second, in those of this one. Fast screens get more pictures than that, where they are wanted.
  refreshes(n) {
    return Math.max(this.first, Math.round(n * Math.min(this.first, 1000 / 60 / this.period)));
  }

  // Is there nothing left to try, or is it still hard work without all that can be left out? Then the
  // city as a whole is too much. busy: ms the processor needs for a picture.
  spent(busy) {
    const { steps, goal } = this;
    return this.every > this.first && (this.stuck || (this.work === steps.work && (this.draw >= steps.draw - 1 || busy > goal * 0.7)));
  }

  // Another limit, such as 30 pictures a second to save the battery.
  limit(fastest) {
    this.fastest = fastest;
    this.fit();
  }

  // Other ladders, because the window has another size.
  climb(draw, work = this.steps.work, costs = null) {
    this.steps = { draw, work };
    this.costs = costs;
    this.draw = Math.min(draw, this.draw);
    this.work = Math.min(work, this.work);
    this.begin();
  }

  // What a picture costs the graphics chip on another step of the "draw" ladder, as a share of what it costs now.
  share(draw) {
    const { costs } = this;
    return costs ? costs[draw] / costs[this.draw] : 0.3 + 0.7 * 0.76 ** (draw - this.draw);
  }

  // The screen or the limit has changed.
  fit() {
    const first = this.least();
    this.every = Math.max(first, this.every + first - this.first);
    this.first = first;
    this.begin();
  }

  // Time for a picture? now: the time of this refresh of the screen. Call it at every refresh.
  due(now) {
    // The screen may be faster than it seemed.
    const step = now - this.seen, soon = step < this.period * 1.4;
    this.seen = now;
    if (soon) this.soon++;
    if (step > 3 && step < this.period * 0.8) {
      this.quick.push(step);
      if (this.quick.length >= 24) {
        this.period = this.quick.sort((a, b) => a - b)[12];
        this.quick.length = 0;
        this.fit();
      }
    } else this.quick.length = 0;
    if (this.asking && this.listen(step, soon)) return false;
    return now - this.drawn > this.goal - this.period * 0.4;
  }

  // Or it is slower: a phone that saves power refreshes it only 30 times a second, and that looks like a device that is too slow. So for a moment there is
  // no picture, and it counts how often the screen refreshes itself meanwhile. true: not finished yet.
  listen(step, soon) {
    const { asking, goal, trial } = this;
    if (soon) asking.soon++;
    else asking.least = Math.min(asking.least, step);
    if (asking.soon < 2 && ++asking.n < 5) return true;
    this.asking = null;
    if (asking.soon < 2) {
      const { draw, work } = trial && !trial.back ? trial.before : this; // to leave something out was the wrong answer
      this.period = asking.least;
      this.first = this.least();
      this.forget();
      this.set({ every: Math.max(this.first, Math.floor(goal / this.period + 0.2)), draw, work }, 'screen');
    } else this.begin();
    return false;
  }

  // Starts to watch again, after a short while in which things settle.
  begin(settle = 250) {
    this.settle = settle;
    this.n = this.late = this.sum = this.busy = 0;
    this.soon = 0; // refreshes that came as soon as they should
  }

  // Tell it about every picture. now: the refresh it was made for, busy: ms the processor needed,
  // chip: ms the graphics chip needed, if known.
  // fair: false while something is loading, then it does not count.
  note(now, busy, fair = true, chip = null) {
    const gap = now - this.drawn;
    this.drawn = now;
    this.chip = chip;
    if (this.again.at === null) this.wait(now);
    if (!(gap < 260) || !fair) return void this.begin();
    if (this.settle > 0) return void (this.settle -= gap);
    this.n++;
    this.sum += gap;
    this.busy += busy;
    if (gap > this.goal + this.period * 0.4) this.late++;
    // Taking something back may turn out wrong at once. Nobody has to watch that for long.
    const wrong = this.trial?.back && this.n >= 12 && this.late > this.n / 2;
    if (wrong || (this.sum > LOOK && this.n >= 20)) this.judge(now);
  }

  judge(now) {
    // Not one refresh came as soon as it should. Is that the device, or the screen?
    if (!this.soon && now >= this.askAt) {
      this.askAt = now + ASK;
      this.asking = { n: 0, soon: 0, least: Infinity };
      return this.begin();
    }
    const { goal, trial, n } = this;
    const mean = this.sum / n, busy = this.busy / n, late = this.late / n;
    this.mean = mean;
    this.trend = this.trend === null ? mean : this.trend * 0.7 + mean * 0.3;
    this.trial = null;
    this.begin(0);
    if (trial?.rate && late <= LATE) this.again.wait = 15000; // more pictures a second are possible after all
    if (late <= LATE) {
      this.stuck = false;
      this.bad = 0;
      if (late > EVEN) {
        // Not bad, but not even either. If it stays like this, a little less may help.
        this.good = 0;
        if (trial?.back) return this.undo(trial);
        this.odd += late;
        if (++this.uneven < 4) return;
        const share = this.odd / this.uneven, { slight } = this;
        this.uneven = this.odd = 0;
        if (!slight || this.helped(slight, Infinity, share, busy) || !this.missed(slight, now)) this.less(now, mean, share, busy);
        this.slight = this.trial;
        return;
      }
      this.uneven = this.odd = 0;
      this.good++;
      if (trial?.back) this.patience = Math.max(4, this.patience - 1); // it could take something back
      if (this.good >= this.patience || (this.every > this.first && now > this.again.at)) this.more(now, busy);
      return;
    }

    this.good = 0;
    // More pictures a second may need a few more steps down before they come evenly. But the steps have to help.
    if (trial?.rate && this.draw + this.work < this.steps.draw + this.steps.work && mean < goal * 1.5) {
      const helps = !trial.late || mean < trial.mean * 0.96 || late < trial.late * 0.75;
      if (helps || !trial.vain) return this.less(now, mean, late, busy, { ...trial, mean, late, vain: !helps });
    }
    if (trial?.back) return this.undo(trial);
    // One bad moment is nothing.
    if (!trial && ++this.bad < 2 && late < 0.6) return;
    this.bad = 0;
    if (trial?.kind && !this.helped(trial, mean, late, busy) && this.missed(trial, now)) return;
    this.less(now, mean, late, busy);
  }

  // Was it good for something to leave that out? A processor with much to do needs the rest in any case.
  helped(trial, mean, late, busy) {
    return mean < trial.mean * 0.96 || late < trial.late * 0.75 || (trial.kind === 'work' && busy < trial.busy * 0.93 && trial.busy > this.goal * 0.6);
  }

  // It was not, so it comes back. But a small step may be too little to be noticed: it gets a second chance with a
  // larger one (then the answer is true).
  missed(trial, now) {
    const { kind, before } = trial, here = { every: this.every, draw: this.draw, work: this.work };
    if (!trial.larger && this[kind] < this.steps[kind]) {
      this.set({ ...here, [kind]: Math.min(this.steps[kind], this[kind] + 2) }, 'less');
      this.trial = { ...trial, larger: true };
      return true;
    }
    this.useless[kind] = now + VAIN * 2 ** Math.min(4, this.vain[kind]++);
    this.set({ ...here, [kind]: before[kind] }, 'useless');
    return false;
  }

  // Taking something back was too much: wait longer before the next try.
  undo(trial) {
    if (trial.rate) this.again.wait = Math.min(900000, this.again.wait * 2);
    else this.patience = Math.min(240, this.patience * 2);
    this.set(trial.before, 'undo');
  }

  // Leaves something out. trial: the try for more pictures a second that this is a part of.
  less(now, mean, late, busy, trial) {
    const { goal, steps, useless, chip } = this;
    const before = { every: this.every, draw: this.draw, work: this.work };
    const slower = goal + this.period <= this.slowest + 1;
    // Far too slow, even with all steps: no use in spoiling the picture for a goal that is out of reach.
    const left = steps.draw - this.draw;
    const hopeless = chip === null ? mean > goal * 2.1 : Math.max(chip * this.share(steps.draw), busy * 0.6) > goal;
    if (slower && goal < FAIR * 0.9 && !trial && hopeless) {
      const fair = Math.max(this.every + 1, Math.floor(FAIR / this.period + 0.05));
      this.wait(now);
      return this.set({ ...before, every: Math.min(fair, Math.max(this.every + 1, Math.floor(mean / this.period))) }, 'rate');
    }
    const can = (kind) => this[kind] < steps[kind] && useless[kind] < now;
    // The chip has more to do than it says: the browser puts the page together with it, and other programs draw as well.
    const brain = chip === null ? busy > goal * 0.72 : busy > chip;
    const [first, second] = brain ? ['work', 'draw'] : ['draw', 'work'];
    const kind = can(first) ? first : can(second) && !(second === 'draw' && chip !== null && chip < goal * 0.25) ? second : null;
    if (kind) {
      let size = mean > goal * 1.5 ? 3 : mean > goal * 1.22 ? 2 : 1;
      if (kind === 'work') size = Math.min(size, 2);
      else if (chip > goal * ROOM) for (size = 1; size < left && chip * this.share(this.draw + size) > goal * ROOM; ) size++;
      this.trial = trial ?? { kind, before, mean, late, busy };
      return this.set({ ...before, [kind]: Math.min(steps[kind], this[kind] + size) }, 'less');
    }
    if (trial) return this.undo(trial);
    // Everything tried: fewer pictures, but even ones, and with that some things can come back.
    // Not for a little trouble, though: 55 pictures a second are better than 30.
    if (slower && mean > goal * 1.2) {
      if (this.trend <= goal * 1.2) return; // only just now
      this.useless = { draw: 0, work: 0 };
      this.vain = { draw: 0, work: 0 };
      this.patience = 5;
      this.wait(now);
      return this.set({ every: this.every + 1, draw: Math.floor(this.draw / 2), work: Math.floor(this.work / 2) }, 'rate');
    }
    this.stuck = true;
  }

  // When to try for more pictures a second again.
  wait(now) {
    this.again.at = now + this.again.wait;
  }

  // Tries to take something back.
  more(now, busy) {
    const { every, draw, work, steps, goal, chip } = this;
    const before = { every, draw, work };
    // More pictures a second come first, if the chip and the processor may be able to do it.
    if (every > this.first && now > this.again.at) {
      this.wait(now);
      const next = goal - this.period;
      let to = draw;
      if (chip === null) to = Math.min(steps.draw, draw + 3);
      else while (to < steps.draw && chip * this.share(to) > next * ROOM) to++;
      if (busy * (1 - 0.15 * (steps.work - work)) < next * 0.9 && !(chip * this.share(to) > next * 0.9)) {
        this.trial = { back: true, rate: true, before };
        // Fewer cars and people help the chip as well, where the least sharp picture is not quite enough.
        const tight = busy > next * 0.6 || chip * this.share(to) > next * ROOM;
        return this.set({ every: every - 1, draw: to, work: tight ? steps.work : work }, 'more');
      }
    }
    if (this.good < this.patience) return;
    this.good = 0;
    let to = null;
    // The browser may say that there is no room for a sharper picture.
    if (draw > 0 && (draw >= work || !work) && !(chip * this.share(draw - 1) > goal * ROOM)) to = { ...before, draw: draw - 1 };
    else if (work > 0 && busy < goal * 0.8) to = { ...before, work: work - 1 };
    if (!to) return;
    this.trial = { back: true, before };
    this.set(to, 'more');
  }

  // What made the pictures late is over. Begins anew with what was good before that, or better, and soon tries for more
  // pictures a second. every, draw, work: how it was before.
  retry({ every, draw, work }) {
    every = Math.max(this.first, every);
    draw = Math.min(this.steps.draw, draw);
    // What 30 pictures a second can have is too much for 60. So the two are only mixed when they have equally many.
    if (this.every < every) ({ every, draw, work } = this);
    else if (this.every === every) {
      draw = Math.min(this.draw, draw);
      work = Math.min(this.work, work);
    }
    this.forget();
    this.again.at = this.drawn;
    if (every !== this.every || draw !== this.draw || work !== this.work) this.set({ every, draw, work }, 'retry');
  }

  set({ every, draw, work }, why) {
    // Another view takes some work itself, before it is less.
    this.begin(work === this.work ? 250 : 1200);
    this.slight = null;
    if (every !== this.every) this.trend = null;
    Object.assign(this, { every, draw, work });
    this.change(this, why);
  }
}
