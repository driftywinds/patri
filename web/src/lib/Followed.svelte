<script>
  import { onMount } from 'svelte';
  import { following, unfollow } from './follow.js';
  import { train as fetchTrain } from './api.js';

  let items = $state([]);

  onMount(async () => {
    items = following().map((t) => ({ ...t, status: null }));
    await Promise.all(
      items.map(async (item) => {
        try {
          const data = await fetchTrain(item.no);
          item.status = data.status;
          if (data.train?.name) item.name = data.train.name;
        } catch {
          item.status = { state: 'error' };
        }
      })
    );
  });

  function chip(status) {
    if (!status) return '…';
    if (status.state === 'error') return '—';
    if (status.state === 'finished') return 'reached';
    if (status.state === 'yet_to_start') return 'yet to start';
    if (status.state === 'not_running') return 'not running';
    const d = status.delay;
    if (d == null) return 'running';
    return d === 0 ? 'on time' : d > 0 ? `+${d}m` : `${d}m`;
  }

  function remove(no) {
    unfollow(no);
    items = items.filter((t) => t.no !== no);
  }
</script>

{#if items.length}
  <section class="followed" aria-label="Followed trains">
    <h2 class="eyebrow">Following</h2>
    <ul>
      {#each items as item (item.no)}
        <li>
          <a href="#/t/{item.no}">
            <span class="no">{item.no}</span>
            <span class="name">{item.name}</span>
            <span class="chip" class:late={item.status?.state === 'running' && item.status.delay > 0}>
              {chip(item.status)}
            </span>
          </a>
          <button aria-label="Stop following {item.no}" onclick={() => remove(item.no)}>×</button>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .followed {
    margin: 6px 0 26px;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    /* without minmax(0, …) a long name pushes the chip off-screen */
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  a {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 10px 12px;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 12px;
    min-height: 48px;
  }
  a:hover {
    border-color: var(--line-strong);
    background: var(--raised);
  }
  .no {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    min-width: 3.4rem;
  }
  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.9rem;
    color: var(--soft);
  }
  .chip {
    font-size: 0.72rem;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--line-strong);
    color: var(--soft);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .chip.late {
    background: #fff;
    border-color: #fff;
    color: #000;
  }
  button {
    flex: none;
    border: 1px solid transparent;
    background: transparent;
    color: var(--dim);
    border-radius: 10px;
    width: 40px;
    height: 40px;
    font-size: 1.1rem;
    line-height: 1;
    cursor: pointer;
  }
  button:hover {
    color: var(--text);
    border-color: var(--line-strong);
  }
</style>
