<script>
  // The snowflake in the nav: switches the Christmas theme off and on again
  import { xmas, toggleSnow } from './xmas.svelte.js';
  // a quarter of the flake; the rest is mirrored
  const Q = ['.....X', '....XX', '..X..X', '...X.X', '.X..XX', 'XXXXXX'];
  let d = '';
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (Q[Math.min(y, 11 - y)][Math.min(x, 11 - x)] === 'X') d += `M${x} ${y}h1v1h-1z`;
</script>

<button class="season-only" type="button" onclick={toggleSnow} aria-pressed={xmas.on} title={xmas.on ? 'Switch Christmas off' : 'Switch Christmas on'}>
  <span class="sr-only">Christmas theme</span>
  <svg viewBox="0 0 12 12" width="24" height="24" shape-rendering="crispEdges" aria-hidden="true"><path {d} fill="currentColor" /></svg>
</button>

<style>
  button { place-items: center; width: 40px; height: 40px; margin: 0 -8px; padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer; }
  button[aria-pressed='false'] svg { opacity: 0.4; }
</style>
