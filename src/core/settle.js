// Works out where everything in the scene is before it is drawn. three.js can do this too, but it does
// it for hidden things as well, and most things are hidden most of the time: spare people, cars, trains.

// moved: whatever o belongs to has moved. settled: things that never move again, see world.js.
export function settle(o, moved = false) {
  if (o.settled) return;
  if (!o.visible) {
    if (moved) o.matrixWorldNeedsUpdate = true; // its turn comes when it is shown
    return;
  }
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (moved || o.matrixWorldNeedsUpdate) {
    if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    else o.matrixWorld.copy(o.matrix);
    o.matrixWorldNeedsUpdate = false;
    moved = true;
  }
  const { children } = o;
  for (let i = 0; i < children.length; i++) settle(children[i], moved);
}

// A group that stays where it is.
export function resting(group) {
  group.matrixAutoUpdate = false;
  return group;
}

// For checks: how many things are drawn somewhere else than where they were put. That happens when
// something has matrixAutoUpdate = false and moves without updateMatrix().
export function misplaced(o, parent = null) {
  if (!o.visible) return 0;
  // What moves by itself may have moved since the last picture. That is fine, so it is worked out first.
  if (!parent) o.updateMatrixWorld();
  const want = o.matrix.clone().compose(o.position, o.quaternion, o.scale);
  if (parent) want.premultiply(parent.matrixWorld);
  let n = want.elements.some((v, i) => Math.abs(v - o.matrixWorld.elements[i]) > 0.01) ? 1 : 0;
  for (const child of o.children) n += misplaced(child, o);
  return n;
}
