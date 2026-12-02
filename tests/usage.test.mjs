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

test("a custom period compares weighted rates with the preceding period of equal length", () => {
  const rows = [
    ["2026-09-29", 100, 1, 0],
    ["2026-09-30", 100, 1, 0],
    ["2026-10-01", 100, 5, 1],
    ["2026-10-02", 300, 15, 3],
    ["2026-10-03", 100, 0, 20],
  ].flatMap(([date, requests, searchErrors, ledgerErrors]) => [
    { ...sample, date, requests, errors: searchErrors },
    { ...sample, date, requests, service: "ledger", errors: ledgerErrors },
  ]);
  const range = { from: "2026-10-01", to: "2026-10-02" };
  const fleet = report(rows, "", range);
  assert.deepEqual(fleet.current, { requests: 800, errors: 24, rate: 3 });
  assert.deepEqual(
    fleet.daily.map((day) => day.date),
    [range.from, range.to],
  );
  assert.equal(fleet.previousStart, "2026-09-29");
  assert.equal(fleet.finding.name, "search");
  assert.equal(fleet.finding.delta, 4);
  const service = report(rows, "search", range);
  assert.deepEqual(
    pieSlices(service, true).map((day) => day.errors),
    [5, 15],
  );
  const singleDay = report(rows, "", { from: "2026-10-03", to: "2026-10-03" });
  assert.equal(singleDay.finding.name, "ledger");
  assert.equal(singleDay.finding.delta, 19);
});

test("missing days and zero traffic cannot produce a worsening-service finding", () => {
  const rows = [
    sample,
    { ...sample, region: "east" },
    { ...sample, date: "2026-10-03", requests: 0, errors: 0 },
    { ...sample, date: "2026-10-04", errors: 5 },
  ];
  const gap = report(rows, "", { from: "2026-10-03", to: "2026-10-04" });
  assert.equal(gap.finding, undefined);
  assert.equal(gap.services[0].delta, null);
  const zeroTraffic = report(rows, "", {
    from: "2026-10-04",
    to: "2026-10-04",
  });
  assert.equal(zeroTraffic.finding, undefined);
  const missing = report(rows, "", { from: "2026-10-02", to: "2026-10-02" });
  assert.equal(missing.services[0].observedDays, 0);
  assert.equal(missing.daily[0].rate, null);
});

test("invalid, incomplete and out-of-snapshot ranges fall back to the default report", () => {
  const rows = [sample, { ...sample, date: "2026-12-01" }];
  for (const [from, to] of [
    ["2026-10-04", "2026-10-03"],
    ["2026-09-30", "2026-10-01"],
    ["2026-11-30", "2026-12-02"],
    ["2026-11-31", "2026-12-01"],
    ["2026-10-01", ""],
    ["", "2026-10-03"],
    ["2026-10-01", "2026-10-1"],
  ]) {
    assert.deepEqual(report(rows, "", { from, to }), report(rows));
  }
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
