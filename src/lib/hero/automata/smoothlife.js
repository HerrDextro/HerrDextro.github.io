// SmoothLife (Stephan Rafler, 2011): Game of Life with continuous values.
// Each cell looks at the average of a small disk (itself) and of the ring
// around it, and a smooth version of Life's rule gives its next value.
// This is the discrete-time version, which makes round gliders.
import { nursery, neighbourhood, turned } from './births.js';

const RA = 7; // outer radius in cells; the inner disk is RA / 3
const B1 = 0.278, B2 = 0.365, D1 = 0.267, D2 = 0.445, AN = 0.028, AM = 0.147;

const s1 = (x, a, al) => 1 / (1 + Math.exp((-(x - a) * 4) / al));
const s2 = (x, a, b) => s1(x, a, AN) * (1 - s1(x, b, AN));
const sm = (x, y, m) => x * (1 - s1(m, 0.5, AM)) + y * s1(m, 0.5, AM);
const rule = (n, m) => s2(n, sm(B1, D1, m), sm(B2, D2, m));


// two gliders, cut out of a running simulation (values 0..9). Turned and
// mirrored they head in 16 directions. `v` is their speed in cells per generation.
const GLIDERS = [
  { v: [1.87, 0.47], rows: [
    '00000011110000',
    '00001356753000',
    '00999999997300',
    '09217999999810',
    '81000099999950',
    '90000009999970',
    '90000006999980',
    '91000009999980',
    '29810589999960',
    '07999999999910',
    '00389999999700',
    '00046899999000',
    '00011377860000',
    '00000111100000'
  ] },
  { v: [1.28, 1.43], rows: [
    '0089996110000',
    '0900099954100',
    '8100009998740',
    '9000000999971',
    '9000000999994',
    '9900000899996',
    '4990001999994',
    '1899999999991',
    '1599999999980',
    '1489999999910',
    '0279999999200',
    '0047899981000',
    '0001354100000'
  ] }
].map((p) => ({ v: p.v, rows: p.rows.map((r) => [...r].map((c) => c / 9)) }));
const GLIDER_MASS = 92;

export function smoothlife() {
  let f, seen, inner = [], ring = [];
  const RI = RA / 3;
  for (let dy = -RA; dy <= RA; dy++) {
    for (let dx = -RA; dx <= RA; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= RI) inner.push([dx, dy]);
      else if (d <= RA) ring.push([dx, dy]);
    }
  }

  const toInner = neighbourhood(inner), toRing = neighbourhood(ring);

  function advance(f, cols, rows) {
    const n = cols * rows, M = new Float32Array(n), N = new Float32Array(n), next = new Float32Array(n);
    toInner(f, M, cols, rows);
    toRing(f, N, cols, rows);
    for (let i = 0; i < n; i++) if (N[i] > 0) next[i] = rule(N[i] / ring.length, M[i] / inner.length);
    return next;
  }

  const FADE = 24; // about 3 seconds
  const born = nursery(84, advance);

  function birth(g, fade, delay) {
    const p = GLIDERS[(Math.random() * GLIDERS.length) | 0];
    const turn = (Math.random() * 4) | 0, flip = Math.random() < 0.5;
    let [vx, vy] = p.v;
    if (flip) vx = -vx;
    for (let k = 0; k < turn; k++) [vx, vy] = [-vy, vx];
    const spot = born.quietSpot(f, g);
    born.add(turned(p.rows, turn, flip), spot.x, spot.y, vx, vy, fade, delay);
  }

  // what is drawn follows the simulation with a little afterglow, so gliders
  // that crash dissolve instead of blinking out
  function look(g) {
    const now = f.slice();
    born.show(now, g);
    for (let i = 0; i < g.n; i++) seen[i] += (now[i] - seen[i]) * 0.5;
  }

  const target = (g) => Math.max(3 * GLIDER_MASS, g.n * 0.055);

  return {
    tick: 90,
    idleTick: 130,
    seedDensity: 0.12,
    warmup: 34,
    init(g) {
      f = new Float32Array(g.n);
      seen = new Float32Array(g.n);
      born.clear();
    },
    // popped-in noise is only for show: it fades while the first gliders arrive
    seed(g, i) {
      seen[i] = 0.2 + Math.random() * 0.5;
    },
    start(g) {
      const count = Math.round(target(g) / GLIDER_MASS);
      for (let k = 0; k < count; k++) birth(g, 14, (Math.random() * 12) | 0);
    },
    step(g) {
      f = advance(f, g.cols, g.rows);
      born.step(f, g);
      look(g);
    },
    value: (i) => seen[i],
    // gliders crash into each other now and then: when it gets quiet, new ones fade in one by one
    afterIntro(g) {
      let mass = born.count * GLIDER_MASS;
      for (let i = 0; i < g.n; i++) mass += f[i];
      if (mass < target(g) && born.count < 4 && Math.random() < 0.15) birth(g, FADE, 0);
    }
  };
}
