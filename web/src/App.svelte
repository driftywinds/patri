<script>
  import { onMount } from 'svelte';
  import Search from './lib/Search.svelte';
  import Train from './lib/Train.svelte';
  import Admin from './lib/Admin.svelte';
  import Marquee from './lib/Marquee.svelte';
  import Followed from './lib/Followed.svelte';
  import { search } from './lib/api.js';

  const admin = location.pathname.replace(/\/+$/, '') === '/admin';
  const HOME_TITLE = 'patri · train running status';

  let page = $state('home');
  let no = $state('');
  let results = $state([]);
  let busy = $state(false);
  let error = $state('');
  let searched = $state(false);
  let last = $state({ q: '' });
  let seq = 0;

  function route() {
    // the server only serves 3-5 digit numbers
    const m = location.hash.match(/^#\/t\/(\d{3,5})$/);
    page = m ? 'train' : 'home';
    no = m ? m[1] : '';
    scrollTo({ top: 0 });
  }

  onMount(() => {
    if (admin) return;
    if (!location.hash) location.hash = '#/';
    route();
    addEventListener('hashchange', route);
    return () => removeEventListener('hashchange', route);
  });

  // The train page sets its own title; coming home puts the default back.
  $effect(() => {
    if (!admin && page === 'home') document.title = HOME_TITLE;
  });

  async function runSearch({ q }) {
    // Leaving a train page is a navigation: the results live on the home view.
    if (location.hash !== '#/') location.hash = '#/';
    const mine = ++seq;
    last = { q };
    busy = true;
    error = '';
    results = [];
    try {
      const res = await search(q);
      if (mine !== seq) return; // a newer search owns the screen
      results = res.results;
      searched = true;
    } catch (e) {
      if (mine !== seq) return;
      error = e.message;
    } finally {
      if (mine === seq) busy = false;
    }
  }
</script>

{#if admin}
  <main class="wrap"><Admin /></main>
{:else}
  <header class="bar">
    <a class="brand" href="#/" aria-label="patri home">
      <img src="/logo-trans.svg" alt="" width="26" height="26" />
      <span>patri</span>
    </a>
    <Search onsubmit={runSearch} {busy} />
  </header>

  <main class="wrap">
    {#if page === 'train'}
      <!-- keyed: a different train number is a fresh page, never the old one -->
      {#key no}<Train {no} />{/key}
    {:else}
      <Followed />
      {#if busy}
        <p class="state" role="status">Searching NTES…</p>
      {:else if error}
        <div class="card error" role="alert">
          <p>{error}</p>
          <button class="ghost" onclick={() => runSearch(last)}>Try again</button>
        </div>
      {:else if results.length}
        <p class="eyebrow count">{results.length} {results.length === 1 ? 'train' : 'trains'} for “{last.q}”</p>
        <ul class="hits">
          {#each results as r (r.no)}
            <li>
              <a class="hit" href="#/t/{r.no}">
                <span class="hit-no">{r.no}</span>
                <span class="hit-main">
                  <span class="hit-name"><Marquee text={r.name} /></span>
                  <span class="hit-route">{r.source_name} → {r.dest_name}</span>
                </span>
                {#if r.type}<span class="badge">{r.type}</span>{/if}
              </a>
            </li>
          {/each}
        </ul>
      {:else if searched}
        <p class="state">No trains matched. Try a shorter name or a 5-digit number.</p>
      {:else}
        <section class="intro">
          <h1>Where’s my train?</h1>
          <p>
            Live running status, the full route, and the expected time at every stop — straight
            from NTES.
          </p>
          <ul>
            <li><b>Name</b> <code>rajdhani</code> <code>shatabdi</code></li>
            <li><b>Number</b> <code>12951</code></li>
          </ul>
        </section>
      {/if}
    {/if}
  </main>
{/if}

<style>
  .bar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    gap: 14px;
    align-items: center;
    /* keep the header on the same column as the page content */
    padding: 10px max(16px, calc((100% - 728px) / 2));
    padding-top: max(10px, env(safe-area-inset-top));
    background: rgba(0, 0, 0, 0.86);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line);
  }
  .bar :global(form) {
    flex: 1 1 auto;
    min-width: 0;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    font-size: 1.15rem;
    letter-spacing: -0.02em;
    color: var(--text);
    flex: none;
  }
  .brand img {
    display: block;
    width: 26px;
    height: 26px;
  }
  .brand:hover {
    color: var(--soft);
  }
  .count {
    margin: 4px 0 10px;
  }
  .error p {
    margin: 0 0 12px;
    color: var(--soft);
  }
  .hits {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    /* implicit auto tracks refuse to shrink below nowrap text; pin them */
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
  .hit {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 14px;
    min-height: 64px;
  }
  .hit:hover {
    border-color: var(--line-strong);
    background: var(--raised);
  }
  .hit-no {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    color: var(--text);
    min-width: 3.6rem;
    letter-spacing: 0.01em;
  }
  .hit-main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }
  .hit-name {
    display: block;
    font-weight: 500;
    min-width: 0;
  }
  .hit-route {
    color: var(--muted);
    font-size: 0.8rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .badge {
    font-size: 0.66rem;
    letter-spacing: 0.06em;
    color: var(--muted);
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    padding: 2px 6px;
  }
  .intro {
    padding: 36px 0;
    max-width: 34rem;
  }
  .intro h1 {
    font-size: 1.7rem;
    letter-spacing: -0.025em;
    margin: 0 0 8px;
  }
  .intro p {
    color: var(--muted);
    margin: 0 0 20px;
  }
  .intro ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 8px;
    color: var(--muted);
    font-size: 0.95rem;
  }
  .intro b {
    display: inline-block;
    min-width: 4.2rem;
    color: var(--soft);
    font-weight: 500;
  }
  /* phones: logo mark only, search on the same row */
  @media (max-width: 560px) {
    .bar {
      gap: 10px;
    }
    .brand span {
      display: none;
    }
  }
</style>
