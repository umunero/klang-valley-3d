// A bot that walks from the exits of Maluri to the doors of AEON and Sunway Velocity over the real ground of the game.
// It shows that nobody is shut in or out: no fence, wall or step in the way, and the escalator to the footbridge works up and down.
// It is not a unit test (it needs the whole city and the map), so it is not in tests/. Date of the last run: 26 December 2026.
//
// How:  1. Open the game (npm run dev or the build) and press Start. Wait until the city is there.
//       2. Open the console and paste this whole file.
//       3. await maluriRoutes()             all routes, one line for each (also the lines are returned)
//          await maluriRoutes('Velocity')   only the routes with this word in the name
//       It takes about 5 minutes. Afterwards the game stands still (game.still): reload the page to go on playing.
//
// What it does: the bot is the real player (game.player.walk with the real solids, the same step size as in the game), but it needs
// no picture and no keys. Where the map has a path (the paving of the helpers, listed in aeon-near.js) it walks the straight lines
// from point to point. Where there is none, it searches a way with a breadth-first search over the cells of 1 m: a cell is free when
// the solids do not push a body of 0.4 m radius there, and the floor is no more than 0.5 m higher or lower than the cell before.
// "reached" means: within 0.5 m of the point. "STUCK": it did not get there in the time a walker needs plus 12 s.

async function maluriRoutes(only = '') {
  const g = game, P = g.player, S = g.world.solids, T = g.terrain, dt = 1 / 60;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const SPOTS = {
    aeonDoor: [1752.8, 3623.7], // the apron in front of the door in the notch of the south-west front of the New Wing
    aeonShop: [1800.6, 3641.6], // the shop entrance "AEON Style" in the south-east front
    escalatorFoot: [1534.6, 3533.8], // the foot of the escalator to the footbridge of Sunway Velocity (ground)
    escalatorTop: [1503.4, 3520.2], // its top, 5.8 m above the ground, where the footbridge begins
    velocityDoor: [1500.6, 3471.3], // the north end of the footbridge: the door of the mall
  };
  const { aeonDoor, aeonShop, escalatorFoot, escalatorTop, velocityDoor } = SPOTS;
  const bridge = [escalatorTop, [1502.7, 3508], [1502, 3495.8], [1501.3, 3483.5], velocityDoor];
  const ROUTES = [
    // From the MRT (KG22: exits 0 A, 1 A2, 2 B, 3 D) along the paving of the map.
    { name: 'KG22 exit A to the door of AEON', code: 'KG22', exit: 0, way: [[1720.1, 3583.5], [1741, 3613.4], [1750.2, 3617.4], aeonDoor] },
    { name: 'KG22 exit A2 to the door of AEON', code: 'KG22', exit: 1, way: [aeonDoor] },
    { name: 'KG22 exit D to the shop entrance of AEON', code: 'KG22', exit: 3, way: [[1802.7, 3715.4], [1796, 3711], [1780.1, 3683.8], [1778.9, 3675.9], [1775.3, 3668.4], [1801.8, 3652.5], [1808, 3649], [1805.7, 3650.6], aeonShop] },
    { name: 'KG22 exit B to the door of Sunway Velocity', code: 'KG22', exit: 2, way: [{ search: escalatorFoot }, ...bridge] },
    { name: 'KG22 exit A to the door of Sunway Velocity', code: 'KG22', exit: 0, way: [{ search: escalatorFoot }, ...bridge] },
    // From the LRT (AG13: exits 0 A, 1 B; the exits of the Ampang line are generic) over the open ground.
    { name: 'AG13 exit A to the door of AEON', code: 'AG13', exit: 0, way: [{ search: aeonDoor }] },
    { name: 'AG13 exit B to the door of AEON', code: 'AG13', exit: 1, way: [{ search: aeonDoor }] },
    { name: 'AG13 exit A to the door of Sunway Velocity', code: 'AG13', exit: 0, way: [{ search: escalatorFoot }, ...bridge] },
    { name: 'AG13 exit B to the door of Sunway Velocity', code: 'AG13', exit: 1, way: [{ search: escalatorFoot }, ...bridge] },
    // The other way: from the door of the mall down the escalator and back to the exit.
    { name: 'The door of Sunway Velocity back to KG22 exit B', code: 'KG22', exit: 2, start: [...velocityDoor, 5.8], way: [escalatorTop, escalatorFoot, { search: 'exit' }] },
  ].filter((r) => r.name.includes(only));

  // What is around the player must be there before the bot walks (the city is made in pieces, near the player first).
  const load = async (x, z) => {
    g.still = true;
    g.world.underground = false;
    const all = () => { g.world.update(x, z); g.tracks.update(x, z); g.stations.update(x, z); g.landmarks.update(x, z); g.fountains?.update(x, z); g.world.chores.run(20); };
    for (let i = 0; i < 45; i++) all();
    for (let i = 0; i < 80 && g.world.waiting; i++) { await wait(40); all(); }
  };
  const R = 0.4; // a little wider than the player (0.32), so that the bot does not rub along walls
  const free = (x, z, y) => { const p = S.push(x, z, R, y + 0.45, y + 1.75); return Math.hypot(p.x - x, p.z - z) < 0.03; };

  // A way over the open ground, cell by cell. Returns the cells from here to the goal, or null.
  const search = async (gx, gz) => {
    const px = P.x, pz = P.z;
    for (let k = 0; k <= 8; k++) await load(px + ((gx - px) * k) / 8, pz + ((gz - pz) * k) / 8);
    const sx = Math.round(px), sz = Math.round(pz), y0 = S.floor(sx, sz, T.at(sx, sz) + 0.3, 1);
    const x0 = Math.floor(Math.min(sx, gx)) - 80, z0 = Math.floor(Math.min(sz, gz)) - 80;
    const W = Math.ceil(Math.abs(gx - sx)) + 162, H = Math.ceil(Math.abs(gz - sz)) + 162, id = (x, z) => (z - z0) * W + (x - x0);
    const prev = new Int32Array(W * H).fill(-2), cy = new Float32Array(W * H), queue = [[sx, sz]];
    prev[id(sx, sz)] = -1;
    cy[id(sx, sz)] = y0;
    const ok = (nx, nz, y) => {
      if (nx < x0 || nz < z0 || nx >= x0 + W || nz >= z0 + H || !free(nx, nz, y)) return null;
      const f = S.floor(nx, nz, y, 0.55);
      return f === -Infinity || Math.abs(f - y) > 0.5 || f < T.at(nx, nz) - 0.8 ? null : f;
    };
    let head = 0, goal = -1, best = Infinity;
    while (head < queue.length) {
      const [x, z] = queue[head++], here = id(x, z), y = cy[here], d = Math.hypot(x - gx, z - gz);
      best = Math.min(best, d);
      if (d < 1.6) { goal = here; break; }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (nx < x0 || nz < z0 || nx >= x0 + W || nz >= z0 + H || prev[id(nx, nz)] !== -2) continue;
        const f = ok(nx, nz, y);
        if (f === null) continue;
        if (dx && dz && (ok(x + dx, z, y) === null || ok(x, z + dz, y) === null)) continue; // no cutting of corners
        if (![0.25, 0.5, 0.75].every((q) => free(x + dx * q, z + dz * q, y))) continue; // nothing thin between two cells (a fence)
        prev[id(nx, nz)] = here;
        cy[id(nx, nz)] = f;
        queue.push([nx, nz]);
      }
    }
    P.place(px, y0, pz, P.turn);
    if (goal < 0) { search.note = `no way: ${queue.length} cells reached, the nearest ${best.toFixed(1)} m from the goal`; return null; }
    const path = [];
    for (let n = goal; n >= 0; n = prev[n]) path.push([x0 + (n % W), z0 + Math.floor(n / W)]);
    return path.reverse();
  };

  // Walk to a point in a straight line, as the player does: small steps, the solids push, the floor lifts and lowers.
  let seconds = 0;
  const go = (tx, tz) => {
    const limit = Math.hypot(tx - P.x, tz - P.z) + 12;
    let t = 0;
    while (Math.hypot(tx - P.x, tz - P.z) >= 0.5) {
      if (t > limit) return false;
      P.walk(dt, { x: 0, y: 1 }, Math.atan2(P.x - tx, P.z - tz), { run: false, jump: false, solids: S, limit: g.limit });
      t += dt;
    }
    seconds += t;
    return true;
  };

  if (g.travel.room) { g.still = false; g.free = false; await g.travel.goUp(g.travel.room, 0); await wait(700); g.view = null; }
  const lines = [];
  for (const route of ROUTES) {
    const station = g.stations.list.find((q) => JSON.stringify(q.codes ?? q.st?.codes ?? '').includes(`"${route.code}"`));
    const exit = station?.exits?.[route.exit];
    if (!exit) { lines.push(`${route.name}: no exit ${route.exit} at ${route.code}`); continue; }
    const [sx, sz] = route.start ?? [exit.sx, exit.sz];
    await load(sx, sz);
    P.place(sx, route.start ? S.floor(sx, sz, T.at(sx, sz) + route.start[2] + 0.3, 1) : T.at(sx, sz), sz, exit.out);
    seconds = 0;
    let result = 'reached', cells = 0;
    for (const [i, step] of route.way.entries()) {
      let to = step;
      if (step.search) {
        to = step.search === 'exit' ? [exit.sx, exit.sz] : step.search;
        const path = await search(to[0], to[1]);
        if (!path) { result = `NO WAY at part ${i + 1}: ${search.note}`; break; }
        cells += path.length;
        let stuck = false;
        for (const [k, cell] of path.entries()) {
          if (k % 10 === 0) await load(cell[0], cell[1]);
          if (!go(cell[0], cell[1])) { result = `STUCK at part ${i + 1} near ${cell[0]}, ${cell[1]}`; stuck = true; break; }
        }
        if (stuck) break;
        if (!go(to[0], to[1])) { result = `STUCK at part ${i + 1} on the last metres to ${to[0]}, ${to[1]}`; break; } // the search ends within 1.6 m
      } else {
        await load((P.x + to[0]) / 2, (P.z + to[1]) / 2);
        await load(to[0], to[1]);
        if (!go(to[0], to[1])) { result = `STUCK at part ${i + 1} on the way to ${to[0]}, ${to[1]}`; break; }
      }
    }
    const last = route.way.at(-1), end = last.search ? (last.search === 'exit' ? [exit.sx, exit.sz] : last.search) : last;
    lines.push(`${result === 'reached' ? 'ok  ' : 'FAIL'} ${route.name}: ${result}, ${seconds.toFixed(0)} s${cells ? `, ${cells} cells searched` : ''}, `
      + `end ${P.x.toFixed(1)}, ${P.z.toFixed(1)}, ${(P.y - T.at(P.x, P.z)).toFixed(2)} m above the ground, ${Math.hypot(P.x - end[0], P.z - end[1]).toFixed(1)} m from the goal`);
    console.log(lines.at(-1));
  }
  return lines;
}
