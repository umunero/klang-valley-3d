// Random spots on a square picture that can be repeated without a seam: size * size numbers from 0 to 1.
// layers: [cells, share] for each layer. One has cells * cells random numbers with soft ways from one to the next.
export function spots(size, rnd, layers) {
  const sum = new Float64Array(size * size);
  // Which two random numbers a dot lies between, and where, is the same for a whole column or row.
  const one = new Uint16Array(size), two = new Uint16Array(size), way = new Float64Array(size);
  for (let l = 0; l < layers.length; l++) {
    const cells = layers[l][0], share = layers[l][1], g = new Float32Array(cells * cells);
    for (let i = 0; i < g.length; i++) g[i] = rnd();
    for (let x = 0; x < size; x++) {
      const u = (x / size) * cells, i = Math.floor(u), t = u - i;
      one[x] = i % cells;
      two[x] = (i + 1) % cells;
      way[x] = t * t * (3 - 2 * t);
    }
    for (let y = 0, k = 0; y < size; y++) {
      const p = one[y] * cells, q = two[y] * cells, b = way[y];
      for (let x = 0; x < size; x++, k++) {
        const i = one[x], j = two[x], a = way[x];
        sum[k] += ((g[p + i] * (1 - a) + g[p + j] * a) * (1 - b) + (g[q + i] * (1 - a) + g[q + j] * a) * b) * share;
      }
    }
  }
  return sum;
}

// The number that exactly so many of these numbers from 0 to 1 are above. Counting is much faster than sorting.
export function limitOf(numbers, many) {
  const steps = 1024, count = new Uint32Array(steps + 1);
  for (let i = 0; i < numbers.length; i++) count[Math.floor(numbers[i] * steps)]++;
  let step = steps, left = many;
  while (count[step] <= left) left -= count[step--];
  const few = numbers.filter((v) => Math.floor(v * steps) === step).sort();
  return few[few.length - 1 - left];
}

// A picture that repeats: random spots from fine grain (red) to big patches (alpha).
export function noise() {
  const size = 256, data = new Uint8Array(size * size * 4);
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
  [[256, 128, 64], [64, 32, 128], [16, 32, 64], [4, 8, 16]].forEach(([one, two, three], c) => {
    const v = spots(size, rnd, [[one, 0.55], [two, 0.28], [three, 0.17]]);
    for (let k = 0; k < v.length; k++) data[k * 4 + c] = Math.max(0, Math.min(255, (v[k] - 0.5) * 300 + 128));
  });
  return data;
}
