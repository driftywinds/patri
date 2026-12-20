export function title(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
}
function dur(m) {
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim() : `${m} min`;
}

export function chip(status) {
  if (!status) return '…';
  if (status.message) return 'alert';
  if (status.state === 'finished') return 'reached';
  if (status.state === 'yet_to_start') return 'yet to start';
  if (status.state === 'not_running') return 'not running';
  if (status.state !== 'running') return '—';
  const d = status.delay;
  if (d == null) return 'running';
  return d === 0 ? 'on time' : d > 0 ? `+${d}m` : `${d}m`;
}

export function tone(st) {
  if (!st) return 'muted';
  if (st.message || st.state !== 'running' || st.delay == null) return 'muted';
  const d = st.delay;
  return d > 4 ? 'late' : d > 0 ? 'warn' : 'ok';
}

export function headline(st, train) {
  if (!st) return '';
  if (st.message) return st.message;
  if (st.state === 'not_running') return st.runs ? `Runs ${st.runs}` : 'Not running today';
  if (st.state === 'finished') return `Reached ${title(train.dest_name || train.dest)}`;
  if (st.state === 'yet_to_start') return 'Yet to start';
  const d = st.delay;
  if (st.state !== 'running') return 'Status unavailable';
  if (d == null) return 'Running · delay unavailable';
  if (d > 0) return `Running ${dur(d)} late`;
  if (d < 0) return `${dur(-d)} early`;
  return 'Running on time';
}

export function updates(stop) {
  const a = stop.arr.exp?.t;
  const d = stop.dep.exp?.t;
  const arrival = stop.arrived ? 'act' : 'exp';
  const departure = stop.departed ? 'act' : 'exp';
  if (a && d && arrival !== departure) return [[arrival, a], [departure, d]];
  return [[d ? departure : arrival, a && d && a !== d ? a + '–' + d : d || a]];
}
