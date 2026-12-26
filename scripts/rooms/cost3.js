// Which part of the mirror costs how much: variants of my program, each with one part left out, in turns with the whole one.
const VIEWS = {"play1": {"level": 1, "to": "east", "at": [33, 1.6, -4.2]}, "steel": {"level": 1, "to": "west", "at": [-17.5, 1.55, -3.9], "turn": 14, "fov": 60}, "floor0": {"level": 0, "to": "west", "at": [-24, 1.6, -4.5], "turn": 0, "tilt": -14, "fov": 60}, "red0": {"level": 0, "to": "east", "at": [9.5, 1.6, -5.2], "turn": 12, "tilt": 4, "fov": 56}};
const EDITS = __EDITS__;
const g = game, s = window.S, gl = g.renderer.getContext(), px = new Uint8Array(4), own = s.inner.own, mine = own.map((m) => m.material), usual = own.map((m, i) => (i ? g.stations.leafGlass : g.stations.room));
const missed = [], sets = { whole: mine, usual };
let k = 0;
for (const [name, list] of Object.entries(EDITS)) {
  const make = (base) => {
    const m = base.clone(), id = `variant${k++}`;
    m.onBeforeCompile = function (p, r) {
      base.onBeforeCompile(p, r);
      for (const [from, to] of list) { const next = p.fragmentShader.replace(new RegExp(from, 's'), to); if (next === p.fragmentShader) missed.push(`${name}: ${from.slice(0, 50)}`); p.fragmentShader = next; }
    };
    m.customProgramCacheKey = () => id;
    return m;
  };
  sets[name] = mine.map(make);
}
const out = {}, one = () => { g.gone = 0.001; const t = performance.now(); g.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1], names = Object.keys(sets);
for (const [view, v] of Object.entries(VIEWS)) {
  await look(v);
  const times = Object.fromEntries(names.map((n) => [n, []]));
  for (let round = 0; round < 9; round++) {
    for (let i = 0; i < names.length; i++) {
      const n = names[(i * (round % 2 ? 1 : names.length - 1) + round) % names.length];
      own.forEach((m, j) => (m.material = sets[n][j]));
      one();
      for (let q = 0; q < 5; q++) times[n].push(one());
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  own.forEach((m, i) => (m.material = mine[i]));
  out[view] = Object.fromEntries(names.map((n) => [n, [+mid(times[n]).toFixed(2), +Math.min(...times[n]).toFixed(2)]]));
}
return 'COST ' + JSON.stringify({ out, missed: [...new Set(missed)] });
