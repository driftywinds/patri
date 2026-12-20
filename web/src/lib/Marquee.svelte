<script>
  let { text = '' } = $props();

  let box = $state(null);
  let over = $state(false);
  let width = $state(0);

  $effect(() => {
    if (!box) return;

    let active = true;
    const measure = () => {
      if (!active) return;
      const seg = box.querySelector('.seg');
      if (!seg) return;
      box.title = text;
      const range = document.createRange();
      range.selectNodeContents(seg);
      seg.style.whiteSpace = 'nowrap';
      width = range.getBoundingClientRect().width;
      seg.style.whiteSpace = '';
      over = width > box.clientWidth + 1;
    };

    measure();
    // The web font lands after mount and changes every width.
    document.fonts?.ready.then(measure);
    addEventListener('resize', measure);
    return () => {
      active = false;
      removeEventListener('resize', measure);
    };
  });

  let duration = $derived(Math.max(6, Math.round((width + 40) / 45)));
</script>

<span
  class="marquee {over ? 'over' : ''}"
  bind:this={box}
  style="--dur: {duration}s"
>
  <span class="run">
    <span class="seg">{text}</span>
    {#if over}<span class="seg" aria-hidden="true">{text}</span>{/if}
  </span>
</span>

<style>
  .marquee {
    display: block;
    overflow: hidden;
  }
  .run {
    overflow-wrap: anywhere;
  }
  .seg + .seg {
    display: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    :global(a:not(:focus)) .over .run {
      display: inline-flex;
      white-space: nowrap;
      animation: slide var(--dur, 10s) linear infinite;
    }
    :global(a:not(:focus)) .over .seg {
      display: block;
      padding-right: 2.5rem;
    }
    :global(a:not(:focus)) .over:hover .run {
      animation-play-state: paused;
    }
  }
  @keyframes slide {
    to {
      transform: translateX(-50%);
    }
  }
</style>
