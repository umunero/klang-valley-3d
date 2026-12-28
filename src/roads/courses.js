// Where the roads for the tab "Traffic" run: reads public/roads.txt, which scripts/build-roads.mjs has written.

export const UNIT = 2; // metres in one step of the file

// Each road stands in a line: its name in lists.js, then its courses, one for every way the traffic goes. Gives a Map: id -> [{ x, z }],
// the points of each course in metres of the world.
export function readRoads(text) {
  const out = new Map();
  for (const line of text.split('\n')) {
    if (!line || line[0] === '#') continue;
    const [id, ...courses] = line.split('|');
    out.set(id, courses.map((words) => {
      const steps = words.split(' '), x = new Float32Array(steps.length / 2), z = new Float32Array(steps.length / 2);
      for (let i = 0, a = 0, b = 0; i < x.length; i++) {
        x[i] = (a += Number(steps[i * 2])) * UNIT;
        z[i] = (b += Number(steps[i * 2 + 1])) * UNIT;
      }
      return { x, z };
    }));
  }
  return out;
}

let asked = null;

// Loaded when somebody opens the tab for the first time. If that fails, the next try asks again.
export function loadRoads() {
  asked ??= fetch(new URL('roads.txt', document.baseURI))
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`HTTP ${res.status}`))))
    .then(readRoads)
    .catch((e) => {
      asked = null;
      throw e;
    });
  return asked;
}
