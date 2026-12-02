"use client";

import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { report, type Usage } from "@/lib/usage";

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
const dateLabel = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

function Brand() {
  return (
    <span className="brand">
      <span aria-hidden="true" className="mark">
        <i />
        <i />
        <i />
      </span>
      Daywatch
    </span>
  );
}

function Trend({
  daily,
  start,
  serviceCount,
}: { serviceCount: number } & Pick<
  NonNullable<ReturnType<typeof report>>,
  "daily" | "start"
>) {
  const partialDays = daily.filter(
    (day) => day.reportingServices < serviceCount,
  );
  function coverage(count: number) {
    return `Partial · ${count}/${serviceCount} ${serviceCount === 1 ? "service" : "services"}`;
  }
  const ceiling = Math.max(
    1,
    Math.ceil(Math.max(...daily.map((d) => d.rate ?? 0)) * 2) / 2,
  );
  return (
    <section className="panel trend">
      <div className="panel-heading">
        <h2>Daily error rate</h2>
        <span className="legend">
          <i /> Latest 7 days
        </span>
      </div>
      <p className="muted">
        {dateLabel(daily[0].date)} – {dateLabel(daily[daily.length - 1].date)}
      </p>
      <div
        className="plot"
        role="img"
        aria-label={`Daily error rates. Scale 0 to ${ceiling} percent. Daily values follow in the chart data table.`}
      >
        <div className="axis">
          <span>{ceiling}%</span>
          <span>{ceiling / 2}%</span>
          <span>0%</span>
        </div>
        <div className="bars">
          {daily.map((d) => (
            <div
              key={d.date}
              className="bar-slot"
              data-partial={d.reportingServices < serviceCount}
              title={[
                dateLabel(d.date),
                d.rate === null ? "No reading" : pct(d.rate),
                d.reportingServices < serviceCount &&
                  coverage(d.reportingServices),
              ]
                .filter(Boolean)
                .join(" · ")}
            >
              <i
                className={d.date >= start ? "recent" : ""}
                style={{ height: `${(100 * (d.rate ?? 0)) / ceiling}%` }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="x-axis">
        {[0, 7, 14, 21, daily.length - 1]
          .filter((i, index, a) => i < daily.length && a.indexOf(i) === index)
          .map((i) => (
            <span key={i}>{dateLabel(daily[i].date)}</span>
          ))}
      </div>
      {partialDays.map((day) => (
        <p className="coverage" key={day.date}>
          {dateLabel(day.date)} · {coverage(day.reportingServices)}
        </p>
      ))}
      <details className="chart-data">
        <summary>Daily values</summary>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Requests</th>
              <th>Error rate</th>
            </tr>
          </thead>
          <tbody>
            {daily.map((d) => (
              <tr key={d.date}>
                <td>
                  {dateLabel(d.date)}
                  {d.reportingServices < serviceCount && (
                    <small className="coverage">
                      {coverage(d.reportingServices)}
                    </small>
                  )}
                </td>
                <td>{d.reportingServices ? number.format(d.requests) : "—"}</td>
                <td>{pct(d.rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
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
  const service = useSearchParams().get("service")?.trim().toLowerCase() ?? "";
  const selector = useRef<HTMLSelectElement>(null);

  function chooseService(next: string) {
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("service", next);
    else url.searchParams.delete("service");
    if (url.href !== window.location.href)
      window.history.pushState(null, "", url);
    selector.current?.focus();
  }
  const names = [...new Set(rows.map((r) => r.service))].sort();
  const view = report(rows, service);
  if (!view)
    return (
      <main>
        <h1>Morning review</h1>
        <p>
          No usable readings in this snapshot. Check the{" "}
          <a href="/api/usage">usage API</a> for data quality details.
        </p>
      </main>
    );
  if (service && !names.includes(service))
    return (
      <main>
        <h1>Unknown service</h1>
        <a href="/">View all services</a>
      </main>
    );
  const { finding, current } = view;
  const digits = finding ? comparisonDigits(finding.before, finding.rate) : 2;
  return (
    <>
      <header>
        <div className="top">
          <Brand />
          <div className="nav-title">Operations</div>
          <a className="api" href="/api/usage">
            Usage API <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>
      <main>
        <div className="hero">
          <div>
            <p className="eyebrow">
              <span className="status-dot" /> Operations overview
            </p>
            <h1>Morning review</h1>
            <p className="subtitle">
              {dateLabel(view.start)} – {dateLabel(view.end)},{" "}
              {view.end.slice(0, 4)} <span>·</span> Latest reporting week
            </p>
          </div>
          <label className="filter">
            Service
            <select
              ref={selector}
              value={service}
              onChange={(e) => chooseService(e.target.value)}
            >
              <option value="">All services</option>
              {names.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="metrics">
          <article>
            <p>
              <i className="metric-mark volume" aria-hidden="true">
                ⇄
              </i>{" "}
              Total requests
            </p>
            <strong>{number.format(current.requests)}</strong>
            <small>Requests in the latest week</small>
          </article>
          <article>
            <p>
              <i className="metric-mark errors" aria-hidden="true">
                !
              </i>{" "}
              Failed requests
            </p>
            <strong>{number.format(current.errors)}</strong>
            <small>Reported request errors</small>
          </article>
          <article>
            <p>
              <i className="metric-mark rate" aria-hidden="true">
                %
              </i>{" "}
              Error rate
            </p>
            <strong>{pct(current.rate)}</strong>
            <small>Share of requests that failed</small>
          </article>
        </div>
        <div className="analysis">
          <Trend
            daily={view.daily}
            start={view.start}
            serviceCount={view.services.length}
          />
          <aside className="finding">
            <p className="eyebrow">
              <span aria-hidden="true">◎</span> Morning finding
            </p>
            {finding && finding.delta !== null ? (
              <>
                <h2>{finding.name}</h2>
                <p className="finding-lead">
                  {service
                    ? "Error rate rose this week"
                    : "Largest rise in error rate"}
                </p>
                <strong>{points(finding.delta)}</strong>
                <p>
                  Up from <b>{pct(finding.before, digits)}</b> to{" "}
                  <b>{pct(finding.rate, digits)}</b> over the last two reporting
                  weeks.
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
                  {view.services.every((s) => s.delta === null)
                    ? "Comparison unavailable"
                    : "No increase"}
                </h2>
                <p>
                  {view.services.every((s) => s.delta === null)
                    ? "A comparison needs seven reporting days in each week."
                    : "The error rate held steady or fell compared with the previous week."}
                </p>
              </>
            )}
          </aside>
        </div>
        <section className="panel breakdown">
          <div className="panel-heading">
            <h2>Service breakdown</h2>
            <span className="count">
              {view.services.length}{" "}
              {view.services.length === 1 ? "service" : "services"}
            </span>
          </div>
          <p className="muted">Latest week, ranked by change in error rate.</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Requests</th>
                  <th>Errors</th>
                  <th>Error rate</th>
                  <th>Weekly change</th>
                </tr>
              </thead>
              <tbody>
                {view.services.map((s) => (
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
                    <td>{number.format(s.requests)}</td>
                    <td>{number.format(s.errors)}</td>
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
          <p>
            {duplicates} exact duplicate omitted. Two different records share
            the payments-api key on Oct 19 after case normalization. Both are
            excluded ({conflicts} disputed records). Web-gateway also has no Oct
            19 reading. Totals use available observations. Weekly changes
            require seven observed days in both weeks.
          </p>
          <p>
            Two missing latency readings and one negative cost are preserved in
            the API. Neither field enters the reliability metrics. Weekly change
            is measured in percentage points (pp).
          </p>
        </details>
      </main>
    </>
  );
}
