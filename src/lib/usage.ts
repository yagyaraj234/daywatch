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

export function report(rows: Usage[], service = "") {
  const dates = [...new Set(rows.map((row) => row.date))].sort();
  if (!dates.length) return null;
  const end = dates[dates.length - 1];
  const start = offset(end, -6);
  const previousStart = offset(end, -13);
  const selected = rows.filter((row) => !service || row.service === service);
  const current = selected.filter((row) => row.date >= start);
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
      const comparable =
        new Set(latest.map((row) => row.date)).size === 7 &&
        new Set(prior.map((row) => row.date)).size === 7;
      const changePp =
        comparable && now.errorRatePct !== null && before.errorRatePct !== null
          ? now.errorRatePct - before.errorRatePct
          : null;
      return {
        name,
        ...now,
        previousErrorRatePct: before.errorRatePct,
        changePp,
      };
    })
    .sort((a, b) => (b.changePp ?? -Infinity) - (a.changePp ?? -Infinity));
  const daily = [];
  for (let date = dates[0]; date <= end; date = offset(date, 1)) {
    const readings = selected.filter((row) => row.date === date);
    const reportingServices = new Set(readings.map((row) => row.service)).size;
    daily.push({
      date,
      ...totals(readings),
      reportingServices,
      partial: reportingServices < services.length,
    });
  }
  const week = totals(current);
  const failures = service
    ? daily
        .filter((day) => day.date >= start && day.reportingServices > 0)
        .map((day) => ({ key: day.date, errors: day.errors }))
    : services
        .map((row) => ({ key: row.name, errors: row.errors }))
        .sort((a, b) => b.errors - a.errors);

  return {
    start,
    end,
    previousStart,
    previousEnd: offset(start, -1),
    current: week,
    failureShares: failures.map((slice) => ({
      ...slice,
      sharePct: week.errors ? (100 * slice.errors) / week.errors : null,
    })),
    services,
    daily,
    hasComparison: services.some((row) => row.changePp !== null),
    finding:
      services.find((row) => row.changePp !== null && row.changePp > 0) ?? null,
  };
}
