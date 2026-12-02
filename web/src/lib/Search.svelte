<script>
  let { onsubmit, busy = false } = $props();
  let q = $state('');
  let hint = $state(false);

  function submit(event) {
    event.preventDefault();
    const value = q.trim();
    hint = value.length < 2;
    if (!hint) onsubmit({ q: value });
  }
</script>

<form class="search" onsubmit={submit} role="search">
  <input
    bind:value={q}
    oninput={() => (hint = false)}
    type="search"
    placeholder="Train number or name"
    aria-label="Train number or name"
    aria-invalid={hint}
    autocomplete="off"
    enterkeyhint="search"
  />
  <button type="submit" disabled={busy} aria-label="Search">
    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="m13 13 4 4" />
    </svg>
    <span>{busy ? 'Searching…' : 'Search'}</span>
  </button>
  {#if hint}<p class="hint" role="alert">Type at least 2 characters.</p>{/if}
</form>

<style>
  .search {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    position: relative;
  }
  input {
    height: 44px;
    min-width: 0;
    border-radius: 12px;
    border: 1px solid var(--line-strong);
    background: var(--card);
    color: var(--text);
    font: inherit;
    padding: 0 12px;
  }
  input::placeholder {
    color: var(--dim);
  }
  input:focus-visible {
    outline: none;
    border-color: #8a8a8a;
    box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.08);
  }
  input[aria-invalid='true'] {
    border-color: #fff;
  }
  input::-webkit-search-cancel-button {
    filter: invert(0.6);
  }
  button {
    height: 44px;
    min-width: 44px;
    padding: 0 18px;
    border: 0;
    border-radius: 12px;
    background: var(--text);
    color: var(--accent-ink);
    font: inherit;
    font-weight: 600;
    letter-spacing: -0.01em;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  button:hover:not(:disabled) {
    background: #e2e2e2;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  svg {
    display: none;
  }
  .hint {
    position: absolute;
    top: 100%;
    left: 4px;
    margin: 4px 0 0;
    font-size: 0.78rem;
    color: var(--soft);
  }
  /* phones: one row, the button collapses to an icon */
  @media (max-width: 560px) {
    button {
      padding: 0;
      width: 44px;
    }
    button span {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    svg {
      display: block;
    }
  }
</style>
