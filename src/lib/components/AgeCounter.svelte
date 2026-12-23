<script>
  // The live age on a row of nixie tubes (drawn by nixie.js).
  // site.ageStyle picks what they show:
  //   'units'  years, months, days, hours, minutes and seconds, two tubes each
  //   'years'  one long number: 20.371493141575 years
  import { onMount } from 'svelte';
  import { site } from '$lib/site.js';
  import { layoutTubes, createNixie } from './nixie.js';

  const units = site.ageStyle !== 'years';
  const born = new Date(site.birthDate);
  const YEAR = 1000 * 60 * 60 * 24 * 365.2425;
  const two = (n) => String(n).padStart(2, '0');

  /** calendar age: whole years, months and days since the birthday, then the time of day (UTC, like birthDate) */
  function parts(now) {
    const b = born;
    let months = (now.getUTCFullYear() - b.getUTCFullYear()) * 12 + now.getUTCMonth() - b.getUTCMonth();
    // the same day and time `m` months after birth; the 31st becomes the last day of a short month
    const after = (m) => {
      const y = b.getUTCFullYear(), mo = b.getUTCMonth() + m;
      const last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      return Date.UTC(y, mo, Math.min(b.getUTCDate(), last), b.getUTCHours(), b.getUTCMinutes(), b.getUTCSeconds());
    };
    if (after(months) > now.getTime()) months--;
    const s = Math.floor((now.getTime() - after(months)) / 1000);
    return { y: Math.floor(months / 12), mo: months % 12, d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, mi: Math.floor(s / 60) % 60, s: s % 60 };
  }

  function groups(decimals) {
    const now = new Date();
    if (!units) return [{ text: ((now - born) / YEAR).toFixed(decimals).replace('.', ':') }];
    const p = parts(now);
    return [
      { text: two(p.y), label: 'YRS' },
      { text: two(p.mo), label: 'MTH' },
      { text: two(p.d), label: 'DAY' },
      { text: two(p.h), label: 'HRS' },
      { text: two(p.mi), label: 'MIN' },
      { text: two(p.s), label: 'SEC' }
    ];
  }

  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const spoken = () => {
    const p = parts(new Date());
    return units ? `${plural(p.y, 'year')}, ${plural(p.mo, 'month')} and ${plural(p.d, 'day')}` : `${((Date.now() - born) / YEAR).toFixed(2)}`;
  };

  let canvas;
  let label = $state(spoken());
  // before the script runs: reserve the final size, so the text doesn't jump
  const first = layoutTubes(groups(12));
  let size = $state({ w: first.width, h: first.height });

  onMount(() => {
    label = spoken();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const narrow = window.matchMedia('(max-width: 640px)');
    let nixie, layout, decimals, lamps = [];

    // whole screen pixels per tube pixel, as close to 1 CSS px as fits the column
    function fit() {
      decimals = narrow.matches ? 7 : 12;
      const next = layoutTubes(groups(decimals));
      if (next.width !== layout?.width) {
        layout = next;
        nixie = createNixie(canvas, layout);
        // every tube flickers to its own rhythm
        lamps = layout.tubes.map(() => ({ ch: null, since: 0, old: null, dipAt: performance.now() + Math.random() * 4000, dip: 0, dipLen: 1 }));
      }
      const dpr = window.devicePixelRatio || 1, room = canvas.parentElement.clientWidth;
      let k = Math.max(1, Math.round(dpr));
      while (k > 1 && (layout.width * k) / dpr > room) k--;
      size = { w: (layout.width * k) / dpr, h: (layout.height * k) / dpr };
    }

    function brightness(l, now) {
      if (now > l.dipAt + l.dipLen) {
        // next dip: at a random moment, mostly slight, now and then a deeper one
        l.dipAt = now + 500 + -Math.log(1 - Math.random()) * 3200;
        l.dip = Math.random() < 0.12 ? 0.35 + Math.random() * 0.2 : 0.08 + Math.random() * 0.17;
        l.dipLen = 220 + Math.random() * 480;
      }
      const p = (now - l.dipAt) / l.dipLen;
      if (p < 0 || p > 1) return 1;
      if (p < 0.2) return 1 - l.dip * (p / 0.2); // sags quickly …
      if (p < 0.75) return 1 - l.dip * (1 - (p - 0.2) / 0.55); // … recovers …
      return 1 + 0.06 * Math.sin(((p - 0.75) / 0.25) * Math.PI); // … and is refreshed a touch too bright
    }

    function draw(now) {
      const text = groups(decimals).map((g) => g.text).join('');
      nixie.draw(
        lamps.map((l, i) => {
          if (text[i] !== l.ch) {
            l.old = l.ch;
            l.ch = text[i];
            l.since = now;
          }
          if (still) return [{ ch: l.ch, level: 1 }];
          const b = brightness(l, now), p = Math.min(1, (now - l.since) / 140);
          // the old digit cools down while the new one lights up
          return p < 1 && l.old !== null ? [{ ch: l.ch, level: b * (0.35 + 0.65 * p) }, { ch: l.old, level: 0.55 * (1 - p) ** 2 }] : [{ ch: l.ch, level: b }];
        })
      );
    }

    fit();
    draw(performance.now());
    window.addEventListener('resize', fit);
    narrow.addEventListener('change', fit);
    const stop = () => {
      window.removeEventListener('resize', fit);
      narrow.removeEventListener('change', fit);
    };

    if (still) {
      // no flicker and no racing decimals; whole seconds are fine
      const id = units ? setInterval(() => draw(performance.now()), 1000) : 0;
      return () => (clearInterval(id), stop());
    }

    // about 30 frames a second, and only while the tubes are on the screen
    let raf = 0, last = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 31) return;
      last = now;
      draw(now);
    };
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(loop);
    });
    seen.observe(canvas);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(raf);
      stop();
    };
  });
</script>

<canvas
  bind:this={canvas}
  class="nixie"
  width={first.width}
  height={first.height}
  style:width="{size.w}px"
  style:height="{size.h}px"
  role="img"
  aria-label={label}
></canvas>

<style>
  .nixie {
    display: inline-block;
    vertical-align: middle;
    margin: 0.2em 0.15em;
    image-rendering: pixelated;
  }
</style>
