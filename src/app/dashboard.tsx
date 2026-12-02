"use client";

import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { report, type Usage } from "@/lib/usage";

import { DateFilter } from "./date-filter";
import { ServiceFilter } from "./service-filter";
import { Icon, Metric, Workspace } from "./ui";

import { UsageChart } from "./usage-chart";
import { dateLabel } from "./usage-chart-data";

const number = new Intl.NumberFormat("en-US");
const pct = (n: number | null, digits = 2) =>
  n === null ? "—" : `${n.toFixed(digits)}%`;
function comparisonDigits(before: number | null, after: number | null) {
  let digits = 2;
  while (
    before !== after &&
    pct(before, digits) === pct(after, digits) &&
    digits < 15
  )
    digits++;
  return digits;
}
function points(n: number) {
  if (n !== 0 && Math.abs(n) < 0.005)
    return n > 0 ? "↑ <0.01 pp" : "↓ <0.01 pp";
  return `${n > 0 ? "+" : ""}${n.toFixed(2)} pp`;
}

function updateFilters(filters: Record<string, string>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(filters)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href !== window.location.href)
    window.history.pushState(null, "", url);
}

export function Dashboard({
  rows,
  duplicates,
  conflicts,
}: {
  rows: Usage[];
  duplicates: number;
  conflicts: number;
}) {
  const params = useSearchParams();
  const service = params.get("service")?.trim().toLowerCase() ?? "";
  const range =
    params.has("from") || params.has("to")
      ? { from: params.get("from") ?? "", to: params.get("to") ?? "" }
      : undefined;
  const selector = useRef<HTMLButtonElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");

  function chooseService(next: string) {
    setSearch("");
    updateFilters({ service: next });
    selector.current?.focus();
  }
  const names = [...new Set(rows.map((r) => r.service))].sort();
  const view = report(rows, service, range);
  if (!view)
    return (
      <main className="state">
        <h1>Morning review</h1>
        <p>
          No usable readings in this snapshot. Check the{" "}
          <a href="/api/usage">usage API</a> for data quality details.
        </p>
      </main>
    );
  if (service && !names.includes(service))
    return (
      <main className="state">
        <h1>Unknown service</h1>
        <a href="/">View all services</a>
      </main>
    );
  const { finding, current, hasReadings } = view;
  const query = search.trim().toLowerCase();
  const matchingServices = view.services.filter((s) => s.name.includes(query));
  const digits = finding ? comparisonDigits(finding.before, finding.rate) : 2;
  return (
    <Workspace inert={pickerOpen}>
      <div className="hero" id="overview" tabIndex={-1}>
        <div>
          <h1>Morning review</h1>
          <p className="subtitle">
            {dateLabel(view.start)} – {dateLabel(view.end)},{" "}
            {view.end.slice(0, 4)} <span>·</span>{" "}
            {view.custom
              ? "Selected reporting period"
              : "Latest reporting week"}
          </p>
        </div>
      </div>
      {range && !view.custom && (
        <p role="alert" className="coverage">
          Invalid date range. Showing the latest reporting week. Choose dates
          between {dateLabel(view.first)} and {dateLabel(view.last)}.
        </p>
      )}
      <div className="review-filters">
        <DateFilter
          view={view}
          onChange={(next) =>
            updateFilters({ from: next?.from ?? "", to: next?.to ?? "" })
          }
        />
        <ServiceFilter
          service={service}
          names={names}
          triggerRef={selector}
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          onChange={chooseService}
        />
      </div>
      <div className="metrics">
        <Metric
          label="Total requests"
          value={hasReadings ? number.format(current.requests) : "—"}
          detail="Requests in the reporting period"
          icon="requests"
        />
        <Metric
          label="Failed requests"
          value={hasReadings ? number.format(current.errors) : "—"}
          detail="Reported request errors"
          icon="errors"
        />
        <Metric
          label="Error rate"
          value={pct(current.rate)}
          detail="Share of requests that failed"
          icon="rate"
        />
      </div>
      <div className="analysis">
        <UsageChart view={view} filtered={Boolean(service)} />
        <aside className="finding">
          <p className="eyebrow">
            <Icon name="trend" /> Morning finding
          </p>
          {finding && finding.delta !== null ? (
            <>
              <h2>{finding.name}</h2>
              <p className="finding-lead">
                {service ? "Error rate rose" : "Largest rise in error rate"}
              </p>
              <strong>{points(finding.delta)}</strong>
              <p>
                Up from <b>{pct(finding.before, digits)}</b> to{" "}
                <b>{pct(finding.rate, digits)}</b>. Previous period ran from{" "}
                {dateLabel(view.previousStart)} to {dateLabel(view.previousEnd)}
                .
              </p>
              {!service && (
                <button
                  type="button"
                  onClick={() => chooseService(finding.name)}
                >
                  Review service <span aria-hidden="true">→</span>
                </button>
              )}
            </>
          ) : (
            <>
              <h2>
                {!hasReadings
                  ? "No readings in this period"
                  : view.services.every((s) => s.delta === null)
                    ? "Comparison unavailable"
                    : "No increase"}
              </h2>
              <p>
                {view.services.every((s) => s.delta === null)
                  ? "A comparison needs readings on every day and some traffic in both periods."
                  : "Comparable error rates held steady or fell from the previous period."}
              </p>
            </>
          )}
        </aside>
      </div>
      <section className="panel breakdown" id="services">
        <div className="panel-heading">
          <h2>Service breakdown</h2>
          <output className="count" htmlFor="service-search">
            {matchingServices.length}{" "}
            {matchingServices.length === 1 ? "service" : "services"}
          </output>
        </div>
        <div className="breakdown-tools">
          <p className="muted">
            Rate change compared with {dateLabel(view.previousStart)} –{" "}
            {dateLabel(view.previousEnd)}.
          </p>
          <input
            type="search"
            id="service-search"
            aria-label="Search services"
            placeholder="Search services"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Requests</th>
                <th>Errors</th>
                <th>Error rate</th>
                <th>Rate change</th>
              </tr>
            </thead>
            <tbody>
              {matchingServices.length === 0 && (
                <tr>
                  <td colSpan={5}>No services match your search.</td>
                </tr>
              )}
              {matchingServices.map((s) => (
                <tr key={s.name}>
                  <th scope="row">
                    <button
                      className="service-name"
                      type="button"
                      onClick={() => chooseService(s.name)}
                    >
                      {s.name}
                    </button>
                  </th>
                  <td>{s.observedDays ? number.format(s.requests) : "—"}</td>
                  <td>{s.observedDays ? number.format(s.errors) : "—"}</td>
                  <td>{pct(s.rate)}</td>
                  <td>
                    <span
                      className={
                        s.delta === null
                          ? "unavailable"
                          : s.delta > 0
                            ? "up"
                            : "down"
                      }
                    >
                      {s.delta === null ? "Incomplete" : points(s.delta)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <details className="quality">
        <summary>Data quality notes</summary>
        <p id="quality">
          {duplicates} exact duplicate omitted. Two different records share the
          payments-api key on Oct 19 after case normalization. Both are excluded
          ({conflicts} disputed records). Web-gateway also has no Oct 19
          reading. Totals use available observations. Rate changes require
          readings on every day in both periods.
        </p>
        <p>
          Two missing latency readings and one negative cost are preserved in
          the API. Neither field enters the reliability metrics. Rate change is
          measured in percentage points (pp).
        </p>
      </details>
    </Workspace>
  );
}
