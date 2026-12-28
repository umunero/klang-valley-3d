// A working day on the roads, simulated: how many times as long as on an empty road a way takes, for every minute of the day.
// It is not live. What is real in it and what is a guess stands in docs/roads.md.

import { OLD } from './lists.js';

export const START = 5 * 60, END = 24 * 60; // minutes since midnight: the day that is shown. In the night the roads are free
// From these numbers on the traffic is slow, jammed, badly jammed. With 1.8 an average road of the city has some 140 minutes of jam on a day,
// less than every road of our lists, as it should be.
export const STEPS = [1.3, 1.8, 2.3];

// The shape of the day: how much longer than at the quietest time the buses of Rapid KL need for the same way, by their timetable for
// working days. The average of 128 ways, one number for every hour from 5 to 23.
const BUSES = [0.08, 0.21, 0.40, 0.39, 0.33, 0.29, 0.30, 0.31, 0.30, 0.29, 0.30, 0.37, 0.46, 0.48, 0.38, 0.26, 0.19, 0.15, 0.10];
// The height of the day: so much longer than on empty roads a drive in Kuala Lumpur took in 2025, in the morning and in the evening rush (TomTom).
export const MORNING = 0.684, EVENING = 1.021;
export const RUSH = { morning: [7 * 60, 9 * 60], evening: [17 * 60, 19 * 60] };

// The timetable, with straight lines from the middle of one hour to the next
function buses(minute) {
  const at = minute / 60 - 5.5, i = Math.floor(at);
  if (at < 0) return BUSES[0] * Math.max(0, 1 + at * 2);
  if (i >= BUSES.length - 1) return BUSES[BUSES.length - 1] * Math.max(0, 1 - (at - i) * 2);
  return BUSES[i] + (BUSES[i + 1] - BUSES[i]) * (at - i);
}
const average = (f, [from, to]) => {
  let sum = 0;
  for (let m = from; m < to; m++) sum += f(m + 0.5);
  return sum / (to - from);
};

// The buses plan the evening only a little longer than the morning, but in TomTom's numbers the evening is much worse. So the shape is bent
// until both rush hours are as high as there.
const early = average(buses, RUSH.morning), late = average(buses, RUSH.evening);
const BEND = Math.log(EVENING / MORNING) / Math.log(late / early);

// How much longer a way takes than on an empty road, on an ordinary road: 0.5 is half as long again.
export const extra = (minute) => EVENING * (buses(minute) / late) ** BEND;

// All minutes of a day, the slowest first
const SLOWEST = Float32Array.from({ length: 1440 }, (_, m) => extra(m + 0.5)).sort().reverse();

// Minutes of jam on a day. Four roads were measured, 224 minutes and more. For the others it is a guess: a little less than these, and the
// more lists name them, the longer.
const GUESS = [160, 180, 200, 215]; // named only long ago, on one list, on two, on three or more
export const jamMinutes = (road) => road.minutes ?? GUESS[Math.min(3, road.jams.filter((id) => !OLD.includes(id)).length)];

// How much heavier the traffic on a road is than on an ordinary one, so that it is jammed for so many minutes a day.
export const weightOf = (road) => (STEPS[1] - 1) / SLOWEST[jamMinutes(road)];

// A jam begins at some places and grows from there. Gives 1 at such a place, and less the further away one is, down to REST.
// long: metres of the road, one way
const REST = 0.35, NEAREST = 1200, FARTHEST = 4500; // metres
export function placeOf(road, long, x, z) {
  if (!road.from) return 1;
  let near = Infinity;
  for (const [ax, az, bx = ax, bz = az] of road.from) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    near = Math.min(near, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  const reach = Math.max(NEAREST, Math.min(FARTHEST, long * 0.35));
  return Math.max(REST, 1 - ((1 - REST) * near) / reach);
}

// 1: as fast as on an empty road, 2: a way takes twice as long. weight: see weightOf(). place: see placeOf()
// more: extra() of this minute, for those who ask for thousands of pieces of road at once
export const slowness = (minute, weight, place = 1, more = extra(minute)) => 1 + more * weight * place;

// 0 free, 1 slow, 2 jam, 3 bad jam
export const stepOf = (slow) => (slow < STEPS[0] ? 0 : slow < STEPS[1] ? 1 : slow < STEPS[2] ? 2 : 3);
