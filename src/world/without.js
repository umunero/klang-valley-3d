// Pictures without some groups that one would see nothing of. They still throw their shadow: the sun does not shine through houses that are only left out just now.
// three.js first chooses what a picture shows, then draws the shadows, and then the picture. So for the shadows everything is back for a moment.

const NOTHING = [];

export class Without {
  // shadows: the shadowMap of the renderer
  constructor(shadows) {
    const { render } = shadows;
    this.groups = NOTHING;
    shadows.render = (lights, scene, camera) => {
      this.show(true);
      render.call(shadows, lights, scene, camera);
      this.show(false);
    };
  }

  // From here to end() these groups are not seen.
  begin(groups) {
    this.groups = groups;
    this.show(false);
  }

  end() {
    this.show(true);
    this.groups = NOTHING;
  }

  show(visible) {
    const { groups } = this;
    for (let i = 0; i < groups.length; i++) groups[i].visible = visible;
  }
}
