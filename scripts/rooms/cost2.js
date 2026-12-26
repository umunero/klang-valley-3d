const VIEWS = {"play1": {"level": 1, "to": "east", "at": [33, 1.6, -4.2]}, "mid0": {"level": 0, "to": "west", "at": [-8, 1.6, -4.2], "turn": -22, "tilt": 20, "fov": 78}, "esc1": {"level": 1, "to": "west", "at": [-29, 1.6, -6.2], "turn": -6, "tilt": 6, "fov": 72}, "steel": {"level": 1, "to": "west", "at": [-17.5, 1.55, -3.9], "turn": 14, "fov": 60}, "red0": {"level": 0, "to": "east", "at": [9.5, 1.6, -5.2], "turn": 12, "tilt": 4, "fov": 56}, "floor0": {"level": 0, "to": "west", "at": [-24, 1.6, -4.5], "turn": 0, "tilt": -14, "fov": 60}};
// Time of one picture with the mirrors and with the usual surfaces, in turns. The chip has to finish each picture.
const g = game, s = window.S, gl = g.renderer.getContext(), px = new Uint8Array(4), own = s.inner.own, mine = own.map((m) => m.material), usual = own.map((m, i) => (i ? g.stations.leafGlass : g.stations.room));
const out = {}, one = () => { g.gone = 0.001; const t = performance.now(); g.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
for (const [name, v] of Object.entries(VIEWS)) {
  await look(v);
  const a = [], b = [];
  for (let round = 0; round < 8; round++) {
    for (const [list, mats] of round % 2 ? [[a, mine], [b, usual]] : [[b, usual], [a, mine]]) {
      own.forEach((m, i) => (m.material = mats[i]));
      one();
      for (let i = 0; i < 5; i++) list.push(one());
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  own.forEach((m, i) => (m.material = mine[i]));
  out[name] = [mid(b), mid(a), Math.min(...b), Math.min(...a)].map((x) => +x.toFixed(2));
}
return 'COST ' + JSON.stringify(out);
