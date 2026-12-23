<script>
  // The Christmas tree on the home page. Click the tree to change its lights,
  // click a present to open it.
  import { tree, gift } from './art.js';
  const t = tree(4);
  const presents = [
    gift('#e01010', '#800000', '#ffd400'),
    gift('#008080', '#004c4c', '#ffffff')
  ];
  const LIGHTS = ['twinkle', 'chase', 'steady', 'dark'];
  let mode = $state(0);
  let open = $state([false, false]);

  // one path per colour keeps the page small
  const paths = (px) => {
    const by = {};
    for (const [x, y, c] of px) by[c] = (by[c] ?? '') + `M${x} ${y}h1v1h-1z`;
    return Object.entries(by);
  };
  function unwrap(e, i) {
    if (open[i]) return;
    const r = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent('xmas-burst', { detail: { x: r.left + r.width / 2, y: r.top + r.height / 3 } }));
    open[i] = true;
    setTimeout(() => (open[i] = false), 5000);
  }
</script>

<div class="scene xmas">
  {#each presents as g, i}
    <button type="button" class="gift" class:open={open[i]} onclick={(e) => unwrap(e, i)} aria-label="Open a present" style:--w={g.w} style:--h={g.h}>
      <svg viewBox="0 0 {g.w} {g.h}" shape-rendering="crispEdges" aria-hidden="true">
        <g>{#each paths(g.px.filter((p) => p[1] > 2)) as [c, d]}<path fill={c} {d} />{/each}</g>
        <g class="lid">{#each paths(g.px.filter((p) => p[1] <= 2)) as [c, d]}<path fill={c} {d} />{/each}</g>
      </svg>
    </button>
  {/each}
  <button type="button" class="tree {LIGHTS[mode]}" onclick={() => (mode = (mode + 1) % LIGHTS.length)} aria-label="Christmas tree: change the lights" style:--w={t.w} style:--h={t.h}>
    <svg viewBox="0 0 {t.w} {t.h}" shape-rendering="crispEdges" aria-hidden="true">
      {#each paths(t.px) as [c, d]}<path fill={c} {d} />{/each}
      {#each t.lights as [x, y, c, i]}<rect class="light" class:odd={i % 2} style:--i={i} {x} {y} width="1" height="1" fill={c} />{/each}
    </svg>
  </button>
</div>

<style>
  .scene {
    /* stands on the top edge of the tile below it */
    --u: var(--cell);
    position: absolute;
    right: calc(var(--cell) * 3);
    bottom: 100%;
    align-items: flex-end;
    gap: calc(var(--u) * 1);
    z-index: 1;
  }
  button { display: block; padding: 0; border: 0; background: none; cursor: pointer; width: calc(var(--u) * var(--w)); height: calc(var(--u) * var(--h)); }
  svg { width: 100%; height: 100%; overflow: visible; }
  .gift { --u: calc(var(--cell) - 2px); /* whole pixels */ margin-bottom: calc(var(--cell) * 0.75); }
  .lid { transition: transform 0.25s steps(3); }
  .open .lid { transform: translate(1px, -3px); }

  .twinkle .light { animation: blink 1.6s steps(1) infinite; }
  .twinkle .light.odd { animation-delay: -0.8s; }
  .chase .light { animation: chase 1.6s steps(1) infinite; animation-delay: calc(var(--i) * 0.16s - 1.6s); }
  .dark .light { opacity: 0.35; }
  @keyframes blink { 50% { opacity: 0.35; } }
  @keyframes chase { 0% { opacity: 1; } 30% { opacity: 0.25; } }
  @media (prefers-reduced-motion: reduce) {
    .light { animation: none !important; }
    .lid { transition: none; }
  }
</style>
