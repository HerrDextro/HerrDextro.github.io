<script>
  // Lies over a cropped picture; opens it uncut in the Lightbox
  let { label, onclick } = $props();
</script>

<button type="button" {onclick} aria-label="Show the full picture: {label}"><span aria-hidden="true"></span></button>

<style>
  button { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; background: none; color: inherit; cursor: zoom-in; }
  /* the tile clips its corners, so the focus ring goes inside */
  button:focus-visible { outline: 3px solid var(--deep); outline-offset: -3px; box-shadow: inset 0 0 0 5px var(--pale); }
  /* "expand" badge: 8 x 8 pixels of 2px */
  span { position: absolute; right: 8px; bottom: 8px; width: 32px; height: 32px; background: var(--black); opacity: 0; transition: opacity 0.15s steps(2); }
  span::before {
    content: '';
    position: absolute;
    inset: 8px;
    background: var(--white);
    --i: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Cpath d='M4 0H8V4H6V2H4zM0 4H2V6H4V8H0z'/%3E%3C/svg%3E");
    -webkit-mask: var(--i) center / contain no-repeat;
    mask: var(--i) center / contain no-repeat;
  }
  button:hover span, button:focus-visible span { opacity: 1; }
  @media (hover: none) { span { opacity: 0.8; } }
</style>
