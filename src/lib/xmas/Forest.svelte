<script>
  // The very end of every page: a snowy field with firs, a snowman and a radio mast.
  import { onMount } from 'svelte';
  import { SNOW, SHADE, seeded, snowman, tree } from './art.js';
  import { xmas } from './xmas.svelte.js';

  const U = 4, ROWS = 30;
  let cv;
  let ready = $state(false);
  onMount(() => (ready = true));

  function draw(blink) {
    const w = cv.clientWidth;
    if (!w) return;
    const dpr = window.devicePixelRatio || 1, cols = Math.ceil(w / U);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(ROWS * U * dpr);
    const ctx = cv.getContext('2d');
    const dot = (x, y, c, bw = 1, bh = 1) => {
      ctx.fillStyle = c;
      const x1 = Math.round(x * U * dpr), y1 = Math.round(y * U * dpr);
      ctx.fillRect(x1, y1, Math.round((x + bw) * U * dpr) - x1, Math.round((y + bh) * U * dpr) - y1);
    };
    const ground = (x) => ROWS - 4 - Math.round(1.6 * Math.sin(x / 19) + 1.1 * Math.sin(x / 7.3 + 2));
    const put = (pic, x, base) => pic.px.forEach(([px, py, c]) => dot(x + px, base - pic.h + py, c));
    const r = seeded(7);
    const mast = Math.round(cols * 0.82), man = Math.round(cols * (cols < 130 ? 0.45 : 0.24));
    const firs = [2, 3, 1].map((n) => tree(n, { star: false, balls: false }));
    const taken = [[mast - 8, mast + 9], [man - 2, man + 14]];
    for (let x = 2; x < cols - 8; ) {
      const pic = firs[Math.floor(r() * 3)];
      if (!taken.some(([a, b]) => x + pic.w > a && x < b)) put(pic, x, ground(x + (pic.w >> 1)) + 2);
      x += pic.w + 1 + Math.floor(r() * 16);
    }
    // the mast: two legs with zigzag bracing, guy wires, a dipole and a red light
    const g = ground(mast), steel = getComputedStyle(cv).getPropertyValue('--ink').trim();
    for (let y = 5; y <= g; y++) {
      dot(mast - 1, y, steel);
      dot(mast + 1, y, steel);
      if (y % 2) dot(mast, y, steel);
      if (y > 9 && y % 2 === 0) for (const s of [-1, 1]) dot(mast + s * (1 + Math.round((y - 9) * 0.36)), y, steel);
    }
    dot(mast, 2, steel, 1, 3);
    dot(mast - 5, 4, steel, 11, 1);
    dot(mast, 1, blink ? '#ff0000' : '#800000');
    put(snowman, man, ground(man + 6) + 1);
    for (let x = 0; x < cols; x++) {
      const y = ground(x);
      dot(x, y, SNOW, 1, ROWS - y);
      if ((x * 7 + 3) % 11 < 2) dot(x, y + 2, SHADE);
    }
  }

  $effect(() => {
    if (!ready || !xmas.on) return;
    let on = true;
    const again = () => draw(on);
    const ro = new ResizeObserver(again);
    ro.observe(cv);
    window.addEventListener('themechange', again);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = still ? 0 : setInterval(() => ((on = !on), again()), 900);
    return () => {
      ro.disconnect();
      window.removeEventListener('themechange', again);
      clearInterval(timer);
    };
  });
</script>

<canvas class="forest xmas" bind:this={cv} style:height="{ROWS * U}px" aria-hidden="true"></canvas>

<style>
  .forest { width: 100%; margin-top: -24px; }
</style>
