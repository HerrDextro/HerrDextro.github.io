// Lenia (Bert Chan, 2018): continuous space, time and states. Every cell
// adds up its neighbours through a smooth ring-shaped kernel (radius R), and
// a bell-shaped growth function says whether it grows or shrinks.
// Random soups mostly die or explode at this size, so it starts from Orbium,
// Lenia's best-known glider.
import { nursery, neighbourhood, turned } from './births.js';

const R = 13, MU = 0.15, SIGMA = 0.015, DT = 0.1;

// Orbium, 20 x 20 cells (from Bert Chan's Lenia notebooks)
const ORBIUM = [
  [0,0,0,0,0,0,0.1,0.14,0.1,0,0,0.03,0.03,0,0,0.3,0,0,0,0],
  [0,0,0,0,0,0.08,0.24,0.3,0.3,0.18,0.14,0.15,0.16,0.15,0.09,0.2,0,0,0,0],
  [0,0,0,0,0,0.15,0.34,0.44,0.46,0.38,0.18,0.14,0.11,0.13,0.19,0.18,0.45,0,0,0],
  [0,0,0,0,0.06,0.13,0.39,0.5,0.5,0.37,0.06,0,0,0,0.02,0.16,0.68,0,0,0],
  [0,0,0,0.11,0.17,0.17,0.33,0.4,0.38,0.28,0.14,0,0,0,0,0,0.18,0.42,0,0],
  [0,0,0.09,0.18,0.13,0.06,0.08,0.26,0.32,0.32,0.27,0,0,0,0,0,0,0.82,0,0],
  [0.27,0,0.16,0.12,0,0,0,0.25,0.38,0.44,0.45,0.34,0,0,0,0,0,0.22,0.17,0],
  [0,0.07,0.2,0.02,0,0,0,0.31,0.48,0.57,0.6,0.57,0,0,0,0,0,0,0.49,0],
  [0,0.59,0.19,0,0,0,0,0.2,0.57,0.69,0.76,0.76,0.49,0,0,0,0,0,0.36,0],
  [0,0.58,0.19,0,0,0,0,0,0.67,0.83,0.9,0.92,0.87,0.12,0,0,0,0,0.22,0.07],
  [0,0,0.46,0,0,0,0,0,0.7,0.93,1,1,1,0.61,0,0,0,0,0.18,0.11],
  [0,0,0.82,0,0,0,0,0,0.47,1,1,0.98,1,0.96,0.27,0,0,0,0.19,0.1],
  [0,0,0.46,0,0,0,0,0,0.25,1,1,0.84,0.92,0.97,0.54,0.14,0.04,0.1,0.21,0.05],
  [0,0,0,0.4,0,0,0,0,0.09,0.8,1,0.82,0.8,0.85,0.63,0.31,0.18,0.19,0.2,0.01],
  [0,0,0,0.36,0.1,0,0,0,0.05,0.54,0.86,0.79,0.74,0.72,0.6,0.39,0.28,0.24,0.13,0],
  [0,0,0,0.01,0.3,0.07,0,0,0.08,0.36,0.64,0.7,0.64,0.6,0.51,0.39,0.29,0.19,0.04,0],
  [0,0,0,0,0.1,0.24,0.14,0.1,0.15,0.29,0.45,0.53,0.52,0.46,0.4,0.31,0.21,0.08,0,0],
  [0,0,0,0,0,0.08,0.21,0.21,0.22,0.29,0.36,0.39,0.37,0.33,0.26,0.18,0.09,0,0,0],
  [0,0,0,0,0,0,0.03,0.13,0.19,0.22,0.24,0.24,0.23,0.18,0.13,0.05,0,0,0,0],
  [0,0,0,0,0,0,0,0,0.02,0.06,0.08,0.09,0.07,0.05,0.01,0,0,0,0,0]
];

const MASS = 71; // of one Orbium

export function lenia() {
  let f, seen, kernel = [], ksum = 0, target = 0, heading = 0; // quarter turns, the same for all: head-on, two Orbiums can fuse into a growth that fills the screen
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const r = Math.hypot(dx, dy) / R;
      if (r <= 0 || r >= 1) continue;
      const w = Math.exp(4 - 1 / (r * (1 - r)));
      kernel.push([dx, dy, w]);
      ksum += w;
    }
  }
  for (const k of kernel) k[2] /= ksum;

  const spread = neighbourhood(kernel);

  function advance(f, cols, rows) {
    const n = cols * rows, U = new Float32Array(n);
    spread(f, U, cols, rows);
    for (let i = 0; i < n; i++) {
      const u = U[i] - MU;
      const growth = 2 * Math.exp(-(u * u) / (2 * SIGMA * SIGMA)) - 1;
      const v = f[i] + DT * growth;
      f[i] = v < 0 ? 0 : v > 1 ? 1 : v;
    }
    return f;
  }

  const FADE = 45; // about 5 seconds
  const born = nursery(64, advance);
  const V = [0.23, 0.57]; // speed of the pattern above, in cells per generation

  function birth(g, fade, delay) {
    let [vx, vy] = V;
    for (let k = 0; k < heading; k++) [vx, vy] = [-vy, vx];
    const spot = born.quietSpot(f, g);
    born.add(turned(ORBIUM, heading), spot.x, spot.y, vx, vy, fade, delay);
  }

  function look(g) {
    const now = f.slice();
    born.show(now, g);
    for (let i = 0; i < g.n; i++) seen[i] += (now[i] - seen[i]) * 0.5;
  }

  return {
    tick: 45,
    idleTick: 110,
    seedDensity: 0.12,
    warmup: 30,
    init(g) {
      f = new Float32Array(g.n);
      seen = new Float32Array(g.n);
      born.clear();
      target = Math.max(3, Math.round(g.n / 3500)) * MASS;
      heading = (Math.random() * 4) | 0;
    },
    // popped-in noise is only for show: it fades while the first creatures arrive
    seed(g, i) {
      seen[i] = Math.random() * 0.5;
    },
    start(g) {
      for (let k = 0; k < target / MASS; k++) birth(g, 24, (Math.random() * 20) | 0);
    },
    step(g) {
      advance(f, g.cols, g.rows);
      born.step(f, g);
      look(g);
    },
    value: (i) => seen[i],
    afterIntro(g) {
      let mass = born.count * MASS;
      for (let i = 0; i < g.n; i++) mass += f[i];
      // a creature got lost: a new one fades in
      if (mass < target - MASS / 2 && born.count < 2 && Math.random() < 0.06) birth(g, FADE, 0);
      // a crash that keeps growing: let it melt away
      else if (mass > target * 2.5) for (let i = 0; i < g.n; i++) f[i] *= 0.96;
    }
  };
}
