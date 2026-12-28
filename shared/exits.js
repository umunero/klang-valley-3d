// Exits that the data script put in a bad place, and the better one, for raised stations as { u, side, out, dir } as in station.js.
//
// The script looks for a free place, but it leaves out roads that run covered below a station and rivers that the map has only as
// a line, and columns came later. So these stairs ended on a road, in a river or behind a column. Those of Damai (KJ8) closed the
// footbridge over the river. The new places were found by the same rules with these four added, as close to the old ones as
// possible. They are not measured: where we know the real way to the street, it stands in `exits` of stations.js, and that counts
// more. When the map is built anew this list has to be made again.
//
// For a station below ground it is { x, z, a } as in stations.js. Exit B of Chan Sow Lin (PY24) stood right below the stairs of a footbridge:
// nobody could go down there without cutting the stairs in two. Now it stands 7 m further north, between the footpath and the service road.
const BETTER = {
  AG1: { B: { u: 0, side: -1, out: 7, dir: -1 } },
  AG2: { B: { u: -17.5, side: -1, out: 16, dir: 1 } },
  AG6: { B: { u: 0, side: 1, out: 12, dir: -1 } },
  KG09: { B: { u: 63.9, side: -1, out: 4, dir: -1 } },
  KG29: { B: { u: 0, side: -1, out: 1.5, dir: -1 } },
  KG31: { A: { u: 0, side: 1, out: 6, dir: 1 } },
  KG33: { B: { u: 0, side: -1, out: 1.5, dir: 1 } },
  KJ3: { B: { u: 0, side: -1, out: 13, dir: -1 } },
  KJ8: { A: { u: -17.5, side: 1, out: 1.5, dir: 1 } },
  KJ25: { B: { u: -17.5, side: -1, out: 4, dir: -1 } },
  KJ27: { A: { u: -17.5, side: -1, out: 16, dir: 0 } },
  MR3: { C: { u: 17.5, side: 1, out: 20, dir: 1 } },
  MR4: { C: { u: 0, side: 1, out: 4, dir: -1 } },
  MR7: { B: { u: 0, side: -1, out: 6.5, dir: 1 }, C: { u: 0, side: 1, out: 1.5, dir: 0 } },
  MR8: { C: { u: -17.5, side: 1, out: 7.5, dir: -1 } },
  MR11: { C: { u: 17.5, side: 1, out: 15, dir: -1 } },
  PY06: { A: { u: 0, side: 1, out: 8.5, dir: 0 } },
  PY14: { A: { u: -19.2, side: 1, out: 10.5, dir: 0 }, B: { u: -19.2, side: -1, out: 4.5, dir: -1 } },
  PY24: { B: { x: 508.4, z: 3216.2, a: 1.8 } },
  SP21: { A: { u: 0, side: 1, out: 13, dir: 0 } },
  SA2: { A: { u: -17.5, side: 1, out: 1.5, dir: 1 } },
  SA7: { C: { u: 0, side: -1, out: 1.5, dir: 1 } },
  SA18: { A: { u: 0, side: 1, out: 18, dir: -1 } },
};

// Exits that the map calls by the name of the shop beside them. The boards have room for a letter only.
const LETTER = { KG22: { AEON: 'A' } };

export const betterExits = ({ codes, exits }) => Object.values(codes).reduce((list, code) => {
  const place = BETTER[code], letter = LETTER[code];
  return place || letter ? list.map((e) => ({ ...e, ...place?.[e.name], name: letter?.[e.name] ?? e.name })) : list;
}, exits);
