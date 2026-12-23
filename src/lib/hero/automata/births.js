// Gentle births for the continuous automata (SmoothLife, Lenia).
// A newborn first lives in a small private world of its own: same rule, but
// the big world doesn't feel it yet. While it glides there, it slowly becomes
// visible. When it is fully visible it is copied into the big world at the
// spot where it is drawn, so nothing jumps and nothing appears all at once.

const smooth = (p) => p * p * (3 - 2 * p);

/** square pattern `rows` turned by `turn` quarter turns, optionally mirrored */
export function turned(rows, turn, flip = false) {
  const s = rows.length, at = (x, y) => rows[y][flip ? s - 1 - x : x];
  return rows.map((_, y) =>
    Array.from({ length: s }, (_, x) => [at(x, y), at(y, s - 1 - x), at(s - 1 - x, s - 1 - y), at(s - 1 - y, x)][turn])
  );
}

/**
 * A neighbourhood, ready to be added up quickly: `cells` is a list of
 * [dx, dy, weight]. spread() adds every living cell of `f` to its neighbours'
 * totals in `out`; the edges of the world wrap around.
 */
export function neighbourhood(cells) {
  const len = cells.length;
  const dx = Int16Array.from(cells, (c) => c[0]), dy = Int16Array.from(cells, (c) => c[1]);
  const weight = Float32Array.from(cells, (c) => c[2] ?? 1);
  const reach = Math.max(...cells.map((c) => Math.max(Math.abs(c[0]), Math.abs(c[1]))));
  const jumps = new Map(); // per world width: the same offsets as one number
  return function spread(f, out, cols, rows) {
    let jump = jumps.get(cols);
    if (!jump) jumps.set(cols, (jump = Int32Array.from(cells, (c) => c[1] * cols + c[0])));
    for (let y = 0, i = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++, i++) {
        const v = f[i];
        if (v < 0.001) continue;
        if (x >= reach && x < cols - reach && y >= reach && y < rows - reach) {
          for (let k = 0; k < len; k++) out[i + jump[k]] += v * weight[k];
        } else {
          for (let k = 0; k < len; k++) out[((y + dy[k] + rows) % rows) * cols + ((x + dx[k] + cols) % cols)] += v * weight[k];
        }
      }
    }
  };
}

/**
 * @param {number} size  width of the private world; must hold the creature plus its whole trip
 * @param {(f: Float32Array, cols: number, rows: number) => Float32Array} advance  one generation
 */
export function nursery(size, advance) {
  let babies = [];
  return {
    get count() {
      return babies.length;
    },
    clear() {
      babies = [];
    },

    /** the emptiest of a few random places: { x, y, mass } of the middle of a private world */
    quietSpot(f, { cols, rows }, tries = 24) {
      let best = null;
      for (let k = 0; k < tries; k++) {
        const x = (Math.random() * cols) | 0, y = (Math.random() * rows) | 0;
        let mass = 0;
        for (let dy = -size / 2; dy < size / 2; dy += 3)
          for (let dx = -size / 2; dx < size / 2; dx += 3)
            mass += f[((((y + dy) % rows) + rows) % rows) * cols + ((((x + dx) % cols) + cols) % cols)] * 9;
        // stay away from the other newborns too
        for (const b of babies) {
          const ddx = Math.abs(b.x - x), ddy = Math.abs(b.y - y);
          if (Math.hypot(Math.min(ddx, cols - ddx), Math.min(ddy, rows - ddy)) < size / 2) mass += 100;
        }
        if (!best || mass < best.mass) best = { x, y, mass };
      }
      return best;
    },

    /**
     * @param pattern  square array of rows with values 0..1
     * @param x,y      middle of the trip, in the big world
     * @param vx,vy    speed in cells per generation, so the trip can be centred
     * @param fade     generations until it is fully visible
     * @param delay    generations to wait first
     */
    add(pattern, x, y, vx, vy, fade, delay = 0) {
      const f = new Float32Array(size * size);
      const s = pattern.length;
      const ox = Math.round(size / 2 - s / 2 - (vx * fade) / 2), oy = Math.round(size / 2 - s / 2 - (vy * fade) / 2);
      for (let py = 0; py < s; py++)
        for (let px = 0; px < s; px++) f[((oy + py + size) % size) * size + ((ox + px + size) % size)] = pattern[py][px];
      babies.push({ f, x, y, fade, age: -delay });
    },

    /** one generation for every newborn; the ones that are fully visible move into `world` */
    step(world, g) {
      babies = babies.filter((b) => {
        b.age++;
        if (b.age <= 0) return true;
        b.f = advance(b.f, size, size);
        if (b.age < b.fade) return true;
        this.paint(b, world, g, 1);
        return false;
      });
    },

    paint(b, out, { cols, rows }, alpha) {
      const x0 = b.x - size / 2, y0 = b.y - size / 2;
      for (let y = 0; y < size; y++) {
        const row = (((y0 + y) % rows) + rows) % rows * cols;
        for (let x = 0; x < size; x++) {
          const v = b.f[y * size + x] * alpha;
          if (v < 0.01) continue;
          const j = row + ((((x0 + x) % cols) + cols) % cols);
          if (v > out[j]) out[j] = v;
        }
      }
    },

    /** draw the newborns into `out`, as visible as they are old */
    show(out, g) {
      for (const b of babies) if (b.age > 0) this.paint(b, out, g, smooth(b.age / b.fade));
    }
  };
}
