// How long the graphics chip needs for a picture. Only some browsers can tell, and the answer comes a
// few pictures later. Without it pace.js finds out by trying.

export class ChipTime {
  constructor(gl) {
    this.gl = gl;
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.wait = 0;
    this.query = null;
    this.running = false;
    this.ms = null;
    this.list = [];
  }

  // Around the drawing of a picture. Only one in a few is measured.
  begin() {
    if (!this.ext || this.query || --this.wait > 0) return;
    this.query = this.gl.createQuery();
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.query);
    this.running = true;
  }

  end() {
    const { gl, ext, query } = this;
    if (this.running) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      this.running = false;
      this.age = 0;
      return;
    }
    if (!query) return;
    const done = gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE);
    if (!done && ++this.age < 90) return;
    if (done && !gl.getParameter(ext.GPU_DISJOINT_EXT)) {
      this.list.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
      if (this.list.length > 5) this.list.shift();
      // The middle of the last five: one odd result does not count.
      this.ms = this.list.length > 2 ? [...this.list].sort((a, b) => a - b)[this.list.length >> 1] : null;
    }
    gl.deleteQuery(query);
    this.query = null;
    this.wait = 9;
  }

  // The picture has changed, so older results say nothing.
  forget() {
    this.list.length = 0;
    this.ms = null;
  }
}
