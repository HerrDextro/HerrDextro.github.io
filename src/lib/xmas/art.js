/* Pixel art for the Christmas theme. A picture is a list of [x, y, colour]. */
import { CONSOLE_SWATCHES } from '$lib/hero/name.js';

export const SNOW = '#ffffff';
export const SHADE = '#9fcbdc'; // the underside of the snow: keeps it visible on white
const LEAF = '#0a8f2e', LEAF2 = '#056021', TRUNK = '#7a4a1e', STAR = '#ffd400';

/** small repeatable random numbers, so snow keeps its shape when a page is resized */
export function seeded(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** a fir tree of `tiers` tiers, symmetric around its middle column; bottom row = trunk */
export function tree(tiers, { star = true, balls = true } = {}) {
  const half = tiers * 2 + 1; // widest half
  const px = new Map();
  const put = (x, y, c) => px.set(`${x},${y}`, [x, y, c]);
  let y = star ? 3 : 0;
  const spots = [];
  for (let t = 0; t < tiers; t++) {
    const from = t === 0 ? 0 : t * 2 - 1;
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const w = Math.min(from + Math.min(r, rows - 2), t * 2 + 3);
      for (let x = -w; x <= w; x++) {
        if (r === rows - 1 && (x + w) % 2) continue; // ragged lower edge
        put(half + x, y, r === rows - 1 || x > w * 0.35 ? LEAF2 : LEAF);
      }
      // snow lies on the tips of every tier
      if (r === rows - 2) for (const s of [-1, 1]) for (const d of [0, 1]) put(half + s * (w - d), y, d ? SHADE : SNOW);
      if (r === 2 && t > 1) spots.push([-w + 2, y], [w - 2, y]);
      if (r === 3) spots.push([t % 2 ? -1 : 1, y]);
      y++;
    }
  }
  for (let k = 0; k < 4; k++) for (let x = -1; x <= 1; x++) put(half + x, y + k, TRUNK);
  const lights = [];
  if (balls) spots.forEach(([x, by], i) => lights.push([half + x, by, CONSOLE_SWATCHES[[0, 6, 3, 7][i % 4]], i]));
  if (star) for (const [x, sy] of [[0, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) put(half + x, sy, STAR);
  return { w: half * 2 + 1, h: y + 4, px: [...px.values()], lights };
}

/** text drawing → pixels: rows of characters, a palette per character */
export function sprite(rows, colours) {
  const px = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && ch !== ' ' && px.push([x, y, colours[ch]])));
  return { w: rows[0].length, h: rows.length, px };
}

export const gift = (box, dark, ribbon) =>
  sprite(
    ['.RR.RR.', '..RRR..', 'BBBRBBD', 'BBBRBBD', 'RRRRRRR', 'BBBRBBD', 'BBBRBBD'],
    { B: box, D: dark, R: ribbon }
  );

export const snowman = sprite(
  [
    '....KKKK....',
    '....KKKK....',
    '..KKRRRRKK..',
    '...WWWWWS...',
    '...WKWWKS...',
    '...WWOOOS...',
    '...WWWWWS...',
    '...RRRRRR...',
    'T.WWWWRRWS.T',
    '.TWWWKRRWST.',
    '..WWWWWWWS..',
    '..WWWKWWWS..',
    '.WWWWWWWWWS.',
    '.WWWWWWWWWS.',
    '.WWWWWWWWWS.',
    '..WWWWWWWS..'
  ],
  { K: '#111111', R: '#d01010', W: SNOW, S: SHADE, O: '#ff8a00', T: TRUNK }
);

/* the hexacopter in its Santa hat; K body, G arms and legs, P propellers, C lights */
export const DRONE = [
  '............RR.........',
  '..........RRRRSS.......',
  '.........RRRRRSS.......',
  '........SSSSSSS........',
  'PPPPPPP.KKKKKKK.PPPPPPP',
  '...G...KKKKKKKKK...G...',
  '...GGGGKKKKKKKKKGGGG...',
  '.......KKCKKKCKK.......',
  '.......GG.....GG.......',
  '......GG.......GG......',
  '.....GGG.......GGG.....'
];

/* 5 x 7 letters, the same ones as on the GitHub profile where they overlap */
const F = {
  A: '.XXX.X...XX...XXXXXXX...XX...XX...X', C: '.XXX.X...XX....X....X....X...X.XXX.', E: 'XXXXXX....X....XXXX.X....X....XXXXX',
  H: 'X...XX...XX...XXXXXXX...XX...XX...X', I: 'XXXXX..X....X....X....X....X..XXXXX', M: 'X...XXX.XXX.X.XX.X.XX...XX...XX...X',
  P: 'XXXX.X...XX...XXXXX.X....X....X....', R: 'XXXX.X...XX...XXXXX.X.X..X..X.X...X', S: '.XXXXX....X.....XXX.....X....XXXXX.',
  T: 'XXXXX..X....X....X....X....X....X..', Y: 'X...XX...X.X.X...X....X....X....X..', '!': '..X....X....X....X....X.........X..',
  0: '.XXX.X...XX..XXX.X.XXX..XX...X.XXX.', 1: '..X...XX....X....X....X....X...XXX.', 2: '.XXX.X...X....X...X...X...X...XXXXX',
  3: 'XXXX.....X....X.XXX.....X....XXXXX.', 4: '...X...XX..X.X.X..X.XXXXX...X....X.', 5: 'XXXXXX....XXXX.....X....XX...X.XXX.',
  6: '.XXX.X....X....XXXX.X...XX...X.XXX.', 7: 'XXXXX....X...X...X...X....X....X...', 8: '.XXX.X...XX...X.XXX.X...XX...X.XXX.',
  9: '.XXX.X...XX...X.XXXX....X....X.XXX.'
};
/** columns of a text: each column is the list of filled rows (0..6) */
export function textColumns(text) {
  const cols = [];
  for (const ch of text) {
    if (ch === ' ') { cols.push([], [], []); continue; }
    for (let x = 0; x < 5; x++) cols.push([0, 1, 2, 3, 4, 5, 6].filter((y) => F[ch][y * 5 + x] === 'X'));
    cols.push([]);
  }
  cols.pop();
  return cols;
}
