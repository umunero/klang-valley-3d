// What drive.mjs can do in the page. Everything without the guide.
window.H = {
  // Puts the player on the platform of a station. code: 'KJ13', d: direction 0 or 1, at: metres along the platform
  at(code, d = 0, at = 20) {
    const g = game, s = g.stations.list.find((s) => Object.values(s.st.codes).includes(code)), k = Object.keys(s.st.codes).find((c) => s.st.codes[c] === code);
    const q = s.lines.find((l) => l.id === k).stops[d].find((o) => o.station.id === s.id);
    g.stations.need(s);
    const p = g.stations.standAt(q, at);
    g.world.underground = s.kind === 'under';
    g.travel.room = s.kind === 'under' ? s : null;
    g.travel.inside = s.kind === 'under' ? 1 : 0;
    g.player.place(p.x, p.y, p.z, 0);
    return s.name;
  },
  async look(turn, pitch) {
    const f = game.follow, goal = f.yaw - turn * Math.PI / 180;
    for (let i = 0; i < 24; i++) { f.yaw += (goal - f.yaw) * 0.3; if (pitch !== undefined) f.pitch += (pitch - f.pitch) * 0.3; await new Promise(requestAnimationFrame); }
    f.yaw = goal;
  },
  async go(turn = 0, metres = 0, pitch = -0.08) {
    const p = game.player;
    await this.look(turn, pitch);
    let done = 0, x = p.x, z = p.z, still = 0, dark = false;
    const y = p.y, seen = [];
    game.input.held.add('up');
    while (done < metres && still < 60 && !game.busy) {
      await new Promise(requestAnimationFrame);
      const d = Math.hypot(p.x - x, p.z - z);
      done += d; still = d < 0.002 ? still + 1 : 0; x = p.x; z = p.z;
      dark ||= game.dark.classList.contains('on');
      const w = W.where();
      if (seen.at(-1) !== w) seen.push(w);
    }
    game.input.held.delete('up');
    for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame);
    return { walked: +done.toFixed(1), higher: +(p.y - y).toFixed(1), stoppedByAWall: still >= 60, darkScreen: dark || game.busy };
  },
  // Walks to the place on the floor that is at x, y (0 to 1) in the picture.
  async to(X, Y, more = 0) {
    const c = game.camera, p = game.player, V = c.position.constructor, d = new V(X * 2 - 1, 1 - Y * 2, 0.5).unproject(c).sub(c.position).normalize();
    if (d.y > -0.02) return 'That place of the picture is not on the floor. Take one further down.';
    const k = (p.y - c.position.y) / d.y, x = c.position.x + d.x * k, z = c.position.z + d.z * k, far = Math.hypot(p.x - x, p.z - z);
    if (far > 60) return `That place is ${Math.round(far)} m away. Take one further down in the picture.`;
    const yaw = Math.atan2(p.x - x, p.z - z), turn = -Math.atan2(Math.sin(yaw - game.follow.yaw), Math.cos(yaw - game.follow.yaw)) * 180 / Math.PI;
    return { turned: Math.round(turn), ...(await this.go(turn, far + more)) };
  },
  hints: () => game.hints.map((h) => h.text),
};
