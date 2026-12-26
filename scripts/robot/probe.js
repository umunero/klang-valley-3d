// Writes down every single step of the player that changes the height by more than 25 cm, and every gap between two looks of the robot.
(() => {
  const p = game.player, own = Object.getPrototypeOf(p);
  const J = (window.J = { steps: [], places: [], looks: [], walks: 0, most: 0 });
  p.walk = function (dt, ...rest) {
    const { x, y, z } = this;
    own.walk.call(this, dt, ...rest);
    J.walks++;
    const dy = this.y - y;
    J.most = Math.max(J.most, Math.abs(dy));
    if (Math.abs(dy) > 0.25) J.steps.push({ dy: +dy.toFixed(2), dt: +dt.toFixed(3), y: +y.toFixed(2), ground: this.ground, part: W.where() });
  };
  p.place = function (x, y, z, turn) {
    J.places.push({ from: +this.y.toFixed(2), to: +y.toFixed(2), part: W.where(), busy: game.busy });
    return own.place.call(this, x, y, z, turn);
  };
  const step = W.step;
  let last = performance.now(), walks = 0, y = p.y;
  // The robot calls its own step by name, so its look is watched here at every picture.
  const watch = () => {
    requestAnimationFrame(watch);
    const now = performance.now();
    if (now - last > 400 || Math.abs(p.y - y) > 0.8) J.looks.push({ ms: Math.round(now - last), walks: J.walks - walks, dy: +(p.y - y).toFixed(2), part: W.where(), hold: W.hold, tap: W.tap?.[2], busy: game.busy });
    last = now; walks = J.walks; y = p.y;
  };
  requestAnimationFrame(watch);
})();
