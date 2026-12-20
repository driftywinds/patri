async function get(url, valid) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error || `request failed (${res.status})`);
  if (!body || !valid(body)) throw new Error('Incomplete response. Please try again.');
  return body;
}

const hasNumber = (item) => typeof item?.no === 'string' && item.no.length > 0;

export const search = (q) =>
  get(`/api/search?q=${encodeURIComponent(q)}`, ({ results }) =>
    Array.isArray(results) && results.every(hasNumber));

function validTimes(times) {
  return times && typeof times === 'object' && !Array.isArray(times) && [times.sch, times.exp].every(
    (slot) => slot == null || (typeof slot.t === 'string' && Number.isInteger(slot.d))
  );
}

function validPage({ train, status, stops, fetched_at }) {
  return hasNumber(train) && typeof train.run_date === 'string' && Number.isFinite(fetched_at)
    && typeof status?.state === 'string'
    && (status.next_run == null || typeof status.next_run === 'string')
    && (status.exceptions == null || (Array.isArray(status.exceptions)
      && status.exceptions.every((ex) => typeof ex?.type === 'string')))
    && Array.isArray(stops) && stops.length > 0 && stops.every((s) => validTimes(s?.arr) && validTimes(s.dep));
}

export const train = (no, refresh = false) =>
  get(`/api/train/${encodeURIComponent(no)}${refresh ? '?refresh=1' : ''}`, validPage);
