// Trips that a traveller saves, and which notices they have already seen. All of it stays on their device, see save() in src/core/settings.js.
// A station is kept by its code, such as KJ37: the numbers of the stations can change with a new map.

export const MOST = 8; // trips that can be saved

const fine = (p) => !!p && typeof p.name === 'string' && (typeof p.code === 'string' || (Number.isFinite(p.x) && Number.isFinite(p.z)));

// The saved trips as they were read, without what is broken.
export const tidy = (list) => (Array.isArray(list) ? list.filter((t) => fine(t?.from) && fine(t?.to)).slice(0, MOST) : []);

const place = (value, groups) => {
  if (value.kind !== 'station') return { name: value.name, x: Math.round(value.x), z: Math.round(value.z) };
  return { name: value.name, code: groups.of.get(value.ids[0]).codes[0][1] };
};

// from, to: values of the finder's fields. lines: the lines of the way that was chosen, such as ['KJ', 'KG'].
export const packed = (from, to, lines, finder) => ({ from: place(from, finder.groups), to: place(to, finder.groups), lines });

// The values for the fields again, or null when a station does not exist any more.
export function opened(trip, finder) {
  const [from, to] = [trip.from, trip.to].map((p) => {
    if (p.code === undefined) return { kind: 'point', name: p.name, x: p.x, z: p.z };
    const group = finder.byCode(p.code);
    return group ? finder.value(group) : null;
  });
  return from && to ? { from, to } : null;
}

const spot = (p) => p.code ?? `${p.x} ${p.z}`;
export const sameTrip = (a, b) => spot(a.from) === spot(b.from) && spot(a.to) === spot(b.to);

// A notice is told once when it is announced and once more when it begins. A changed one counts as new.
export const keyOf = (n) => JSON.stringify([n.kind, n.what, n.line, n.stations, n.text, n.from, n.to, n.soon]);
