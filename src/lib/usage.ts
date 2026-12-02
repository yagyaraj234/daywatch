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
    rate: requests ? (100 * errors) / requests : null,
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
      const delta =
        comparable && now.rate !== null && before.rate !== null
          ? now.rate - before.rate
          : null;
      return { name, ...now, before: before.rate, delta };
    })
    .sort((a, b) => (b.delta ?? -Infinity) - (a.delta ?? -Infinity));
  const daily = [];
  for (let date = dates[0]; date <= end; date = offset(date, 1)) {
    const readings = selected.filter((row) => row.date === date);
    daily.push({
      date,
      ...totals(readings),
      reportingServices: new Set(readings.map((row) => row.service)).size,
    });
  }
  return {
    start,
    end,
    current: totals(current),
    services,
    daily,
    finding: services.find((row) => row.delta !== null && row.delta > 0),
  };
}
