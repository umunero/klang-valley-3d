// The player on a way on foot between two stations (see passage.js): in which part they are, whether they
// are below the street, what has to be drawn there and how high the camera may go. Travel asks it at every
// step. It makes nothing new, so it costs little everywhere else.

export class OnFoot {
  constructor(game) {
    this.game = game;
    this.part = null; // the part of the way the player is in
    this.passage = null;
    this.look = null; // { room, dark, deep, open, view }, see Passage.look()
  }

  // Finds out where the player is. room: the underground station they are in so far. Gives the one from now
  // on, or undefined where no such way is near.
  update(room) {
    const { player, stations, world } = this.game, { x, y, z } = player;
    this.part = this.passage = this.look = null;
    this.ways ??= [...new Set(stations.passages.values())];
    for (let i = 0; i < this.ways.length; i++) {
      const passage = this.ways[i], s = stations.list[passage.stations[0].id];
      if (!s.inner?.ready || !stations.list[passage.stations[1].id].inner?.ready) continue;
      const part = passage.part(x, y, z);
      if (!part) continue;
      // In the street above or below the rooms of a raised station nothing changes.
      this.part = part;
      this.passage = passage;
      this.look = passage.look(part, x, y, z);
      world.underground = this.look.room;
      return this.look.room ? s : null;
    }
    return room;
  }

  // High enough on the stairs to the street.
  leaving() {
    const { part } = this;
    return part?.id === 'out' && this.game.player.y > part.y + 1.8;
  }

  // Back to the foot of the stairs to the street, or down into the hall when coming from there.
  hall(passage) {
    const { player, follow } = this.game, foot = passage.at.get('of'), to = passage.at.get('wm');
    const turn = Math.atan2(to.z - foot.z, to.x - foot.x);
    player.place(foot.x, foot.y, foot.z, turn);
    follow.yaw = -turn - Math.PI / 2;
    follow.pitch = -0.1;
  }
}
