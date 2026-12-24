// Growing lists of numbers for building geometry quickly.

export class Grow {
  constructor(Type, size = 4096) {
    this.a = new Type(size);
    this.n = 0;
  }

  room(k) {
    if (this.n + k <= this.a.length) return;
    const next = new this.a.constructor(Math.max(this.a.length * 2, this.n + k));
    next.set(this.a);
    this.a = next;
  }

  done() {
    return this.a.slice(0, this.n);
  }
}

// A mesh whose vertices have a position, a direction and two lists of small numbers.
export class MeshData {
  constructor(TypeA, sizeA, TypeB, sizeB) {
    this.pos = new Grow(Float32Array, 24576);
    this.dir = new Grow(Int8Array, 32768);
    this.a = new Grow(TypeA, 32768);
    this.b = sizeB ? new Grow(TypeB, 32768) : null;
    this.idx = new Grow(Uint32Array, 32768);
    this.sizeA = sizeA;
    this.sizeB = sizeB;
    this.count = 0;
  }

  // Adds a vertex and returns its number. The extra values are set with setA and setB.
  vert(x, y, z, nx, ny, nz) {
    const { pos, dir } = this;
    pos.room(3);
    pos.a[pos.n++] = x;
    pos.a[pos.n++] = y;
    pos.a[pos.n++] = z;
    dir.room(4);
    dir.a[dir.n++] = nx * 127;
    dir.a[dir.n++] = ny * 127;
    dir.a[dir.n++] = nz * 127;
    dir.a[dir.n++] = 0;
    return this.count++;
  }

  setA(...v) {
    this.a.room(this.sizeA);
    for (let i = 0; i < this.sizeA; i++) this.a.a[this.a.n++] = v[i];
  }

  setB(...v) {
    this.b.room(this.sizeB);
    for (let i = 0; i < this.sizeB; i++) this.b.a[this.b.n++] = v[i];
  }

  tri(i, j, k) {
    const { idx } = this;
    idx.room(3);
    idx.a[idx.n++] = i;
    idx.a[idx.n++] = j;
    idx.a[idx.n++] = k;
  }

  quad(i, j, k, l) {
    this.tri(i, j, k);
    this.tri(i, k, l);
  }

  done() {
    if (!this.count) return null;
    const idx = this.count < 65536 ? Uint16Array.from(this.idx.a.subarray(0, this.idx.n)) : this.idx.done();
    return { pos: this.pos.done(), dir: this.dir.done(), a: this.a.done(), b: this.b?.done(), idx };
  }
}
