import assert from "node:assert/strict";
import { test } from "node:test";
import { pieSlices } from "../src/app/usage-chart-data.ts";
import { normalize, report } from "../src/lib/usage.ts";

const sample = {
  date: "2026-10-01",
  region: "west",
  service: "search",
  requests: 50,
  errors: 1,
  p95_ms: null,
  cost_usd: -1,
};
test("identical readings count once, conflicting service-region-days stay out regardless of order", () => {
  const other = { ...sample, date: "2026-10-02" };
  const input = [
    sample,
    { ...sample },
    other,
    { ...other, service: "SEARCH", errors: 2 },
  ];
  for (const sequence of [input, input.toReversed()]) {
    const result = normalize(sequence);
    assert.deepEqual(result.rows, [sample]);
    assert.equal(result.duplicates, 1);
    assert.equal(result.conflicts.length, 2);
  }
});

test("filter uses the dataset clock, weights rates by requests and suppresses incomplete comparisons", () => {
  const rows = Array.from({ length: 14 }, (_, i) => ({
    ...sample,
    date: `2026-10-${String(i + 1).padStart(2, "0")}`,
    requests: i === 13 ? 700 : 50,
    errors: i === 13 ? 44 : 1,
  }));
  const input = [...rows, { ...rows[0], service: "ledger" }];
  const result = report(input, "search");
  assert.deepEqual(result.current, { requests: 1000, errors: 50, rate: 5 });
  assert.equal(result.finding.delta, 3);
  assert.equal(result.services.length, 1);
  const missing = report(input, "ledger");
  assert.equal(missing.end, "2026-10-14");
  assert.equal(missing.services[0].delta, null);
  assert.equal(missing.finding, undefined);
});

test("empty or wholly disputed snapshots have no report", () => {
  assert.equal(report([]), null);
  const disputed = normalize([sample, { ...sample, errors: 2 }]);
  assert.equal(report(disputed.rows), null);
});

test("daily coverage counts distinct services and retains gaps and observed totals", () => {
  const rows = [
    sample,
    { ...sample, region: "east" },
    { ...sample, service: "ledger", date: "2026-10-03" },
  ];
  const fleet = report(rows);
  assert.equal(fleet.services.length, 2);
  assert.deepEqual(
    fleet.daily.map((d) => d.reportingServices),
    [1, 0, 1],
  );
  assert.equal(fleet.daily[0].requests, 100);
  assert.deepEqual(
    report(rows, "ledger").daily.map((d) => d.reportingServices),
    [0, 0, 1],
  );
});

test("pie slices reconcile to weekly failures for both fleet and service filters", () => {
  const rows = [
    { ...sample, date: "2026-10-01", errors: 40 },
    { ...sample, date: "2026-10-09", errors: 3 },
    { ...sample, date: "2026-10-10", errors: 0 },
    { ...sample, service: "ledger", date: "2026-10-10", errors: 7 },
  ];
  const fleet = report(rows);
  const service = report(rows, "search");
  assert.deepEqual(pieSlices(fleet, false), [
    { label: "ledger", errors: 7 },
    { label: "search", errors: 3 },
  ]);
  assert.deepEqual(pieSlices(service, true), [
    { label: "Oct 9", errors: 3 },
    { label: "Oct 10", errors: 0 },
  ]);
  for (const [view, filtered] of [
    [fleet, false],
    [service, true],
  ]) {
    assert.equal(
      pieSlices(view, filtered).reduce((n, s) => n + s.errors, 0),
      view.current.errors,
    );
  }
});
