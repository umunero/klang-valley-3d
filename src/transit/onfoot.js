// The player on a way on foot between stations or through one (see passage.js): in which part they are, whether they
// are below the street, what has to be drawn there and how high the camera may go. Travel asks it at every
// step. It makes nothing new, so it costs little everywhere else.

export class OnFoot {
  constructor(game) {
    this.game = game;
    this.clear();
  }

  // Nobody is on such a way, for example in a train.
  clear() {
    this.part = null; // the part of the way the player is in
    this.passage = null;
    this.station = null; // the one this part belongs to
    this.look = null; // { room, dark, deep, open, view }, see Passage.look()
    this.gates = null; // on which side of the ticket gates they are, see Passage.gates()
    this.low = null; // the station whose rooms one is in then, or sees
    this.peek = false; // in the street, where one sees down into the rooms below: so near a door, or from so high, see Passage.peek() and above()
  }

  // Finds out where the player is. room: the underground station they are in so far. Gives the one from now
  // on; where no such way is near, that stays as it is.
  update(room) {
    const { camera, player, stations, world } = this.game, { x, y, z } = player, { list } = stations, { part: last, passage: on, gates } = this;
    this.clear();
    this.ways ??= [...new Set(stations.passages.values())];
    for (let i = 0; i < this.ways.length; i++) {
      // Who jumps far down the stairs comes higher above them than a room is counted: still the same one.
      const passage = this.ways[i], part = passage.part(x, y, z) ?? (passage === on && !player.ground ? last : null);
      if (!part) continue;
      // The rooms below come with the one station, those above with the one they lead to. Some ways stay in one.
      const low = list[passage.stations[0].id], high = list[passage.raised(part).id];
      if (!(part.deep ? low : high).inner?.ready) continue;
      // From here one gets into the rooms of the other station, so now they have to be there.
      if (part.top !== undefined && !high.inner?.ready) stations.need(high);
      this.part = part;
      this.passage = passage;
      this.low = low;
      this.station = list[passage.home(part).id];
      this.look = passage.look(part, x, z);
      // Where the part does not tell, it counts where they come from: from a train and from behind some gates, or else from the street.
      this.gates = passage.gates(part, x, z) ?? gates ?? 'before';
      if (this.look.deep && !low.inner?.ready) stations.need(low); // one looks down there
      // In the street above or below the rooms of a raised station nothing changes.
      world.underground = this.look.room;
      return this.look.room ? low : null;
    }
    if (!room) for (let i = 0; i < this.ways.length && !this.peek; i++) {
      const passage = this.ways[i], low = list[passage.stations[0].id];
      this.peek = passage.peek(x, y, z);
      // Somebody who was put there at once: the stairs have to be there before they are at them. From far above they may also come later.
      if (this.peek && !low.inner?.ready) stations.need(low);
      if (!this.peek && camera && low.inner?.ready) this.peek = passage.above(camera.position);
      if (this.peek) this.low = low;
    }
    return room;
  }

  // High enough on the stairs to the street. Where these are built up to the street (`top`), one just walks on.
  leaving() {
    const { part } = this;
    return part?.id === 'out' && part.top === undefined && this.game.player.y > part.y + 1.8;
  }

  // Puts the player where the way to a goal goes on for somebody who has not walked there, looking along it. That is behind the gates.
  put(passage, goal) {
    const { player, follow } = this.game, [here, next] = passage.chain(passage.plan.starts[goal], goal);
    const turn = Math.atan2(next.z - here.z, next.x - here.x);
    player.place(here.x, here.y, here.z, turn);
    this.gates = 'behind';
    follow.yaw = -turn - Math.PI / 2;
    follow.pitch = -0.1;
  }
}
