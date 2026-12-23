<script>
  // Full-screen viewer for the pictures of the collection and the project pages.
  // A click or tap on the picture (or the + button) zooms in on that spot; then
  // it can be scrolled, or dragged with the mouse.
  // The open picture lives in the history state (page.state.pic), so the back
  // button of a phone closes the viewer instead of leaving the page.
  import { pushState, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { tick } from 'svelte';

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

  /* ---------- zoom ---------- */
  const MAX = 3; // times the size at which the whole picture fits
  let stage = $state(), img = $state();
  let near = $state(0); // width in px while zoomed in, 0 = the whole picture
  let roomy = $state(false); // is there anything to zoom into?

  // a photo or screenshot goes up to its own size, a drawing (svg) is sharp at any size
  const nearWidth = () => {
    const w = img.clientWidth * MAX;
    return /\.svg($|\?)|^data:image\/svg/.test(pic.url) ? w : Math.min(w, img.naturalWidth);
  };
  const measure = () => {
    if (img?.clientWidth && !near) roomy = nearWidth() > img.clientWidth * 1.15;
  };
  $effect(() => {
    // another picture, or closed: start with the whole picture again
    void pic?.url;
    near = 0;
    roomy = false;
    if (img?.complete) tick().then(measure);
  });

  /** @param {number} fx,fy  the spot to look at, 0..1 across the picture */
  async function toggle(fx = 0.5, fy = 0.5) {
    if (near) {
      near = 0;
      return;
    }
    if (!roomy) return;
    near = Math.round(nearWidth());
    await tick();
    stage.scrollLeft = fx * img.clientWidth - stage.clientWidth / 2;
    stage.scrollTop = fy * img.clientHeight - stage.clientHeight / 2;
  }

  // dragging with the mouse; touch screens scroll by themselves
  let drag = null;
  function onpointerdown(e) {
    drag = near && e.pointerType === 'mouse' && e.button === 0 ? { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop, moved: false } : null;
  }
  function onpointermove(e) {
    if (!drag || drag.done) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;
    stage.scrollLeft = drag.l - dx;
    stage.scrollTop = drag.t - dy;
  }
  function onpointerup() {
    if (drag) drag.done = true;
  }
  function onpicture(e) {
    if (drag?.moved) return void (drag = null); // that was a drag, not a click
    const r = img.getBoundingClientRect();
    // the keyboard has no spot: zoom into the middle
    if (e.detail === 0) toggle();
    else toggle((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }

  function onkeydown(e) {
    if (near) {
      // the arrow keys move the picture
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d) {
        e.preventDefault();
        stage.scrollBy(d[0] * 80, d[1] * 80);
      }
      return;
    }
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
  onclick={(e) => { if (!near && !e.target.closest('button, .caption')) close(); }}
>
  {#if pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="stage" class:near bind:this={stage} {onpointerdown} {onpointermove} {onpointerup} onpointerleave={onpointerup}>
      {#key pic.url}
        <button type="button" class="picture" class:roomy tabindex="-1" onclick={onpicture} aria-label={near ? 'Show the whole picture' : roomy ? 'Zoom in' : undefined}>
          <img bind:this={img} src={pic.url} alt={pic.alt} draggable="false" onload={measure} style:width={near ? `${near}px` : null} />
        </button>
      {/key}
    </div>
    <div class="bar">
      {#if pics.length > 1}<button type="button" class="ctl prev" onclick={() => go(-1)} aria-label="Previous picture"><span></span></button>{/if}
      <p class="caption" aria-live="polite">{@html pic.caption} {#if pics.length > 1}<span class="count">{i + 1}/{pics.length}</span>{/if}</p>
      {#if pics.length > 1}<button type="button" class="ctl next" onclick={() => go(1)} aria-label="Next picture"><span></span></button>{/if}
    </div>
    {#if roomy}<button type="button" class="ctl zoom" class:out={near} onclick={() => toggle()} aria-label={near ? 'Show the whole picture' : 'Zoom in'}><span></span></button>{/if}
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
    background: var(--bg);
    color: var(--ink);
  }
  dialog[open] { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 12px; }
  dialog::backdrop { background: transparent; }
  :global(html:has(dialog[open])) { overflow: hidden; }

  .stage { min-width: 0; min-height: 0; display: grid; place-items: center; grid-template: minmax(0, 1fr) / minmax(0, 1fr); }
  .picture { display: contents; } /* the keyboard uses the + button instead */
  /* the whole picture, never cropped and never larger than its file */
  img { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; background: #fff; }
  .picture.roomy img { cursor: zoom-in; }

  /* zoomed in: the stage scrolls, a side that still fits stays centred */
  .stage.near { display: flex; overflow: auto; overscroll-behavior: contain; }
  .near .picture { display: block; flex: none; margin: auto; padding: 0; border: 0; background: none; }
  .near img { display: block; max-width: none; max-height: none; cursor: zoom-out; }
  .near .picture:active img { cursor: grabbing; }

  .bar { display: flex; align-items: center; justify-content: center; gap: 12px; }
  .caption { margin: 0; flex: 0 1 46ch; text-align: center; font-size: 1rem; line-height: 1.4; }
  .count { font-family: var(--font-mono); font-size: 0.8rem; color: var(--muted); white-space: nowrap; margin-left: 0.5em; }

  .ctl { width: 48px; height: 48px; flex: none; display: grid; place-items: center; padding: 0; border: 0; background: var(--ink); color: var(--bg); cursor: pointer; }
  .ctl:hover { background: var(--accent); color: var(--on-accent); }
  .x { position: absolute; top: 16px; right: 16px; }
  .zoom { position: absolute; top: 16px; right: 72px; }
  /* pixel icons, 8 x 8 pixels of 3px */
  .ctl span { width: 24px; height: 24px; background: currentColor; -webkit-mask: var(--i) center / contain no-repeat; mask: var(--i) center / contain no-repeat; }
  .prev span, .next span { --i: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Cpath d='M3 0H5V2H4V3H8V5H4V6H5V8H3V7H2V6H1V5H0V3H1V2H2V1H3z'/%3E%3C/svg%3E"); }
  .next span { transform: scaleX(-1); }
  .zoom span { --i: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Cpath d='M3 0H5V3H8V5H5V8H3V5H0V3H3z'/%3E%3C/svg%3E"); }
  .zoom.out span { --i: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Cpath d='M0 3H8V5H0z'/%3E%3C/svg%3E"); }
  .x span { --i: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Cpath d='M0 0H2V1H3V2H5V1H6V0H8V2H7V3H6V5H7V6H8V8H6V7H5V6H3V7H2V8H0V6H1V5H2V3H1V2H0z'/%3E%3C/svg%3E"); }
</style>
