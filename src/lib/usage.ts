export type Usage = {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
};

export function normalize(input: Usage[]) {
  const groups = new Map<string, Usage[]>();
  let duplicates = 0;
  for (const raw of input) {
    const row = { ...raw, service: raw.service.trim().toLowerCase() };
    const key = JSON.stringify([row.date, row.service, row.region]);
    const group = groups.get(key) ?? [];
    if (
      group.some(
        (other) =>
          other.requests === row.requests &&
          other.errors === row.errors &&
          other.p95_ms === row.p95_ms &&
          other.cost_usd === row.cost_usd,
      )
    ) {
      duplicates++;
    } else {
      group.push(row);
    }
    groups.set(key, group);
  }
  const rows: Usage[] = [];
  const conflicts: Usage[] = [];
  for (const group of groups.values()) {
    if (group.length === 1) rows.push(group[0]);
    else conflicts.push(...group);
  }
  return { rows, duplicates, conflicts };
}

function offset(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function totals(rows: Usage[]) {
  const requests = rows.reduce((sum, row) => sum + row.requests, 0);
  const errors = rows.reduce((sum, row) => sum + row.errors, 0);
  return {
    requests,
    errors,
    errorRatePct: requests ? (100 * errors) / requests : null,
  };
}

export type DateRange = { from: string; to: string };

function isSnapshotDate(value: string, first: string, last: string) {
  if (value < first || value > last || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
  );
}

export function report(rows: Usage[], service = "", range?: DateRange) {
  const dates = [...new Set(rows.map((row) => row.date))].sort();
  if (!dates.length) return null;
  const first = dates[0];
  const last = dates[dates.length - 1];
  const custom =
    !!range &&
    range.from <= range.to &&
    isSnapshotDate(range.from, first, last) &&
    isSnapshotDate(range.to, first, last);
  const end = custom ? range.to : last;
  const start = custom ? range.from : offset(end, -6);
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1;
  const previousStart = offset(start, -days);
  const selected = rows.filter((row) => !service || row.service === service);
  const current = selected.filter(
    (row) => row.date >= start && row.date <= end,
  );
  const previous = selected.filter(
    (row) => row.date >= previousStart && row.date < start,
  );
  const services = [...new Set(selected.map((row) => row.service))]
    .sort()
    .map((name) => {
      const latest = current.filter((row) => row.service === name);
      const prior = previous.filter((row) => row.service === name);
      const now = totals(latest);
      const before = totals(prior);
      const observedDays = new Set(latest.map((row) => row.date)).size;
      const comparable =
        observedDays === days &&
        new Set(prior.map((row) => row.date)).size === days;
      const changePp =
        comparable && now.errorRatePct !== null && before.errorRatePct !== null
          ? now.errorRatePct - before.errorRatePct
          : null;
      return {
        name,
        ...now,
        observedDays,
        previousErrorRatePct: before.errorRatePct,
        changePp,
      };
    })
    .sort((a, b) => (b.changePp ?? -Infinity) - (a.changePp ?? -Infinity));
  const daily = [];
  for (let date = custom ? start : first; date <= end; date = offset(date, 1)) {
    const readings = selected.filter((row) => row.date === date);
    const reportingServices = new Set(readings.map((row) => row.service)).size;
    daily.push({
      date,
      ...totals(readings),
      reportingServices,
      partial: reportingServices < services.length,
    });
  }
  const periodTotals = totals(current);
  const failures = service
    ? daily
        .filter((day) => day.date >= start && day.reportingServices > 0)
        .map((day) => ({ key: day.date, errors: day.errors }))
    : services
        .map((row) => ({ key: row.name, errors: row.errors }))
        .sort((a, b) => b.errors - a.errors);

  return {
    first,
    last,
    custom,
    previousStart,
    previousEnd: offset(start, -1),
    start,
    end,
    hasReadings: current.length > 0,
    current: periodTotals,
    failureShares: failures.map((slice) => ({
      ...slice,
      sharePct: periodTotals.errors
        ? (100 * slice.errors) / periodTotals.errors
        : null,
    })),
    services,
    daily,
    hasComparison: services.some((row) => row.changePp !== null),
    finding:
      services.find((row) => row.changePp !== null && row.changePp > 0) ?? null,
  };
}
