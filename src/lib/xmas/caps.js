/*
  Snow on top of the tiles and buttons. A tile is cut out with clip-path, so
  nothing inside it can stick out: its snow is a small canvas in a layer above
  the page. A button carries its own canvas, so the snow moves along with it.

  The snow is made of the same squares as the tiles' stepped corners (--c in
  app.css) and follows those steps exactly.
*/
import { SNOW, SHADE, seeded } from './art.js';

const UP = 3; // most squares above the edge
const DOWN = 3; // most squares below it

export function createCaps(layer) {
  const caps = new Map(); // element → cap
  let nextSeed = 1;

  /* one height above (a) and below (b) the edge for every column */
  function profile(n, seed, up) {
    const r = seeded(seed);
    const a = [], b = [];
    let ha = 2, hb = 1, ra = 0, rb = 0;
    for (let i = 0; i < n; i++) {
      if (ra-- <= 0) { ha = Math.max(1, Math.min(up, ha + (r() < 0.5 ? -1 : 1))); ra = 3 + r() * 8; }
      if (rb-- <= 0) { hb = r() < 0.62 ? 1 : r() < 0.7 ? 2 : DOWN; rb = hb === 1 ? 2 + r() * 6 : r() * 2.5; }
      a.push(ha); b.push(hb);
    }
    return { a, b };
  }

  function draw(cap) {
    const { cv, w, c, corner, level } = cap;
    const dpr = window.devicePixelRatio || 1;
    const h = c * (UP + DOWN + 2);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.width = `${w}px`;
    cv.style.height = `${h}px`;
    cv.style.top = `${cap.top - UP * c}px`;
    cv.style.left = `${cap.left}px`;
    const ctx = cv.getContext('2d');
    const n = Math.ceil(w / c / 2);
    const Y = (v) => Math.round((UP + v) * c * dpr);
    // the left half is counted from the left edge and the right half from the
    // right edge, so both ends sit exactly on the corner steps
    for (const right of [false, true]) {
      const X = (i) => (right ? cv.width - Math.round(i * c * dpr) : Math.round(i * c * dpr));
      for (let i = 0; i < n; i++) {
        const k = right ? 2 * n - 1 - i : i;
        const edge = corner ? Math.max(0, 2 - i) : 0;
        let a = Math.min(cap.a[k], i < 2 ? 1 : i < 4 ? 2 : UP), b = i < 2 && corner ? 0 : i === 0 ? 1 : cap.b[k];
        a = Math.round(a * level);
        b = Math.round(b * level);
        if (!a && !b) continue;
        // on the corner steps one screen pixel more, over the soft edge of the clip-path
        const over = corner && i < 2 ? (right ? -1 : 1) : 0;
        const x1 = Math.min(X(i), X(i + 1) + over), x2 = Math.max(X(i), X(i + 1) + over);
        ctx.fillStyle = SNOW;
        ctx.fillRect(x1, Y(edge - a), x2 - x1, Y(edge + b) - Y(edge - a) + (b ? 0 : 1));
        if (b) {
          ctx.fillStyle = SHADE;
          ctx.fillRect(x1, Y(edge + b - 1), x2 - x1, Y(edge + b) - Y(edge + b - 1));
        }
      }
    }
  }

  function sync() {
    const cell = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cell')) || 8;
    const seen = new Set();
    const scene = document.querySelector('.scene')?.getBoundingClientRect();
    const add = (el, on, box, c, up) => {
      seen.add(el);
      let cap = caps.get(el);
      if (!cap) {
        cap = { cv: document.createElement('canvas'), seed: nextSeed++, level: 1, el };
        cap.cv.className = 'snowcap';
        cap.cv.setAttribute('aria-hidden', 'true');
        on.append(cap.cv);
        caps.set(el, cap);
      }
      const key = [box.left, box.top, box.w, c, up, window.devicePixelRatio, ...(box.flat ?? [])].map((v) => Math.round(v * 100)).join();
      if (cap.key === key) return;
      Object.assign(cap, box, { key, c, corner: on === layer }, profile(2 * Math.ceil(box.w / c / 2), cap.seed, up));
      if (box.flat) cap.a = cap.a.map((a, i) => (box.left + (i + 1) * c >= box.flat[0] && box.left + i * c <= box.flat[1] ? 2 : a));
      draw(cap);
    };
    for (const el of document.querySelectorAll('main .pixel-corners')) {
      if (el.parentElement.closest('.pixel-corners, dialog')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const c = cell * 0.75;
      const gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 20;
      // even snow under the tree and the presents, so nothing stands askew
      const flat = scene?.width && Math.abs(scene.bottom - r.top) < 2 && scene.right > r.left && scene.left < r.right ? [scene.left + scrollX, scene.right + scrollX] : null;
      add(el, layer, { left: r.left + scrollX, top: r.top + scrollY, w: r.width, flat }, c, Math.max(1, Math.min(UP, Math.floor((gap - 3) / c))));
    }
    for (const el of document.querySelectorAll('.hero .btn, main .btn, footer .tape')) {
      const w = el.getBoundingClientRect().width;
      if (w) add(el, el, { left: 0, top: 0, w }, Math.max(3, Math.round(cell / 2)), 2);
    }
    for (const [el, cap] of caps) {
      if (seen.has(el)) continue;
      cap.cv.remove();
      caps.delete(el);
    }
  }

  return {
    sync,
    /** the cap at a point of the screen, if there is one */
    at(x, y) {
      for (const cap of caps.values()) {
        const r = cap.cv.getBoundingClientRect();
        if (cap.level === 1 && x >= r.left && x <= r.right && y >= r.top && y <= r.top + (UP + 2) * cap.c) return cap;
      }
      return null;
    },
    /** knock the snow off; returns the squares that fall, in screen px */
    knock(cap, calm) {
      const r = cap.cv.getBoundingClientRect();
      const out = [];
      cap.a.forEach((a, i) => {
        for (let k = 0; k < a; k++) out.push([r.left + i * cap.c, r.top + (UP - 1 - k) * cap.c]);
      });
      cap.level = 0;
      draw(cap);
      clearTimeout(cap.timer);
      const grow = () => {
        if (!caps.has(cap.el)) return;
        cap.level = calm ? 1 : Math.min(1, cap.level + 0.34);
        draw(cap);
        if (cap.level < 1) cap.timer = setTimeout(grow, 4000);
      };
      cap.timer = setTimeout(grow, 6000);
      return { size: cap.c, squares: out };
    },
    destroy() {
      for (const cap of caps.values()) {
        clearTimeout(cap.timer);
        cap.cv.remove();
      }
      caps.clear();
    }
  };
}
