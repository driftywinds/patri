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

function ist(runDate, slot) {
  if (!slot) return null;
  const [y, m, d] = runDate.split('-').map(Number);
  const [hh, mm] = slot.t.split(':').map(Number);
  return Date.UTC(y, m - 1, d, hh, mm) + slot.d * 86400000 - 330 * 60000;
}

// NTES omits the arrived/departed flags for some stops, so position comes from
// time first (train times are always IST) and the flags only confirm it.
export function routeRows(data, nowMs) {
  if (!data) return [];
  const { status: st, stops } = data;
  const run = data.train.run_date;
  // A train that has not started (or does not run today) has no position.
  if (st.state !== 'running' && st.state !== 'finished') {
    return stops.map((s) => ({ ...s, served: false, done: false, current: undefined }));
  }
  const served = stops.map((s) => {
    if (s.arrived || s.departed) return true;
    const when = ist(run, s.dep.exp || s.arr.exp || s.dep.sch || s.arr.sch);
    return when !== null && when <= nowMs;
  });
  const firstOpen = served.indexOf(false);
  const prev = firstOpen > 0 ? stops[firstOpen - 1] : null;
  // Sitting at a platform counts as the current stop, not the next one.
  const atPlatform = prev && prev.arrived && !prev.departed && firstOpen !== -1;
  const marker = firstOpen === -1 ? stops.length - 1 : atPlatform ? firstOpen - 1 : firstOpen;
  return stops.map((s, i) => ({
    ...s,
    served: s.departed || (s.arrived && !s.dep.sch && !s.dep.exp),
    done: i < marker,
    current: i === marker ? 'step' : undefined,
  }));
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function runLabel({ train, status }) {
  const next = status.state === 'not_running';
  const date = next ? status.next_run : train.run_date;
  if (!date) return 'Next run unavailable';
  const [y, m, d] = date.split('-');
  return (next ? 'next run · ' : 'run of ') + Number(d) + ' ' + MON[Number(m) - 1] + ' ' + y;
}
