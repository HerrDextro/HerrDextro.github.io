<script>
  // Full-screen viewer for the collection's pictures, which the grid crops.
  // The open picture lives in the history state (page.state.pic), so the back
  // button of a phone closes the viewer instead of leaving the page.
  import { pushState, replaceState } from '$app/navigation';
  import { page } from '$app/state';

  /** @type {{ pics: { url: string, alt: string, caption: string }[] }} */
  let { pics } = $props();
  let dialog;
  const i = $derived(page.state.pic ?? -1);
  const pic = $derived(pics[i]);

  export function open(index) {
    pushState('', { pic: index });
  }
  const close = () => history.back();
  const go = (d) => replaceState('', { pic: (i + d + pics.length) % pics.length });

  $effect(() => {
    if (pic && !dialog.open) dialog.showModal();
    else if (!pic && dialog.open) dialog.close();
  });

  function onkeydown(e) {
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  aria-label="Picture viewer"
  {onkeydown}
  oncancel={(e) => { e.preventDefault(); close(); }}
  onclick={(e) => { if (!e.target.closest('button, img, .caption')) close(); }}
>
  {#if pic}
    <div class="stage">
      {#key pic.url}<img src={pic.url} alt={pic.alt} />{/key}
    </div>
    <div class="bar">
      <button type="button" class="ctl prev" onclick={() => go(-1)} aria-label="Previous picture"><span></span></button>
      <p class="caption" aria-live="polite">{@html pic.caption} <span class="count">{i + 1}/{pics.length}</span></p>
      <button type="button" class="ctl next" onclick={() => go(1)} aria-label="Next picture"><span></span></button>
    </div>
    <button type="button" class="ctl x" onclick={close} aria-label="Close"><span></span></button>
  {/if}
</dialog>

<style>
  dialog {
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 16px;
    border: 0;
    background: color-mix(in srgb, var(--bg) 94%, transparent);
    color: var(--ink);
  }
  dialog[open] { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 12px; }
  dialog::backdrop { background: transparent; }
  :global(html:has(dialog[open])) { overflow: hidden; }

  .stage { min-width: 0; min-height: 0; display: grid; place-items: center; grid-template: minmax(0, 1fr) / minmax(0, 1fr); }
  /* the whole picture, never cropped and never larger than its file */
  img { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; }

  .bar { display: flex; align-items: center; justify-content: center; gap: 12px; }
  .caption { margin: 0; flex: 0 1 46ch; text-align: center; font-size: 1rem; line-height: 1.4; }
  .count { font-family: var(--font-mono); font-size: 0.8rem; color: var(--muted); white-space: nowrap; margin-left: 0.5em; }

  .ctl { width: 48px; height: 48px; flex: none; display: grid; place-items: center; padding: 0; border: 0; background: var(--ink); color: var(--bg); cursor: pointer; }
  .ctl:hover { background: var(--accent); color: var(--on-accent); }
  .x { position: absolute; top: 16px; right: 16px; }
  /* pixel icons, 8 x 8 pixels of 3px */
  .ctl span { width: 24px; height: 24px; background: currentColor; -webkit-mask: var(--i) center / contain no-repeat; mask: var(--i) center / contain no-repeat; }
  .prev span, .next span { --i: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Cpath d='M3 0H5V2H4V3H8V5H4V6H5V8H3V7H2V6H1V5H0V3H1V2H2V1H3z'/%3E%3C/svg%3E"); }
  .next span { transform: scaleX(-1); }
  .x span { --i: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Cpath d='M0 0H2V1H3V2H5V1H6V0H8V2H7V3H6V5H7V6H8V8H6V7H5V6H3V7H2V8H0V6H1V5H2V3H1V2H0z'/%3E%3C/svg%3E"); }
</style>
