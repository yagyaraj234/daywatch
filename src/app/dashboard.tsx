"use client";

import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import type { ReviewResponse } from "@/lib/dataset";
import { ServiceFilter } from "./service-filter";
import { Icon, Metric, Workspace } from "./ui";
import { UsageChart } from "./usage-chart";
import { dateLabel } from "./usage-chart-data";
import { reviewUrl, updateQuery, useApi } from "./use-api";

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
export function Dashboard({ initial }: { initial: ReviewResponse }) {
  const requested =
    useSearchParams().get("service")?.trim().toLowerCase() ?? "";
  const request = useApi(reviewUrl(requested), {
    url: reviewUrl(initial.service),
    data: initial,
  });
  const {
    service,
    serviceNames: names,
    review: view,
    datasetQuality: { duplicates, conflicts },
  } = request.data ?? initial;
  const selector = useRef<HTMLButtonElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  function chooseService(next: string) {
    updateQuery({ service: next });
    selector.current?.focus();
  }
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
  const { finding, current } = view;
  const digits = finding
    ? comparisonDigits(finding.previousErrorRatePct, finding.errorRatePct)
    : 2;
  return (
    <Workspace inert={pickerOpen} page="review" service={requested}>
      <div className="hero" id="overview" tabIndex={-1}>
        <div>
          <h1>Morning review</h1>
          <p className="subtitle">
            {dateLabel(view.start)} – {dateLabel(view.end)},{" "}
            {view.end.slice(0, 4)} <span>·</span> Latest reporting week
          </p>
        </div>
        <ServiceFilter
          service={requested}
          names={names}
          triggerRef={selector}
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          onChange={chooseService}
        />
      </div>
      {request.pending && (
        <output className="request-status">
          Loading review for {requested || "all services"}. Showing{" "}
          {service || "all services"}…
        </output>
      )}
      {request.error && (
        <p className="request-status" role="alert">
          Couldn’t load the review for {requested || "all services"}. Showing{" "}
          {service || "all services"}.{" "}
          <button type="button" onClick={request.retry}>
            Retry
          </button>
        </p>
      )}
      <div className="metrics">
        <Metric
          label="Total requests"
          value={number.format(current.requests)}
          detail="Requests in the latest week"
          icon="requests"
        />
        <Metric
          label="Failed requests"
          value={number.format(current.errors)}
          detail="Reported request errors"
          icon="errors"
        />
        <Metric
          label="Error rate"
          value={pct(current.errorRatePct)}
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
          {finding && finding.changePp !== null ? (
            <>
              <h2>{finding.name}</h2>
              <p className="finding-lead">
                {service
                  ? "Error rate rose this week"
                  : "Largest rise in error rate"}
              </p>
              <strong>{points(finding.changePp)}</strong>
              <p>
                Up from <b>{pct(finding.previousErrorRatePct, digits)}</b> to{" "}
                <b>{pct(finding.errorRatePct, digits)}</b> over the last two
                reporting weeks.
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
                {!view.hasComparison ? "Comparison unavailable" : "No increase"}
              </h2>
              <p>
                {!view.hasComparison
                  ? "A comparison needs seven reporting days in each week."
                  : "The error rate held steady or fell compared with the previous week."}
              </p>
            </>
          )}
        </aside>
      </div>
      <section className="panel breakdown" id="services">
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
                  <td>{pct(s.errorRatePct)}</td>
                  <td>
                    <span
                      className={
                        s.changePp === null
                          ? "unavailable"
                          : s.changePp > 0
                            ? "up"
                            : "down"
                      }
                    >
                      {s.changePp === null ? "Incomplete" : points(s.changePp)}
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
          reading. Totals use available observations. Weekly changes require
          seven observed days in both weeks.
        </p>
        <p>
          Two missing latency readings and one negative cost are preserved in
          the API. Neither field enters the reliability metrics. Weekly change
          is measured in percentage points (pp).
        </p>
      </details>
    </Workspace>
  );
}
