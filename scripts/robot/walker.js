// Runs in the page: follows the guide with the game's own keys, and writes down what a player would see.
(() => {
  const g = game, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const W = (window.W = { on: false, extra: 0, every: 7, hold: null, holds: 0, parts: [], darks: [], menus: [], said: [], hints: [], bad: [], gaps: [], metres: 0, since: 99, ended: null, walkFrom: null, rides: [], cam: [], thumb: false });
  let x0 = g.player.x, z0 = g.player.z, dark = false, title = '', lastPart = '', prev = 0;
  const where = () => {
    const { travel, player } = g;
    if (travel.ride) return `ride ${travel.ride.line.id}`;
    return travel.foot?.part?.id ?? (travel.station ? `station ${travel.station.name}` : 'street');
  };
  W.where = where;
  const press = (k) => { if (g.busy) return; if (!W.thumb) return g.input.pressed.add(k); if (W.tap) return; const i = g.hints.findIndex((h) => h.key === k), text = g.hints[i]?.text; if (i < 0) return; const b = i ? [...document.querySelectorAll('.kv-pad-extra button')].find((b) => b.textContent.includes(text)) : document.querySelector('.kv-use'); if (!b || !b.textContent.includes(text)) return; const r = b.getBoundingClientRect(); W.tap = [r.x + r.width / 2, r.y + r.height / 2, text]; };
  const go = (yes) => { if (!W.thumb) yes ? g.input.held.add('up') : g.input.held.delete('up'); W.going = yes; };
  function step(dt) {
    const { travel, player, follow, guide } = g, part = where();
    const d = Math.hypot(player.x - x0, player.z - z0);
    if (d < 3 && !travel.ride) { W.metres += d; W.since += d; }
    x0 = player.x; z0 = player.z;
    if (part !== lastPart) { W.parts.push(part); lastPart = part; W.fresh = true; W.since = Math.max(W.since, W.every - 1.2); }
    const now = g.dark.classList.contains('on');
    if (now && !dark) W.darks.push(part);
    dark = now;
    const menu = document.querySelector('.kv-choose, .kv-menu')?.textContent ?? '';
    if (g.busy && g.busy !== W.wasBusy) W.menus.push(part);
    W.wasBusy = g.busy;
    if (guide.text && W.said.at(-1) !== guide.text) W.said.push(guide.text);
    for (const h of g.hints) if (!W.hints.includes(h.text)) W.hints.push(h.text);
    const { world, sky, camera } = g;
    if (!travel.ride && !world.showDeep && !world.surface.visible) W.bad.push(`nothing drawn in ${part}`);
    if (!Number.isFinite(player.y) || (travel.foot?.part && Math.abs(player.y - W.lastY) > 1.2 && !now)) W.bad.push(`jump from ${W.lastY?.toFixed(1)} to ${player.y.toFixed(1)} in ${part}`);
    W.lastY = player.y;
    if (g.busy) return go(false);
    if (travel.ride) {
      go(false);
      const t = travel.ride.now, leg = guide.leg, end = leg?.stations?.at(-1), use = g.hints.find((h) => h.key === 'use')?.text ?? '';
      if (W.rides.at(-1)?.k !== travel.ride.k) { W.rides.push({ k: travel.ride.k, line: travel.ride.line.name, to: travel.ride.line.ends[t.d] }); if (W.rides.length === W.last) { W.ended = 'on the last train'; W.on = false; return; } }
      if (guide.text.startsWith('Wrong train')) { W.ended = 'on a wrong train'; W.on = false; return; }
      if (t.stop && end === t.stop.station.id) { if (use.startsWith('Get off')) press('use'); }
      else if (!W.patient && g.hints.some((h) => h.text.startsWith('Skip to'))) press('skip');
      return;
    }
    if (!guide.route) return go(false);
    const { target, leg } = guide, change = g.hints.find((h) => h.key === 'use' && h.text.startsWith('Change to'));
    if (W.changes && (W.changes === true || W.changes === part) && change && leg?.kind === 'change' && leg.to.station !== travel.station?.id) { go(false); return press('use'); }
    if (!target) return go(false);
    if (leg?.kind === 'wait' && travel.at?.on && guide.away(target) < 0.6) {
      go(false);
      const use = g.hints.find((h) => h.key === 'use')?.text ?? '';
      if (use.startsWith('Get on, to') && guide.text.startsWith('Take')) press('use');
      else if (!use && g.hints.some((h) => h.text === 'Skip the wait')) press('skip');
      return;
    }
    // Around a bench or a post, like anybody.
    const far = guide.away(target), spot = target.x.toFixed(1) + target.z.toFixed(1);
    if (spot !== W.spot || far < W.best - 0.02) { W.spot = spot; W.best = far; W.still = 0; } else W.still = (W.still ?? 0) + 1;
    if (W.still === 75) {
      const [fx, fz] = [(target.x - player.x) / far, (target.z - player.z) / far], { solids } = g.world, y = player.y + 0.4, free = (a, b, c, e) => solids.clear(a, y, b, c, y, e) === 1;
      const to = [1, -1].map((k) => [player.x - fz * k * 0.9, player.z + fx * k * 0.9]).find(([a, b]) => free(player.x, player.z, a, b) && free(a, b, a + fx * 1.2, b + fz * 1.2));
      W.aside = to && { x: to[0], z: to[1], left: 90 };
    }
    if (W.aside && (--W.aside.left < 0 || Math.hypot(W.aside.x - player.x, W.aside.z - player.z) < 0.15)) { W.aside = null; W.still = 0; W.best = far; }
    const to = W.aside ?? target;
    const yaw = Math.atan2(player.x - to.x, player.z - to.z), turn = wrap(yaw - follow.yaw);
    follow.yaw += Math.sign(turn) * Math.min(Math.abs(turn), 3.2 * dt);
    if (Math.abs(follow.pitch + 0.1) > 0.01) follow.pitch += (-0.1 - follow.pitch) * Math.min(1, dt * 2);
    go(Math.abs(turn) < (W.thumb && far < 1.6 ? 0.35 : 0.8));
  }
  W.step = step;
  const tick = (t) => {
    requestAnimationFrame(tick);
    const gap = t - prev;
    prev = t;
    if (W.free) return;
    if (!W.on) return go(false);
    if (gap < 1000 && !W.hold && !W.extra) W.gaps.push([+gap.toFixed(1), where()]);
    if (W.hold) { W.lastY = g.player.y; return go(false); }
    for (let i = 0; i <= W.extra; i++) {
      step(1 / 60);
      if (!W.on) return;
      const part = g.travel.foot?.part;
      if ((part || W.all) && W.since >= W.every && !g.busy) {
        W.since = 0;
        W.hold = `${String(++W.holds).padStart(2, '0')} ${(part?.id ?? where()).replace(/[^\w ]/g, '')}`;
        return;
      }
      if (i < W.extra) g.update(1 / 60);
    }
  };
  requestAnimationFrame(tick);
  // Puts the player on a platform and begins the trip.
  W.begin = (from, d, to, at = 20) => {
    const { list } = g.stations, s = list.find((s) => Object.values(s.st.codes).includes(from)), goal = list.find((s) => Object.values(s.st.codes).includes(to));
    const k = Object.keys(s.st.codes).find((c) => s.st.codes[c] === from), q = s.lines.find((l) => l.id === k).stops[d].find((o) => o.station.id === s.id);
    g.stations.need(s);
    const p = g.stations.standAt(q, at);
    g.world.underground = s.kind === 'under';
    g.travel.foot.clear(); g.travel.at = g.travel.from = null; g.guide.stop(); // as any jump in the game does it
    g.travel.room = s.kind === 'under' ? s : null;
    g.travel.inside = s.kind === 'under' ? 1 : 0;
    g.player.place(p.x, p.y, p.z, 0);
    const routes = [...g.planner.routes({ station: s.id }, { station: goal.id }), ...(W.via ? g.planner.routes({ station: s.id }, { station: goal.id }, { typical: true, trains: true }) : [])], route = (W.via && routes.find((r) => r.legs.some((l) => l.kind === 'change' && (l.from.name + l.to.name).includes(W.via)))) || routes[0];
    g.guide.start(route);
    x0 = p.x; z0 = p.z; W.lastY = p.y;
    W.on = true;
    return { from: s.name, to: goal.name, legs: route.legs.map((l) => l.kind), seconds: Math.round(route.total) };
  };
})();
