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
