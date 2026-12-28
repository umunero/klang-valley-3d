// With which level the next visit starts. The tests of the first visit (speed.js) are only a first guess, and they can be far off: an iPhone got
// the lowest number there is for its graphics chip, and yet it had time to spare. So from then on it counts how the city really ran here.
// This file knows nothing about the page, so it can be tested with made-up devices: tests/visits.js.
//
// What looks nicer was compared in pictures, see docs/devices.md: "medium" with its shadows, trees and smooth edges looks better than "low" even with
// much fewer dots. So a level is not given up because its picture is a little blurry. But 60 pictures a second look better than 30.

import { costOf, drawSteps } from './looks.js';
import { ROOM } from './pace.js';
import { LEVELS, ORDER, better, lower } from './settings.js';

const SLOW = 6, POOR = 24, SURE = 24; // notes, one every five seconds: half a minute, one minute (they count twice), two minutes
const KEEP = 12; // after so many notes it is written down how it went, also if nothing has changed
const SMOOTH = 21; // ms from one picture to the next: about 50 pictures a second or more
const BLURRY = 2.5; // when the simpler level had a picture so many times sharper, it was the nicer one
const TRY = 9; // days until a level that did not work out gets its next chance

// One other moment does not undo minutes. A level is given up when more than a third of the time was poor, and a better one is tried when more than two
// thirds were easy.
const count = (n, yes, up, down) => (yes ? n + up : Math.max(0, n - down));
const round = (v) => Math.round(v * 10) / 10;

// How sharp the picture of a level can be if it costs the graphics chip no more than this: dots for one dot of the page, 0 if even the least sharp
// one costs more. cost: see costOf() in looks.js. w, h: size on the page. dpr: dots of the screen for one of the page.
export function sharpness(level, cost, { w, h, dpr }) {
  return drawSteps(LEVELS[level], w, h, dpr).find((s) => costOf(s, LEVELS[level], w, h) <= cost)?.scale ?? 0;
}

// Where a level starts that is new on this device. first: what the tests say, see firstStep() in looks.js. before: how the simpler level went here, and
// that says more: what cost the chip no more then is right now, too. 60 less sharp pictures a second look better than 30 sharp ones.
export function startOf(steps, quality, w, h, first, before) {
  const every = Math.max(1, Math.round((before?.goal * 60) / 1000)); // as there: refreshes of a screen with 60 of them a second
  if (!before?.cost || before.work || !(every <= first.every)) return first;
  const at = steps.findIndex((s) => costOf(s, quality, w, h) <= before.cost), draw = at < 0 ? steps.length - 1 : at;
  return every === first.every && first.draw <= draw ? first : { draw, every };
}

// Is the next better level worth a try? A try costs a start that takes a little longer, and if it does not work out, a picture that is worse for a while.
function worth(more, { pane, cost, top, chip, goal, hand, memory }) {
  if (more !== 'low' && memory <= 4) return false; // the page could close
  if (chip !== null && top && chip < goal * 0.4) return true; // the chip has time to spare
  if (more === 'high' && (chip !== null || !top || hand)) return false; // it is only a little nicer than "medium"
  if (sharpness(more, cost, pane) >= Math.min(1, pane.dpr)) return true; // as sharp as the page, and no more work for the chip than now
  // Safari and Firefox do not tell how long the chip needs. Nothing had to be left out, so how much more it can do only the try will show.
  return chip === null && top && more !== 'high';
}

// Does the simpler level look better? before: how it went on this device, if it was ever used. slow: see note().
function nicer(less, before, slow, { like, every, first, goal, scale, cost, chip, busy, pane }) {
  if (before?.cost && sharpness(less, (before.cost * goal) / before.goal, pane) >= scale * BLURRY) return true;
  const best = (goal * first) / every; // ms for a picture. Phones that save power have only 30 a second, and no level can help that.
  if (before?.slow) return slow * best > SMOOTH && before.slow < slow * 0.85;
  if (every <= first || goal <= SMOOTH) return false;
  // It was never used. Could it have 60 pictures a second here? The formula for the costs may be wrong by a quarter.
  const room = 1.25 * (chip === null ? (cost * first) / every : (cost * best * ROOM) / chip);
  return sharpness(less, room, pane) > 0 && (busy * LEVELS[less].toil) / LEVELS[like].toil < best * 0.87;
}

export class NextVisit {
  constructor() {
    this.trouble = this.poor = this.ease = 0;
    this.n = this.sum = 0; // notes, and how slow it was
    this.told = false; // the level of the next visit is decided
  }

  // Call it every five seconds while somebody plays and nothing is loading. found: what is known about this device, see settings.js.
  // seen: auto: nobody chose a level by hand. level: what the city was built for. like: what it resembles now, see simpler() in city.js.
  // changed: it looks different since the last note. late: the pictures are far too slow. mean: ms from one picture to the next, once that is known.
  // every, first: refreshes of the screen for a picture, now and at best. goal: ms for a picture. work: steps that the processor leaves out. busy: ms that
  // it needs. chip: ms that the graphics chip needs, null where the browser does not tell.
  // scale: how sharp the picture is, top: no sharper one is wanted, cost: what it costs, see looks.js. pane: { w, h, dpr }, see sharpness().
  // hand, memory: what kind of device it is.
  // The answer: null, or changes: what to remember, and at: the level to go down to at once.
  note(seen, found, now = Date.now()) {
    if (!found) return null;
    const { level, every, first, goal, work, scale, mean } = seen, whole = seen.like === level;
    let kept = null;
    // How slow this visit is: 1 with as many pictures as there can be, 2 with half of them.
    if (whole && mean > 0) {
      this.n++;
      this.sum += (mean * every) / (goal * first);
    }
    const slow = this.n ? this.sum / this.n : 1;
    // Once the city was made simpler, it says nothing more about the level that it was built for.
    if (whole && (seen.changed || this.n % KEEP === 0)) kept = { at: { ...found.at, [level]: { every, first, goal: round(goal), work, scale, cost: round(seen.cost), slow: round(slow) } } };
    const answer = seen.auto ? this.think(seen, found, slow, now) : this.chosen(seen, found);
    return answer ? { at: answer.at, changes: { ...kept, ...answer.changes } } : kept && { changes: kept };
  }

  think(seen, found, slow, now) {
    const { level, like, every, first, goal, work, busy } = seen, less = ORDER[ORDER.indexOf(like) - 1], more = better(found, like);
    this.trouble = seen.late ? this.trouble + 1 : 0;
    if (this.trouble === SLOW && less) {
      this.trouble = 0;
      return { at: less, changes: lower(found, less, now) };
    }
    if (this.told || like !== level) return null;

    this.poor = count(this.poor, !!less && nicer(less, found.at?.[less], slow, seen), 2, 1);
    if (this.poor >= POOR) return this.tell(lower(found, less, now, TRY));

    // Room for more? 30 pictures a second say nothing about 60, and whoever saves the battery has no more than 30.
    const easy = more && every === first && !work && goal <= SMOOTH && busy < goal * 0.4 && worth(more, seen);
    this.ease = count(this.ease, easy, 1, 2);
    return this.ease >= SURE ? this.tell({ level: more }) : null;
  }

  // Somebody chose this level by hand, and it stays. But if it runs well, "Automatic" may use it as well from now on. Not if it made the page close
  // twice, see tooMuch() in device.js.
  chosen({ level, every, first, goal, work, scale, pane }, found) {
    const at = ORDER.indexOf(level), above = at > ORDER.indexOf(found.most);
    if (this.told || at <= ORDER.indexOf(found.level) || (found.most && above && !found.since)) return null;
    this.ease = count(this.ease, every === first && !work && goal <= SMOOTH && scale >= Math.min(1, pane.dpr), 1, 2);
    return this.ease >= SURE ? this.tell(above ? { level, most: undefined, since: undefined } : { level }) : null;
  }

  tell(changes) {
    this.told = true;
    return { changes };
  }
}
