// Pixel-art nixie tubes, lit and shaded as if they were real glass.
// Every tube is worked out once: what you see with the current off (`off`), how
// much light each digit throws on every pixel (`LIGHT`), and the reflections on the
// glass in front of it all (`shine`). A frame is off + light x brightness + shine.

// 5 x 9 digits, thin strokes like real nixie cathodes; drawn at double size
const GLYPHS = {
  0: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  2: ['.###.', '#...#', '....#', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  3: ['#####', '...#.', '..#..', '.###.', '....#', '....#', '....#', '#...#', '.###.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.', '...#.', '...#.'],
  5: ['#####', '#....', '#....', '####.', '....#', '....#', '....#', '#...#', '.###.'],
  6: ['..##.', '.#...', '#....', '#....', '####.', '#...#', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '...#.', '..#..', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '#...#', '.###.', '#...#', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '#...#', '.####', '....#', '....#', '...#.', '.##..'],
  ':': ['.....', '.....', '..#..', '.....', '.....', '.....', '..#..', '.....', '.....']
};
// 3 x 5 letters for the plates under the tubes
const LETTERS = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], C: ['.##', '#..', '#..', '#..', '.##'], D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
  M: ['#.#', '###', '###', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'], Y: ['#.#', '#.#', '.#.', '.#.', '.#.']
};

const W = 18, W_SEP = 10; // tube width in pixels
const GLASS = 34, BASE = 6; // height of the glass (with its tip) and of the socket
const PLATE = 4, PLATE_LABEL = 9; // height of the plinth, without and with a label
const GAP = 1, GROUP_GAP = 5;
const DIGIT_Y = 10;

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);

/* ---------- one kind of tube ---------- */
function makeTube(w) {
  const h = GLASS + BASE, r = w / 2, n = w * h;
  const off = new Float32Array(n * 3), shine = new Float32Array(n), mask = new Uint8Array(n), edge = new Float32Array(n);
  const dome = Math.min(r, 8);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, nx = (x + 0.5 - r) / r; // -1 left edge … 1 right edge
      let col = null;
      if (y < 2) {
        // the sealed tip where the air was pumped out
        if (Math.abs(x + 0.5 - r) < 1.1) col = x < r ? [196, 212, 218] : [112, 130, 138];
      } else if (y < GLASS) {
        // glass: a cylinder with a round top
        const up = clamp((2 + dome - (y + 0.5)) / dome);
        const half = Math.sqrt(1 - up * up);
        const e = Math.abs(nx) / Math.max(half, 0.001); // 0 middle … 1 rim
        if (e <= 1.02) {
          const rim = Math.pow(clamp(Math.hypot(nx, up)), 5);
          const depth = 1 - Math.abs(nx) * 0.75;
          col = mix([9, 6, 5], [34, 21, 15], depth * (0.45 + (0.55 * y) / GLASS));
          // the fine anode mesh in front of the digits
          if (y > 7 && y < GLASS - 1 && Math.abs(nx) < 0.8 && (x + (y & 2 ? 2 : 0)) % 4 === 0 && y % 2 === 0) col = mix(col, [84, 70, 62], 0.38);
          col = mix(col, [150, 172, 181], rim * 0.95);
          edge[i] = rim;
          // reflections: a window on the left, its faint echo on the right, a spot on the dome
          if (y > 9 && y < GLASS - 5) {
            shine[i] += 0.62 * clamp(1 - Math.abs(nx + 0.66) * r * 0.75) * (y % 11 === 10 ? 0.35 : 1);
            shine[i] += 0.16 * clamp(1 - Math.abs(nx - 0.7) * r * 0.7);
          }
          shine[i] += 0.7 * clamp(1 - Math.hypot((nx + 0.4) * r, y - 5.5) / 2.2);
        }
      } else {
        // the socket: a turned ring, brass on top of black bakelite
        const inset = y === h - 1 ? 0 : y === GLASS ? 1 : 0;
        if (x >= inset && x < w - inset) {
          const lit = clamp(0.35 + 0.75 * Math.pow(clamp(1 - Math.abs(nx + 0.35)), 1.6));
          col = y < GLASS + 2 ? mix([66, 40, 16], [246, 202, 122], lit) : mix([12, 12, 13], [104, 104, 110], lit * (y === GLASS + 2 ? 1 : 0.62));
        }
      }
      if (!col) continue;
      mask[i] = 1;
      off.set(col, i * 3);
    }
  }
  return { w, h, off, shine, mask, edge };
}

/** how strongly a glyph lights every pixel of its tube: { core, glow } */
function makeLight(rows, t) {
  const { w, h } = t, ox = Math.round((w - 10) / 2), on = [];
  const core = new Float32Array(w * h), glow = new Float32Array(w * h);
  rows.forEach((row, gy) =>
    [...row].forEach((c, gx) => {
      if (c !== '#') return;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const x = ox + gx * 2 + a, y = DIGIT_Y + gy * 2 + b;
        if (x < 0 || x >= w) continue;
        core[y * w + x] = 1;
        on.push([x, y]);
      }
    })
  );
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!t.mask[i]) continue;
      let near = 0, far = 0;
      for (const [px, py] of on) {
        const d2 = (px - x) ** 2 + (py - y) ** 2;
        near += Math.exp(-d2 / 3.2);
        far += Math.exp(-d2 / 46);
      }
      // the rim of the glass catches the light, the socket only sees it from above
      const seen = y >= GLASS ? 0.62 * (y < GLASS + 2 ? 1.5 : 0.7) : 1 + t.edge[i] * 1.1;
      glow[i] = (clamp(near / 6) * 0.55 + clamp(far / 34) * 0.5) * seen;
    }
  }
  return { core, glow };
}

const TUBE = makeTube(W), SEP = makeTube(W_SEP);
const LIGHT = Object.fromEntries(Object.entries(GLYPHS).map(([k, rows]) => [k, makeLight(rows, k === ':' ? SEP : TUBE)]));

// the digits that aren't on: thin dark wires, some nearer than others
[8, 4, 7, 2, 0].forEach((d, depth) => {
  const { core } = LIGHT[d];
  for (let i = 0; i < core.length; i++) if (core[i]) TUBE.off.set(mix([...TUBE.off.slice(i * 3, i * 3 + 3)], [92 - depth * 9, 62 - depth * 7, 48 - depth * 6], 0.3), i * 3);
});

/* ---------- a row of tubes ---------- */
/**
 * @param {{ text: string, label?: string }[]} groups  only the number of characters matters here
 */
export function layoutTubes(groups) {
  const labelled = groups.some((g) => g.label);
  const tubes = [], plates = [];
  let x = 0;
  groups.forEach((g, gi) => {
    if (gi) x += GROUP_GAP;
    const x0 = x;
    [...g.text].forEach((ch, k) => {
      if (k) x += GAP;
      const t = ch === ':' ? SEP : TUBE;
      tubes.push({ x, t });
      x += t.w;
    });
    plates.push({ x: x0, w: x - x0, label: g.label });
  });
  return { tubes, plates, width: x, height: GLASS + BASE + (labelled ? PLATE_LABEL : PLATE), plateH: labelled ? PLATE_LABEL : PLATE };
}

export function createNixie(canvas, layout) {
  const { width, height } = layout;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(width, height);
  const put = (x, y, r, g, b) => {
    const o = (y * width + x) * 4;
    img.data[o] = r;
    img.data[o + 1] = g;
    img.data[o + 2] = b;
    img.data[o + 3] = 255;
  };

  // the plinths never change: light on the top edge, dark at the bottom, engraved label
  for (const p of layout.plates) {
    const y0 = GLASS + BASE;
    for (let y = 0; y < layout.plateH; y++)
      for (let x = 0; x < p.w; x++) {
        const v = y === 0 ? 118 : y === layout.plateH - 1 ? 20 : x === 0 ? 72 : x === p.w - 1 ? 26 : 46;
        put(p.x + x, y0 + y, v, v, v + 3);
      }
    if (!p.label) continue;
    let lx = p.x + Math.round((p.w - (p.label.length * 4 - 1)) / 2);
    for (const ch of p.label) {
      LETTERS[ch].forEach((row, y) => [...row].forEach((c, x) => c === '#' && put(lx + x, y0 + 2 + y, 226, 206, 168)));
      lx += 4;
    }
  }

  return {
    /**
     * @param lamps  per tube: [{ ch, level }, …], what glows in it and how brightly (0..1.1)
     */
    draw(lamps) {
      layout.tubes.forEach(({ x: x0, t }, k) => {
        const { w, h, off, shine, mask } = t;
        for (let i = 0; i < w * h; i++) {
          if (!mask[i]) continue;
          let core = 0, glow = 0;
          for (const { ch, level } of lamps[k]) {
            const l = LIGHT[ch];
            if (!l || level <= 0) continue;
            core += l.core[i] * level;
            glow += l.glow[i] * level;
          }
          const s = shine[i] * 200, hot = clamp(core, 0, 1.1);
          const g2 = glow * (1 - clamp(core)); // on the wire itself only the wire's own colour counts
          put(
            x0 + (i % w), (i / w) | 0,
            off[i * 3] * (1 - clamp(hot)) + 255 * hot + 235 * g2 + s,
            off[i * 3 + 1] * (1 - clamp(hot)) + 158 * hot + 30 * glow * hot + 78 * g2 + s,
            off[i * 3 + 2] * (1 - clamp(hot)) + 62 * hot + 34 * glow * hot + 14 * g2 + s
          );
        }
      });
      ctx.putImageData(img, 0, 0);
    }
  };
}
