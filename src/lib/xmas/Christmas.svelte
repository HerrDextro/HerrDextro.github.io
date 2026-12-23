<script>
  // Snow, garland and the drone, on every page (in +layout.svelte).
  // The tree is Tree.svelte (home page), the winter scene is Forest.svelte (footer).
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import { CONSOLE_SWATCHES } from '$lib/hero/name.js';
  import { createCaps } from './caps.js';
  import { createSky } from './sky.js';
  import { xmas, readSeason, greeting } from './xmas.svelte.js';

  let layer, back, front;
  onMount(readSeason);

  $effect(() => {
    if (!xmas.on) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const caps = createCaps(layer);
    const home = location.pathname === `${base}/`;
    const sky = reduced ? null : createSky(back, front, { text: greeting(), firstFlight: home ? 9000 : 25000 });

    // keep the snow on its tiles whenever something on the page moves
    let raf = 0;
    const later = () => (raf ||= requestAnimationFrame(() => ((raf = 0), caps.sync())));
    const ro = new ResizeObserver(later);
    ro.observe(document.body);
    const mo = new MutationObserver((list) => list.some((m) => m.target !== layer && !m.target.closest?.('.btn, .tape')) && later());
    mo.observe(document.body, { childList: true, subtree: true });
    const root = new MutationObserver(later); // --cell is set on <html>
    root.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

    const resize = () => (sky?.size(), later());
    const recolour = () => sky?.colours();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const burst = (e) => sky?.burst(e.detail.x, e.detail.y);
    const click = (e) => {
      if (e.target.closest?.('dialog')) return;
      const cap = caps.at(e.clientX, e.clientY);
      if (cap) {
        const loose = caps.knock(cap, reduced);
        sky?.crumble(loose);
      } else if (!e.target.closest?.('a, button, .tile') && sky?.hit(e.clientX, e.clientY)) sky.drop();
    };
    let w = innerWidth;
    const onResize = () => (innerWidth !== w || !('ontouchstart' in window) ? ((w = innerWidth), resize()) : later());
    window.addEventListener('resize', onResize);
    window.addEventListener('load', later);
    window.addEventListener('themechange', recolour);
    window.addEventListener('xmas-burst', burst);
    window.addEventListener('pointerdown', click);
    mq.addEventListener('change', recolour);
    later();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      root.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', later);
      window.removeEventListener('themechange', recolour);
      window.removeEventListener('xmas-burst', burst);
      window.removeEventListener('pointerdown', click);
      mq.removeEventListener('change', recolour);
      caps.destroy();
      sky?.destroy();
    };
  });

  /* the garland: a sagging wire with the nine colours, repeated across the page */
  const SAG = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 1, 1, 0];
  const wireY = (x) => SAG[x % 24];
  const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const strip = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="216" height="24" viewBox="0 0 72 8" shape-rendering="crispEdges">${body}</svg>`)}")`;
  const wire = strip(Array.from({ length: 72 }, (_, x) => rect(x, wireY(x), 1, 1, '#0a8f2e')).join(''));
  const bulbs = (odd) =>
    strip(
      CONSOLE_SWATCHES.map((c, i) => {
        if (i % 2 !== odd) return '';
        const x = 3 + i * 8, y = Math.max(wireY(x), wireY(x + 1)) + 1;
        return rect(x, y, 2, 1, '#8a8a8a') + rect(x, y + 1, 2, 3, c) + rect(x, y + 1, 1, 1, '#ffffff');
      }).join('')
    );
</script>

<div class="garland xmas" aria-hidden="true">
  <span style:background-image={wire}></span>
  <span class="a" style:background-image={bulbs(0)}></span>
  <span class="b" style:background-image={bulbs(1)}></span>
</div>
<canvas class="sky xmas" bind:this={back} aria-hidden="true"></canvas>
<canvas class="sky front xmas" bind:this={front} aria-hidden="true"></canvas>
<div class="caps" bind:this={layer} aria-hidden="true"></div>

<style>
  .garland { position: absolute; inset: 0 0 auto; height: 24px; z-index: 4; pointer-events: none; }
  .garland span { position: absolute; inset: 0; background-repeat: repeat-x; background-position: center top; }
  .a { animation: glow 1.8s steps(1) infinite; }
  .b { animation: glow 1.8s steps(1) infinite -0.9s; }
  @keyframes glow { 50% { opacity: 0.4; } }

  .sky { position: fixed; top: 0; left: 0; width: 100%; height: 100vh; height: 100lvh; z-index: -1; pointer-events: none; }
  .front { z-index: 6; }
  .caps { position: absolute; top: 0; left: 0; z-index: 2; pointer-events: none; }
  :global(.snowcap) { position: absolute; max-width: none; pointer-events: none; }

  @media (prefers-reduced-motion: reduce) { .a, .b { animation: none; } }
</style>
