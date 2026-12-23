/*
  Everything that moves through the air: snowflakes, the hexacopter with its
  banner, and whatever falls (knocked-off snow, presents, confetti).
  Two fixed canvases: `back` lies behind the tiles, so flakes never cross the text on them;
  `front` lies before them and only holds what falls.
*/
import { CONSOLE_SWATCHES, cellSizeFor } from '$lib/hero/name.js';
import { DRONE, SHADE, SNOW, gift, textColumns } from './art.js';

const rand = (a, b) => a + Math.random() * (b - a);
const FRAME = 1000 / 30;

export function createSky(back, front, { text, firstFlight }) {
  const layers = [back, front].map((cv) => ({ cv, ctx: cv.getContext('2d') }));
  const words = textColumns(text);
  const present = gift('#ff00ff', '#800080', '#ffff00');
  let W = 0, H = 0, dpr = 1, u = 2, du = 2, raf = 0, last = 0, ink = '#000', light = true;
  let flakes = [], falling = [], drone = null, nextFlight = performance.now() + firstFlight;

  const flake = (y = rand(-20, H)) => {
    const far = Math.random();
    return { x: rand(0, W), y, s: far < 0.55 ? 1 : far < 0.88 ? 2 : 3, v: rand(16, 30) * (far < 0.55 ? 1 : far < 0.88 ? 1.5 : 2), sway: rand(6, 22), f: rand(0.3, 0.9), p: rand(0, 6.3) };
  };

  function size() {
    W = back.clientWidth;
    H = back.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    u = Math.max(2, Math.round(cellSizeFor(window.innerWidth) / 3));
    du = W < 640 ? u : u + 1; // the drone's own pixel size
    for (const { cv } of layers) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    flakes = Array.from({ length: Math.min(150, Math.round((W * H) / 11000)) }, () => flake());
  }
  function colours() {
    ink = getComputedStyle(back).getPropertyValue('--ink').trim() || '#000';
    light = /^#0{3,6}$/.test(ink);
  }

  // every edge is rounded to a whole screen pixel, so squares never blur
  const box = (ctx, x, y, w, h) => {
    const x1 = Math.round(x * dpr), y1 = Math.round(y * dpr);
    ctx.fillRect(x1, y1, Math.round((x + w) * dpr) - x1, Math.round((y + h) * dpr) - y1);
  };

  function drawFlake(ctx, f, t) {
    const q = f.s > 1 ? u : Math.max(2, u - 1);
    const x = Math.round((f.x + Math.sin(t * f.f + f.p) * f.sway) / 2) * 2, y = Math.round(f.y);
    // white snow on the pale green page needs its blue underside to be seen
    ctx.fillStyle = light ? '#86b9cf' : f.s === 1 ? '#b9d8d0' : SNOW;
    if (f.s < 3) return void (box(ctx, x, y, q * f.s, q * f.s), light && f.s === 2 && ((ctx.fillStyle = SNOW), box(ctx, x, y, q, q)));
    box(ctx, x + q, y, q, q * 3);
    box(ctx, x, y + q, q * 3, q);
    ctx.fillStyle = SNOW;
    box(ctx, x + q, y + q, q, q);
  }

  const stamp = (ctx, pic, x, y, s) => pic.px.forEach(([px, py, c]) => ((ctx.fillStyle = c), box(ctx, x + px * s, y + py * s, s, s)));

  function drawDrone(ctx, t) {
    const x = Math.round(drone.x), y = Math.round(drone.y + Math.sin(t * 1.7) * 2), s = du;
    const spin = Math.floor(t * 12) % 2;
    DRONE.forEach((row, ry) =>
      [...row].forEach((ch, rx) => {
        if (ch === '.' || (ch === 'P' && spin && ![2, 3, 4, 18, 19, 20].includes(rx))) return;
        ctx.fillStyle = { R: '#e01010', S: SHADE, C: light ? CONSOLE_SWATCHES[3] : CONSOLE_SWATCHES[8], P: light ? '#5a5a5a' : '#c8c8c8', G: '#8a8a8a', K: ink }[ch];
        box(ctx, x + rx * s, y + ry * s, s, s);
      })
    );
    if (drone.loaded) stamp(ctx, present, x + 8 * s, y + 11 * s, s);
    // the banner, waving column by column behind the drone
    const n = words.length + 8;
    ctx.fillStyle = ink;
    box(ctx, x - 7 * s, y + 6 * s, 10 * s, s);
    for (let k = 0; k < n; k++) {
      const cx = x - (7 + n - k) * s;
      if (cx > W || cx < -s) continue;
      const wave = Math.round(Math.sin(t * 3 + k * 0.13) * 1.2) * s;
      const top = y + 0.5 * s + wave;
      ctx.fillStyle = k === 0 || k === n - 1 ? SNOW : '#c00000';
      box(ctx, cx, top, s, 11 * s);
      ctx.fillStyle = SNOW;
      for (const r of words[k - 4] ?? []) box(ctx, cx, top + (r + 2) * s, s, s);
    }
  }

  function drop() {
    if (!drone?.loaded) return;
    drone.loaded = false;
    falling.push({ kind: 'gift', x: drone.x + 8 * du, y: drone.y + 11 * du, vx: 14, vy: 20, g: 40, max: 70 });
  }

  function fly(now) {
    if (drone || W < 200) return;
    drone = { x: -30 * du, y: Math.max(64, H * 0.13), v: Math.max(70, W / 15), loaded: true, dropAt: rand(0.45, 0.7) * W };
    nextFlight = now + 75000;
  }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (ts - last < FRAME - 2) return;
    const dt = Math.min(0.1, (ts - last) / 1000 || 0), t = ts / 1000;
    last = ts;
    for (const { ctx, cv } of layers) ctx.clearRect(0, 0, cv.width, cv.height);
    for (const f of flakes) {
      f.y += f.v * dt;
      if (f.y > H + 12) Object.assign(f, flake(-16));
      drawFlake(layers[0].ctx, f, t);
    }
    if (ts > nextFlight) fly(ts);
    if (drone) {
      drone.x += drone.v * dt;
      if (drone.x > drone.dropAt) drop();
      drawDrone(layers[0].ctx, t);
      if (drone.x > W + (words.length + 18) * du) drone = null;
    }
    const ctx = layers[1].ctx;
    falling = falling.filter((p) => p.y < H + 60);
    for (const p of falling) {
      p.vy = Math.min(p.max ?? 900, p.vy + p.g * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'gift') {
        const x = Math.round(p.x + Math.sin(t * 2) * 8), y = Math.round(p.y);
        ctx.fillStyle = '#e01010'; // a small parachute
        box(ctx, x - u, y - 9 * u, 9 * u, 2 * u);
        box(ctx, x, y - 10 * u, 7 * u, u);
        ctx.fillStyle = '#8a8a8a';
        [-1, 0, 0, 1, 1, 2, 2].forEach((k, i) => (box(ctx, x + k * u, y - (7 - i) * u, u, u), box(ctx, x + (6 - k) * u, y - (7 - i) * u, u, u)));
        stamp(ctx, present, x, y, u);
      } else {
        ctx.fillStyle = p.c;
        box(ctx, p.x, p.y, p.s, p.s);
      }
    }
  }

  size();
  colours();
  raf = requestAnimationFrame(frame);

  return {
    size,
    colours,
    fly: () => fly(performance.now()),
    hit: (x, y) => !!drone && x > drone.x - 8 && x < drone.x + 23 * du + 8 && y > drone.y - 8 && y < drone.y + 18 * du + 8,
    drop,
    /** loose squares that tumble down */
    crumble({ size: s, squares }) {
      const every = Math.ceil(squares.length / 260);
      squares.forEach(([x, y], i) => i % every || falling.push({ x, y, s, c: i % 3 ? SNOW : SHADE, vx: rand(-26, 26), vy: rand(-70, 10), g: rand(420, 700) }));
    },
    burst(x, y) {
      for (let i = 0; i < 54; i++) falling.push({ x, y, s: rand(1, 2.4) * u, c: CONSOLE_SWATCHES[i % 9], vx: rand(-190, 190), vy: rand(-430, -140), g: 620 });
    },
    destroy() {
      cancelAnimationFrame(raf);
    }
  };
}
